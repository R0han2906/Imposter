"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  MAX_NAME_LENGTH,
  MAX_PLAYERS,
  assignRoles,
  computeRoundScores,
  evaluateWinner,
  isGuessCorrect,
  isImposterTeam,
  tallyVotes,
  timerFor,
  validateSetup,
} from "./gameLogic";
import { DIFFICULTY_META } from "./wordBank";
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
  VoteRecord,
  WordPair,
} from "./types";

export const STORE_KEY = "imposter-game-v1";

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const DEFAULT_SETTINGS: Settings = {
  imposterCount: 1,
  difficulty: 1,
  category: "ALL",
  customTheme: "",
  timerOverride: null,
  mrWhite: false,
  mrWhiteGuess: true,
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
  timerStart: () => void;
  timerPause: () => void;
  timerReset: () => void;
  timerExpire: () => void;
  callVote: () => void;
  castVote: (targetId: string) => void;
  startRevote: () => void;
  continueFromVoteResults: () => void;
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

const blankStats = () => ({ score: 0, roundsPlayed: 0, wins: 0, correctVotes: 0 });

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => {
      /** Moves into the round's discussion phase with a fresh timer. */
      const enterDiscussion = (notice: string | null) => {
        const r = get().round;
        if (!r) return;
        const total = timerFor(get().settings, r.difficulty);
        set({
          phase: "DISCUSSION",
          round: {
            ...r,
            notice,
            timer: { total, remaining: total, running: false, endsAt: null },
            lastVote: r.lastVote,
          },
        });
      };

      const finishRound = (winner: "civilians" | "imposters", reason: string, byGuess: boolean, guess: string | null) => {
        const r = get().round;
        if (!r || r.scoresAwarded) return; // guard against double awards
        const scores = computeRoundScores({
          roster: r.roster,
          roles: r.roles,
          aliveIds: r.aliveIds,
          eliminations: r.eliminations,
          winner,
        });
        const players = get().players.map((p) => {
          if (!r.roster.includes(p.id)) return p;
          return {
            ...p,
            score: p.score + (scores.deltas[p.id] ?? 0),
            roundsPlayed: p.roundsPlayed + 1,
            wins: p.wins + (scores.winnerIds.includes(p.id) ? 1 : 0),
            correctVotes: p.correctVotes + scores.correctVoteIds.filter((id) => id === p.id).length,
          };
        });
        const outcome: RoundOutcome = {
          winner,
          reason,
          byGuess,
          guess,
          scoreDeltas: scores.deltas,
          correctVoteIds: scores.correctVoteIds,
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
          round: { ...r, outcome, scoresAwarded: true, timer: { ...r.timer, running: false, endsAt: null } },
        });
      };

      /** After an elimination: check for a winner, otherwise keep discussing. */
      const resolveAfterElimination = () => {
        const r = get().round;
        if (!r) return;
        const winner = evaluateWinner(r.aliveIds, r.roles);
        if (winner) {
          const reason =
            winner === "civilians"
              ? "Every imposter has been voted out."
              : "The imposters now match or outnumber the civilians.";
          finishRound(winner, reason, false, null);
          return;
        }
        const imposters = r.aliveIds.filter((id) => isImposterTeam(r.roles[id])).length;
        const civilians = r.aliveIds.length - imposters;
        enterDiscussion(`${imposters} imposter${imposters === 1 ? "" : "s"} and ${civilians} civilian${civilians === 1 ? "" : "s"} still in play.`);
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
          const total = timerFor(settings, difficulty);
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
            timer: { total, remaining: total, running: false, endsAt: null },
            voteStage: 1,
            candidates: [],
            voterCursor: 0,
            votes: {},
            voteHistory: [],
            eliminations: [],
            lastVote: null,
            guessPlayerId: null,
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
          const next = r.passNext === "VOTING" ? "VOTING" : "REVEAL";
          set({ phase: next, round: { ...r, passNext: null } });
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

        timerStart: () => {
          const r = get().round;
          if (!r || get().phase !== "DISCUSSION" || r.timer.running || r.timer.remaining <= 0) return;
          set({
            round: { ...r, timer: { ...r.timer, running: true, endsAt: Date.now() + r.timer.remaining * 1000 } },
          });
        },
        timerPause: () => {
          const r = get().round;
          if (!r || !r.timer.running) return;
          const remaining = Math.max(0, ((r.timer.endsAt ?? Date.now()) - Date.now()) / 1000);
          set({ round: { ...r, timer: { ...r.timer, running: false, endsAt: null, remaining } } });
        },
        timerReset: () => {
          const r = get().round;
          if (!r || get().phase !== "DISCUSSION") return;
          set({ round: { ...r, timer: { ...r.timer, running: false, endsAt: null, remaining: r.timer.total } } });
        },
        timerExpire: () => {
          const r = get().round;
          if (!r || get().phase !== "DISCUSSION" || !r.timer.running) return;
          if ((r.timer.endsAt ?? 0) > Date.now()) return;
          set({ round: { ...r, timer: { ...r.timer, running: false, endsAt: null, remaining: 0 } } });
          get().callVote();
        },

        callVote: () => {
          const r = get().round;
          if (!r || get().phase !== "DISCUSSION") return;
          set({
            phase: "PASS_DEVICE",
            round: {
              ...r,
              timer: { ...r.timer, running: false, endsAt: null },
              voteStage: 1,
              candidates: [...r.aliveIds],
              voterCursor: 0,
              votes: {},
              lastVote: null,
              passTarget: r.aliveIds[0],
              passNext: "VOTING",
            },
          });
        },

        castVote: (targetId) => {
          const r = get().round;
          if (!r || get().phase !== "VOTING") return;
          const voterId = r.aliveIds[r.voterCursor];
          if (!voterId || voterId in r.votes) return; // one vote per active player
          if (targetId === voterId) return; // no self-votes
          if (!r.candidates.includes(targetId) || !r.aliveIds.includes(targetId)) return;

          const votes = { ...r.votes, [voterId]: targetId };
          const cursor = r.voterCursor + 1;
          if (cursor < r.aliveIds.length) {
            set({
              phase: "PASS_DEVICE",
              round: { ...r, votes, voterCursor: cursor, passTarget: r.aliveIds[cursor], passNext: "VOTING" },
            });
            return;
          }
          const tally = tallyVotes(votes, r.candidates);
          const record: VoteRecord = {
            stage: r.voteStage,
            votes,
            tally: tally.tally,
            eliminatedId: tally.eliminatedId,
            tie: tally.tie,
            candidates: r.candidates,
          };
          set({
            phase: "VOTE_RESULTS",
            round: {
              ...r,
              votes,
              voterCursor: r.aliveIds.length,
              voteHistory: [...r.voteHistory, record],
              lastVote: record,
              passTarget: null,
              passNext: null,
            },
          });
        },

        startRevote: () => {
          const r = get().round;
          const last = r?.lastVote;
          if (!r || !last || get().phase !== "VOTE_RESULTS" || !last.tie || r.voteStage !== 1) return;
          const max = Math.max(...Object.values(last.tally));
          const tied = last.candidates.filter((c) => last.tally[c] === max);
          set({
            phase: "PASS_DEVICE",
            round: {
              ...r,
              voteStage: 2,
              candidates: tied,
              voterCursor: 0,
              votes: {},
              passTarget: r.aliveIds[0],
              passNext: "VOTING",
            },
          });
        },

        continueFromVoteResults: () => {
          const r = get().round;
          if (!r || get().phase !== "VOTE_RESULTS" || !r.lastVote) return;
          const last = r.lastVote;
          if (last.tie && r.voteStage === 1) {
            get().startRevote();
            return;
          }
          if (!last.eliminatedId) {
            // A second tie: nobody is eliminated and the discussion resumes.
            enterDiscussion("The vote tied twice. Nobody was eliminated.");
            return;
          }
          const eliminatedId = last.eliminatedId;
          const role = r.roles[eliminatedId];
          const voterIds = Object.entries(last.votes)
            .filter(([, target]) => target === eliminatedId)
            .map(([voter]) => voter);
          const updated: RoundState = {
            ...r,
            eliminations: [...r.eliminations, { playerId: eliminatedId, role, voterIds }],
            aliveIds: r.aliveIds.filter((id) => id !== eliminatedId),
          };
          set({ round: updated });
          const canGuess = role === "imposter" || (role === "mrwhite" && get().settings.mrWhiteGuess);
          if (canGuess) {
            set({ phase: "WORD_GUESS", round: { ...updated, guessPlayerId: eliminatedId } });
            return;
          }
          resolveAfterElimination();
        },

        submitGuess: (text) => {
          const r = get().round;
          if (!r || get().phase !== "WORD_GUESS" || !r.guessPlayerId) return;
          const guess = text.trim().slice(0, 40);
          if (guess && isGuessCorrect(guess, r.pair.civilian)) {
            finishRound("imposters", "An eliminated imposter named the civilian word.", true, guess);
            return;
          }
          set({ round: { ...r, guessPlayerId: null } });
          resolveAfterElimination();
        },
      };
    },
    {
      name: STORE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        phase: state.phase,
        players: state.players,
        settings: state.settings,
        history: state.history,
        session: state.session,
        round: state.round,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        // Refresh safety: never resume a running timer, never show a secret card straight away.
        useGameStore.setState((current) => {
          let phase = current.phase;
          let round = current.round;
          const menuPhase = phase === "HOME" || phase === "SETUP" || phase === "LEADERBOARD";
          if (!round && !menuPhase) phase = "HOME";
          if (round) {
            if (round.timer.running) {
              const remaining = Math.max(0, ((round.timer.endsAt ?? Date.now()) - Date.now()) / 1000);
              round = { ...round, timer: { ...round.timer, running: false, endsAt: null, remaining } };
            }
            if (phase === "REVEAL") {
              phase = "PASS_DEVICE";
              round = { ...round, passTarget: round.roster[round.revealCursor], passNext: "REVEAL" };
            }
          }
          return { phase, round };
        });
      },
    },
  ),
);

export const difficultyMeta = (d: Difficulty) => DIFFICULTY_META[d];
export { isImposterTeam };
