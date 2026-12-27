import type { AnswerKey, PublicChoices, QType } from "@xor/shared-types";

export const MAX_IMPORT_TEXT_BYTES = 250_000; // ~250 KB safe limit for single text upload
export const MAX_IMPORT_ITEMS = 100;
export const MIN_IMPORT_ITEMS = 1;

const MAX_PROMPT = 1000;
const MAX_BACK = 2000;
const MAX_OPTION = 300;
/** Longer than this and nobody can type it word for word. */
const MAX_TYPED_ANSWER = 80;

export type ImportType = "flashcards" | "quiz" | "mixed_quiz";
/** What the student is making. "auto" keeps every item as it was written. */
export type ImportTarget = "auto" | "flashcards" | "quiz";

export type ParsedFlashcardItem = {
  kind: "flashcard";
  lineNumber: number;
  front: string;
  back: string;
  /** Written as "Term :: Definition", so a quiz asks for the front. */
  termFirst?: boolean;
};

export type ParsedQuizQuestionItem = {
  kind: "quiz_question";
  lineNumber: number;
  qtype: QType;
  prompt: string;
  choices: PublicChoices;
  points: number;
  answerKey: AnswerKey;
  explanation?: string;
  displayAnswerText: string;
};

export type ParsedImportItem = ParsedFlashcardItem | ParsedQuizQuestionItem;

export type ParseError = {
  line: number;
  message: string;
  snippet?: string;
};

export type TextImportParseResult = {
  ok: boolean;
  /** From a "TITLE:" line at the top. */
  title: string | null;
  detectedType: ImportType;
  items: ParsedImportItem[];
  errors: ParseError[];
  /** Chat around the questions ("Here are your cards") and headings. Left out, but never silently. */
  ignored: { line: number; text: string }[];
  summary: {
    totalItems: number;
    flashcardsCount: number;
    mcqCount: number;
    identificationCount: number;
    fillBlankCount: number;
    trueFalseCount: number;
    estimatedPoints: number;
  };
};

type Line = { n: number; text: string };
type Tag = "mcq" | "id" | "blank" | "tf";
type Block = { line: number; tag: Tag | null; asked: boolean; numbered: boolean; lines: Line[] };

const TAG = /^(?:\d{1,3}[.)]\s*)?(?:\[(mcq|multiple[ -]choice|id|identification|tf|t\/f|true[ -]?(?:or|\/)[ -]?false|blank|fill|fill[ -]in[ -]the[ -]blanks?)\]\s*:?|(mcq|blank|tf)\s*:)\s*(.*)$/i;
const QUESTION = /^(?:\d{1,3}[.)]\s*)?(?:(?:q|question)\s*\d{0,3}\s*[:.\-]|(?:front|term)\s*:)\s*(.*)$/i;
const NUMBERED = /^\d{1,3}[.)]\s+(.*)$/;
const ANSWER = /^(?:(?:correct\s+)?answers?|correct|ans|back|definition)\s*[:\-]\s*(.*)$/i;
const SHORT_ANSWER = /^a\s*[:\-]\s*(.*)$/i;
const WHY = /^(?:why|explanation|rationale|reason)\s*[:\-]\s*(.*)$/i;
const OPTION = /^(\*\s*)?\(?([a-h])\s*[.):\]]\s*(.+)$/i;
const TITLE = /^title\s*:\s*(.+)$/i;
const HEADING = /^(?:part|section|set)\s+[\divx]+\b.*$|^(?:multiple[ -]choice|identification|true[ -]?(?:or|\/)[ -]?false|flash ?cards?|fill[ -]in[ -]the[ -]blanks?|quiz|questions?)(?:\s+(?:questions?|items?|type))?\s*:?$/i;
const RIGHT_MARK = /\s*(?:\*+|\[x\]|\(correct(?: answer)?\)|[\u2713\u2714\u2705])\s*$/i;

/** AI chats answer in Markdown. Take the decoration off and keep the words. */
function clean(raw: string): string {
  let t = raw.replace(/[\u200b-\u200d\u2060\ufeff]/g, "").replace(/\u00a0/g, " ").trim();
  if (/^(?:```|~~~)/.test(t) || /^(?:-{3,}|\*{3,}|={3,}|_{3,}\s*$)$/.test(t)) return "";
  t = t.replace(/\\([[\]_*#.()\-])/g, "$1");
  t = t.replace(/^(?:>\s*)+/, "").replace(/^#{1,6}\s+/, "").replace(/^[-*+\u2022\u25cf]\s+/, "");
  t = t.replace(/\*\*(?=\S)(.+?)\*\*/g, "$1").replace(/(^|[\s(])__([^_\s](?:.*?[^_\s])?)__(?=[\s.,:;)?!]|$)/g, "$1$2");
  return t.trim();
}

function splitBlocks(lines: Line[]): Block[] {
  const blocks: Block[] = [];
  let afterGap = true;
  const start = (n: number, text: string, more: Partial<Block> = {}) => blocks.push({ line: n, tag: null, asked: true, numbered: false, lines: [{ n, text }], ...more });

  for (const line of lines) {
    const { n, text } = line;
    if (!text) {
      afterGap = true;
      continue;
    }
    const now = blocks.at(-1);
    const isPart = OPTION.test(text) || ANSWER.test(text) || SHORT_ANSWER.test(text) || WHY.test(text);
    // "[MCQ]" alone on its line: the question comes next.
    const waiting = !!now?.tag && now.lines.length === 1 && !now.lines[0]!.text;
    const answered = !!now?.lines.some((l) => ANSWER.test(l.text) || SHORT_ANSWER.test(l.text) || /^\(?b\s*[.)]/i.test(l.text));
    const tag = text.match(TAG);
    const question = text.match(QUESTION);
    const numbered = text.match(NUMBERED);

    if (tag) {
      const name = (tag[1] ?? tag[2])!.toLowerCase();
      start(n, tag[3]!.trim(), { tag: name.startsWith("m") ? "mcq" : name.startsWith("id") ? "id" : name.startsWith("t") ? "tf" : "blank" });
    } else if (waiting) {
      now!.lines[0] = { n, text: (question?.[1] ?? numbered?.[1] ?? text).trim() };
    } else if (question) {
      start(n, question[1]!.trim());
    } else if (numbered && (afterGap || !now || (answered && (now.numbered || !!now.tag)))) {
      // Straight after "Q: ... A: ..." a numbered line is a list inside the answer instead.
      start(n, numbered[1]!.trim(), { numbered: true });
    } else if (/::|\t/.test(text) && !isPart && (afterGap || !now?.asked)) {
      start(n, text, { asked: false });
    } else if (now && (isPart || !afterGap)) {
      // Chats often put a blank line between a question, its choices and its answer.
      now.lines.push(line);
    } else {
      start(n, text, { asked: false });
    }
    afterGap = false;
  }
  return blocks;
}

type Option = { letter: string; text: string; right: boolean };

/** "A) Red  B) Blue *  C) Green" on one line, or one choice per line. */
function readOptions(text: string, count: number): Option[] {
  const m = text.match(OPTION);
  if (!m) return [];
  const make = (letter: string, raw: string, flagged = false): Option => ({
    letter: letter.toUpperCase(),
    text: raw.replace(RIGHT_MARK, "").trim(),
    right: flagged || RIGHT_MARK.test(raw),
  });
  if (m[2]!.toUpperCase().charCodeAt(0) - 65 !== count) return [make(m[2]!, m[3]!, !!m[1])];
  const found: Option[] = [];
  let rest = m[3]!;
  let letter = m[2]!;
  let flagged = !!m[1];
  for (;;) {
    const next = String.fromCharCode(letter.toUpperCase().charCodeAt(0) + 1);
    const at = rest.match(new RegExp(`\\s\\(?${next}[.)]\\s+`));
    found.push(make(letter, at ? rest.slice(0, at.index) : rest, flagged));
    if (!at) return found;
    rest = rest.slice(at.index! + at[0].length);
    letter = next;
    flagged = false;
  }
}

function findRight(options: Option[], said: string): number | null {
  if (said) {
    const words = said.replace(/[.\s]+$/, "").toLowerCase();
    const same = options.findIndex((o) => o.text.replace(/[.\s]+$/, "").toLowerCase() === words);
    if (same >= 0) return same;
    const letter = said.match(/^\(?(?:option\s+|choice\s+)?([a-h])\)?(?:\s*[.):\]\-]\s*.*)?$/i);
    if (letter) {
      const at = options.findIndex((o) => o.letter === letter[1]!.toUpperCase());
      return at < 0 ? null : at;
    }
    return null;
  }
  const marked = options.flatMap((o, i) => (o.right ? [i] : []));
  return marked.length === 1 ? marked[0]! : null;
}

function readBlock(block: Block): ParsedImportItem | ParseError | null {
  const bad = (message: string): ParseError => ({ line: block.line, message, snippet: block.lines.map((l) => l.text).join(" ").slice(0, 80) });
  const [head, ...rest] = block.lines;

  // Term :: Definition
  if (!block.asked && block.lines.length === 1) {
    const pair = head!.text.match(/^(.*?)(?:::|\t+)(.*)$/);
    if (pair) {
      const [front, back] = [pair[1]!.trim(), pair[2]!.trim()];
      if (!front || !back) return bad("Write both sides, like \"Term :: Definition\".");
      if (front.length > MAX_PROMPT || back.length > MAX_BACK) return bad("This card is too long. Shorten it or split it in two.");
      return { kind: "flashcard", lineNumber: block.line, front, back, termFirst: true };
    }
  }

  // Choices only count when they run A, B, C in order, so "A: ..." can still be an answer.
  const options: Option[] = [];
  const optionLines = new Set<Line>();
  if (block.tag !== "id" && block.tag !== "blank") {
    for (const l of rest) {
      if (ANSWER.test(l.text) || WHY.test(l.text)) continue;
      const more = readOptions(l.text, options.length);
      if (more.length && more[0]!.letter.charCodeAt(0) - 65 === options.length) {
        options.push(...more);
        optionLines.add(l);
      }
    }
  }
  // Everything on one line: "Which one? A) Red B) Blue"
  let prompt = head!.text;
  if (!options.length && block.tag !== "id" && block.tag !== "blank") {
    const at = prompt.match(/\s\(?A[.)]\s+(?=.+\s\(?B[.)]\s)/);
    if (at) {
      options.push(...readOptions(prompt.slice(at.index!).trim(), 0));
      prompt = prompt.slice(0, at.index).trim();
    }
  }
  const isChoice = block.tag === "mcq" || options.length >= 2;

  let answer = "";
  let why = "";
  let part: "prompt" | "answer" | "why" | "options" = "prompt";
  for (const l of rest) {
    if (isChoice && optionLines.has(l)) {
      part = "options";
      continue;
    }
    const a = l.text.match(ANSWER) ?? (isChoice ? null : l.text.match(SHORT_ANSWER));
    const w = l.text.match(WHY);
    if (a) {
      answer = a[1]!.trim();
      part = "answer";
    } else if (w) {
      why = w[1]!.trim();
      part = "why";
    } else if (part === "prompt") prompt += (prompt ? " " : "") + l.text;
    else if (part === "answer") answer += (answer ? "\n" : "") + l.text;
    else if (part === "why") why += " " + l.text;
    else if (options.length) options[options.length - 1]!.text += " " + l.text;
  }
  prompt = prompt.trim();
  answer = answer.trim();
  const explanation = why.trim().slice(0, MAX_PROMPT) || undefined;

  if (!block.asked && !isChoice && !answer) return null;
  if (!prompt) return bad("The question is missing.");
  if (prompt.length > MAX_PROMPT) return bad("This question is too long. Shorten it.");

  const onlyTrueFalse = options.length === 2 && options.every((o) => truth(o.text) !== null);
  if (block.tag === "tf" || onlyTrueFalse) {
    const at = options.length ? findRight(options, answer) : null;
    const value = truth(answer) ?? (at === null ? null : truth(options[at]!.text));
    if (value === null) return bad(answer ? "The answer must be True or False, like \"ANSWER: True\"." : "No answer yet. Add a line like \"ANSWER: True\".");
    return trueFalse(block.line, prompt, value, explanation);
  }

  if (isChoice) {
    if (options.length < 2) return bad("Multiple choice needs at least 2 choices, like \"A) ...\" and \"B) ...\".");
    if (options.length > 8) return bad("Multiple choice can have up to 8 choices.");
    if (options.some((o) => !o.text)) return bad("One of the choices is empty.");
    if (options.some((o) => o.text.length > MAX_OPTION)) return bad("One of the choices is too long. Shorten it.");
    if (new Set(options.map((o) => o.text.toLowerCase())).size < options.length) return bad("Two of the choices are the same.");
    const index = findRight(options, answer);
    if (index === null) return bad(answer || options.some((o) => o.right) ? "The right answer isn't clear. Write one letter, like \"ANSWER: B\"." : "No right answer yet. Add a line like \"ANSWER: B\".");
    return {
      kind: "quiz_question",
      lineNumber: block.line,
      qtype: "multiple_choice",
      prompt,
      choices: { options: options.map((o) => o.text) },
      points: 1,
      answerKey: { index },
      explanation,
      displayAnswerText: options[index]!.text,
    };
  }

  if (!answer) return bad("The answer is missing. Add a line like \"ANSWER: ...\".");
  if (block.tag) return typed(block.tag === "id" ? "identification" : "fill_blank", block.line, prompt, answer, explanation);
  if (answer.length > MAX_BACK) return bad("This answer is too long. Shorten it or split it in two.");
  return { kind: "flashcard", lineNumber: block.line, front: prompt, back: answer };
}

/** "True", "F", "False." or "True, because ..." */
function truth(said: string): boolean | null {
  const m = said.trim().match(/^(?:(true|false)\b|([tf])[.)]?$)/i);
  return m ? (m[1] ?? m[2])!.toLowerCase().startsWith("t") : null;
}

function trueFalse(line: number, prompt: string, value: boolean, explanation?: string): ParsedQuizQuestionItem {
  return {
    kind: "quiz_question",
    lineNumber: line,
    qtype: "true_false",
    // The buttons already say it.
    prompt: prompt.replace(/^true\s+or\s+false\s*[:?.\-]\s*(?=\S)/i, ""),
    choices: null,
    points: 1,
    answerKey: { value },
    explanation,
    displayAnswerText: value ? "True" : "False",
  };
}

/** A question answered by typing. "Mitochondria | Mitochondrion" accepts both. */
function typed(qtype: "identification" | "fill_blank", line: number, prompt: string, answer: string, explanation?: string): ParsedQuizQuestionItem | ParseError {
  const accepted = [...new Set(answer.split(/[|\n]/).map((a) => a.trim().replace(/[.;,]$/, "")).filter(Boolean))].slice(0, 8);
  if (!accepted.length) return { line, message: "The answer is missing. Add a line like \"ANSWER: ...\".", snippet: prompt.slice(0, 80) };
  if (accepted[0]!.length > MAX_TYPED_ANSWER) return { line, message: "This answer is too long to type in a quiz. Shorten it to a few words.", snippet: prompt.slice(0, 80) };
  return {
    kind: "quiz_question",
    lineNumber: line,
    qtype,
    prompt,
    choices: null,
    points: 1,
    answerKey: { text: accepted[0]!, accepted },
    explanation,
    displayAnswerText: accepted.join(" or "),
  };
}

/** Cards pasted into a quiz become identification; questions pasted into a deck become cards. */
function fit(item: ParsedImportItem, target: ImportTarget): ParsedImportItem | ParseError {
  if (target === "quiz" && item.kind === "flashcard") {
    const [prompt, answer] = item.termFirst ? [item.back, item.front] : [item.front, item.back];
    if (/^(?:true|false)[.\s]*$/i.test(answer)) return trueFalse(item.lineNumber, prompt, truth(answer)!);
    return typed(/_{3,}/.test(prompt) ? "fill_blank" : "identification", item.lineNumber, prompt, answer);
  }
  if (target === "flashcards" && item.kind === "quiz_question") {
    return { kind: "flashcard", lineNumber: item.lineNumber, front: item.qtype === "true_false" ? `True or false: ${item.prompt}` : item.prompt, back: item.explanation ? `${item.displayAnswerText}\n${item.explanation}` : item.displayAnswerText };
  }
  return item;
}

/**
 * Turns structured study text into cards or questions, without any AI.
 * studyPrompts.ts asks an AI for exactly this format:
 *
 *   TITLE: Cell biology
 *
 *   Q: Where does glycolysis happen?          [MCQ] Which organelle makes most ATP?
 *   A: In the cytosol.                        A) Ribosome
 *                                             B) Mitochondrion
 *   [ID] The powerhouse of the cell.          ANSWER: B
 *   ANSWER: Mitochondrion | Mitochondria      WHY: It runs oxidative phosphorylation.
 *
 * It also reads "[TF]" with "ANSWER: True", "Term :: Definition", "[BLANK]", numbered questions, a * after the
 * right choice, and the Markdown that chat apps add.
 */
export function parseStructuredImportText(rawText: string, { target = "auto" }: { target?: ImportTarget } = {}): TextImportParseResult {
  const errors: ParseError[] = [];
  const items: ParsedImportItem[] = [];
  const ignored: { line: number; text: string }[] = [];
  let title: string | null = null;

  const done = (): TextImportParseResult => {
    const count = (t: QType) => items.filter((i) => i.kind === "quiz_question" && i.qtype === t).length;
    const flashcardsCount = items.filter((i) => i.kind === "flashcard").length;
    const mcqCount = count("multiple_choice");
    return {
      ok: errors.length === 0 && items.length >= MIN_IMPORT_ITEMS,
      title,
      detectedType: flashcardsCount === items.length ? "flashcards" : mcqCount === items.length ? "quiz" : "mixed_quiz",
      items,
      errors,
      ignored,
      summary: {
        totalItems: items.length,
        flashcardsCount,
        mcqCount,
        identificationCount: count("identification"),
        fillBlankCount: count("fill_blank"),
        trueFalseCount: count("true_false"),
        estimatedPoints: items.reduce((n, i) => n + (i.kind === "quiz_question" ? i.points : 0), 0),
      },
    };
  };

  if (typeof rawText !== "string" || !rawText.trim()) {
    errors.push({ line: 1, message: "Import text cannot be empty." });
    return done();
  }
  const bytes = new TextEncoder().encode(rawText).length;
  if (bytes > MAX_IMPORT_TEXT_BYTES) {
    errors.push({ line: 1, message: `Text is too large (${Math.round(bytes / 1024)} KB). The limit is ${Math.round(MAX_IMPORT_TEXT_BYTES / 1024)} KB.` });
    return done();
  }

  const lines = rawText.split(/\r?\n/).map((raw, i) => ({ n: i + 1, text: clean(raw) }));
  const top = lines.findIndex((l) => TITLE.test(l.text));
  if (top >= 0 && !lines.slice(0, top).some((l) => TAG.test(l.text) || QUESTION.test(l.text))) {
    title = lines[top]!.text.match(TITLE)![1]!.trim().slice(0, 80) || null;
    lines[top]!.text = "";
  }

  // Lines that are not questions: chat at either end is left out, anything in between needs a look.
  const strays: { after: number; error: ParseError }[] = [];
  for (const block of splitBlocks(lines)) {
    if (items.length >= MAX_IMPORT_ITEMS) {
      errors.push({ line: block.line, message: `Only the first ${MAX_IMPORT_ITEMS} are used. The rest was left out.` });
      break;
    }
    const read = readBlock(block);
    if (read === null) {
      const text = block.lines.map((l) => l.text).join(" ");
      if (HEADING.test(text)) ignored.push({ line: block.line, text });
      else strays.push({ after: items.length + errors.length, error: { line: block.line, message: "xor can't tell which part is the question and which is the answer.", snippet: text.slice(0, 80) } });
      continue;
    }
    const item = "kind" in read ? fit(read, target) : read;
    if ("kind" in item) items.push(item);
    else errors.push(item);
  }
  const total = items.length + errors.length;
  for (const s of strays) {
    if (items.length && (s.after === 0 || s.after === total)) ignored.push({ line: s.error.line, text: s.error.snippet! });
    else errors.push(s.error);
  }
  errors.sort((a, b) => a.line - b.line);
  ignored.sort((a, b) => a.line - b.line);
  return done();
}
