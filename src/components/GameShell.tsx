"use client";

import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { ArrowRight, Play, RotateCcw, Settings } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, Eyebrow, Modal } from "./ui";
import { GameHeader } from "./GameHeader";
import { Landing } from "./Landing";
import { PlayerSetup } from "./PlayerSetup";
import { PassDeviceScreen } from "./PassDeviceScreen";
import { SecretRevealCard } from "./SecretRevealCard";
import { DiscussionTimer } from "./DiscussionTimer";
import { VotingGrid } from "./VotingGrid";
import { ResultsPanel } from "./ResultsPanel";
import { WordGuess } from "./WordGuess";
import { Victory } from "./Victory";
import { Leaderboard } from "./Leaderboard";
import { SettingsModal } from "./SettingsModal";
import { WordEngineModal } from "./WordEngineModal";
import { useGameStore } from "@/lib/gameStore";
import { secretFor } from "@/lib/gameLogic";

const MENU_PHASES = ["HOME", "SETUP", "LEADERBOARD"] as const;

/** Routes every phase to its screen and owns global shortcuts (Escape pause). */
export function GameShell() {
  const [ready, setReady] = useState(true);

  const phase = useGameStore((s) => s.phase);
  const round = useGameStore((s) => s.round);
  const players = useGameStore((s) => s.players);
  const pauseOpen = useGameStore((s) => s.pauseOpen);
  const setUi = useGameStore((s) => s.setUi);
  const goHome = useGameStore((s) => s.goHome);
  const quitRound = useGameStore((s) => s.quitRound);
  const timerPause = useGameStore((s) => s.timerPause);
  const beginPass = useGameStore((s) => s.beginPass);
  const finishReveal = useGameStore((s) => s.finishReveal);

  const inMenu = (MENU_PHASES as readonly string[]).includes(phase);
  const inRound = !!round && !inMenu;

  // Escape pauses the game. Open dialogs handle their own Escape first.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (document.querySelector('[role="dialog"]')) return;
      const state = useGameStore.getState();
      if ((MENU_PHASES as readonly string[]).includes(state.phase) || !state.round) return;
      e.preventDefault();
      setUi({ pauseOpen: !state.pauseOpen });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setUi]);

  // Pausing during discussion stops the clock.
  useEffect(() => {
    if (pauseOpen && phase === "DISCUSSION") timerPause();
  }, [pauseOpen, phase, timerPause]);

  // Warn before closing/refreshing during active gameplay
  useEffect(() => {
    const shouldWarn = inRound && phase !== "ROUND_RESULTS";
    if (!shouldWarn) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = ""; // Required for Chrome
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [inRound, phase]);

  if (!ready) {
    return (
      <div
        role="status"
        aria-label="Loading IMPOSTER"
        className="flex min-h-dvh items-center justify-center bg-ink"
      >
        <span className="display text-[clamp(28px,9vw,56px)] text-paper/60">Imposter</span>
      </div>
    );
  }

  const screenKey = (() => {
    if (!round) return phase;
    switch (phase) {
      case "PASS_DEVICE":
        return `pass-${round.passNext ?? "x"}-${round.passTarget ?? ""}-${round.revealCursor}-${round.voterCursor}-${round.voteStage}`;
      case "REVEAL":
        return `reveal-${round.revealCursor}`;
      case "VOTING":
        return `vote-${round.voterCursor}-${round.voteStage}`;
      default:
        return phase;
    }
  })();

  const name = (id: string | null | undefined) => players.find((p) => p.id === id)?.name ?? "";

  const renderScreen = () => {
    if (phase === "HOME") return <Landing />;
    if (phase === "SETUP") return <PlayerSetup />;
    if (phase === "LEADERBOARD") return <Leaderboard />;
    if (!round) return <Landing />;
    switch (phase) {
      case "PASS_DEVICE": {
        const isVote = round.passNext === "VOTING";
        const holder = name(round.passTarget);
        const eyebrow = isVote
          ? `Vote · ${Math.min(round.voterCursor + 1, round.aliveIds.length)} of ${round.aliveIds.length} · Round ${String(round.number).padStart(2, "0")}`
          : `Round ${String(round.number).padStart(2, "0")} · Secret card ${round.revealCursor + 1} of ${round.roster.length}`;
        return (
          <PassDeviceScreen
            name={holder}
            eyebrow={eyebrow}
            kind={isVote ? "vote" : "reveal"}
            onContinue={beginPass}
          />
        );
      }
      case "REVEAL": {
        const id = round.roster[round.revealCursor];
        const secret = secretFor(round.roles[id], round.pair, round.difficulty);
        return (
          <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center gap-8 px-5 py-8 sm:py-12">
            <SecretRevealCard
              playerName={name(id)}
              secret={secret}
              index={round.revealCursor}
              total={round.roster.length}
              level={round.difficulty}
              isLast={round.revealCursor === round.roster.length - 1}
              onDone={finishReveal}
            />
          </section>
        );
      }
      case "DISCUSSION":
        return <DiscussionTimer />;
      case "VOTING":
        return <VotingGrid />;
      case "VOTE_RESULTS":
        return <ResultsPanel />;
      case "WORD_GUESS":
        return <WordGuess />;
      case "ROUND_RESULTS":
        return <Victory />;
      default:
        return <Landing />;
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-dvh flex-col bg-ink">
        {phase !== "HOME" && (
          <GameHeader
            brandAction={inRound ? undefined : goHome}
            roundNumber={inRound ? round?.number : undefined}
            difficulty={inRound ? round?.difficulty : undefined}
            alive={inRound ? round?.aliveIds.length : undefined}
            total={inRound ? round?.roster.length : undefined}
            onPause={inRound ? () => setUi({ pauseOpen: true }) : undefined}
            onSettings={() => setUi({ settingsOpen: true })}
          />
        )}

        <main className="flex min-h-0 flex-1 flex-col">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={screenKey}
              className="flex flex-1 flex-col"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              {renderScreen()}
            </motion.div>
          </AnimatePresence>
        </main>

        <SettingsModal />
        <WordEngineModal />
        <Modal
          open={pauseOpen && inRound}
          onClose={() => setUi({ pauseOpen: false })}
          eyebrow="Table paused"
          title="Paused"
        >
          <div className="flex flex-col gap-4">
            <p className="text-[15px] leading-relaxed text-paper-dim">
              {phase === "DISCUSSION"
                ? "The clock is stopped. Resume when the table is ready."
                : "Nothing is lost. Secret cards and ballots stay where they are."}
            </p>
            <Button variant="lime" size="xl" block onClick={() => setUi({ pauseOpen: false })}>
              <Play size={18} fill="currentColor" /> Resume
            </Button>
            <Button variant="paper" size="lg" block onClick={() => setUi({ settingsOpen: true, pauseOpen: false })}>
              <Settings size={16} /> Settings
            </Button>
            <div className="mt-2 flex flex-col gap-2 border-t-2 border-paper/15 pt-4">
              <Eyebrow className="text-signal">Abandon this round</Eyebrow>
              <p className="text-[13px] text-paper-dim">
                The round is discarded. Its word pair stays used, and scores are unchanged.
              </p>
              <Button
                variant="signal"
                size="md"
                block
                onClick={() => {
                  quitRound();
                  setUi({ pauseOpen: false });
                }}
              >
                <RotateCcw size={15} /> Quit to home <ArrowRight size={14} />
              </Button>
            </div>
          </div>
        </Modal>
      </div>
    </MotionConfig>
  );
}
