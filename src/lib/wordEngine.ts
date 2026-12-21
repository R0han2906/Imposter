import { CATEGORIES, WORD_BANK } from "./wordBank";
import type { AIProvider, Difficulty, HistoryEntry, WordBankStats, WordPair } from "./types";

export const MAX_AI_ATTEMPTS = 3;
export const DEFAULT_API_KEY = "";

export const normalizeWord = (word: string): string =>
  word
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Stable identity of a pair regardless of word order or casing. */
export const pairKey = (civilian: string, imposter: string): string =>
  [normalizeWord(civilian), normalizeWord(imposter)].sort().join("|");

export function usedWordSet(history: HistoryEntry[]): Set<string> {
  const set = new Set<string>();
  for (const entry of history) {
    set.add(normalizeWord(entry.civilian));
    set.add(normalizeWord(entry.imposter));
  }
  return set;
}

export function usedPairIds(history: HistoryEntry[]): Set<string> {
  return new Set(history.map((h) => h.pairId));
}

export function usedPairKeys(history: HistoryEntry[]): Set<string> {
  return new Set(history.map((h) => pairKey(h.civilian, h.imposter)));
}

/** A pair is usable only if neither its id, its pair identity, nor either of its words was used before. */
export function isPairUsable(pair: WordPair, history: HistoryEntry[]): boolean {
  const words = usedWordSet(history);
  return (
    !usedPairIds(history).has(pair.id) &&
    !usedPairKeys(history).has(pairKey(pair.civilian, pair.imposter)) &&
    !words.has(normalizeWord(pair.civilian)) &&
    !words.has(normalizeWord(pair.imposter))
  );
}

export function bankStats(history: HistoryEntry[], category: string): WordBankStats {
  const scope = WORD_BANK.filter((p) => category === "ALL" || p.category === category);
  const used = scope.filter((p) => !isPairUsable(p, history)).length;
  return { used, total: scope.length };
}

export function bankExhausted(history: HistoryEntry[], category: string): boolean {
  return WORD_BANK.every((p) => category !== "ALL" && p.category !== category ? true : !isPairUsable(p, history));
}

export type OfflineSelection =
  | { ok: true; pair: WordPair; notice: string | null }
  | { ok: false; reason: string };

const pickRandom = <T,>(items: T[]): T => items[Math.floor(Math.random() * items.length)];

/**
 * Picks an unused pair for the requested category and difficulty.
 * Falls back to adjacent difficulties only for the same category, and says so.
 * Never recycles a used pair.
 */
export function selectOfflinePair(
  category: string,
  difficulty: Difficulty,
  history: HistoryEntry[],
): OfflineSelection {
  const inScope = (p: WordPair) => category === "ALL" || p.category === category;
  const usable = WORD_BANK.filter((p) => inScope(p) && isPairUsable(p, history));
  if (usable.length === 0) {
    return {
      ok: false,
      reason:
        category === "ALL"
          ? "Every offline word pair has been used."
          : `Every offline pair in ${category} has been used.`,
    };
  }
  const exact = usable.filter((p) => p.difficulty === difficulty);
  if (exact.length > 0) return { ok: true, pair: pickRandom(exact), notice: null };
  const nearest = [...usable].sort(
    (a, b) => Math.abs(a.difficulty - difficulty) - Math.abs(b.difficulty - difficulty),
  );
  const fallback = nearest[0];
  return {
    ok: true,
    pair: pickRandom(nearest.filter((p) => p.difficulty === fallback.difficulty)),
    notice: `Level ${difficulty} offline pairs are used up. Drew a Level ${fallback.difficulty} pair instead.`,
  };
}

export interface RawAIPair {
  civilian?: unknown;
  imposter?: unknown;
  hint?: unknown;
}

const clean = (value: unknown, max: number): string | null => {
  if (typeof value !== "string") return null;
  const trimmed = value.replace(/\s+/g, " ").trim();
  if (trimmed.length < 2 || trimmed.length > max) return null;
  return trimmed;
};

/** Validates raw AI JSON. Returns only pairs that are well-formed, distinct, and unused. */
export function validateAIPairs(
  raw: unknown,
  category: string,
  difficulty: Difficulty,
  history: HistoryEntry[],
): { accepted: WordPair[]; rejected: number } {
  const list = Array.isArray(raw) ? raw : [];
  const accepted: WordPair[] = [];
  const batchWords = new Set<string>();
  let rejected = 0;
  const words = usedWordSet(history);
  const keys = usedPairKeys(history);

  for (const item of list as RawAIPair[]) {
    const civilian = clean(item?.civilian, 40);
    const imposter = clean(item?.imposter, 40);
    const hint = clean(item?.hint, 120);
    if (!civilian || !imposter || !hint) {
      rejected++;
      continue;
    }
    const cn = normalizeWord(civilian);
    const inN = normalizeWord(imposter);
    const key = pairKey(civilian, imposter);
    if (cn === inN || words.has(cn) || words.has(inN) || keys.has(key) || batchWords.has(cn) || batchWords.has(inN)) {
      rejected++;
      continue;
    }
    batchWords.add(cn);
    batchWords.add(inN);
    accepted.push({
      id: `ai-${key.replace(/[^a-z0-9]+/g, "-").slice(0, 60)}`,
      civilian,
      imposter,
      hint,
      category,
      difficulty,
      source: "ai",
    });
  }
  return { accepted, rejected };
}

export function recentWords(history: HistoryEntry[], limit = 120): string[] {
  return [...history]
    .sort((a, b) => b.playedAt - a.playedAt)
    .slice(0, limit)
    .flatMap((h) => [h.civilian, h.imposter]);
}

export function resolveCategory(settings: { category: string; customTheme: string }): {
  label: string;
  theme: string | null;
} {
  if (settings.category === "CUSTOM" && settings.customTheme.trim()) {
    const theme = settings.customTheme.trim();
    return { label: theme, theme };
  }
  if (settings.category === "ALL") {
    return { label: "ALL", theme: null };
  }
  return { label: settings.category, theme: null };
}

export interface AIRequest {
  provider: AIProvider;
  apiKey: string;
  model: string;
  category: string;
  theme: string | null;
  difficulty: Difficulty;
  history: HistoryEntry[];
}

/**
 * Asks the server route for candidate pairs and validates them locally.
 * Retries up to MAX_AI_ATTEMPTS times, rejecting any pair already used.
 */
export async function generateAIPair(req: AIRequest): Promise<WordPair> {
  const category =
    req.theme ?? (req.category === "ALL" || req.category === "CUSTOM" ? pickRandom([...CATEGORIES]) : req.category);
  let lastError = "No fresh pair returned.";
  for (let attempt = 1; attempt <= MAX_AI_ATTEMPTS; attempt++) {
    const response = await fetch("/api/words", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        provider: req.provider,
        apiKey: req.apiKey,
        model: req.model,
        category,
        theme: req.theme,
        difficulty: req.difficulty,
        count: 6,
        avoid: recentWords(req.history),
      }),
    });
    const json = (await response.json().catch(() => ({}))) as { pairs?: unknown; error?: string };
    if (!response.ok) {
      lastError = json.error ?? `Provider responded with ${response.status}.`;
      if (response.status === 401 || response.status === 403 || response.status === 400) break;
      continue;
    }
    const { accepted, rejected } = validateAIPairs(json.pairs, category, req.difficulty, req.history);
    if (accepted.length > 0) return accepted[0];
    lastError = `Attempt ${attempt} returned ${rejected} unusable or repeated pairs.`;
  }
  throw new Error(lastError);
}
