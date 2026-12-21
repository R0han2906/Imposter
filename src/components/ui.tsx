"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { useEffect } from "react";
import { useGameStore } from "@/lib/gameStore";
import { playSound } from "@/lib/sound";

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

type Variant = "lime" | "paper" | "signal" | "ghost";
type Size = "sm" | "md" | "lg" | "xl";

const VARIANT: Record<Variant, string> = {
  lime: "tactile tactile-lime",
  paper: "tactile tactile-paper",
  signal: "tactile tactile-signal",
  ghost: "tactile tactile-ghost",
};

/*
 * Sizes use min-height (not a fixed height) and grow their type at sm+, so labels
 * never clip on a 320px screen and still feel generous on desktop.
 */
const SIZE: Record<Size, string> = {
  sm: "min-h-9 px-3 py-1.5 text-[11px] gap-1.5",
  md: "min-h-11 px-4 py-2 text-[12px] sm:text-[13px] gap-2",
  lg: "min-h-[50px] px-4 py-2.5 text-[13px] sm:min-h-14 sm:px-6 sm:text-[15px] gap-2.5",
  xl: "min-h-[56px] px-5 py-3 text-[15px] sm:min-h-16 sm:px-8 sm:text-[17px] gap-3",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  block?: boolean;
  silent?: boolean;
}

/** Tactile button with optional tap sound. Sound respects the master toggle. */
export function Button({ variant = "lime", size = "md", block, silent, className, onClick, children, ...rest }: ButtonProps) {
  const soundOn = useGameStore((s) => s.settings.soundOn);
  return (
    <button
      type="button"
      className={cx(
        VARIANT[variant],
        SIZE[size],
        "inline-flex max-w-full items-center justify-center text-center font-mono font-bold uppercase leading-[1.15] tracking-[0.05em]",
        block && "w-full",
        className,
      )}
      onClick={(event) => {
        if (!silent) playSound("tap", soundOn);
        onClick?.(event);
      }}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx("eyebrow text-paper-dim", className)}>{children}</p>;
}

export function Toggle({
  checked,
  onChange,
  label,
  hint,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  hint?: string;
  disabled?: boolean;
}) {
  const soundOn = useGameStore((s) => s.settings.soundOn);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => {
        playSound("tap", soundOn);
        onChange(!checked);
      }}
      className="flex w-full items-center justify-between gap-4 rounded-soft py-2 text-left disabled:opacity-40"
    >
      <span className="min-w-0">
        <span className="block text-[15px] font-semibold text-paper">{label}</span>
        {hint && <span className="mt-0.5 block text-xs leading-snug text-paper-dim">{hint}</span>}
      </span>
      <span
        className={cx(
          "relative h-7 w-12 shrink-0 rounded-[12px] border-2 border-paper transition-colors duration-150",
          checked ? "bg-lime" : "bg-ink",
        )}
      >
        <motion.span
          className={cx("absolute top-[3px] h-4 w-4 rounded-[7px]", checked ? "bg-ink" : "bg-paper")}
          animate={{ left: checked ? 26 : 3 }}
          transition={{ type: "spring", stiffness: 500, damping: 32 }}
        />
      </span>
    </button>
  );
}

export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  ariaLabel,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  ariaLabel: string;
}) {
  const soundOn = useGameStore((s) => s.settings.soundOn);
  return (
    <div role="radiogroup" aria-label={ariaLabel} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={String(option.value)}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => {
              playSound("tap", soundOn);
              onChange(option.value);
            }}
            className={cx(
              "min-h-10 rounded-soft border-2 px-3 py-2 font-mono text-[12px] font-bold uppercase tracking-[0.06em] transition-[background-color,border-color,color,transform] duration-150",
              active
                ? "-translate-y-px border-lime bg-lime text-ink shadow-[0_5px_0_0_var(--color-ink-deep)]"
                : "border-paper/40 bg-transparent text-paper hover:-translate-y-px hover:border-paper",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  eyebrow,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink-deep/85 sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="panel flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-b-none rounded-t-[26px] sm:max-w-2xl sm:rounded-[26px]"
            initial={{ y: 48, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 48, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 34 }}
          >
            <header className="flex items-start justify-between gap-4 border-b-2 border-paper/20 px-5 py-4 sm:px-6">
              <div>
                {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
                <h2 className="display mt-1 text-3xl text-paper sm:text-4xl">{title}</h2>
              </div>
              <Button variant="ghost" size="sm" aria-label="Close" onClick={onClose} className="!px-2">
                <X size={16} />
              </Button>
            </header>
            <div className="overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
