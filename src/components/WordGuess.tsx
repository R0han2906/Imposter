"use client";

import { motion } from "framer-motion";
import { Crosshair, SkipForward } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button, Eyebrow } from "./ui";
import { useGameStore } from "@/lib/gameStore";
import { roleLabel } from "@/lib/gameLogic";

/**
 * Final chance for the eliminated imposter (or Mr. White) to name the civilian word.
 * A correct guess hands the round to the imposter team immediately.
 */
export function WordGuess() {
  const round = useGameStore((s) => s.round);
  const players = useGameStore((s) => s.players);
  const submitGuess = useGameStore((s) => s.submitGuess);
  const [guess, setGuess] = useState("");

  if (!round || !round.guessPlayerId) return null;
  const guesser = players.find((p) => p.id === round.guessPlayerId);
  const role = round.roles[round.guessPlayerId];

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
        <Eyebrow className="text-signal">Last chance · {roleLabel(role)}</Eyebrow>
        <h2 className="display display-hero">
          {guesser?.name ?? "Player"},
          <br />
          name the word.
        </h2>
        <p className="max-w-xl text-[16px] leading-relaxed text-paper-dim">
          You were voted out, but the round is not over yet. Guess the civilian word and your team wins right now. Anyone
          else at the table, look away.
        </p>
        <p className="font-mono text-[12px] font-bold uppercase tracking-[0.1em] text-paper-dim">
          Category · <span className="text-paper">{round.pair.category}</span>
        </p>
      </div>

      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-2">
          <span className="eyebrow text-paper-dim">Your guess</span>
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
          <Button type="submit" variant="signal" size="xl" disabled={!guess.trim()} className="w-full sm:w-auto sm:min-w-[260px]">
            <Crosshair size={18} /> Submit guess
          </Button>
          <Button variant="ghost" size="lg" onClick={() => submitGuess("")} className="w-full sm:w-auto">
            <SkipForward size={16} /> No guess
          </Button>
        </div>
      </form>
    </motion.section>
  );
}
