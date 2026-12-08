export type Role = "prof" | "eleve";

export interface PublicParticipant {
  id: number;
  name: string;
  role: Role;
}

export interface PublicSettings {
  budget: number;
  exchangeAt: string; // ISO
  drawDone: boolean;
}

export type MissionResponse =
  | { status: "ready"; participant: PublicParticipant; receiver: string; budget: number; exchangeAt: string }
  | { status: "pending"; participant: PublicParticipant; budget: number; exchangeAt: string };

export interface AdminParticipant extends PublicParticipant {
  email: string | null;
  hasCode: boolean;
  codeGeneratedAt: string | null;
  viewedAt: string | null;
  lockedUntil: string | null;
}

export interface AdminState {
  participants: AdminParticipant[];
  budget: number;
  exchangeAt: string;
  drawDoneAt: string | null;
}
