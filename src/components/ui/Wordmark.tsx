/** 'garage' with a small checkered-flag motif, black and grey only. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg viewBox="0 0 3 2" className="h-[0.7em] w-[1.05em]" aria-hidden>
        <rect width="3" height="2" className="fill-tone-strong" />
        <path d="M0 0h1v1H0zM2 0h1v1H2zM1 1h1v1H1z" className="fill-ink" />
      </svg>
      <span className="font-display text-[1.375rem] leading-none font-semibold tracking-[0.02em] lowercase" style={{ fontStretch: "75%" }}>
        garage
      </span>
    </span>
  );
}
