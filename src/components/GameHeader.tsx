"use client";

import { Pause, Settings } from "lucide-react";
import { DIFFICULTY_META } from "@/lib/wordBank";
import type { Difficulty } from "@/lib/types";
import { Button, cx } from "./ui";

interface GameHeaderProps {
  brandAction?: () => void;
  roundNumber?: number;
  difficulty?: Difficulty;
  alive?: number;
  total?: number;
  onPause?: () => void;
  onSettings: () => void;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Top bar shared by every in-game screen. Monospace carries all numeric status. */
export function GameHeader({
  brandAction,
  roundNumber,
  difficulty,
  alive,
  total,
  onPause,
  onSettings,
}: GameHeaderProps) {
  return (
    <header className="safe-area sticky top-0 z-30 border-b-2 border-paper/15 bg-ink/95 backdrop-blur-[2px]">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-3 sm:px-8">
        <button
          type="button"
          onClick={brandAction}
          disabled={!brandAction}
          aria-label="IMPOSTER home"
          className="display shrink-0 text-[19px] text-paper disabled:cursor-default sm:text-[23px]"
        >
          IMPOSTER
        </button>

        <div className="ml-auto flex min-w-0 items-center gap-2 overflow-hidden font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-paper-dim sm:gap-3">
          {roundNumber !== undefined && (
            <span className="hidden rounded-[8px] border-2 border-paper/30 px-2 py-1 sm:inline-block">
              RND <span className="text-paper">{pad(roundNumber)}</span>
            </span>
          )}
          {difficulty !== undefined && (
            <span className={cx("rounded-[8px] border-2 px-2 py-1 whitespace-nowrap", "border-lime text-lime")}>
              LV {pad(difficulty)}
              <span className="hidden sm:inline"> · {DIFFICULTY_META[difficulty].name}</span>
            </span>
          )}
          {alive !== undefined && total !== undefined && (
            <span className="hidden whitespace-nowrap px-1 md:inline">
              ALIVE <span className="text-paper">{pad(alive)}</span>/{pad(total)}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {onPause && (
            <Button variant="ghost" size="sm" aria-label="Pause (Esc)" onClick={onPause} className="!px-2.5">
              <Pause size={15} />
            </Button>
          )}
          <Button variant="ghost" size="sm" aria-label="Settings" onClick={onSettings} className="!px-2.5">
            <Settings size={15} />
          </Button>
        </div>
      </div>
    </header>
  );
}
