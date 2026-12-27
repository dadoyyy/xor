/**
 * The prompts students copy into any AI chat. The answer comes back in the format
 * textImportParser.ts reads, so change the two together. The examples are parsed in the tests.
 */
export type PromptLevel = "easy" | "medium" | "hard" | "mixed";
/** The question types a student can ask the AI for. */
export type PromptQuestion = "multiple_choice" | "identification" | "true_false";

const LEVELS: Record<PromptLevel, string> = {
  easy: "Easy. Ask for basic terms, names and definitions.",
  medium: "Medium. Check that I understand the ideas, not only the words.",
  hard: "Hard. Make me apply and compare ideas, like a difficult exam.",
  mixed: "Mixed. Start with easy ones and end with hard ones.",
};

export const CARD_FORMAT = `TITLE: Cell respiration basics

Q: Where in the cell does glycolysis happen?
A: In the cytosol.

Q: What does ATP do in the cell?
A: It carries energy that the cell can use right away.`;

const MCQ_FORMAT = `[MCQ] Which organelle makes most of the cell's ATP?
A) Ribosome
B) Golgi apparatus
C) Mitochondrion
D) Lysosome
ANSWER: C
WHY: Most ATP is made on its inner membrane.`;

const ID_FORMAT = `[ID] The process that splits glucose into two pyruvate molecules.
ANSWER: Glycolysis | Glycolytic pathway
WHY: It is the first step of cellular respiration.`;

const TF_FORMAT = `[TF] Glycolysis happens inside the mitochondrion.
ANSWER: False
WHY: It happens in the cytosol.`;

const KINDS: { id: PromptQuestion; name: string; format: string; rules: string[] }[] = [
  {
    id: "multiple_choice",
    name: "multiple choice",
    format: MCQ_FORMAT,
    rules: [
      "Multiple choice starts with [MCQ] and has 4 choices, with only one right answer. Make the wrong choices believable. Do not use \"all of the above\" or \"none of the above\".",
      "Spread the right answers evenly across A, B, C and D.",
    ],
  },
  {
    id: "identification",
    name: "identification",
    format: ID_FORMAT,
    rules: [
      "Identification starts with [ID]. Describe a term and let me name it. The answer is 1 to 4 words and must not appear in the question.",
      "If an identification answer has other correct names or spellings, separate them with |",
    ],
  },
  {
    id: "true_false",
    name: "true or false",
    format: TF_FORMAT,
    rules: [
      "True or false starts with [TF]. Write one clear statement, not a question. ANSWER is only the word True or the word False, in English.",
      "Make about half of the statements false by changing one important detail. No double negatives. For a false one, WHY gives the correct fact.",
    ],
  },
];

const pick = (types: readonly PromptQuestion[]) => KINDS.filter((k) => types.includes(k.id));

export function quizFormat(types: readonly PromptQuestion[]): string {
  return ["TITLE: Cell respiration basics", ...pick(types).map((k) => k.format)].join("\n\n");
}

const intro = (what: string) => `Make ${what} from my study notes. My notes are pasted at the end of this message or attached as a file. If I have not given you any notes yet, ask me for them and wait.`;

const SHARED = [
  "Use only what is in my notes. Do not add facts from anywhere else.",
  "If my notes are too short, make fewer instead of repeating yourself.",
  "Write in the same language as my notes.",
];

const ending = (format: string, name: string) => `FORMAT
Another app will read your answer, so follow this format exactly. This is only an example, do not copy its content:

${format}

- Leave one blank line between ${name}.
- Plain text only. No bold, no tables, no numbering, no emoji.
- Put everything in one code block so I can copy it. Write nothing before or after it.

MY NOTES
`;

const list = (rules: string[]) => rules.map((r) => `- ${r}`).join("\n");

export function flashcardPrompt({ count, level }: { count: number; level: PromptLevel }): string {
  return `${intro(`${count} flashcards`)}

RULES
${list([
    `Level: ${LEVELS[level]}`,
    "One idea per card. Q is a short question, A is the answer in one or two sentences.",
    "Cover the whole of my notes, not only the first part.",
    ...SHARED,
  ])}

${ending(CARD_FORMAT, "cards")}`;
}

export function quizPrompt({ count, level, types }: { count: number; level: PromptLevel; types: readonly PromptQuestion[] }): string {
  const kinds = pick(types);
  const names = kinds.map((k) => k.name);
  const what = names.length === 1
    ? `a ${count}-question ${names[0]} quiz`
    : `a ${count}-question quiz, with about the same number of ${names.slice(0, -1).join(", ")} and ${names.at(-1)} questions,`;
  return `${intro(what)}

RULES
${list([
    `Level: ${LEVELS[level]}`,
    ...kinds.flatMap((k) => k.rules),
    "WHY explains the right answer in one short sentence.",
    "Cover the whole of my notes, not only the first part.",
    ...SHARED,
  ])}

${ending(quizFormat(types), "questions")}`;
}
