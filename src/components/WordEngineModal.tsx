"use client";

import { AlertTriangle, Eye, EyeOff, RotateCcw, ShieldAlert } from "lucide-react";
import { useState } from "react";
import { Button, Eyebrow, Modal, Segmented, cx } from "./ui";
import { useGameStore } from "@/lib/gameStore";
import { CATEGORIES, WORD_BANK } from "@/lib/wordBank";
import { bankStats, isPairUsable } from "@/lib/wordEngine";
import type { AIProvider } from "@/lib/types";

const THEME_IDEAS = [
  "Bollywood movies",
  "Mumbai street food",
  "90s cricket",
  "Indian startups",
  "Inside jokes",
  "Engineering college life",
];

const PROVIDER_LABEL: Record<AIProvider, string> = {
  offline: "Built-in offline engine",
  gemini: "Google Gemini",
  openai: "OpenAI",
};

export function WordEngineModal() {
  const open = useGameStore((s) => s.wordEngineOpen);
  const setUi = useGameStore((s) => s.setUi);
  const settings = useGameStore((s) => s.settings);
  const history = useGameStore((s) => s.history);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const resetUsedWords = useGameStore((s) => s.resetUsedWords);
  const [confirmReset, setConfirmReset] = useState(false);
  const [showKey, setShowKey] = useState(false);

  const stats = bankStats(history, "ALL");
  const aiPairs = history.filter((h) => !WORD_BANK.some((b) => b.id === h.pairId)).length;
  const recent = [...history].sort((a, b) => b.playedAt - a.playedAt).slice(0, 6);
  const remainingByCategory = CATEGORIES.map((category) => {
    const scope = bankStats(history, category);
    return { category, ...scope, left: WORD_BANK.filter((p) => p.category === category && isPairUsable(p, history)).length };
  });

  const close = () => {
    setConfirmReset(false);
    setShowKey(false);
    setUi({ wordEngineOpen: false });
  };

  return (
    <Modal open={open} onClose={close} eyebrow="Settings · Word engine" title="Word engine">
      <div className="flex flex-col gap-7">
        {/* Usage */}
        <section className="flex flex-col gap-3">
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
            <Eyebrow>Used word pairs</Eyebrow>
            <span className="font-mono text-[12px] font-bold tracking-[0.06em] text-paper-dim" aria-live="polite">
              USED WORD PAIRS: <span className="text-lime">{stats.used}</span> / {stats.total}
              {aiPairs > 0 && <span className="ml-2 text-lavender">+{aiPairs} AI</span>}
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full border-2 border-paper bg-ink">
            <div
              className="h-full rounded-full bg-lime transition-[width] duration-300"
              style={{ width: `${stats.total ? (stats.used / stats.total) * 100 : 0}%` }}
            />
          </div>
          {stats.used >= stats.total && (
            <p className="flex items-start gap-2 rounded-soft border-l-4 border-signal bg-signal/10 py-2 pl-3 pr-3 text-[13px] text-paper">
              <AlertTriangle size={16} className="mt-0.5 shrink-0 text-signal" />
              The offline bank is exhausted. Use an AI provider for fresh pairs, or reset used words to replay.
            </p>
          )}
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-3">
            {remainingByCategory.map((row) => (
              <div key={row.category} className="flex items-center justify-between gap-2 border-b border-paper/15 py-1 text-[12px]">
                <span className="truncate text-paper-dim">{row.category}</span>
                <span className={cx("font-mono font-bold tabular-nums", row.left === 0 ? "text-signal" : "text-paper")}>
                  {row.left}/{row.total}
                </span>
              </div>
            ))}
          </div>

          {confirmReset ? (
            <div className="panel flex flex-col gap-3 border-signal p-4">
              <p className="text-[14px] leading-relaxed text-paper">
                Resetting makes every offline pair playable again, including ones you already used. Your scores are not
                affected.
              </p>
              <div className="flex gap-2">
                <Button
                  variant="signal"
                  onClick={() => {
                    resetUsedWords();
                    setConfirmReset(false);
                  }}
                >
                  Confirm reset
                </Button>
                <Button variant="ghost" onClick={() => setConfirmReset(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <Button
              variant="paper"
              size="md"
              className="self-start"
              disabled={history.length === 0}
              onClick={() => setConfirmReset(true)}
            >
              <RotateCcw size={15} /> Reset used words
            </Button>
          )}

          {recent.length > 0 && (
            <ul className="divide-y divide-paper/10 overflow-hidden rounded-soft border-2 border-paper/20">
              {recent.map((h) => (
                <li key={`${h.pairId}-${h.playedAt}`} className="flex items-center justify-between gap-3 px-3 py-2 text-[13px]">
                  <span className="min-w-0 truncate">
                    <span className="font-semibold text-lime">{h.civilian}</span>
                    <span className="text-paper-dim"> / </span>
                    <span className="font-semibold text-paper">{h.imposter}</span>
                  </span>
                  <span className="shrink-0 whitespace-nowrap font-mono text-[10px] text-paper-dim sm:text-[11px]">
                    {h.category.toUpperCase()} · L{h.difficulty}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Provider */}
        <section className="flex flex-col gap-3">
          <Eyebrow>Word source</Eyebrow>
          <Segmented<AIProvider>
            ariaLabel="Word provider"
            value={settings.provider}
            options={(["offline", "gemini", "openai"] as AIProvider[]).map((p) => ({ value: p, label: PROVIDER_LABEL[p] }))}
            onChange={(provider) => updateSettings({ provider })}
          />

          {settings.provider !== "offline" && (
            <div className="flex flex-col gap-4 border-2 border-lavender/60 bg-ink p-4">
              <label className="flex flex-col gap-2">
                <span className="eyebrow text-paper-dim">{PROVIDER_LABEL[settings.provider]} API key</span>
                <span className="flex gap-2">
                  <input
                    type={showKey ? "text" : "password"}
                    value={settings.apiKey}
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(e) => updateSettings({ apiKey: e.target.value })}
                    placeholder="Paste key — leave empty to use server env"
                    className="field h-12 min-w-0 flex-1 px-3 font-mono text-[14px]"
                  />
                  <Button variant="ghost" size="md" aria-label={showKey ? "Hide key" : "Show key"} onClick={() => setShowKey((v) => !v)} className="!px-3">
                    {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                  </Button>
                </span>
              </label>
              <label className="flex flex-col gap-2">
                <span className="eyebrow text-paper-dim">Model (optional)</span>
                <input
                  value={settings.aiModel}
                  onChange={(e) => updateSettings({ aiModel: e.target.value })}
                  placeholder={settings.provider === "gemini" ? "gemini-2.5-flash" : "gpt-4o-mini"}
                  className="field h-11 px-3 font-mono text-[14px]"
                />
              </label>
              <p className="flex items-start gap-2 text-[12px] leading-relaxed text-paper-dim">
                <ShieldAlert size={15} className="mt-0.5 shrink-0 text-lavender" />
                <span>
                  <strong className="text-paper">Client-side keys are not secure.</strong> A key saved here stays in this
                  browser and is forwarded through our route on every generation. For a shared deployment, set{" "}
                  <code className="font-mono text-paper">GEMINI_API_KEY</code> or{" "}
                  <code className="font-mono text-paper">OPENAI_API_KEY</code> on the server and clear this field.
                </span>
              </p>
              <p className="text-[12px] text-paper-dim">
                If generation fails, the round falls back to the offline bank and tells you why. Words are never recycled.
              </p>
            </div>
          )}
        </section>

        {/* Themes */}
        <section className="flex flex-col gap-3">
          <Eyebrow>Custom theme</Eyebrow>
          <div className="flex gap-2">
            <input
              aria-label="Custom theme text"
              value={settings.customTheme}
              maxLength={60}
              onChange={(e) => updateSettings({ customTheme: e.target.value, category: "CUSTOM" })}
              placeholder="Describe the world of the words"
              className="field h-12 min-w-0 flex-1 px-3 text-[15px]"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {THEME_IDEAS.map((idea) => (
              <button
                key={idea}
                type="button"
                onClick={() => updateSettings({ customTheme: idea, category: "CUSTOM" })}
                className="rounded-full border-2 border-paper/30 px-3 py-1.5 text-[12px] font-semibold text-paper transition-[background-color,border-color,color] duration-150 hover:border-lime hover:bg-lime hover:text-ink"
              >
                {idea}
              </button>
            ))}
          </div>
          <p className="text-[12px] text-paper-dim">
            Custom themes need an AI provider. Offline play keeps using the built-in bank.
          </p>
        </section>

        {/* Offline bank meta */}
        <p className="border-t-2 border-paper/15 pt-4 text-[12px] leading-relaxed text-paper-dim">
          {WORD_BANK.length} curated offline pairs across {CATEGORIES.length} categories, graded from Level 1 to Level 4.
          Every pair is checked against your history by both words and by pair identity.
        </p>
      </div>
    </Modal>
  );
}
