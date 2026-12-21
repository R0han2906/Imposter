"use client";

import { motion } from "framer-motion";
import { Eye } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Button, Eyebrow, cx } from "./ui";
import { MaskO } from "./Wordmark";
import { useGameStore } from "@/lib/gameStore";
import { isTypingTarget } from "@/lib/keys";
import { playSound } from "@/lib/sound";
import { roleLabel } from "@/lib/gameLogic";
import type { SecretInfo } from "@/lib/types";

const REVEAL_KEYS = [" ", "Enter"];

/**
 * Hold-to-reveal secret card. The word exists in the DOM only while held, so nothing
 * leaks after release. Release is handled at window level, so pointer exits, cancelled
 * touches, lost focus and hidden tabs all hide the card immediately.
 */
export function SecretRevealCard({
  playerName,
  secret,
  index,
  total,
  level,
  isLast,
  onDone,
}: {
  playerName: string;
  secret: SecretInfo;
  index: number;
  total: number;
  level: number;
  isLast: boolean;
  onDone: () => void;
}) {
  const soundOn = useGameStore((s) => s.settings.soundOn);
  const [revealed, setRevealed] = useState(false);
  const [seen, setSeen] = useState(false);
  const soundRef = useRef(soundOn);
  soundRef.current = soundOn;

  const reveal = useCallback(() => {
    setRevealed((was) => {
      if (!was) playSound("reveal", soundRef.current);
      return true;
    });
    setSeen(true);
  }, []);

  const conceal = useCallback(() => setRevealed(false), []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!REVEAL_KEYS.includes(e.key) || isTypingTarget(e.target)) return;
      e.preventDefault();
      if (!e.repeat) reveal();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (!REVEAL_KEYS.includes(e.key)) return;
      e.preventDefault();
      conceal();
    };
    const onVisibility = () => {
      if (document.hidden) conceal();
    };
    const onPointerOut = (e: PointerEvent) => {
      // Pointer left the browser window while held.
      if (!e.relatedTarget) conceal();
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("pointerup", conceal);
    window.addEventListener("pointercancel", conceal);
    window.addEventListener("pointerout", onPointerOut);
    window.addEventListener("blur", conceal);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("pointerup", conceal);
      window.removeEventListener("pointercancel", conceal);
      window.removeEventListener("pointerout", onPointerOut);
      window.removeEventListener("blur", conceal);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [reveal, conceal]);

  // Never leave a secret on screen when the card changes hands.
  useEffect(() => () => setRevealed(false), [playerName]);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    reveal();
  };

  const isMrWhite = secret.role === "mrwhite";
  const word = secret.word ?? "No word";
  const longWord = word.length > 11;

  // Role-colored faces. The cover stays identical for everyone; only the holder
  // ever sees the face, so roles stay private throughout the reveal sequence.
  const faceTone =
    secret.role === "civilian" ? "bg-lime" : secret.role === "imposter" ? "bg-signal" : "bg-lavender";
  const faceShadow =
    secret.role === "imposter"
      ? "shadow-[0_8px_0_0_var(--color-ink-deep),0_26px_44px_-24px_rgb(240_100_100/0.45)]"
      : secret.role === "mrwhite"
        ? "shadow-[0_8px_0_0_var(--color-ink-deep),0_26px_44px_-24px_rgb(169_155_239/0.4)]"
        : "shadow-[0_8px_0_0_var(--color-lavender),0_26px_44px_-24px_rgb(0_0_0/0.85)]";
  const roleLine =
    secret.role === "civilian"
      ? "You are a civilian. Describe it — don't say it."
      : secret.role === "imposter"
        ? "You are the imposter. Blend in."
        : "You are Mr. White. No word — listen and bluff.";

  return (
    <div className="flex w-full flex-col items-center gap-5 sm:gap-7">
      <div className="flex w-full items-center justify-between gap-3">
        <Eyebrow className="text-lavender">Secret card · {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}</Eyebrow>
        <Eyebrow>Level {String(level).padStart(2, "0")}</Eyebrow>
      </div>

      <div className="[perspective:1200px]">
        <div
          role="img"
          aria-label={`Secret card for ${playerName}. Press and hold to reveal. Release to hide.`}
          onPointerDown={onPointerDown}
          onContextMenu={(e) => e.preventDefault()}
          style={{ touchAction: "none", WebkitTouchCallout: "none" }}
          className="no-select relative mx-auto aspect-[3/4] w-[min(76vw,320px)] max-h-[50dvh] cursor-pointer"
        >
          {revealed ? (
            <motion.div
              key="face"
              initial={{ rotateY: -90, opacity: 0 }}
              animate={{ rotateY: 0, opacity: 1 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className={cx(
                "absolute inset-0 flex flex-col justify-between rounded-[26px] border-4 border-ink p-6 text-ink",
                faceTone,
                faceShadow,
              )}
            >
              <div className="flex items-center justify-between font-mono text-[10px] font-bold tracking-[0.12em] sm:text-[11px]">
                <span>ROLE</span>
                <span className="h-2.5 w-2.5 rounded-full bg-ink" />
              </div>
              <div className="flex flex-col gap-4">
                <span className="display text-[clamp(27px,7.5vw,48px)]">{roleLabel(secret.role)}</span>
                <span className="h-[3px] w-full bg-ink" />
                <span
                  className={cx(
                    "display",
                    longWord ? "text-[clamp(26px,7.5vw,46px)]" : "text-[clamp(36px,10.5vw,64px)]",
                    isMrWhite && "text-[clamp(26px,7vw,40px)]",
                  )}
                >
                  {isMrWhite ? "No word" : word}
                </span>
              </div>
              <div className="flex flex-col gap-1 font-mono text-[11px] font-bold leading-snug tracking-[0.04em]">
                {secret.hint && <span>{secret.hint.toUpperCase()}</span>}
                <span className="text-ink/70">{roleLine}</span>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="cover"
              initial={{ rotateY: 90, opacity: 0.6 }}
              animate={{ rotateY: 0, opacity: 1 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="absolute inset-0 flex select-none flex-col items-center justify-between rounded-[26px] border-4 border-ink bg-paper p-6 text-ink shadow-[0_8px_0_0_var(--color-ink-deep),0_26px_44px_-24px_rgb(0_0_0/0.9)]"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(135deg, rgb(21 23 25 / 0.06) 0 2px, transparent 2px 14px)",
              }}
            >
              <span className="flex w-full items-center justify-between gap-2 font-mono text-[10px] font-bold tracking-[0.12em] sm:text-[11px]">
                <span className="shrink-0">CONFIDENTIAL</span>
                <span className="min-w-0 truncate">{playerName.slice(0, 12).toUpperCase()}</span>
              </span>
              <MaskO className="h-[min(30vw,108px)] w-[min(26vw,94px)] drop-shadow-none" />
              <span className="flex flex-col items-center gap-2 text-center">
                <span className="display text-[clamp(26px,7.5vw,40px)]">Hold to reveal</span>
                <span className="font-mono text-[11px] font-bold tracking-[0.08em] text-ink/70">Release to hide</span>
              </span>
            </motion.div>
          )}
        </div>
      </div>

      <p className="flex items-center gap-2 text-center font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-paper-dim">
        <Eye size={14} />
        {revealed ? "Hiding the moment you let go" : "Press & hold the card, or hold Space"}
      </p>

      <Button
        variant="paper"
        size="lg"
        block
        className="max-w-md"
        disabled={!seen || revealed}
        onClick={onDone}
      >
        {!seen ? "Reveal your card first" : isLast ? "Done · start discussion" : "Done · next player"}
      </Button>
    </div>
  );
}
