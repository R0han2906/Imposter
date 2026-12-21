"use client";

import { Database, RotateCcw, Trash2, Volume2, VolumeX } from "lucide-react";
import { useState } from "react";
import { Button, Eyebrow, Modal, Segmented, Toggle } from "./ui";
import { DifficultySelector } from "./DifficultySelector";
import { useGameStore, STORE_KEY } from "@/lib/gameStore";
import { TIMER_PRESETS } from "@/lib/gameLogic";

export function SettingsModal() {
  const open = useGameStore((s) => s.settingsOpen);
  const setUi = useGameStore((s) => s.setUi);
  const settings = useGameStore((s) => s.settings);
  const phase = useGameStore((s) => s.phase);
  const session = useGameStore((s) => s.session);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const newGame = useGameStore((s) => s.newGame);
  const [confirm, setConfirm] = useState<"newgame" | "wipe" | null>(null);

  const menuPhase = phase === "HOME" || phase === "SETUP" || phase === "LEADERBOARD";
  const close = () => {
    setConfirm(null);
    setUi({ settingsOpen: false });
  };

  return (
    <Modal open={open} onClose={close} eyebrow="Preferences" title="Settings">
      <div className="flex flex-col gap-8">
        <section className="flex flex-col gap-2">
          <Eyebrow>Audio</Eyebrow>
          <Toggle
            checked={settings.soundOn}
            onChange={(soundOn) => updateSettings({ soundOn })}
            label="Sound effects"
            hint="Taps, reveal chimes, final-10-seconds ticks, elimination and victory stings. Synthesised, no audio files."
          />
          <p className="flex items-center gap-2 text-[12px] text-paper-dim">
            {settings.soundOn ? <Volume2 size={14} /> : <VolumeX size={14} />}
            Browsers unlock audio after your first tap.
          </p>
        </section>

        <section className="flex flex-col gap-3">
          <Eyebrow>Difficulty</Eyebrow>
          <DifficultySelector value={settings.difficulty} onChange={(difficulty) => updateSettings({ difficulty })} />
        </section>

        <section className="flex flex-col gap-3">
          <Eyebrow>Discussion timer</Eyebrow>
          <Segmented
            ariaLabel="Discussion timer"
            value={settings.timerOverride ?? 0}
            options={[
              { value: 0, label: "Auto by level" },
              ...TIMER_PRESETS.map((s) => ({ value: s, label: s >= 120 ? `${s / 60}m` : `${s}s` })),
            ]}
            onChange={(v) => updateSettings({ timerOverride: v === 0 ? null : v })}
          />
        </section>

        <section className="flex flex-col gap-1">
          <Eyebrow className="mb-2">Mr. White</Eyebrow>
          <Toggle
            checked={settings.mrWhite}
            onChange={(mrWhite) => updateSettings({ mrWhite })}
            label="Mr. White mode"
            hint="Adds one imposter with no word."
          />
          <Toggle
            checked={settings.mrWhiteGuess}
            onChange={(mrWhiteGuess) => updateSettings({ mrWhiteGuess })}
            label="Final guess on elimination"
            hint="A voted-out Mr. White can guess the civilian word to win."
          />
        </section>

        <section className="flex flex-col gap-3 border-t-2 border-paper/15 pt-6">
          <Eyebrow>Session & data</Eyebrow>
          <p className="flex items-center gap-2 text-[13px] text-paper-dim">
            <Database size={14} /> {session.completedRounds} completed rounds stored on this device.
          </p>
          <div className="flex flex-wrap gap-2">
            {confirm === "newgame" ? (
              <>
                <Button
                  variant="signal"
                  onClick={() => {
                    newGame();
                    close();
                  }}
                >
                  Confirm: reset scores
                </Button>
                <Button variant="ghost" onClick={() => setConfirm(null)}>
                  Cancel
                </Button>
              </>
            ) : (
              <Button variant="paper" disabled={!menuPhase} onClick={() => setConfirm("newgame")}>
                <RotateCcw size={15} /> New game · reset scores
              </Button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {confirm === "wipe" ? (
              <>
                <Button
                  variant="signal"
                  onClick={() => {
                    localStorage.removeItem(STORE_KEY);
                    window.location.reload();
                  }}
                >
                  Confirm: erase everything
                </Button>
                <Button variant="ghost" onClick={() => setConfirm(null)}>
                  Cancel
                </Button>
              </>
            ) : (
              <Button variant="ghost" size="sm" onClick={() => setConfirm("wipe")}>
                <Trash2 size={14} /> Erase all local data
              </Button>
            )}
          </div>
          {!menuPhase && (
            <p className="text-[12px] text-paper-dim">Score reset is available between rounds, from the setup or leaderboard screens.</p>
          )}
        </section>
      </div>
    </Modal>
  );
}
