import { copy } from "@/lib/copy"

/** Placeholder floral mark. Swap this SVG for the licensed “C + flores” logo. */
export function FloralMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="31" fill="#112F4A" />
      <path
        d="M24 44c8 1 16-4 16-14 0-6-3-10-8-11"
        fill="none"
        stroke="#F7F2EC"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <g fill="#F48A8A">
        <ellipse cx="40" cy="22" rx="3.2" ry="6" transform="rotate(-20 40 22)" />
        <ellipse cx="46" cy="27" rx="3.2" ry="6" transform="rotate(40 46 27)" />
        <ellipse cx="44" cy="34" rx="3.2" ry="6" transform="rotate(90 44 34)" />
        <ellipse cx="36" cy="33" rx="3.2" ry="6" transform="rotate(150 36 33)" />
        <ellipse cx="34" cy="26" rx="3.2" ry="6" transform="rotate(210 34 26)" />
      </g>
      <circle cx="40" cy="28" r="2.2" fill="#F7F2EC" />
    </svg>
  )
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-3 text-ink">
      <FloralMark />
      <span className="leading-none">
        <span className="block whitespace-nowrap font-serif text-xl italic tracking-tight sm:text-2xl">Cátia Sofia</span>
        {compact ? null : (
          <span className="mt-1 block font-button text-[0.68rem] uppercase tracking-[0.28em] text-muted">
            {copy.meta.wordmark}
          </span>
        )}
      </span>
    </span>
  )
}
