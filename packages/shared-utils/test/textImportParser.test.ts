import test from "node:test";
import assert from "node:assert/strict";
import {
  parseStructuredImportText,
  MAX_IMPORT_TEXT_BYTES,
  MAX_IMPORT_ITEMS,
  type ParsedFlashcardItem,
  type ParsedQuizQuestionItem,
} from "../src/textImportParser.ts";
import { CARD_FORMAT, flashcardPrompt, quizFormat, quizPrompt } from "../src/studyPrompts.ts";

test("textImportParser - Q&A flashcards", () => {
  const input = `
Q: What is photosynthesis?
A: The process by which plants convert light energy into chemical energy.

Question: What is the mitochondria?
Answer: The powerhouse of the cell.
`;

  const res = parseStructuredImportText(input);
  assert.equal(res.ok, true, "Expected parsing to succeed");
  assert.equal(res.detectedType, "flashcards");
  assert.equal(res.summary.totalItems, 2);
  assert.equal(res.summary.flashcardsCount, 2);
  assert.equal(res.errors.length, 0);

  const card1 = res.items[0] as ParsedFlashcardItem;
  assert.equal(card1.kind, "flashcard");
  assert.equal(card1.front, "What is photosynthesis?");
  assert.match(card1.back, /convert light energy/);

  const card2 = res.items[1] as ParsedFlashcardItem;
  assert.equal(card2.kind, "flashcard");
  assert.equal(card2.front, "What is the mitochondria?");
  assert.equal(card2.back, "The powerhouse of the cell.");
});

test("textImportParser - Term :: Definition flashcards", () => {
  const input = `
Osmosis :: Diffusion of water molecules across a selectively permeable membrane.
Mitosis :: A type of cell division that results in two daughter cells each having the same number of chromosomes.
`;

  const res = parseStructuredImportText(input);
  assert.equal(res.ok, true);
  assert.equal(res.detectedType, "flashcards");
  assert.equal(res.summary.totalItems, 2);

  const item1 = res.items[0] as ParsedFlashcardItem;
  assert.equal(item1.front, "Osmosis");
  assert.match(item1.back, /Diffusion of water/);

  const item2 = res.items[1] as ParsedFlashcardItem;
  assert.equal(item2.front, "Mitosis");
  assert.match(item2.back, /cell division/);
});

test("textImportParser - Multiple Choice with asterisk", () => {
  const input = `
[MCQ] Which planet is known as the Red Planet?
A) Venus
B) Mars *
C) Jupiter
D) Saturn
`;

  const res = parseStructuredImportText(input);
  assert.equal(res.ok, true);
  assert.equal(res.detectedType, "quiz");
  assert.equal(res.summary.mcqCount, 1);

  const q = res.items[0] as ParsedQuizQuestionItem;
  assert.equal(q.kind, "quiz_question");
  assert.equal(q.qtype, "multiple_choice");
  assert.equal(q.prompt, "Which planet is known as the Red Planet?");
  assert.deepEqual(q.choices?.options, ["Venus", "Mars", "Jupiter", "Saturn"]);
  assert.deepEqual(q.answerKey, { index: 1 });
  assert.equal(q.displayAnswerText, "Mars");
});

test("textImportParser - Multiple Choice with ANSWER: letter", () => {
  const input = `
1. What is the chemical symbol for Gold?
A) Ag
B) Au
C) Fe
D) Pb
ANSWER: B
`;

  const res = parseStructuredImportText(input);
  assert.equal(res.ok, true);
  assert.equal(res.detectedType, "quiz");
  assert.equal(res.summary.mcqCount, 1);

  const q = res.items[0] as ParsedQuizQuestionItem;
  assert.equal(q.prompt, "What is the chemical symbol for Gold?");
  assert.deepEqual(q.answerKey, { index: 1 });
  assert.equal(q.displayAnswerText, "Au");
});

test("textImportParser - Mixed MCQ and Fill-in-the-blank", () => {
  const input = `
[MCQ] Which organ pumps blood throughout the human body?
A) Lungs
B) Brain
C) Heart *
D) Liver

[BLANK] The largest organ of the human body is the ________.
ANSWER: skin
`;

  const res = parseStructuredImportText(input);
  assert.equal(res.ok, true);
  assert.equal(res.detectedType, "mixed_quiz");
  assert.equal(res.summary.totalItems, 2);
  assert.equal(res.summary.mcqCount, 1);
  assert.equal(res.summary.fillBlankCount, 1);
  assert.equal(res.summary.estimatedPoints, 2);

  const blank = res.items[1] as ParsedQuizQuestionItem;
  assert.equal(blank.kind, "quiz_question");
  assert.equal(blank.qtype, "fill_blank");
  assert.equal(blank.prompt, "The largest organ of the human body is the ________.");
  assert.deepEqual(blank.answerKey, { text: "skin", accepted: ["skin"] });
  assert.equal(blank.displayAnswerText, "skin");
});

test("textImportParser - Line-numbered error reporting", () => {
  const input = `
Q: Valid Question 1
A: Valid Answer 1

This is an invalid block without markers

[MCQ] Question without correct answer
A) Option 1
B) Option 2
C) Option 3
`;

  const res = parseStructuredImportText(input);
  assert.equal(res.ok, false);
  assert.equal(res.items.length, 1); // Valid item parsed
  assert.equal(res.errors.length, 2);

  // Error 1: line 5 - unrecognized block
  assert.equal(res.errors[0]?.line, 5);
  assert.match(res.errors[0]?.message ?? "", /which part is the question/);

  // Error 2: line 7 - no correct answer marked
  assert.equal(res.errors[1]?.line, 7);
  assert.match(res.errors[1]?.message ?? "", /No right answer yet/);
});

test("textImportParser - Enforces item limit and size limit", () => {
  // Empty text
  const emptyRes = parseStructuredImportText("");
  assert.equal(emptyRes.ok, false);
  assert.equal(emptyRes.errors[0]?.message, "Import text cannot be empty.");

  // Oversized text
  const largeText = "A".repeat(MAX_IMPORT_TEXT_BYTES + 10);
  const largeRes = parseStructuredImportText(largeText);
  assert.equal(largeRes.ok, false);
  assert.match(largeRes.errors[0]?.message ?? "", /Text is too large/);

  // 105 items should cap at MAX_IMPORT_ITEMS (100)
  const manyItems = Array.from({ length: 105 }, (_, i) => `Q: Question ${i + 1}\nA: Answer ${i + 1}`).join("\n\n");
  const manyRes = parseStructuredImportText(manyItems);
  assert.equal(manyRes.summary.totalItems, MAX_IMPORT_ITEMS);
  assert.equal(manyRes.errors.length, 1);
  assert.match(manyRes.errors[0]?.message ?? "", /Only the first 100 are used/);
});

const quiz = (text: string) => parseStructuredImportText(text, { target: "quiz" });
const question = (text: string) => quiz(text).items[0] as ParsedQuizQuestionItem;

test("studyPrompts - the format each prompt asks for is one the reader accepts", () => {
  const cards = parseStructuredImportText(CARD_FORMAT, { target: "flashcards" });
  assert.deepEqual([cards.ok, cards.title, cards.items.length, cards.ignored.length], [true, "Cell respiration basics", 2, 0]);
  const all = ["multiple_choice", "identification", "true_false"] as const;
  for (const types of [all, all.slice(0, 2), [all[0]], [all[1]], [all[2]]]) {
    const res = quiz(quizFormat(types));
    const has = (t: (typeof all)[number]) => types.includes(t);
    assert.deepEqual([res.ok, res.items.length], [true, types.length]);
    assert.deepEqual([res.summary.mcqCount, res.summary.identificationCount, res.summary.trueFalseCount], all.map((t) => (has(t) ? 1 : 0)), types.join());
    assert.ok((res.items[0] as ParsedQuizQuestionItem).explanation, "keeps the reason");
    const prompt = quizPrompt({ count: 15, level: "medium", types });
    assert.ok(prompt.includes(quizFormat(types)) && prompt.includes("15-question"));
    assert.equal(prompt.includes("[MCQ]"), has("multiple_choice"), "only mentions the types that were picked");
    assert.equal(prompt.includes("[ID]"), has("identification"));
    assert.equal(prompt.includes("[TF]"), has("true_false"));
  }
  assert.ok(flashcardPrompt({ count: 20, level: "easy" }).includes(CARD_FORMAT));
});

test("textImportParser - true or false, however it is written", () => {
  for (const [text, value] of [
    ["[TF] A firewall filters traffic.\nANSWER: True\nWHY: It follows rules.", true],
    ["[True or False] A firewall filters traffic.\nAnswer: F", false],
    ["[TRUE/FALSE] A firewall filters traffic.\nANSWER: False, it does more.", false],
    ["[TF] A firewall filters traffic.\nA) True\nB) False\nANSWER: B", false],
    ["1. True or False: A firewall filters traffic.\nANSWER: True", true],
    ["[MCQ] A firewall filters traffic.\nA) True\nB) False\nANSWER: A) True", true],
    ["Q: A firewall filters traffic.\nA: False", false],
  ] as const) {
    const res = quiz(text);
    assert.deepEqual(res.errors, [], text);
    const q = res.items[0] as ParsedQuizQuestionItem;
    assert.deepEqual([q.qtype, q.prompt, q.answerKey, q.choices], ["true_false", "A firewall filters traffic.", { value }, null], text);
  }
  assert.match(quiz("[TF] A firewall filters traffic.\nANSWER: Maybe").errors[0]!.message, /must be True or False/);
  assert.match(quiz("[TF] A firewall filters traffic.").errors[0]!.message, /No answer yet/);
  // Words that only start the same way are still normal answers.
  assert.equal(question("Q: What do we call a real alarm?\nA: True positive").qtype, "identification");
  const card = parseStructuredImportText("[TF] A firewall filters traffic.\nANSWER: True", { target: "flashcards" }).items[0]!;
  assert.deepEqual(card.kind === "flashcard" && [card.front, card.back], ["True or false: A firewall filters traffic.", "True"]);
});

test("textImportParser - identification with other accepted names", () => {
  const q = question("[ID] The powerhouse of the cell.\nANSWER: Mitochondrion | Mitochondria\nWHY: It makes ATP.");
  assert.equal(q.qtype, "identification");
  assert.deepEqual(q.answerKey, { text: "Mitochondrion", accepted: ["Mitochondrion", "Mitochondria"] });
  assert.equal(q.explanation, "It makes ATP.");
});

test("textImportParser - reads what chat apps really send back", () => {
  const res = quiz(`Sure! Here is your quiz:

\`\`\`text
**TITLE:** Organelles

### Multiple Choice

1. **Which organelle makes proteins?**

- A) Nucleus
- B) **Ribosome**
- C) Vacuole
- D) Cell wall

**Correct Answer:** B) Ribosome
**Explanation:** It reads mRNA.

---

2. \\[ID\\] It holds the DNA of the cell.

**Answer:** Nucleus
\`\`\`

Let me know if you want more!`);
  assert.deepEqual(res.errors, []);
  assert.equal(res.title, "Organelles");
  assert.deepEqual([res.summary.mcqCount, res.summary.identificationCount], [1, 1]);
  const [a, b] = res.items as ParsedQuizQuestionItem[];
  assert.equal(a!.prompt, "Which organelle makes proteins?");
  assert.deepEqual(a!.choices, { options: ["Nucleus", "Ribosome", "Vacuole", "Cell wall"] });
  assert.deepEqual(a!.answerKey, { index: 1 });
  assert.equal(b!.prompt, "It holds the DNA of the cell.");
  assert.equal(res.ignored.length, 3, "chat and headings are reported as left out");
});

test("textImportParser - questions with no blank lines between them", () => {
  const res = quiz("1. One plus one?\nA. 1\nB. 2\nAnswer: B\n2. Two plus two?\nA. 4\nB. 5\nAnswer: A");
  assert.deepEqual(res.items.map((i) => (i as ParsedQuizQuestionItem).displayAnswerText), ["2", "4"]);
  assert.equal(parseStructuredImportText("Q: a?\nA: 1\nQ: b?\nA: 2").items.length, 2);
});

test("textImportParser - choices on one line, and answers that start with a letter", () => {
  const inline = question("[MCQ] Which is a cold colour? A) Red B) Dark blue C) Amber\nANSWER: B");
  assert.deepEqual([inline.prompt, inline.choices, inline.answerKey], ["Which is a cold colour?", { options: ["Red", "Dark blue", "Amber"] }, { index: 1 }]);
  const words = question("[MCQ] What divides?\nA) An atom\nB) A cell\nANSWER: A cell");
  assert.deepEqual(words.answerKey, { index: 1 }, "'A cell' is the choice, not the letter A");
});

test("textImportParser - refuses a choice question it cannot be sure about", () => {
  for (const [text, message] of [
    ["[MCQ] Pick\nA) x *\nB) y *", /isn't clear/],
    ["[MCQ] Pick\nA) x\nB) y\nANSWER: D", /isn't clear/],
    ["[MCQ] Pick\nA) x\nB) y\nANSWER: A and B", /isn't clear/],
    ["[MCQ] Pick\nA) same\nB) Same\nANSWER: A", /are the same/],
    ["[MCQ] Pick\nA) x\nANSWER: A", /at least 2/],
    ["[ID] Name it", /answer is missing/],
  ] as const) {
    const res = quiz(text);
    assert.equal(res.items.length, 0, text);
    assert.match(res.errors[0]!.message, message);
  }
});

test("textImportParser - fits the text to what the student is making", () => {
  const pair = question("Osmosis :: Water moving across a membrane");
  assert.deepEqual([pair.qtype, pair.prompt, pair.displayAnswerText], ["identification", "Water moving across a membrane", "Osmosis"]);
  assert.equal(question("Q: The capital of France is ____.\nA: Paris").qtype, "fill_blank");
  assert.match(quiz(`Q: Explain it\nA: ${"long words ".repeat(12)}`).errors[0]!.message, /too long to type/);
  const card = parseStructuredImportText(quizFormat("multiple_choice"), { target: "flashcards" }).items[0] as ParsedFlashcardItem;
  assert.deepEqual([card.kind, card.back.split("\n")[0]], ["flashcard", "Mitochondrion"]);
});

test("textImportParser - keeps lists and blanks inside a card", () => {
  const res = parseStructuredImportText("Q: Name the steps of __mitosis__\nA: In order:\n1. Prophase\n2. Metaphase\n\nQ: Water is ________.\nA: std::wet");
  assert.deepEqual(res.errors, []);
  const [a, b] = res.items as ParsedFlashcardItem[];
  assert.equal(a!.front, "Name the steps of mitosis");
  assert.equal(a!.back, "In order:\n1. Prophase\n2. Metaphase");
  assert.deepEqual([b!.front, b!.back], ["Water is ________.", "std::wet"]);
});

test("textImportParser - plain notes give no questions", () => {
  const res = quiz("Cells are the basic unit of life.\nThey were found by Hooke.\n\nPlants have walls.");
  assert.deepEqual([res.ok, res.items.length, res.errors.length], [false, 0, 2]);
});
