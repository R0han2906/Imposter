"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  MAX_NAME_LENGTH,
  MAX_PLAYERS,
  assignRoles,
  computeRoundScores,
  isGuessCorrect,
  isImposterTeam,
  validateSetup,
} from "./gameLogic";
import { randomIndex } from "./random";
import { DEFAULT_API_KEY, generateAIPair, normalizeWord, resolveCategory, selectOfflinePair } from "./wordEngine";
import type {
  Difficulty,
  HistoryEntry,
  Phase,
  Player,
  RoundOutcome,
  RoundState,
  SessionState,
  Settings,
  WordPair,
} from "./types";

export const STORE_KEY = "imposter-game-v1";

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const DEFAULT_SETTINGS: Settings = {
  imposterCount: 1,
  difficulty: 1,
  category: "ALL",
  customTheme: "",
  mrWhite: false,
  soundOn: true,
  provider: "offline",
  apiKey: DEFAULT_API_KEY,
  aiModel: "",
};

const EMPTY_SESSION: SessionState = { completedRounds: 0, roundCounter: 0 };

export interface GameStore {
  phase: Phase;
  players: Player[];
  settings: Settings;
  history: HistoryEntry[];
  session: SessionState;
  round: RoundState | null;

  // transient UI state (not persisted)
  busy: boolean;
  wordError: string | null;
  settingsOpen: boolean;
  wordEngineOpen: boolean;
  pauseOpen: boolean;

  // navigation
  goHome: () => void;
  goSetup: () => void;
  goLeaderboard: () => void;
  quitRound: () => void;
  setUi: (patch: Partial<Pick<GameStore, "settingsOpen" | "wordEngineOpen" | "pauseOpen">>) => void;

  // setup
  addPlayer: (name: string) => string | null;
  renamePlayer: (id: string, name: string) => string | null;
  removePlayer: (id: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  resetUsedWords: () => void;
  newGame: () => void;
  keepPlayersAndScores: () => void;

  // round lifecycle
  startRound: () => Promise<boolean>;
  beginPass: () => void;
  finishReveal: () => void;
  acknowledgeStarter: () => void;
  callVote: () => void;
  cancelVote: () => void;
  groupVote: (targetId: string) => void;
  continueFromVerdict: () => void;
  submitGuess: (text: string) => void;
}

function nameError(players: Player[], name: string, exceptId?: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return "Names cannot be empty.";
  if (trimmed.length > MAX_NAME_LENGTH) return `Keep names under ${MAX_NAME_LENGTH} characters.`;
  const key = normalizeWord(trimmed);
  if (players.some((p) => p.id !== exceptId && normalizeWord(p.name) === key)) return "That name is already taken.";
  return null;
}

const blankStats = () => ({ score: 0, roundsPlayed: 0, wins: 0 });

/** Drops fields from pre-group-vote save files so old rounds never resume mid-flow. */
function migratePersisted(raw: unknown): Partial<GameStore> {
  const s = (raw ?? {}) as Record<string, unknown>;
  const known = DEFAULT_SETTINGS;
  const rawSettings = (s.settings ?? {}) as Record<string, unknown>;
  const settings: Settings = {
    imposterCount: typeof rawSettings.imposterCount === "number" ? rawSettings.imposterCount : known.imposterCount,
    difficulty: [1, 2, 3, 4].includes(rawSettings.difficulty as number)
      ? (rawSettings.difficulty as Difficulty)
      : known.difficulty,
    category: typeof rawSettings.category === "string" ? rawSettings.category : known.category,
    customTheme: typeof rawSettings.customTheme === "string" ? rawSettings.customTheme : known.customTheme,
    mrWhite: rawSettings.mrWhite === true,
    soundOn: rawSettings.soundOn !== false,
    provider: ["offline", "gemini", "openai"].includes(rawSettings.provider as string)
      ? (rawSettings.provider as Settings["provider"])
      : known.provider,
    apiKey: typeof rawSettings.apiKey === "string" ? rawSettings.apiKey : known.apiKey,
    aiModel: typeof rawSettings.aiModel === "string" ? rawSettings.aiModel : known.aiModel,
  };
  const players = Array.isArray(s.players)
    ? (s.players as Partial<Player>[]).map((p) => ({
        id: typeof p.id === "string" ? p.id : uid(),
        name: typeof p.name === "string" ? p.name : "Player",
        score: typeof p.score === "number" ? p.score : 0,
        roundsPlayed: typeof p.roundsPlayed === "number" ? p.roundsPlayed : 0,
        wins: typeof p.wins === "number" ? p.wins : 0,
      }))
    : [];
  let phase = (s.phase as Phase) ?? "HOME";
  let round = (s.round as (RoundState & { timer?: unknown }) | null) ?? null;
  if (round && (round.starterId === undefined || round.timer !== undefined)) {
    // Round was saved by the old voting/timer build; discard it cleanly.
    round = null;
    if (phase !== "HOME" && phase !== "SETUP" && phase !== "LEADERBOARD") phase = "HOME";
  }
  return {
    phase,
    players,
    settings,
    history: Array.isArray(s.history) ? (s.history as HistoryEntry[]) : [],
    session: (s.session as SessionState) ?? EMPTY_SESSION,
    round,
  };
}

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => {
      /** Moves into the discussion phase. The starter card shows only on first entry. */
      const enterDiscussion = (notice: string | null) => {
        const r = get().round;
        if (!r) return;
        set({ phase: "DISCUSSION", round: { ...r, notice } });
      };

      const finishRound = (winner: "civilians" | "imposters", reason: string, byGuess: boolean, guess: string | null) => {
        const r = get().round;
        if (!r || r.scoresAwarded) return; // guard against double awards
        const scores = computeRoundScores({
          roster: r.roster,
          roles: r.roles,
          aliveIds: r.aliveIds,
          winner,
        });
        const players = get().players.map((p) => {
          if (!r.roster.includes(p.id)) return p;
          return {
            ...p,
            score: p.score + (scores.deltas[p.id] ?? 0),
            roundsPlayed: p.roundsPlayed + 1,
            wins: p.wins + (scores.winnerIds.includes(p.id) ? 1 : 0),
          };
        });
        const outcome: RoundOutcome = {
          winner,
          reason,
          byGuess,
          guess,
          scoreDeltas: scores.deltas,
        };
        const session = { ...get().session, completedRounds: get().session.completedRounds + 1 };
        let settings = get().settings;
        // Difficulty climbs automatically after every two completed rounds.
        if (session.completedRounds % 2 === 0 && settings.difficulty < 4) {
          settings = { ...settings, difficulty: (settings.difficulty + 1) as Difficulty };
        }
        set({
          players,
          session,
          settings,
          phase: "ROUND_RESULTS",
          round: { ...r, outcome, scoresAwarded: true },
        });
      };

      /**
       * After an elimination: the game only ends when every imposter is found
       * (they then share one guess), or when imposters reach parity with civilians.
       */
      const resolveAfterElimination = () => {
        const r = get().round;
        if (!r) return;
        const impAlive = r.aliveIds.filter((id) => isImposterTeam(r.roles[id])).length;
        const civAlive = r.aliveIds.length - impAlive;
        if (impAlive === 0) {
          const guesserIds = r.roster.filter((id) => isImposterTeam(r.roles[id]));
          set({ phase: "WORD_GUESS", round: { ...r, guesserIds } });
          return;
        }
        if (impAlive >= civAlive) {
          finishRound("imposters", "The imposters now match or outnumber the civilians.", false, null);
          return;
        }
        enterDiscussion(
          `${impAlive} imposter${impAlive === 1 ? "" : "s"} and ${civAlive} civilian${civAlive === 1 ? "" : "s"} still in play.`,
        );
      };

      return {
        phase: "HOME",
        players: [],
        settings: DEFAULT_SETTINGS,
        history: [],
        session: EMPTY_SESSION,
        round: null,
        busy: false,
        wordError: null,
        settingsOpen: false,
        wordEngineOpen: false,
        pauseOpen: false,

        goHome: () => set({ phase: "HOME", pauseOpen: false }),
        goSetup: () => set({ phase: "SETUP", round: null, pauseOpen: false }),
        goLeaderboard: () => {
          if (get().phase !== "ROUND_RESULTS") return;
          set({ phase: "LEADERBOARD" });
        },
        quitRound: () => set({ round: null, phase: "HOME", pauseOpen: false }),
        setUi: (patch) => set(patch),

        addPlayer: (name) => {
          const { players } = get();
          if (players.length >= MAX_PLAYERS) return `The table is full at ${MAX_PLAYERS} players.`;
          const error = nameError(players, name);
          if (error) return error;
          set({ players: [...players, { id: uid(), name: name.trim(), ...blankStats() }] });
          return null;
        },
        renamePlayer: (id, name) => {
          const error = nameError(get().players, name, id);
          if (error) return error;
          set({ players: get().players.map((p) => (p.id === id ? { ...p, name: name.trim() } : p)) });
          return null;
        },
        removePlayer: (id) => set({ players: get().players.filter((p) => p.id !== id) }),

        updateSettings: (patch) => {
          const next = { ...get().settings, ...patch };
          if (patch.provider && patch.provider !== get().settings.provider) next.aiModel = "";
          set({ settings: next });
        },
        resetUsedWords: () => set({ history: [], wordError: null }),
        newGame: () =>
          set({
            players: get().players.map((p) => ({ ...p, ...blankStats() })),
            session: EMPTY_SESSION,
            round: null,
            phase: "SETUP",
            wordError: null,
          }),
        keepPlayersAndScores: () => set({ round: null, phase: "SETUP", wordError: null }),

        startRound: async () => {
          const { players, settings } = get();
          const issues = validateSetup(players, settings);
          if (!issues.valid) {
            set({ wordError: [...issues.players, ...issues.imposters].join(" ") });
            return false;
          }
          set({ busy: true, wordError: null });

          const difficulty = settings.difficulty;
          let pair: WordPair | null = null;
          let notice: string | null = null;
          let aiError: string | null = null;

          if (settings.provider !== "offline") {
            try {
              pair = await generateAIPair({
                provider: settings.provider,
                apiKey: settings.apiKey.trim(),
                model: settings.aiModel,
                category: settings.category,
                theme: resolveCategory(settings).theme,
                difficulty,
                history: get().history,
              });
            } catch (error) {
              aiError = error instanceof Error ? error.message : "AI generation failed.";
            }
          }

          if (!pair) {
            const offlineCategory = settings.category === "CUSTOM" ? "ALL" : settings.category;
            if (settings.category === "CUSTOM") {
              notice = "Custom themes need an AI provider. Drew from the offline bank.";
            }
            const selection = selectOfflinePair(offlineCategory, difficulty, get().history);
            if (!selection.ok) {
              const aiHint = aiError ? ` AI: ${aiError}` : "";
              set({
                busy: false,
                wordError: `${selection.reason}${aiHint} ${
                  settings.provider === "offline"
                    ? "Reset used words to replay, or configure an AI provider in Word Engine."
                    : "Reset used words to replay."
                }`,
              });
              return false;
            }
            pair = selection.pair;
            if (aiError) notice = `AI unavailable (${aiError}). Drew from the offline bank.`;
            else if (selection.notice) notice = selection.notice;
          }

          const state = get();
          const roster = state.players.map((p) => p.id);
          const roles = assignRoles(roster, settings.imposterCount, settings.mrWhite);
          // A civilian always speaks first. The pick is uniformly random (crypto RNG)
          // over civilians only, so an imposter can never be chosen.
          const civilians = roster.filter((id) => roles[id] === "civilian");
          const starterId = civilians[randomIndex(civilians.length)];
          const entry: HistoryEntry = {
            pairId: pair.id,
            civilian: pair.civilian,
            imposter: pair.imposter,
            category: pair.category,
            difficulty,
            playedAt: Date.now(),
          };
          const number = state.session.roundCounter + 1;
          const round: RoundState = {
            number,
            difficulty,
            pair,
            roster,
            roles,
            aliveIds: [...roster],
            revealCursor: 0,
            starterId,
            starterAcknowledged: false,
            eliminations: [],
            guesserIds: [],
            passTarget: roster[0],
            passNext: "REVEAL",
            outcome: null,
            scoresAwarded: false,
            notice,
          };
          // Save history immediately after selection so the pair can never be reused.
          set({
            busy: false,
            round,
            history: [...state.history, entry],
            session: { ...state.session, roundCounter: number },
            phase: "PASS_DEVICE",
            settingsOpen: false,
            wordEngineOpen: false,
          });
          return true;
        },

        beginPass: () => {
          const r = get().round;
          if (!r || get().phase !== "PASS_DEVICE") return;
          set({ phase: "REVEAL", round: { ...r, passNext: null } });
        },

        finishReveal: () => {
          const r = get().round;
          if (!r || get().phase !== "REVEAL") return;
          const cursor = r.revealCursor + 1;
          if (cursor < r.roster.length) {
            set({
              phase: "PASS_DEVICE",
              round: { ...r, revealCursor: cursor, passTarget: r.roster[cursor], passNext: "REVEAL" },
            });
            return;
          }
          enterDiscussion(null);
        },

        acknowledgeStarter: () => {
          const r = get().round;
          if (!r || get().phase !== "DISCUSSION" || r.starterAcknowledged) return;
          set({ round: { ...r, starterAcknowledged: true } });
        },

        callVote: () => {
          const r = get().round;
          if (!r || get().phase !== "DISCUSSION") return;
          set({ phase: "VOTING" });
        },

        cancelVote: () => {
          const r = get().round;
          if (!r || get().phase !== "VOTING") return;
          enterDiscussion(null);
        },

        groupVote: (targetId) => {
          const r = get().round;
          if (!r || get().phase !== "VOTING") return;
          if (!r.aliveIds.includes(targetId)) return;
          const role = r.roles[targetId];
          const updated: RoundState = {
            ...r,
            eliminations: [...r.eliminations, { playerId: targetId, role }],
            aliveIds: r.aliveIds.filter((id) => id !== targetId),
          };
          set({ phase: "VOTE_RESULTS", round: updated });
        },

        continueFromVerdict: () => {
          const r = get().round;
          if (!r || get().phase !== "VOTE_RESULTS") return;
          resolveAfterElimination();
        },

        submitGuess: (text) => {
          const r = get().round;
          if (!r || get().phase !== "WORD_GUESS") return;
          const guess = text.trim().slice(0, 40);
          if (guess && isGuessCorrect(guess, r.pair.civilian)) {
            finishRound("imposters", "The imposters were cornered — and still named the civilian word.", true, guess);
            return;
          }
          finishRound(
            "civilians",
            guess
              ? "Every imposter was voted out, and the final guess missed."
              : "Every imposter was voted out, and they conceded the round.",
            false,
            guess || null,
          );
        },
      };
    },
    {
      name: STORE_KEY,
      version: 2,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        phase: state.phase,
        players: state.players,
        settings: state.settings,
        history: state.history,
        session: state.session,
        round: state.round,
      }),
      migrate: (persisted) => migratePersisted(persisted),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        // Refresh safety: never resume straight onto a secret card.
        useGameStore.setState((current) => {
          let phase = current.phase;
          let round = current.round;
          const menuPhase = phase === "HOME" || phase === "SETUP" || phase === "LEADERBOARD";
          if (!round && !menuPhase) phase = "HOME";
          if (round && phase === "REVEAL") {
            phase = "PASS_DEVICE";
            round = { ...round, passTarget: round.roster[round.revealCursor], passNext: "REVEAL" };
          }
          return { phase, round };
        });
      },
    },
  ),
);

export { isImposterTeam };
