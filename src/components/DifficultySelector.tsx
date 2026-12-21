"use client";

import { useGameStore } from "@/lib/gameStore";
import { DIFFICULTY_META } from "@/lib/wordBank";
import type { Difficulty } from "@/lib/types";
import { cx } from "./ui";
import { playSound } from "@/lib/sound";

const LEVELS: Difficulty[] = [1, 2, 3, 4];

/** Four-level selector. Selected level inverts to lime; the rest sit on slate panels. */
export function DifficultySelector({ value, onChange }: { value: Difficulty; onChange: (d: Difficulty) => void }) {
  const soundOn = useGameStore((s) => s.settings.soundOn);
  return (
    <div role="radiogroup" aria-label="Difficulty" className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {LEVELS.map((level) => {
        const meta = DIFFICULTY_META[level];
        const active = level === value;
        return (
          <button
            key={level}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => {
              playSound("tap", soundOn);
              onChange(level);
            }}
            className={cx(
              "group relative flex min-h-[120px] flex-col justify-between gap-2 rounded-card border-2 p-4 text-left transition-[transform,box-shadow,background-color,border-color] duration-150 sm:min-h-[132px]",
              active
                ? "-translate-y-1 border-ink bg-lime text-ink shadow-[0_6px_0_0_var(--color-ink-deep),0_16px_30px_-18px_rgb(0_0_0/0.8)]"
                : "border-paper/30 bg-slate text-paper hover:-translate-y-1 hover:border-paper hover:shadow-[0_16px_28px_-20px_rgb(0_0_0/0.9)]",
            )}
          >
            <span className="flex items-center justify-between gap-2 font-mono text-[10px] font-bold tracking-[0.1em]">
              {meta.label}
              <span className={cx("shrink-0 tabular-nums", active ? "text-ink" : "text-paper-dim")}>{meta.timer}s</span>
            </span>
            <span className="display mt-3 text-[clamp(26px,6vw,34px)]">{meta.name}</span>
            <span className={cx("mt-2 text-[12px] leading-snug", active ? "text-ink/80" : "text-paper-dim")}>
              {meta.blurb}
            </span>
          </button>
        );
      })}
    </div>
  );
}
