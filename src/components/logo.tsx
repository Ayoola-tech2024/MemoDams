import Link from 'next/link';

export function Logo({ showText = true }: { showText?: boolean }) {
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-2.5 text-foreground transition-opacity hover:opacity-85"
      aria-label="MemoDams home"
    >
      <svg
        width="30"
        height="30"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 rounded-lg"
      >
        <rect width="64" height="64" rx="16" fill="#0F172A" />
        <rect x="18" y="29" width="28" height="21" rx="6" fill="#14B8A6" />
        <path
          d="M23 29V22C23 17.0294 27.0294 13 32 13C36.9706 13 41 17.0294 41 22V29"
          stroke="#2DD4BF"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <circle cx="32" cy="39" r="3.5" fill="#0F172A" />
      </svg>
      {showText && (
        <span className="font-display text-lg font-semibold tracking-tight text-foreground">
          MemoDams
        </span>
      )}
    </Link>
  );
}
