export type Difficulty = 1 | 2 | 3 | 4;

export type Role = "civilian" | "imposter" | "mrwhite";

export type Phase =
  | "HOME"
  | "SETUP"
  | "PASS_DEVICE"
  | "REVEAL"
  | "DISCUSSION"
  | "VOTING"
  | "VOTE_RESULTS"
  | "WORD_GUESS"
  | "ROUND_RESULTS"
  | "LEADERBOARD";

export type AIProvider = "offline" | "gemini" | "openai";

export interface Player {
  id: string;
  name: string;
  score: number;
  roundsPlayed: number;
  wins: number;
}

export interface WordPair {
  id: string;
  civilian: string;
  imposter: string;
  category: string;
  hint: string;
  difficulty: Difficulty;
  source: "bank" | "ai";
}

export interface HistoryEntry {
  pairId: string;
  civilian: string;
  imposter: string;
  category: string;
  difficulty: Difficulty;
  playedAt: number;
}

export interface Settings {
  imposterCount: number;
  difficulty: Difficulty;
  category: string;
  customTheme: string;
  mrWhite: boolean;
  soundOn: boolean;
  provider: AIProvider;
  apiKey: string;
  aiModel: string;
}

export interface Elimination {
  playerId: string;
  role: Role;
}

export interface RoundOutcome {
  winner: "civilians" | "imposters";
  reason: string;
  byGuess: boolean;
  guess: string | null;
  scoreDeltas: Record<string, number>;
}

export interface RoundState {
  number: number;
  difficulty: Difficulty;
  pair: WordPair;
  roster: string[];
  roles: Record<string, Role>;
  aliveIds: string[];
  revealCursor: number;
  /** The civilian randomly chosen to speak first. Never an imposter. */
  starterId: string;
  starterAcknowledged: boolean;
  eliminations: Elimination[];
  /** Imposter-team members allowed one shared guess once they are all found. */
  guesserIds: string[];
  passTarget: string | null;
  passNext: "REVEAL" | null;
  outcome: RoundOutcome | null;
  scoresAwarded: boolean;
  notice: string | null;
}

export interface SessionState {
  completedRounds: number;
  roundCounter: number;
}

export interface WordBankStats {
  used: number;
  total: number;
}

export interface SecretInfo {
  role: Role;
  word: string | null;
  hint: string | null;
}
