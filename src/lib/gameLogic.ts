import { shuffle } from "./random";
import { normalizeWord } from "./wordEngine";
import type { Difficulty, Player, Role, SecretInfo, Settings, WordPair } from "./types";

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 15;
export const MAX_NAME_LENGTH = 16;
export const SCORE = {
  civilianSurvivor: 100,
  imposterWin: 250,
} as const;

/** Imposters must be strictly fewer than half the players. */
export function maxImposters(playerCount: number): number {
  return Math.max(1, Math.floor((playerCount - 1) / 2));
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

/** Shuffles ids with a crypto RNG and assigns roles. Mr. White takes one of the imposter slots when enabled. */
export function assignRoles(rosterIds: string[], imposterCount: number, mrWhite: boolean): Record<string, Role> {
  const shuffled = shuffle(rosterIds);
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

export interface ScoreResult {
  deltas: Record<string, number>;
  winnerIds: string[];
}

/**
 * Scores a finished round. Civilians: +100 each survivor. Imposter win: +250 each
 * imposter-team member. There are no individual votes, so no per-voter bonuses.
 * Pure: callers must apply it exactly once.
 */
export function computeRoundScores(args: {
  roster: string[];
  roles: Record<string, Role>;
  aliveIds: string[];
  winner: "civilians" | "imposters";
}): ScoreResult {
  const deltas: Record<string, number> = {};
  for (const id of args.roster) deltas[id] = 0;

  let winnerIds: string[];
  if (args.winner === "civilians") {
    winnerIds = args.aliveIds.filter((id) => args.roles[id] === "civilian");
    for (const id of winnerIds) deltas[id] += SCORE.civilianSurvivor;
  } else {
    winnerIds = args.roster.filter((id) => isImposterTeam(args.roles[id]));
    for (const id of winnerIds) deltas[id] += SCORE.imposterWin;
  }
  return { deltas, winnerIds };
}

export const roleLabel = (role: Role): string =>
  role === "civilian" ? "CIVILIAN" : role === "imposter" ? "IMPOSTER" : "MR. WHITE";
