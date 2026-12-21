import { DIFFICULTY_META } from "./wordBank";
import { normalizeWord } from "./wordEngine";
import type { Difficulty, Player, Role, SecretInfo, Settings, WordPair } from "./types";

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 15;
export const MAX_NAME_LENGTH = 16;
export const SCORE = {
  civilianSurvivor: 100,
  imposterWin: 250,
  correctVote: 50,
} as const;

export const TIMER_PRESETS = [60, 90, 120, 180, 240, 300] as const;

/** Imposters must be strictly fewer than half the players. */
export function maxImposters(playerCount: number): number {
  return Math.max(1, Math.floor((playerCount - 1) / 2));
}

export function timerFor(settings: Pick<Settings, "timerOverride">, difficulty: Difficulty): number {
  return settings.timerOverride ?? DIFFICULTY_META[difficulty].timer;
}

export function isImposterTeam(role: Role): boolean {
  return role === "imposter" || role === "mrwhite";
}

export interface SetupIssues {
  players: string[];
  imposters: string[];
  valid: boolean;
}

export function validateSetup(players: Pick<Player, "name">[], settings: Pick<Settings, "imposterCount">): SetupIssues {
  const issues: SetupIssues = { players: [], imposters: [], valid: true };
  if (players.length < MIN_PLAYERS) issues.players.push(`Add at least ${MIN_PLAYERS} players.`);
  if (players.length > MAX_PLAYERS) issues.players.push(`No more than ${MAX_PLAYERS} players.`);
  if (players.some((p) => p.name.trim().length === 0)) issues.players.push("Every player needs a name.");
  const seen = new Set<string>();
  for (const p of players) {
    const key = normalizeWord(p.name);
    if (!key) continue;
    if (seen.has(key)) {
      issues.players.push(`"${p.name.trim()}" is used more than once.`);
      break;
    }
    seen.add(key);
  }
  const max = maxImposters(players.length);
  if (settings.imposterCount < 1 || settings.imposterCount > max) {
    issues.imposters.push(
      players.length >= MIN_PLAYERS
        ? `With ${players.length} players, use 1 to ${max} imposter${max > 1 ? "s" : ""}.`
        : "Imposters must be fewer than half the players.",
    );
  }
  issues.valid = issues.players.length === 0 && issues.imposters.length === 0;
  return issues;
}

/** Shuffles ids and assigns roles. Mr. White takes one of the imposter slots when enabled. */
export function assignRoles(
  rosterIds: string[],
  imposterCount: number,
  mrWhite: boolean,
  random: () => number = Math.random,
): Record<string, Role> {
  const shuffled = [...rosterIds];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const roles: Record<string, Role> = {};
  shuffled.forEach((id, index) => {
    if (index < imposterCount) {
      roles[id] = mrWhite && index === 0 ? "mrwhite" : "imposter";
    } else {
      roles[id] = "civilian";
    }
  });
  return roles;
}

/** The private information a player is allowed to see. */
export function secretFor(role: Role, pair: WordPair, difficulty: Difficulty): SecretInfo {
  if (role === "civilian") return { role, word: pair.civilian, hint: null };
  if (role === "imposter") {
    return { role, word: pair.imposter, hint: difficulty === 1 ? `Category: ${pair.category}` : null };
  }
  return { role, word: null, hint: difficulty === 1 ? `Category: ${pair.category}` : null };
}

export function isGuessCorrect(guess: string, civilianWord: string): boolean {
  const strip = (s: string) => normalizeWord(s).replace(/^(a|an|the) /, "").replace(/s$/, "");
  const g = strip(guess);
  return g.length > 0 && g === strip(civilianWord);
}

export interface TallyResult {
  tally: Record<string, number>;
  topIds: string[];
  eliminatedId: string | null;
  tie: boolean;
}

/** Counts votes over candidates. A single top suspect is eliminated; otherwise it is a tie. */
export function tallyVotes(votes: Record<string, string>, candidates: string[]): TallyResult {
  const tally: Record<string, number> = {};
  for (const c of candidates) tally[c] = 0;
  for (const target of Object.values(votes)) {
    if (target in tally) tally[target] += 1;
  }
  const max = Math.max(0, ...Object.values(tally));
  const topIds = max > 0 ? candidates.filter((c) => tally[c] === max) : [];
  const tie = topIds.length > 1;
  return {
    tally,
    topIds,
    eliminatedId: topIds.length === 1 ? topIds[0] : null,
    tie,
  };
}

/** Returns the winning team once the table is in a decisive state, otherwise null. */
export function evaluateWinner(aliveIds: string[], roles: Record<string, Role>): "civilians" | "imposters" | null {
  const imposters = aliveIds.filter((id) => isImposterTeam(roles[id])).length;
  const civilians = aliveIds.length - imposters;
  if (imposters === 0) return "civilians";
  if (imposters >= civilians) return "imposters";
  return null;
}

export interface ScoreResult {
  deltas: Record<string, number>;
  correctVoteIds: string[];
  winnerIds: string[];
}

/** Computes all score changes for a finished round. Pure: callers must apply it exactly once. */
export function computeRoundScores(args: {
  roster: string[];
  roles: Record<string, Role>;
  aliveIds: string[];
  eliminations: { playerId: string; role: Role; voterIds: string[] }[];
  winner: "civilians" | "imposters";
}): ScoreResult {
  const deltas: Record<string, number> = {};
  for (const id of args.roster) deltas[id] = 0;
  const correctVoteIds: string[] = [];

  for (const elimination of args.eliminations) {
    if (!isImposterTeam(elimination.role)) continue;
    for (const voterId of elimination.voterIds) {
      deltas[voterId] = (deltas[voterId] ?? 0) + SCORE.correctVote;
      correctVoteIds.push(voterId);
    }
  }

  let winnerIds: string[];
  if (args.winner === "civilians") {
    winnerIds = args.aliveIds.filter((id) => args.roles[id] === "civilian");
    for (const id of winnerIds) deltas[id] += SCORE.civilianSurvivor;
  } else {
    winnerIds = args.roster.filter((id) => isImposterTeam(args.roles[id]));
    for (const id of winnerIds) deltas[id] += SCORE.imposterWin;
  }
  return { deltas, correctVoteIds, winnerIds };
}

export function ordinal(n: number): string {
  const s = ["TH", "ST", "ND", "RD"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
}

export const roleLabel = (role: Role): string =>
  role === "civilian" ? "CIVILIAN" : role === "imposter" ? "IMPOSTER" : "MR. WHITE";
