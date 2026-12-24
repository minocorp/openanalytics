export function Logo() {
  return (
    <span className="flex items-center gap-2 text-base font-semibold tracking-tight">
      <svg viewBox="0 0 24 24" className="size-6 text-pen" aria-hidden>
        <path
          d="M12 3.5A8.5 8.5 0 1 0 20.5 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <circle cx="18" cy="6" r="2.75" fill="currentColor" />
      </svg>
      OpenAnalytics
    </span>
  )
}
