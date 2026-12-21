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
  correctVotes: number;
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
  timerOverride: number | null;
  mrWhite: boolean;
  mrWhiteGuess: boolean;
  soundOn: boolean;
  provider: AIProvider;
  apiKey: string;
  aiModel: string;
}

export interface Timer {
  total: number;
  remaining: number;
  running: boolean;
  endsAt: number | null;
}

export interface VoteRecord {
  stage: 1 | 2;
  votes: Record<string, string>;
  tally: Record<string, number>;
  eliminatedId: string | null;
  tie: boolean;
  candidates: string[];
}

export interface Elimination {
  playerId: string;
  role: Role;
  voterIds: string[];
}

export interface RoundOutcome {
  winner: "civilians" | "imposters";
  reason: string;
  byGuess: boolean;
  guess: string | null;
  scoreDeltas: Record<string, number>;
  correctVoteIds: string[];
}

export interface RoundState {
  number: number;
  difficulty: Difficulty;
  pair: WordPair;
  roster: string[];
  roles: Record<string, Role>;
  aliveIds: string[];
  revealCursor: number;
  timer: Timer;
  voteStage: 1 | 2;
  candidates: string[];
  voterCursor: number;
  votes: Record<string, string>;
  voteHistory: VoteRecord[];
  eliminations: Elimination[];
  lastVote: VoteRecord | null;
  guessPlayerId: string | null;
  passTarget: string | null;
  passNext: "REVEAL" | "VOTING" | null;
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
