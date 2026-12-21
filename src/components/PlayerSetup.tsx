"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Minus, Plus, Sparkles, Trash2, Play } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { DifficultySelector } from "./DifficultySelector";
import { Button, Eyebrow, Segmented, Toggle, cx } from "./ui";
import {
  MAX_NAME_LENGTH,
  MAX_PLAYERS,
  TIMER_PRESETS,
  maxImposters,
  timerFor,
  validateSetup,
} from "@/lib/gameLogic";
import { CATEGORIES } from "@/lib/wordBank";
import { bankStats } from "@/lib/wordEngine";
import { useGameStore } from "@/lib/gameStore";
import type { Player } from "@/lib/types";

/** One editable player row. Commits on blur or Enter; reverts on invalid input. */
export function PlayerCard({
  player,
  index,
  onRemove,
  canRemove,
}: {
  player: Player;
  index: number;
  onRemove: () => void;
  canRemove: boolean;
}) {
  const renamePlayer = useGameStore((s) => s.renamePlayer);
  const [draft, setDraft] = useState(player.name);
  const [error, setError] = useState<string | null>(null);

  const commit = () => {
    if (draft.trim() === player.name) return setError(null);
    const message = renamePlayer(player.id, draft);
    if (message) {
      setError(message);
      setDraft(player.name);
    } else {
      setError(null);
    }
  };

  return (
    <div className="flex items-center gap-3 rounded-soft border-2 border-paper/25 bg-slate px-3 py-2.5 transition-colors hover:border-paper/45">
      <span className="font-mono text-[12px] font-bold tabular-nums text-paper-dim">{String(index + 1).padStart(2, "0")}</span>
      <div className="min-w-0 flex-1">
        <input
          aria-label={`Name for player ${index + 1}`}
          value={draft}
          maxLength={MAX_NAME_LENGTH}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              (e.target as HTMLInputElement).blur();
            }
          }}
          className="w-full bg-transparent text-[17px] font-semibold text-paper outline-none placeholder:text-paper-dim/50 focus:text-lime"
        />
        {error && <p className="mt-0.5 text-[12px] text-signal">{error}</p>}
      </div>
      <button
        type="button"
        onClick={onRemove}
        disabled={!canRemove}
        aria-label={`Remove ${player.name}`}
        className="flex h-9 w-9 items-center justify-center rounded-[10px] border-2 border-transparent text-paper-dim transition-colors hover:border-signal hover:text-signal disabled:opacity-30"
      >
        <Trash2 size={16} />
      </button>
    </div>
  );
}

const CATEGORY_OPTIONS = [
  { value: "ALL", label: "All" },
  ...CATEGORIES.map((c) => ({ value: c, label: c })),
  { value: "CUSTOM", label: "Custom theme" },
];

export function PlayerSetup() {
  const players = useGameStore((s) => s.players);
  const settings = useGameStore((s) => s.settings);
  const history = useGameStore((s) => s.history);
  const wordError = useGameStore((s) => s.wordError);
  const busy = useGameStore((s) => s.busy);
  const addPlayer = useGameStore((s) => s.addPlayer);
  const removePlayer = useGameStore((s) => s.removePlayer);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const startRound = useGameStore((s) => s.startRound);
  const goHome = useGameStore((s) => s.goHome);
  const setUi = useGameStore((s) => s.setUi);

  const [name, setName] = useState("");
  const [addError, setAddError] = useState<string | null>(null);

  const issues = validateSetup(players, settings);
  const max = maxImposters(players.length);
  const stats = bankStats(history, settings.category === "CUSTOM" ? "ALL" : settings.category);
  const timer = timerFor(settings, settings.difficulty);

  const onAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setAddError("Type a name first.");
    const message = addPlayer(name);
    if (message) return setAddError(message);
    setName("");
    setAddError(null);
  };

  const onStart = async () => {
    if (!issues.valid || busy) return;
    await startRound();
  };

  const mrWhiteAllowed = players.length >= 3;

  return (
    <section className="mx-auto grid w-full max-w-6xl flex-1 gap-8 px-4 pb-10 pt-6 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:gap-12 lg:pt-10">
      {/* Table */}
      <div className="flex min-w-0 flex-col gap-5">
        <div>
          <Eyebrow>Step 01 · The table</Eyebrow>
          <h2 className="display display-hero mt-2">Who is<br />playing?</h2>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-paper-dim">
            Three to fifteen players. Names stay on this device so your next game starts faster.
          </p>
        </div>

        <form onSubmit={onAdd} className="flex gap-2">
          <input
            aria-label="New player name"
            value={name}
            maxLength={MAX_NAME_LENGTH}
            disabled={players.length >= MAX_PLAYERS}
            onChange={(e) => {
              setName(e.target.value);
              setAddError(null);
            }}
            placeholder={players.length >= MAX_PLAYERS ? "Table is full" : "Add a player"}
            className="field h-14 min-w-0 flex-1 px-4 text-[17px] font-semibold"
          />
          <Button type="submit" variant="paper" size="lg" disabled={players.length >= MAX_PLAYERS}>
            <Plus size={18} /> Add
          </Button>
        </form>
        {addError && <p className="-mt-3 text-[13px] text-signal">{addError}</p>}

        <ul className="flex flex-col gap-2">
          <AnimatePresence initial={false}>
            {players.map((player, index) => (
              <motion.li
                key={player.id}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 12, height: 0, marginTop: 0, marginBottom: 0 }}
                transition={{ duration: 0.18, delay: Math.min(index * 0.03, 0.3) }}
              >
                <PlayerCard
                  key={`${player.id}-${player.name}`}
                  player={player}
                  index={index}
                  canRemove={players.length > 0}
                  onRemove={() => removePlayer(player.id)}
                />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>

        <p className="font-mono text-[12px] font-bold uppercase tracking-[0.1em] text-paper-dim">
          <span className={cx(players.length < 3 || players.length > 15 ? "text-signal" : "text-lime")}>
            {String(players.length).padStart(2, "0")}
          </span>{" "}
          / {MAX_PLAYERS} players · minimum 03
        </p>

        {issues.players.length > 0 && players.length > 0 && (
          <ul className="space-y-1 rounded-soft border-l-4 border-signal bg-signal/10 py-2 pl-4 pr-3">
            {issues.players.map((msg) => (
              <li key={msg} className="text-[13px] text-signal">
                {msg}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Rules */}
      <div className="flex min-w-0 flex-col gap-7">
        <div className="panel flex flex-col gap-5 p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <Eyebrow>Imposters</Eyebrow>
              <p className="mt-1 text-[13px] text-paper-dim">Fewer than half the table.</p>
            </div>
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <Button
                variant="ghost"
                size="sm"
                aria-label="Fewer imposters"
                disabled={settings.imposterCount <= 1}
                onClick={() => updateSettings({ imposterCount: settings.imposterCount - 1 })}
                className="!px-2.5"
              >
                <Minus size={14} />
              </Button>
              <span className="display w-14 text-center text-5xl tabular-nums" aria-live="polite">
                {String(settings.imposterCount).padStart(2, "0")}
              </span>
              <Button
                variant="ghost"
                size="sm"
                aria-label="More imposters"
                disabled={settings.imposterCount >= Math.max(1, max)}
                onClick={() => updateSettings({ imposterCount: settings.imposterCount + 1 })}
                className="!px-2.5"
              >
                <Plus size={14} />
              </Button>
            </div>
          </div>
          {issues.imposters.length > 0 && <p className="text-[13px] text-signal">{issues.imposters[0]}</p>}

          <div className="border-t-2 border-paper/15 pt-3">
            <Toggle
              checked={settings.mrWhite}
              disabled={!mrWhiteAllowed}
              onChange={(next) => updateSettings({ mrWhite: next })}
              label="Mr. White mode"
              hint="One imposter gets no word at all. They must bluff from what they hear."
            />
            <Toggle
              checked={settings.mrWhiteGuess}
              disabled={!settings.mrWhite}
              onChange={(next) => updateSettings({ mrWhiteGuess: next })}
              label="Mr. White final guess"
              hint="When Mr. White is voted out, they may guess the civilian word to win."
            />
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <Eyebrow>Difficulty</Eyebrow>
          <DifficultySelector value={settings.difficulty} onChange={(d) => updateSettings({ difficulty: d })} />
          <p className="text-[12px] text-paper-dim">
            Difficulty rises one level every two completed rounds. Scores and word history are never reset by it.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
            <Eyebrow>Word category</Eyebrow>
            <span className="font-mono text-[11px] font-bold tracking-[0.08em] text-paper-dim" aria-live="polite">
              USED WORD PAIRS: <span className="text-paper">{stats.used}</span> / {stats.total}
            </span>
          </div>
          <Segmented
            ariaLabel="Word category"
            value={settings.category}
            options={CATEGORY_OPTIONS}
            onChange={(category) => updateSettings({ category })}
          />
          {settings.category === "CUSTOM" && (
            <div className="flex flex-col gap-2">
              <input
                aria-label="Custom theme"
                value={settings.customTheme}
                maxLength={60}
                onChange={(e) => updateSettings({ customTheme: e.target.value })}
                placeholder="e.g. 90s cricket, Mumbai street food"
                className="field h-12 px-4 text-[15px]"
              />
              <p className="text-[12px] text-paper-dim">
                Custom themes generate fresh pairs with an AI provider. Configure one in Word Engine.
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3">
          <Eyebrow>Discussion timer</Eyebrow>
          <Segmented
            ariaLabel="Discussion timer"
            value={settings.timerOverride ?? 0}
            options={[
              { value: 0, label: "Auto by level" },
              ...TIMER_PRESETS.map((s) => ({ value: s, label: `${s / 60 >= 1 ? `${s / 60}m` : `${s}s`}` })),
            ]}
            onChange={(v) => updateSettings({ timerOverride: v === 0 ? null : v })}
          />
          <p className="font-mono text-[12px] text-paper-dim">
            Discussion lasts <span className="text-paper">{timer}s</span> this round.
          </p>
        </div>
      </div>

      {/* Actions */}
      <div className="sticky bottom-0 -mx-4 flex flex-col gap-3 border-t-2 border-paper/15 bg-ink/95 px-4 pb-[max(env(safe-area-inset-bottom),16px)] pt-4 backdrop-blur-[2px] sm:-mx-8 sm:px-8 lg:col-span-2 lg:static lg:border-0 lg:bg-transparent lg:p-0">
        {wordError && (
          <p role="alert" className="rounded-soft border-l-4 border-signal bg-signal/10 px-3 py-2 text-[13px] text-paper">
            {wordError}
          </p>
        )}
        <div className="grid grid-cols-[auto_1fr] gap-3">
          <Button variant="ghost" size="lg" onClick={goHome} aria-label="Back to home">
            <ArrowLeft size={16} />
          </Button>
          <Button
            variant="lime"
            size="xl"
            block
            disabled={!issues.valid || busy}
            onClick={onStart}
            aria-label="Start game"
            className="tracking-[0.06em]"
          >
            {busy ? (
              <>
                <Sparkles size={18} className="animate-pulse" /> Preparing pair…
              </>
            ) : (
              <>
                <Play size={18} fill="currentColor" /> Start game
              </>
            )}
          </Button>
        </div>
        <button
          type="button"
          onClick={() => setUi({ wordEngineOpen: true })}
          className="self-center font-mono text-[12px] font-bold uppercase tracking-[0.1em] text-paper-dim underline decoration-2 underline-offset-4 hover:text-lime"
        >
          Open word engine
        </button>
      </div>
    </section>
  );
}
