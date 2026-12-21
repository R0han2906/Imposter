import { cx } from "./ui";

/** The masked "O": a face-shaped lime shell with a single visor slit. The hidden identity, drawn as a mark. */
export function MaskO({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 60 74"
      aria-hidden="true"
      className={cx("inline-block h-[0.74em] w-[0.62em] shrink-0 align-baseline", className)}
    >
      <path
        d="M30 0C46.5 0 60 8.5 60 27V42C60 61 47 74 30 74C13 74 0 61 0 42V27C0 8.5 13.5 0 30 0Z"
        fill="var(--color-lime)"
      />
      <rect x="9" y="28" width="42" height="13" rx="6.5" fill="var(--color-ink)" />
      <rect x="9" y="28" width="42" height="13" rx="6.5" fill="none" />
    </svg>
  );
}

/** Large brand lockup used on the landing screen. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <h1
      aria-label="IMPOSTER"
      className={cx("display flex select-none items-baseline whitespace-nowrap leading-[0.92]", className)}
    >
      <span aria-hidden="true">IMP</span>
      <span aria-hidden="true" className="mx-[0.015em] translate-y-[0.02em]">
        <MaskO />
      </span>
      <span aria-hidden="true">STER</span>
    </h1>
  );
}
