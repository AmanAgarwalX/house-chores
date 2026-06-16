import type { Timestamp } from "firebase/firestore";

export interface Profile {
  id: string;
  name: string;
  order: number;
  createdAt: Timestamp | null;
}

export interface Chore {
  id: string;
  title: string;
  note?: string;
  order: number;
}

export interface TurnState {
  currentProfileId: string | null;
  /** choreId -> done */
  checked: Record<string, boolean>;
  turnNumber: number;
}

export interface HistoryChore {
  id: string;
  title: string;
  done: boolean;
}

export interface HistoryEntry {
  id: string;
  profileId: string;
  profileName: string;
  turnNumber: number;
  completedAt: Timestamp | null;
  chores: HistoryChore[];
}
