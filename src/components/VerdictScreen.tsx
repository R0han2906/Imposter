"use client";

import { motion } from "framer-motion";
import { ArrowRight, Eye } from "lucide-react";
import { useEffect } from "react";
import { Button, Eyebrow } from "./ui";
import { useGameStore } from "@/lib/gameStore";
import { isTypingTarget } from "@/lib/keys";
import { isImposterTeam, roleLabel } from "@/lib/gameLogic";
import { playSound } from "@/lib/sound";

/** The verdict after a group vote: who left, and what they really were. */
export function VerdictScreen() {
  const round = useGameStore((s) => s.round);
  const players = useGameStore((s) => s.players);
  const soundOn = useGameStore((s) => s.settings.soundOn);
  const continueFromVerdict = useGameStore((s) => s.continueFromVerdict);

  const last = round?.eliminations[round.eliminations.length - 1] ?? null;
  const eliminatedId = last?.playerId ?? null;
  const role = last?.role ?? null;

  useEffect(() => {
    if (eliminatedId) playSound("elimination", soundOn);
    // Plays once per verdict reveal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eliminatedId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || isTypingTarget(e.target) || e.repeat) return;
      e.preventDefault();
      continueFromVerdict();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [continueFromVerdict]);

  if (!round || !role || !eliminatedId) return null;

  const name = players.find((p) => p.id === eliminatedId)?.name ?? "";
  const impAlive = round.aliveIds.filter((id) => isImposterTeam(round.roles[id])).length;
  const civAlive = round.aliveIds.length - impAlive;
  const caught = isImposterTeam(role);

  // What comes after the verdict drives the button label.
  const next = impAlive === 0 ? "guess" : impAlive >= civAlive ? "result" : "discussion";

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center gap-8 px-5 pb-12 pt-8 sm:px-10">
      <Eyebrow className="text-lavender">Verdict · Round {String(round.number).padStart(2, "0")}</Eyebrow>

      <div className="relative overflow-hidden rounded-hero border-[3px] border-signal bg-signal/10 p-6 sm:p-10">
        <motion.span
          aria-hidden
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1] }}
          style={{ transformOrigin: "left" }}
          className="absolute inset-x-0 top-0 h-2 bg-signal"
        />
        <Eyebrow className="text-signal">Voted out</Eyebrow>
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.3 }}
          className="display display-hero mt-3 text-paper"
        >
          {name}
        </motion.p>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.35, duration: 0.3 }}
          className="mt-5 flex flex-wrap items-center gap-3 font-mono text-[13px] font-bold uppercase tracking-[0.08em]"
        >
          <span className="rounded-[8px] bg-signal px-2 py-1 text-ink">Was {roleLabel(role)}</span>
          <span className="text-paper-dim">
            {caught
              ? impAlive === 0
                ? "That was the last imposter."
                : `${impAlive} imposter${impAlive === 1 ? "" : "s"} still at large.`
              : "A civilian. The table chose wrong."}
          </span>
        </motion.p>
      </div>

      <p className="flex items-center gap-2 text-[15px] text-paper-dim">
        <Eye size={15} className="text-lavender" />
        {caught && impAlive === 0
          ? "Every imposter has been found. They get one shared guess at the civilian word."
          : next === "result"
            ? "The imposters have reached the civilians in number."
            : "Back to the table. The discussion continues."}
      </p>

      <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
        <Button variant="lime" size="xl" onClick={continueFromVerdict} className="w-full sm:w-auto sm:min-w-[280px]">
          {next === "guess" ? "To the final guess" : next === "result" ? "See the result" : "Back to discussion"}{" "}
          <ArrowRight size={18} />
        </Button>
      </div>
    </section>
  );
}
