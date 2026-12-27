import type { AnswerKey, QType, Response } from "@/types/questions";

export type QuizDifficulty = "easy" | "medium" | "hard" | "mixed";

export type TakeQuestion = {
  id: string;
  position: number;
  qtype: QType;
  prompt: string;
  choices: { options?: string[]; count?: number; left?: string[]; right?: string[] } | null;
  points: number;
};

export type Choices = { options?: string[]; left?: string[]; right?: string[] } | null;
export type Resp = Record<string, unknown> | null;


/** Every right answer, by question. */
export type Keys = Record<string, { answer: AnswerKey; explanation: string | null }>;

/** What comes back after answering a question. */
export type Reveal = {
  response: Response | null;
  points: number;
  right: boolean;
  /** False when a typed answer gets a second look by the AI at the end. */
  final: boolean;
  key: AnswerKey;
  explanation: string | null;
};
