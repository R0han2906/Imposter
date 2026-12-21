"use client";

import { motion } from "framer-motion";
import { Megaphone, Vote } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button, Eyebrow, cx } from "./ui";
import { useGameStore } from "@/lib/gameStore";
import { playSound } from "@/lib/sound";
import { DIFFICULTY_META } from "@/lib/wordBank";

const INSTRUCTIONS = [
  "Take turns. One sentence each about your word.",
  "Ask follow-up questions. Never say the word itself.",
  "Watch who dodges, who over-explains, who agrees too fast.",
  "When the table agrees on a suspect, call the group vote.",
];

/**
 * One-shot starter card. The spinner is cosmetic — the starter was already chosen
 * with a crypto RNG from civilians only at round creation, so an imposter can
 * never be shown as the pick.
 */
function StarterCard({
  names,
  starterName,
  onBegin,
}: {
  names: string[];
  starterName: string;
  onBegin: () => void;
}) {
  const soundOn = useGameStore((s) => s.settings.soundOn);
  const reducedMotion =
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [label, setLabel] = useState(names[0] ?? starterName);
  const [done, setDone] = useState(reducedMotion);
  const landed = useRef(false);

  useEffect(() => {
    if (reducedMotion) {
      setLabel(starterName);
      return;
    }
    const pool = names.filter((n) => n !== starterName);
    let i = 0;
    const spin = window.setInterval(() => {
      setLabel(pool[i % Math.max(1, pool.length)] ?? starterName);
      i++;
    }, 85);
    const stop = window.setTimeout(() => {
      window.clearInterval(spin);
      setLabel(starterName);
      if (!landed.current) {
        landed.current = true;
        setDone(true);
        playSound("reveal", soundOn);
      }
    }, 1600);
    return () => {
      window.clearInterval(spin);
      window.clearTimeout(stop);
    };
    // Runs once per card mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-8 px-5 py-10 text-center">
      <Eyebrow className="text-lavender">Chosen at random · never an imposter</Eyebrow>
      <div className="flex flex-col items-center gap-3">
        <span className="display display-md text-paper-dim">Speaks first</span>
        <motion.span
          key={done ? "landed" : label}
          initial={done ? { scale: 0.9, opacity: 0.6 } : false}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 320, damping: 22 }}
          className={cx("display display-hero break-words", done ? "text-lime" : "text-paper/60")}
          aria-live="polite"
        >
          {done ? starterName : label}
        </motion.span>
      </div>
      <p className="max-w-md text-[15px] leading-relaxed text-paper-dim">
        The table picked a starting speaker at random from civilians only. Imposters can never open the round.
      </p>
      <Button variant="lime" size="xl" onClick={onBegin} disabled={!done} className="w-full sm:w-auto sm:min-w-[280px]">
        <Megaphone size={18} /> Begin discussion
      </Button>
    </section>
  );
}

export function DiscussionScreen() {
  const round = useGameStore((s) => s.round);
  const players = useGameStore((s) => s.players);
  const callVote = useGameStore((s) => s.callVote);
  const acknowledgeStarter = useGameStore((s) => s.acknowledgeStarter);

  if (!round) return null;
  const name = (id: string) => players.find((p) => p.id === id)?.name ?? "";
  const meta = DIFFICULTY_META[round.difficulty];

  if (!round.starterAcknowledged) {
    return (
      <StarterCard
        names={round.aliveIds.map(name)}
        starterName={name(round.starterId)}
        onBegin={acknowledgeStarter}
      />
    );
  }

  return (
    <section className="mx-auto grid w-full max-w-6xl flex-1 gap-10 px-4 pb-12 pt-6 sm:px-8 sm:pt-10 lg:grid-cols-[1.25fr_1fr] lg:items-start lg:gap-14">
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center gap-3">
          <Eyebrow className="text-lavender">Discussion · Round {String(round.number).padStart(2, "0")}</Eyebrow>
          <span className="rounded-[8px] border-2 border-lime px-2 py-0.5 font-mono text-[11px] font-bold tracking-[0.08em] text-lime">
            {meta.name}
          </span>
          <span className="font-mono text-[11px] font-bold tracking-[0.08em] text-paper-dim">
            {String(round.aliveIds.length).padStart(2, "0")} PLAYERS AT THE TABLE
          </span>
        </div>

        {round.notice && (
          <p className="rounded-soft border-l-4 border-lavender bg-lavender/10 px-3 py-2 text-[14px] text-paper">
            {round.notice}
          </p>
        )}

        <div className="panel flex flex-col gap-4 p-6 sm:p-8">
          <Eyebrow>Opening speaker</Eyebrow>
          <p className="display display-xl text-lime">{name(round.starterId)}</p>
          <p className="text-[15px] leading-relaxed text-paper-dim">
            Talk as long as you like — there is no clock. When the table agrees on a suspect, call the vote.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <Eyebrow>Still at the table</Eyebrow>
          <ul className="flex flex-wrap gap-2">
            {round.aliveIds.map((id) => (
              <li
                key={id}
                className="rounded-full border-2 border-paper/30 bg-slate px-3.5 py-1.5 text-[13px] font-semibold text-paper"
              >
                {name(id)}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-auto">
          <Button variant="lime" size="xl" block onClick={callVote}>
            <Vote size={18} /> Call the group vote
          </Button>
          <p className="mt-3 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-paper-dim">
            ESC pause menu · Anyone can call the vote
          </p>
        </div>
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
        <p className="rounded-soft border-2 border-paper/20 p-4 text-[13px] leading-relaxed text-paper-dim">
          {meta.blurb} A civilian opens every round, picked at random by the device.
        </p>
      </aside>
    </section>
  );
}
