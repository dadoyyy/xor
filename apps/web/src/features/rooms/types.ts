import type { CoverDefinition } from "../subjects/covers";

export type Cover = CoverDefinition;

export type RoomSummary = {
  id: string;
  name: string;
  description: string | null;
  cover: string | null;
  role: string;
  owner_id?: string;
};

export type LibrarySubjectItem = {
  id: string;
  name: string;
  description: string | null;
  owner_id: string;
  role: "owner" | "editor" | "viewer";
  cover: string | null;
  pinned: boolean;
  memberCount: number;
  memberNames: string[];
  newCount: number;
  addedAt: string;
};
