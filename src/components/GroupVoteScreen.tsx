"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Check, Gavel, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button, Eyebrow, cx } from "./ui";
import { useGameStore } from "@/lib/gameStore";
import { isTypingTarget } from "@/lib/keys";
import { DIFFICULTY_META } from "@/lib/wordBank";

/**
 * Group vote: the whole table discusses and picks one suspect together.
 * There are no individual ballots, tallies, or tie-breakers — one shared choice.
 */
export function GroupVoteScreen() {
  const round = useGameStore((s) => s.round);
  const players = useGameStore((s) => s.players);
  const groupVote = useGameStore((s) => s.groupVote);
  const cancelVote = useGameStore((s) => s.cancelVote);

  const aliveIds = round?.aliveIds ?? [];
  const nameOf = (id: string) => players.find((p) => p.id === id)?.name ?? "";

  const [selected, setSelected] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const confirmingRef = useRef(false);
  confirmingRef.current = confirming;
  const selectedRef = useRef<string | null>(null);
  selectedRef.current = selected;
  const optionsRef = useRef(aliveIds);
  optionsRef.current = aliveIds;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target) || confirmingRef.current) return;
      const list = optionsRef.current;
      if (/^[1-9]$/.test(e.key)) {
        const option = list[Number(e.key) - 1];
        if (option) {
          e.preventDefault();
          setSelected(option);
        }
        return;
      }
      if (list.length === 0) return;
      const current = selectedRef.current ? list.indexOf(selectedRef.current) : -1;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        setSelected(list[(current + 1 + list.length) % list.length]);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        setSelected(list[current <= 0 ? list.length - 1 : current - 1]);
      } else if (e.key === "Enter" && selectedRef.current) {
        e.preventDefault();
        setConfirming(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!round) return null;
  const meta = DIFFICULTY_META[round.difficulty];

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-7 px-4 pb-10 pt-6 sm:px-8 sm:pt-10">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Eyebrow className="text-lavender">Group vote · Round {String(round.number).padStart(2, "0")}</Eyebrow>
          <span className="rounded-[8px] border-2 border-lime px-2 py-0.5 font-mono text-[11px] font-bold tracking-[0.08em] text-lime">
            {meta.name}
          </span>
        </div>
        <h2 className="display display-xl">Point together.</h2>
        <p className="max-w-xl text-[15px] leading-relaxed text-paper-dim">
          Talk it out, then agree on one suspect. One shared choice — no secret ballots, no ties. Not sure yet? Go back
          and keep discussing.
        </p>
      </div>

      <div role="listbox" aria-label="Suspects" className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        {aliveIds.map((id, index) => {
          const isSelected = selected === id;
          return (
            <motion.button
              key={id}
              type="button"
              role="option"
              aria-selected={isSelected}
              onClick={() => setSelected(id)}
              onDoubleClick={() => {
                setSelected(id);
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

      <div className="mt-auto flex flex-col gap-3 border-t-2 border-paper/15 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <Button variant="ghost" size="lg" onClick={cancelVote} className="w-full sm:w-auto">
          <ArrowLeft size={16} /> Back to discussion
        </Button>
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-paper-dim">
          1–9 select · ← → move · Enter confirm · Esc pause
        </p>
        <Button
          variant="lime"
          size="xl"
          disabled={!selected}
          onClick={() => setConfirming(true)}
          className="w-full sm:w-auto sm:min-w-[240px]"
        >
          <Gavel size={18} /> Vote out
        </Button>
      </div>

      <AnimatePresence>
        {confirming && selected && (
          <GroupVoteConfirm
            targetName={nameOf(selected)}
            onCancel={() => setConfirming(false)}
            onConfirm={() => groupVote(selected)}
          />
        )}
      </AnimatePresence>
    </section>
  );
}

/** Final gate before the table's choice is locked. Enter confirms, Escape cancels. */
function GroupVoteConfirm({
  targetName,
  onConfirm,
  onCancel,
}: {
  targetName: string;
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
        aria-label="Confirm group vote"
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ type: "spring", stiffness: 400, damping: 34 }}
        className="panel-paper w-full max-w-md p-6 sm:p-8"
      >
        <Eyebrow className="text-ink/70">The table agreed?</Eyebrow>
        <p className="mt-3 text-[16px] leading-snug">One shared vote. Once cast, there is no taking it back.</p>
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
