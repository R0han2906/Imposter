"use client";

import { motion } from "framer-motion";
import { ArrowRight, RotateCcw } from "lucide-react";
import { useEffect, useMemo } from "react";
import { Button, Eyebrow, cx } from "./ui";
import { useGameStore } from "@/lib/gameStore";
import { isTypingTarget } from "@/lib/keys";
import { isImposterTeam, roleLabel } from "@/lib/gameLogic";
import { playSound } from "@/lib/sound";

/** Vote distribution plus the elimination reveal. Individual choices appear only here. */
export function ResultsPanel() {
  const round = useGameStore((s) => s.round);
  const players = useGameStore((s) => s.players);
  const settings = useGameStore((s) => s.settings);
  const continueFromVoteResults = useGameStore((s) => s.continueFromVoteResults);
  const startRevote = useGameStore((s) => s.startRevote);

  const last = round?.lastVote ?? null;
  const eliminatedId = last?.eliminatedId ?? null;
  const role = eliminatedId && round ? round.roles[eliminatedId] : null;
  const canGuess = !!role && (role === "imposter" || (role === "mrwhite" && settings.mrWhiteGuess));
  const revote = !!last && last.tie && round?.voteStage === 1;
  const hideVoters = round?.difficulty === 4;
  const name = (id: string) => players.find((p) => p.id === id)?.name ?? "";

  const rows = useMemo(() => {
    if (!last) return [];
    return last.candidates
      .map((id) => ({
        id,
        count: last.tally[id] ?? 0,
        voters: Object.entries(last.votes)
          .filter(([, target]) => target === id)
          .map(([voter]) => name(voter)),
      }))
      .sort((a, b) => b.count - a.count);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [last, players]);

  const voterCount = last ? Object.keys(last.votes).length : 0;
  const soundOn = settings.soundOn;

  useEffect(() => {
    if (eliminatedId) playSound("elimination", soundOn);
    // Play once per result reveal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eliminatedId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || isTypingTarget(e.target) || e.repeat) return;
      e.preventDefault();
      if (revote) startRevote();
      else continueFromVoteResults();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [revote, startRevote, continueFromVoteResults]);

  if (!round || !last) return null;

  const max = Math.max(1, voterCount);
  const topCount = rows[0]?.count ?? 0;
  const tiedNames = rows.filter((r) => r.count === topCount).map((r) => name(r.id));

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 pb-12 pt-6 sm:px-8 sm:pt-10">
      <div className="flex flex-col gap-2">
        <Eyebrow className="text-lavender">
          {last.stage === 2 ? "Revote result" : "Vote result"} · Round {String(round.number).padStart(2, "0")}
        </Eyebrow>
        <h2 className="display display-xl">The table has spoken.</h2>
      </div>

      {/* Elimination / tie */}
      {eliminatedId && role ? (
        <div className="relative overflow-hidden rounded-hero border-[3px] border-signal bg-signal/10 p-6 sm:p-9">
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
            {name(eliminatedId)}
          </motion.p>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.35, duration: 0.3 }}
            className="mt-5 flex flex-wrap items-center gap-3 font-mono text-[13px] font-bold uppercase tracking-[0.08em]"
          >
            <span className="bg-signal px-2 py-1 text-ink">Was {roleLabel(role)}</span>
            <span className="text-paper-dim">
              {isImposterTeam(role) ? "Imposter team member" : "Civilian. The table misjudged."}
            </span>
          </motion.p>
        </div>
      ) : (
        <div className="rounded-hero border-[3px] border-paper/40 bg-slate p-6 sm:p-8">
          <Eyebrow>{revote ? "Tied vote" : "No elimination"}</Eyebrow>
          <p className="display display-lg mt-3">
            {revote ? `Tie at ${topCount} vote${topCount === 1 ? "" : "s"}` : "The vote tied twice."}
          </p>
          <p className="mt-3 text-[15px] text-paper-dim">
            {revote
              ? `Revote among ${tiedNames.join(" and ")}. Only tied suspects are on the ballot.`
              : "Nobody is eliminated. Discussion resumes with a fresh clock."}
          </p>
        </div>
      )}

      {/* Distribution */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
          <Eyebrow>Vote distribution</Eyebrow>
          <span className="font-mono text-[12px] font-bold text-paper-dim">{voterCount} VOTES CAST</span>
        </div>
        <ul className="flex flex-col gap-3">
          {rows.map((row) => {
            const isOut = row.id === eliminatedId;
            return (
              <li
                key={row.id}
                className={cx("rounded-soft border-2 p-4", isOut ? "border-signal bg-signal/10" : "border-paper/25 bg-slate")}
              >
                <div className="flex items-center justify-between gap-4">
                  <span className="display min-w-0 truncate text-[clamp(22px,5vw,30px)]">{name(row.id)}</span>
                  <span className="font-mono text-[28px] font-bold tabular-nums leading-none">
                    {String(row.count).padStart(2, "0")}
                  </span>
                </div>
                <div className="mt-3 h-3 w-full overflow-hidden rounded-full border-2 border-paper/30 bg-ink">
                  <motion.div
                    className={cx("h-full rounded-full", isOut ? "bg-signal" : "bg-lavender")}
                    initial={{ width: 0 }}
                    animate={{ width: `${(row.count / max) * 100}%` }}
                    transition={{ duration: 0.5, ease: "easeOut" }}
                  />
                </div>
                {!hideVoters && row.voters.length > 0 && (
                  <p className="mt-2 text-[13px] text-paper-dim">Voted by {row.voters.join(", ")}</p>
                )}
              </li>
            );
          })}
        </ul>
        {hideVoters && (
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-paper-dim">
            Chaos keeps voter names private, even now.
          </p>
        )}
      </div>

      <div className="mt-auto flex flex-col gap-3 sm:flex-row sm:justify-end">
        {revote ? (
          <Button variant="lime" size="xl" onClick={startRevote} className="w-full sm:w-auto sm:min-w-[280px]">
            <RotateCcw size={18} /> Revote
          </Button>
        ) : (
          <Button variant="lime" size="xl" onClick={continueFromVoteResults} className="w-full sm:w-auto sm:min-w-[280px]">
            {canGuess ? "Final word guess" : eliminatedId ? "Continue" : "Back to discussion"} <ArrowRight size={18} />
          </Button>
        )}
      </div>
    </section>
  );
}
