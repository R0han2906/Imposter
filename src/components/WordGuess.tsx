"use client";

import { motion } from "framer-motion";
import { Crosshair, Users } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button, Eyebrow } from "./ui";
import { useGameStore } from "@/lib/gameStore";

/**
 * One shared guess for the whole imposter team. It only opens once every imposter
 * has been voted out — they huddle, discuss, and name the civilian word together.
 */
export function WordGuess() {
  const round = useGameStore((s) => s.round);
  const players = useGameStore((s) => s.players);
  const submitGuess = useGameStore((s) => s.submitGuess);
  const [guess, setGuess] = useState("");

  if (!round || round.guesserIds.length === 0) return null;
  const guesserNames = round.guesserIds
    .map((id) => players.find((p) => p.id === id)?.name ?? "")
    .filter(Boolean);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitGuess(guess);
  };

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center gap-8 px-5 pb-12 pt-8 sm:gap-10 sm:px-10 sm:pb-14 sm:pt-10"
    >
      <div className="flex flex-col gap-4">
        <Eyebrow className="text-signal">Final guess · The imposters' last word</Eyebrow>
        <h2 className="display display-hero">
          Cornered.
          <br />
          Name the word.
        </h2>
        <p className="max-w-xl text-[16px] leading-relaxed text-paper-dim">
          Every imposter has been voted out — but the round isn't decided yet. Huddle up, discuss together, and name the
          civilian word. One shared guess. Get it right and the win is yours.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-paper-dim">
            <Users size={13} /> Guessing:
          </span>
          {guesserNames.map((n) => (
            <span
              key={n}
              className="rounded-full border-2 border-signal bg-signal/10 px-3.5 py-1.5 text-[13px] font-bold text-signal"
            >
              {n}
            </span>
          ))}
        </div>
        <p className="font-mono text-[12px] font-bold uppercase tracking-[0.1em] text-paper-dim">
          Category · <span className="text-paper">{round.pair.category}</span>
        </p>
      </div>

      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-2">
          <span className="eyebrow text-paper-dim">Your shared guess</span>
          <input
            autoFocus
            value={guess}
            maxLength={40}
            onChange={(e) => setGuess(e.target.value)}
            placeholder="Type the civilian word"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            className="field min-h-16 px-4 py-3 text-[clamp(18px,5vw,24px)] font-semibold sm:px-5"
          />
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button
            type="submit"
            variant="signal"
            size="xl"
            disabled={!guess.trim()}
            className="w-full sm:w-auto sm:min-w-[260px]"
          >
            <Crosshair size={18} /> Submit guess
          </Button>
          <Button variant="ghost" size="lg" onClick={() => submitGuess("")} className="w-full sm:w-auto">
            Concede the round
          </Button>
        </div>
      </form>
    </motion.section>
  );
}
