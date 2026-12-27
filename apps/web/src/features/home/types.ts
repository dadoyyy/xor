export type HomeScene = "morning" | "afternoon" | "night";
export type LastStudiedItem = { kind: "quiz" | "deck"; id: string; title: string; subjectId: string; subjectName: string };
export type HeatmapItem = { date: string; count: number; level: 0 | 1 | 2 | 3 };
export type BoardRow = { userId: string; username: string; points: number; rank: number };
