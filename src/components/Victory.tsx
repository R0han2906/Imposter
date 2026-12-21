"use client";

import { motion } from "framer-motion";
import { ArrowRight, Crosshair, Skull } from "lucide-react";
import { useEffect, useMemo } from "react";
import { Button, Eyebrow, cx } from "./ui";
import { useGameStore } from "@/lib/gameStore";
import { isImposterTeam, roleLabel } from "@/lib/gameLogic";
import { isTypingTarget } from "@/lib/keys";
import { playSound } from "@/lib/sound";
import { DIFFICULTY_META } from "@/lib/wordBank";

/** Round outcome: winning team, both secret words, and the score ledger. Scores are awarded before this screen mounts. */
export function Victory() {
  const round = useGameStore((s) => s.round);
  const players = useGameStore((s) => s.players);
  const settings = useGameStore((s) => s.settings);
  const goLeaderboard = useGameStore((s) => s.goLeaderboard);
  const soundOn = settings.soundOn;

  const outcome = round?.outcome ?? null;
  const winner = outcome?.winner ?? "civilians";
  const civilians = winner === "civilians";

  useEffect(() => {
    if (outcome) playSound("victory", soundOn);
    // Plays once per finished round.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outcome?.reason]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || isTypingTarget(e.target) || e.repeat) return;
      e.preventDefault();
      goLeaderboard();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goLeaderboard]);

  const ledger = useMemo(() => {
    if (!round) return [];
    return round.roster
      .map((id) => ({
        id,
        name: players.find((p) => p.id === id)?.name ?? "",
        role: round.roles[id],
        alive: round.aliveIds.includes(id),
        delta: outcome?.scoreDeltas[id] ?? 0,
      }))
      .sort((a, b) => b.delta - a.delta || a.name.localeCompare(b.name));
  }, [round, players, outcome]);

  if (!round || !outcome) return null;

  const { pair } = round;
  const nextLevel = settings.difficulty;

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 px-4 pb-12 pt-6 sm:px-8 sm:pt-10">
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }}
        className={cx(
          "relative rounded-hero border-[3px] border-ink p-6 text-ink shadow-[0_8px_0_0_var(--color-ink-deep),0_28px_48px_-26px_rgb(0_0_0/0.85)] sm:p-10",
          civilians ? "bg-lime" : "bg-signal",
        )}
      >
        <Eyebrow className="text-ink/75">
          Round {String(round.number).padStart(2, "0")} · Level {String(round.difficulty).padStart(2, "0")} ·{" "}
          {DIFFICULTY_META[round.difficulty].name}
        </Eyebrow>
        <motion.h2
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.12, type: "spring", stiffness: 260, damping: 26 }}
          className="display display-hero mt-3"
        >
          {civilians ? "Civilians" : "Imposters"}
          <br />
          win.
        </motion.h2>
        <p className="mt-5 max-w-2xl text-[17px] font-semibold leading-snug">{outcome.reason}</p>
        {outcome.byGuess && outcome.guess && (
          <p className="mt-4 inline-flex items-center gap-2 border-2 border-ink bg-ink px-3 py-1.5 font-mono text-[12px] font-bold uppercase tracking-[0.08em] text-paper">
            <Crosshair size={14} /> Guessed “{outcome.guess}”
          </p>
        )}
      </motion.div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="panel flex flex-col gap-2 p-5">
          <Eyebrow>Civilian word</Eyebrow>
          <span className="display display-lg text-lime">{pair.civilian}</span>
        </div>
        <div className="panel flex flex-col gap-2 p-5">
          <Eyebrow>Imposter word</Eyebrow>
          <span className="display display-lg text-signal">{pair.imposter}</span>
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-paper-dim">
            {pair.category} · Hint: {pair.hint}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <Eyebrow>Score ledger</Eyebrow>
        <ul className="divide-y-2 divide-paper/15 overflow-hidden rounded-soft border-2 border-paper/25 bg-slate">
          {ledger.map((row, i) => (
            <motion.li
              key={row.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 + i * 0.04, duration: 0.2 }}
              className="flex items-center gap-4 px-4 py-3"
            >
              <span
                className={cx(
                  "w-[86px] shrink-0 font-mono text-[10px] font-bold tracking-[0.06em] sm:w-[108px] sm:text-[11px] sm:tracking-[0.08em]",
                  isImposterTeam(row.role) ? "text-signal" : "text-lime",
                )}
              >
                {roleLabel(row.role)}
              </span>
              <span className="min-w-0 flex-1 truncate text-[16px] font-semibold">
                {row.name}
                {!row.alive && <Skull size={13} className="ml-2 inline text-paper-dim" aria-label="Eliminated" />}
              </span>
              <span
                className={cx(
                  "font-mono text-[18px] font-bold tabular-nums",
                  row.delta > 0 ? "text-lime" : "text-paper-dim",
                )}
              >
                {row.delta > 0 ? `+${row.delta}` : "0"}
              </span>
            </motion.li>
          ))}
        </ul>
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-paper-dim">
          Scores are saved. Next round opens at Level {String(nextLevel).padStart(2, "0")} · {DIFFICULTY_META[nextLevel].name}.
        </p>
      </div>

      <div className="mt-auto flex justify-end">
        <Button variant="lime" size="xl" onClick={goLeaderboard} className="w-full sm:w-auto sm:min-w-[280px]">
          Leaderboard <ArrowRight size={18} />
        </Button>
      </div>
    </section>
  );
}
