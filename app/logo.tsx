// LacakPasien logo: a short journey on a track, two steps done and the current one ringed,
// the same "you are here" dot as the family timeline. Flat, one colour family, no medical cross.
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true" className="shrink-0">
        <path d="M5 21 L14 16.5 L24 11.5" stroke="var(--color-care)" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.45" />
        <circle cx="5" cy="21" r="2.8" fill="var(--color-care)" />
        <circle cx="14" cy="16.5" r="2.8" fill="var(--color-care)" />
        <circle cx="24" cy="11.5" r="6" fill="var(--color-care-soft)" />
        <circle cx="24" cy="11.5" r="3.2" fill="var(--color-care-deep)" />
      </svg>
      <span className="text-lg font-semibold text-care-deep">LacakPasien</span>
    </span>
  );
}
