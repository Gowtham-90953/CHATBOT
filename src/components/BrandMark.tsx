export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width={compact ? 28 : 32}
        height={compact ? 28 : 32}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="36" height="36" rx="9" fill="#1D4ED8" />
        <path
          d="M18 8L7 13.5L18 19L29 13.5L18 8Z"
          fill="#FFFFFF"
        />
        <path
          d="M11 16.8V22.8C11 24.4 14.1 26.5 18 26.5C21.9 26.5 25 24.4 25 22.8V16.8L18 20.4L11 16.8Z"
          fill="#BFDBFE"
        />
        <rect x="27" y="14.5" width="2" height="8" rx="1" fill="#FFFFFF" />
      </svg>
      <span
        className={`font-display font-bold tracking-tight text-slate-900 ${
          compact ? 'text-[15px]' : 'text-[17px]'
        }`}
      >
        Smart Campus AI
      </span>
    </span>
  );
}
