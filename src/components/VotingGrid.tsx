"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Lock, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button, Eyebrow, cx } from "./ui";
import { useGameStore } from "@/lib/gameStore";
import { isTypingTarget } from "@/lib/keys";
import { DIFFICULTY_META } from "@/lib/wordBank";

/**
 * Private ballot for one voter. Shows only valid suspects (never the voter),
 * never shows tallies, and never shows who voted for whom.
 */
function VotingGridInner({ voterId, voteStage }: { voterId: string; voteStage?: number }) {
  const round = useGameStore((s) => s.round);
  const castVote = useGameStore((s) => s.castVote);
  const players = useGameStore((s) => s.players);

  const options = useMemo(
    () => (round ? round.candidates.filter((id) => id !== voterId && round.aliveIds.includes(id)) : []),
    [round, voterId],
  );
  const nameOf = (id: string | undefined) => players.find((p) => p.id === id)?.name ?? "";
  const voterName = nameOf(voterId);

  const [selected, setSelected] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const confirmingRef = useRef(false);
  const selectedRef = useRef<string | null>(null);
  const optionsRef = useRef(options);
  
  useEffect(() => {
    confirmingRef.current = confirming;
  }, [confirming]);
  
  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);
  
  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  const pick = useCallback((id: string) => {
    setSelected(id);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target) || confirmingRef.current) return;
      const list = optionsRef.current;
      if (/^[1-9]$/.test(e.key)) {
        const option = list[Number(e.key) - 1];
        if (option) {
          e.preventDefault();
          pick(option);
        }
        return;
      }
      if (list.length === 0) return;
      const current = selectedRef.current ? list.indexOf(selectedRef.current) : -1;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        pick(list[(current + 1 + list.length) % list.length]);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        pick(list[current <= 0 ? list.length - 1 : current - 1]);
      } else if (e.key === "Enter" && selectedRef.current) {
        e.preventDefault();
        setConfirming(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pick]);

  if (!round || !voterId) return null;

  const revote = round.voteStage === 2;
  const level = DIFFICULTY_META[round.difficulty];
  const hidden = round.difficulty === 4;

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-7 px-4 pb-10 pt-6 sm:px-8 sm:pt-10">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Eyebrow className="text-lavender">
            {revote ? "Revote · tied suspects only" : "Secret ballot"} · Round {String(round.number).padStart(2, "0")}
          </Eyebrow>
          {hidden && (
            <span className="border-2 border-signal px-2 py-0.5 font-mono text-[11px] font-bold tracking-[0.08em] text-signal">
              <Lock size={10} className="mr-1 inline" /> Chaos · tallies hidden
            </span>
          )}
        </div>
        <h2 className="display display-xl">
          {voterName},
          <br />
          <span className="text-lime">who is it?</span>
        </h2>
        <p className="max-w-xl text-[15px] leading-relaxed text-paper-dim">
          Vote in private. Nobody sees your choice, and you cannot vote for yourself.
          {level.name === "CHAOS" ? " Results stay hidden until the tally." : ""}
        </p>
      </div>

      <div role="listbox" aria-label="Suspects" className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        {options.map((id, index) => {
          const isSelected = selected === id;
          return (
            <motion.button
              key={id}
              type="button"
              role="option"
              aria-selected={isSelected}
              onClick={() => pick(id)}
              onDoubleClick={() => {
                pick(id);
                setConfirming(true);
              }}
              whileTap={{ scale: 0.97 }}
              className={cx(
                "relative flex min-h-[112px] flex-col justify-between rounded-card border-[3px] p-4 text-left transition-[background-color,border-color,box-shadow,transform] duration-150 sm:min-h-[140px] sm:p-5",
                isSelected
                  ? "-translate-y-1 border-ink bg-lime text-ink shadow-[0_7px_0_0_var(--color-lavender),0_20px_34px_-20px_rgb(0_0_0/0.85)]"
                  : "border-paper/35 bg-slate text-paper hover:-translate-y-1 hover:border-paper hover:shadow-[0_18px_30px_-22px_rgb(0_0_0/0.9)]",
              )}
            >
              <span className="flex items-center justify-between font-mono text-[12px] font-bold">
                <span
                  className={cx(
                    "flex h-7 w-7 items-center justify-center rounded-[9px] border-2 text-[13px]",
                    isSelected ? "border-ink bg-ink text-lime" : "border-paper/50",
                  )}
                >
                  {index + 1}
                </span>
                {isSelected && <Check size={18} strokeWidth={3} />}
              </span>
              <span className="display text-[clamp(22px,5.5vw,42px)]">{nameOf(id)}</span>
            </motion.button>
          );
        })}
      </div>

      <div className="mt-auto flex flex-col gap-4 border-t-2 border-paper/15 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-paper-dim">
          1–9 select · ← → move · Enter confirm · Esc pause
        </p>
        <Button
          variant="lime"
          size="xl"
          disabled={!selected}
          onClick={() => setConfirming(true)}
          className="w-full sm:w-auto sm:min-w-[260px]"
        >
          <Lock size={18} /> Lock in vote
        </Button>
      </div>

      <AnimatePresence>
        {confirming && selected && (
          <VoteConfirmation
            targetName={nameOf(selected)}
            voterName={voterName}
            onCancel={() => setConfirming(false)}
            onConfirm={() => castVote(selected)}
          />
        )}
      </AnimatePresence>
    </section>
  );
}

/** Final gate before a vote is locked. Enter confirms, Escape cancels. */
export function VoteConfirmation({
  targetName,
  voterName,
  onConfirm,
  onCancel,
}: {
  targetName: string;
  voterName: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter") {
        e.preventDefault();
        onConfirm();
      } else if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onCancel();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onConfirm, onCancel]);

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink-deep/85 sm:items-center sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Confirm vote"
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ type: "spring", stiffness: 400, damping: 34 }}
        className="panel-paper w-full max-w-md p-6 sm:p-8"
      >
        <Eyebrow className="text-ink/70">{voterName}, confirm</Eyebrow>
        <p className="mt-3 text-[16px] leading-snug">Your vote is locked once confirmed. Only you saw it.</p>
        <p className="display display-lg mt-4">{targetName}</p>
        <div className="mt-7 grid grid-cols-2 gap-3">
          <Button variant="ghost" className="!text-ink !border-ink hover:!bg-ink hover:!text-paper" onClick={onCancel}>
            <X size={15} /> Cancel
          </Button>
          <Button variant="paper" className="!border-ink" onClick={onConfirm}>
            Confirm <span className="ml-1 opacity-60">↵</span>
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function VotingGrid() {
  const round = useGameStore((s) => s.round);
  const voterId = round ? round.aliveIds[round.voterCursor] : undefined;
  
  if (!voterId) return null;
  
  return <VotingGridInner key={`${voterId}-${round?.voteStage ?? 0}`} voterId={voterId} voteStage={round?.voteStage} />;
}
