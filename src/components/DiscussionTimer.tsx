"use client";

import { motion } from "framer-motion";
import { Pause, Play, RotateCcw, Vote } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button, Eyebrow, cx } from "./ui";
import { useGameStore } from "@/lib/gameStore";
import { isTypingTarget } from "@/lib/keys";
import { playSound } from "@/lib/sound";
import { DIFFICULTY_META } from "@/lib/wordBank";

const INSTRUCTIONS = [
  "Take turns. One sentence each about your word.",
  "Ask follow-up questions. Never say the word itself.",
  "Watch who dodges, who over-explains, who agrees too fast.",
  "Call the vote when the table is ready. Not before.",
];

const pad = (n: number) => String(n).padStart(2, "0");

export function DiscussionTimer() {
  const round = useGameStore((s) => s.round);
  const soundOn = useGameStore((s) => s.settings.soundOn);
  const timerStart = useGameStore((s) => s.timerStart);
  const timerPause = useGameStore((s) => s.timerPause);
  const timerReset = useGameStore((s) => s.timerReset);
  const timerExpire = useGameStore((s) => s.timerExpire);
  const callVote = useGameStore((s) => s.callVote);

  const timer = round?.timer;
  const running = !!timer?.running;
  const endsAt = timer?.endsAt ?? null;
  const [now, setNow] = useState(() => Date.now());
  const lastTick = useRef<number | null>(null);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(id);
  }, [running]);

  const remaining = !timer
    ? 0
    : running && endsAt
      ? Math.max(0, (endsAt - now) / 1000)
      : timer.remaining;
  const shown = Math.ceil(remaining);
  const urgent = running && shown <= 10 && shown > 0;

  // Final-10-seconds ticks, once per displayed second.
  useEffect(() => {
    if (!running) {
      lastTick.current = null;
      return;
    }
    if (shown <= 10 && shown > 0 && lastTick.current !== shown) {
      lastTick.current = shown;
      playSound("tick", soundOn);
    }
  }, [running, shown, soundOn]);

  // Expiry hands off to the voting phase exactly once (the store guards re-entry).
  useEffect(() => {
    if (running && remaining <= 0) timerExpire();
  }, [running, remaining, timerExpire]);

  // Space toggles the clock while this screen is active.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== " " || isTypingTarget(e.target) || e.repeat) return;
      e.preventDefault();
      const state = useGameStore.getState().round?.timer;
      if (!state) return;
      if (state.running) timerPause();
      else timerStart();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [timerPause, timerStart]);

  if (!round || !timer) return null;

  const total = timer.total;
  const fraction = total ? Math.min(1, remaining / total) : 0;
  const started = remaining < total - 0.5;
  const alive = round.aliveIds.length;
  const meta = DIFFICULTY_META[round.difficulty];

  return (
    <section className="mx-auto grid w-full max-w-6xl flex-1 gap-10 px-4 pb-12 pt-6 sm:px-8 sm:pt-10 lg:grid-cols-[1.25fr_1fr] lg:items-start lg:gap-14">
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center gap-3">
          <Eyebrow className="text-lavender">Discussion · Round {pad(round.number)}</Eyebrow>
          <span className="border-2 border-lime px-2 py-0.5 font-mono text-[11px] font-bold tracking-[0.08em] text-lime">
            {meta.name}
          </span>
          <span className="font-mono text-[11px] font-bold tracking-[0.08em] text-paper-dim">
            {pad(alive)} PLAYERS AT THE TABLE
          </span>
        </div>

        {round.notice && (
          <p className="rounded-soft border-l-4 border-lavender bg-lavender/10 px-3 py-2 text-[14px] text-paper">{round.notice}</p>
        )}

        <div
          className={cx(
            "panel relative flex flex-col items-center justify-center gap-4 px-4 py-8 sm:py-12",
            urgent && "border-signal",
          )}
        >
          <motion.span
            key={urgent ? shown : "calm"}
            initial={urgent ? { scale: 1.04 } : false}
            animate={{ scale: 1 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            role="timer"
            aria-live="off"
            aria-label={`${Math.floor(shown / 60)} minutes ${shown % 60} seconds remaining`}
            className={cx(
              "font-mono font-bold leading-none tabular-nums tracking-[-0.04em] text-[clamp(62px,20vw,200px)]",
              urgent ? "text-signal" : remaining <= 0 ? "text-paper-dim" : "text-paper",
            )}
          >
            {pad(Math.floor(shown / 60))}:{pad(shown % 60)}
          </motion.span>
          <div className="h-3 w-full overflow-hidden rounded-full border-2 border-paper bg-ink">
            <div
              className={cx("h-full rounded-full transition-[width] duration-200 ease-linear", urgent ? "bg-signal" : "bg-lime")}
              style={{ width: `${fraction * 100}%` }}
            />
          </div>
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-paper-dim">
            {remaining <= 0
              ? "Time is up. Voting opens."
              : running
                ? urgent
                  ? "Final seconds"
                  : "Clock running"
                : started
                  ? "Paused"
                  : "Ready when you are"}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {running ? (
            <Button variant="paper" size="lg" block onClick={timerPause}>
              <Pause size={16} fill="currentColor" /> Pause
            </Button>
          ) : (
            <Button
              variant="paper"
              size="lg"
              block
              disabled={remaining <= 0}
              onClick={timerStart}
            >
              <Play size={16} fill="currentColor" /> {started ? "Resume" : "Start"}
            </Button>
          )}
          <Button
            variant="ghost"
            size="lg"
            block
            disabled={running || !started}
            onClick={timerReset}
          >
            <RotateCcw size={15} /> Reset
          </Button>
          <Button variant="lime" size="lg" block onClick={callVote} className="col-span-2 sm:col-span-2">
            <Vote size={16} /> Call the vote
          </Button>
        </div>
        <p className="font-mono text-[11px] font-bold tracking-[0.08em] text-paper-dim">
          SPACE start / pause · ESC pause menu · Discussion timer resets after each vote
        </p>
      </div>

      <aside className="flex flex-col gap-6 border-t-2 border-paper/15 pt-6 lg:border-l-2 lg:border-t-0 lg:pl-10 lg:pt-0">
        <Eyebrow>How to play this phase</Eyebrow>
        <ol className="flex flex-col gap-5">
          {INSTRUCTIONS.map((line, i) => (
            <li key={line} className="flex gap-4">
              <span className="display display-md text-lavender">{i + 1}</span>
              <span className="pt-1 text-[16px] leading-snug text-paper">{line}</span>
            </li>
          ))}
        </ol>
        <p className="border-2 border-paper/20 p-4 text-[13px] leading-relaxed text-paper-dim">
          {meta.blurb} The clock is a suggestion until the table calls the vote. Anyone can call it early.
        </p>
      </aside>
    </section>
  );
}
