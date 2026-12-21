"use client";

import { ArrowRight, BookOpen, Settings, Sparkles } from "lucide-react";
import { Button, Eyebrow } from "./ui";
import { Wordmark } from "./Wordmark";
import { useGameStore } from "@/lib/gameStore";
import { bankStats } from "@/lib/wordEngine";
import { DIFFICULTY_META, WORD_BANK } from "@/lib/wordBank";

const STEPS = [
  ["Pass", "Each player privately holds the device and sees one secret word."],
  ["Describe", "Everyone speaks in turn. Civilians share the word, imposters must blend in."],
  ["Vote", "Vote in secret, then the table reveals who was voted out and what they were."],
  ["Survive", "An eliminated imposter may still steal the win with one final guess."],
];

export function Landing() {
  const players = useGameStore((s) => s.players);
  const history = useGameStore((s) => s.history);
  const session = useGameStore((s) => s.session);
  const settings = useGameStore((s) => s.settings);
  const goSetup = useGameStore((s) => s.goSetup);
  const setUi = useGameStore((s) => s.setUi);

  const stats = bankStats(history, "ALL");
  const leader = [...players].filter((p) => p.roundsPlayed > 0).sort((a, b) => b.score - a.score)[0];

  return (
    <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pb-12 pt-5 sm:px-8 sm:pt-8">
      <div className="flex items-center justify-between gap-4">
        <Eyebrow>Pass &amp; play · 3–15 players</Eyebrow>
        <Button variant="ghost" size="sm" aria-label="Settings" onClick={() => setUi({ settingsOpen: true })} className="!px-2.5">
          <Settings size={15} />
        </Button>
      </div>

      <div className="mt-6 sm:mt-10">
        <Wordmark className="text-[clamp(52px,17vw,240px)] text-paper" />
        <p className="mt-4 max-w-3xl text-[clamp(19px,3.2vw,34px)] font-semibold leading-[1.2] tracking-[-0.02em] text-paper">
          Everyone knows something. <span className="text-lime">Someone knows something else.</span>
        </p>
      </div>

      <div className="mt-10 grid gap-10 lg:mt-14 lg:grid-cols-[1.25fr_1fr] lg:gap-14">
        {/* Left: pitch & CTA */}
        <div className="flex flex-col gap-8">
          <p className="max-w-xl text-[17px] leading-relaxed text-paper-dim">
            A table of friends, one phone, and a secret word. Most of you share it. A few of you hold a close cousin of it
            and have to bluff. Talk, accuse, and get out alive.
          </p>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button variant="lime" size="xl" onClick={goSetup} className="w-full sm:w-auto sm:min-w-[280px]">
              Start game <ArrowRight size={20} />
            </Button>
            <Button variant="ghost" size="lg" onClick={() => setUi({ wordEngineOpen: true })} className="w-full sm:w-auto">
              <Sparkles size={16} /> Word engine
            </Button>
          </div>
          {players.length > 0 && (
            <p className="font-mono text-[12px] font-bold uppercase tracking-[0.08em] text-paper-dim">
              Table remembered: {players.map((p) => p.name).slice(0, 6).join(" · ")}
              {players.length > 6 ? ` +${players.length - 6}` : ""}
            </p>
          )}

          <ol className="grid gap-3 sm:grid-cols-2">
            {STEPS.map(([title, body], i) => (
              <li
                key={title}
                className="flex flex-col gap-2 rounded-card border-2 border-paper/20 bg-slate p-5 transition-colors hover:border-lime/60"
              >
                <span className="font-mono text-[11px] font-bold text-lavender">0{i + 1}</span>
                <span className="display display-sm">{title}</span>
                <span className="text-[13px] leading-snug text-paper-dim">{body}</span>
              </li>
            ))}
          </ol>
        </div>

        {/* Right: persistent record */}
        <aside className="panel-paper flex flex-col gap-6 p-5 sm:p-7" aria-label="Session record">
          <div className="flex items-center justify-between border-b-2 border-ink pb-3">
            <span className="eyebrow">Session record</span>
            <BookOpen size={16} />
          </div>

          <dl className="grid grid-cols-2 gap-x-6 gap-y-5">
            <Stat label="Rounds played" value={String(session.completedRounds).padStart(2, "0")} />
            <Stat label="Current level" value={`0${settings.difficulty}`} note={DIFFICULTY_META[settings.difficulty].name} />
            <Stat label="Saved players" value={String(players.length).padStart(2, "0")} />
            <Stat label="Words in bank" value={String(WORD_BANK.length)} />
          </dl>

          <div className="flex flex-col gap-2 border-t-2 border-ink pt-4">
            <span className="font-mono text-[12px] font-bold tracking-[0.06em]">
              USED WORD PAIRS: <span className="text-signal">{stats.used}</span> / {stats.total}
            </span>
            <div className="h-2.5 w-full overflow-hidden rounded-full border-2 border-ink bg-paper">
              <div
                className="h-full rounded-full bg-ink"
                style={{ width: `${stats.total ? (stats.used / stats.total) * 100 : 0}%` }}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1 border-t-2 border-ink pt-4">
            <span className="eyebrow">Table leader</span>
            {leader ? (
              <span className="display display-md">
                {leader.name} <span className="text-signal">{leader.score}</span>
              </span>
            ) : (
              <span className="text-[14px] text-ink/70">No rounds yet. Your first winner gets listed here.</span>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="eyebrow text-ink/65">{label}</dt>
      <dd className="display text-[clamp(32px,8vw,44px)] tabular-nums">
        {value}
        {note && <span className="ml-2 align-middle font-mono text-[11px] font-bold tracking-[0.08em]">{note}</span>}
      </dd>
    </div>
  );
}
