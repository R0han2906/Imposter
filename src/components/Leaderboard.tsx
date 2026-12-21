"use client";

import { ArrowRight, Play, RotateCcw, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { Button, Eyebrow, cx } from "./ui";
import { useGameStore } from "@/lib/gameStore";
import { DIFFICULTY_META } from "@/lib/wordBank";
import type { Player } from "@/lib/types";

export interface RankedPlayer extends Player {
  rank: number;
}

/** Sorts by score, then wins, then correct votes. Equal totals share a rank (1, 1, 3). */
export function rankPlayers(players: Player[]): RankedPlayer[] {
  const sorted = [...players].sort(
    (a, b) => b.score - a.score || b.wins - a.wins || b.correctVotes - a.correctVotes || a.name.localeCompare(b.name),
  );
  return sorted.map((p, i) => {
    const prev = sorted[i - 1];
    const same = prev && prev.score === p.score && prev.wins === p.wins && prev.correctVotes === p.correctVotes;
    return { ...p, rank: same ? (prev as RankedPlayer).rank : i + 1 };
  });
}

/** One player row. Rank 1 is visually dominant. Monospace carries all numbers. */
export function ScoreCard({ player, featured }: { player: RankedPlayer; featured?: boolean }) {
  if (featured) {
    return (
      <div className="panel-paper flex flex-col gap-4 p-6 sm:p-8">
        <div className="flex items-center justify-between">
          <span className="eyebrow">Current leader</span>
          <span className="font-mono text-[12px] font-bold">RANK 01</span>
        </div>
        <span className="display display-lg">{player.name}</span>
        <div className="grid grid-cols-4 gap-3 border-t-[3px] border-ink pt-4 font-mono">
          <Metric label="Score" value={player.score} strong />
          <Metric label="Wins" value={player.wins} />
          <Metric label="Rounds" value={player.roundsPlayed} />
          <Metric label="Correct" value={player.correctVotes} />
        </div>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-[52px_1fr_auto] items-center gap-3 rounded-soft border-2 border-paper/25 bg-slate px-3 py-3 transition-colors hover:border-paper/45 sm:grid-cols-[64px_1fr_repeat(4,88px)] sm:gap-4 sm:px-5">
      <span className="display text-[clamp(24px,6vw,34px)] text-paper-dim tabular-nums">{String(player.rank).padStart(2, "0")}</span>
      <span className="display min-w-0 truncate text-[clamp(20px,5vw,26px)]">{player.name}</span>
      <span className="font-mono text-[22px] font-bold tabular-nums leading-none sm:hidden">{player.score}</span>
      <span className="hidden text-right font-mono text-[20px] font-bold tabular-nums sm:block">{player.score}</span>
      <span className="col-span-3 flex gap-4 font-mono text-[11px] font-bold text-paper-dim sm:hidden">
        <span>WINS {player.wins}</span>
        <span>ROUNDS {player.roundsPlayed}</span>
        <span>CORRECT {player.correctVotes}</span>
      </span>
      <span className="hidden sm:contents">
        <Metric label="Wins" value={player.wins} />
        <Metric label="Rounds" value={player.roundsPlayed} />
        <Metric label="Correct" value={player.correctVotes} />
      </span>
    </div>
  );
}

function Metric({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] font-bold uppercase tracking-[0.1em] opacity-70">{label}</span>
      <span className={cx("tabular-nums", strong ? "display text-[clamp(30px,7vw,44px)]" : "text-[16px] font-bold sm:text-[18px]")}>
        {value}
      </span>
    </div>
  );
}

export function Leaderboard() {
  const players = useGameStore((s) => s.players);
  const session = useGameStore((s) => s.session);
  const settings = useGameStore((s) => s.settings);
  const busy = useGameStore((s) => s.busy);
  const wordError = useGameStore((s) => s.wordError);
  const startRound = useGameStore((s) => s.startRound);
  const keepPlayersAndScores = useGameStore((s) => s.keepPlayersAndScores);
  const newGame = useGameStore((s) => s.newGame);
  const [confirmNew, setConfirmNew] = useState(false);

  const ranked = useMemo(() => rankPlayers(players), [players]);
  const [leader, ...rest] = ranked;
  const level = DIFFICULTY_META[settings.difficulty];

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 pb-12 pt-6 sm:px-8 sm:pt-10">
      <div className="flex flex-col gap-3">
        <Eyebrow className="text-lavender">
          Leaderboard · {session.completedRounds} round{session.completedRounds === 1 ? "" : "s"} completed
        </Eyebrow>
        <h2 className="display display-hero">Standings</h2>
      </div>

      {leader && leader.roundsPlayed > 0 ? (
        <ScoreCard player={leader} featured />
      ) : (
        <div className="panel p-6 text-[15px] text-paper-dim">Play a round to start the standings.</div>
      )}

      {ranked.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="hidden grid-cols-[64px_1fr_repeat(4,88px)] gap-4 px-5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-paper-dim sm:grid">
            <span>Rank</span>
            <span>Player</span>
            <span className="text-right">Score</span>
            <span>Wins</span>
            <span>Rounds</span>
            <span>Correct</span>
          </div>
          {rest.map((p) => (
            <ScoreCard key={p.id} player={p} />
          ))}
        </div>
      )}

      {wordError && (
        <p role="alert" className="rounded-soft border-l-4 border-signal bg-signal/10 px-3 py-2 text-[14px]">
          {wordError}
        </p>
      )}

      <div className="mt-auto grid gap-3 border-t-2 border-paper/15 pt-8 sm:grid-cols-[1.4fr_1fr_auto]">
        <Button variant="lime" size="xl" disabled={busy} onClick={() => startRound()} className="sm:col-span-1">
          <Play size={18} fill="currentColor" /> {busy ? "Preparing…" : "Play next round"}
        </Button>
        <Button variant="paper" size="lg" onClick={keepPlayersAndScores} className="w-full sm:w-auto">
          <Users size={16} /> Keep players &amp; scores <ArrowRight size={16} />
        </Button>
        {confirmNew ? (
          <div className="flex gap-2">
            <Button variant="signal" size="lg" onClick={() => newGame()}>
              Reset all scores
            </Button>
            <Button variant="ghost" size="lg" onClick={() => setConfirmNew(false)}>
              No
            </Button>
          </div>
        ) : (
          <Button variant="ghost" size="lg" onClick={() => setConfirmNew(true)} className="w-full sm:w-auto">
            <RotateCcw size={15} /> New game
          </Button>
        )}
      </div>
      <p className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-paper-dim">
        Next round: Level {String(settings.difficulty).padStart(2, "0")} · {level.name}. Play next round keeps every score
        and word history. New game clears scores only.
      </p>
    </section>
  );
}
