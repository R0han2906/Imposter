"use client";

import { motion } from "framer-motion";
import { ArrowRight, Hand, Vote } from "lucide-react";
import { useEffect } from "react";
import { Button, Eyebrow } from "./ui";
import { isTypingTarget } from "@/lib/keys";

/**
 * Neutral handoff screen. It names only the next holder, never their role, and never
 * shows anything that happened before. Enter or Space continues.
 */
export function PassDeviceScreen({
  name,
  eyebrow,
  kind,
  onContinue,
}: {
  name: string;
  eyebrow: string;
  kind: "reveal" | "vote";
  onContinue: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onContinue();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onContinue]);

  const label = kind === "reveal" ? "Start reveal" : "Start vote";

  return (
    <motion.section
      key={`pass-${kind}-${name}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="relative mx-auto flex w-full max-w-4xl flex-1 flex-col justify-between gap-8 px-5 pb-10 pt-8 sm:gap-10 sm:px-10 sm:pb-12 sm:pt-16"
    >
      <div className="flex flex-col gap-4">
        <Eyebrow className="text-lavender">{eyebrow}</Eyebrow>
        <h2 className="display display-hero">
          Pass the
          <br />
          device
        </h2>
      </div>

      <div className="flex flex-col gap-5 rounded-l-2xl border-l-[6px] border-lime pl-5 sm:pl-8">
        <p className="flex items-center gap-2 font-mono text-[12px] font-bold uppercase tracking-[0.12em] text-paper-dim">
          {kind === "reveal" ? <Hand size={15} /> : <Vote size={15} />}
          {kind === "reveal" ? "Hand the device to" : "Hand the device to, for a secret vote"}
        </p>
        <motion.p
          key={name}
          initial={{ y: 18, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 420, damping: 34 }}
          className="display display-xl text-lime"
        >
          {name}
        </motion.p>
        <p className="max-w-md text-[15px] leading-relaxed text-paper-dim">
          Make sure nobody else is looking. Nothing shown on this screen belongs to anyone but {name}.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button variant="lime" size="xl" onClick={onContinue} className="w-full sm:w-auto sm:min-w-[260px]">
          {label} <ArrowRight size={20} />
        </Button>
        <span className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-paper-dim">
          Press Enter or Space
        </span>
      </div>
    </motion.section>
  );
}
