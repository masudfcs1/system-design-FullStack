import React from "react";

interface BrandLogoProps {
  compact?: boolean;
  className?: string;
}

export function BrandLogo({ compact = false, className = "" }: BrandLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {/* Bespoke geometric architectural mark: interlocking system nodes / forged S-bridge */}
      <span className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950 shadow-[0_1px_2px_rgba(0,0,0,0.16)] ring-1 ring-black/10 dark:ring-white/15 transition-transform duration-200 group-hover:scale-[1.03]">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          {/* Top-left to top-right architectural beam */}
          <path
            d="M4.5 7.5C4.5 5.84315 5.84315 4.5 7.5 4.5H19.5V8.5H8.5V10.5H16.5C18.1569 10.5 19.5 11.8431 19.5 13.5V16.5C19.5 18.1569 18.1569 19.5 16.5 19.5H4.5V15.5H15.5V13.5H7.5C5.84315 13.5 4.5 12.1569 4.5 10.5V7.5Z"
            fill="currentColor"
          />
          {/* Precision signal anchor node */}
          <rect
            x="4.5"
            y="15.5"
            width="4"
            height="4"
            rx="1"
            fill="#2563EB"
            className="dark:fill-blue-600"
          />
        </svg>
      </span>

      {!compact && (
        <span className="flex items-baseline gap-1.5">
          <span className="text-[15px] font-semibold tracking-[-0.03em] text-zinc-950 dark:text-zinc-50">
            System<span className="font-normal text-zinc-500 dark:text-zinc-400">Forge</span>
          </span>
        </span>
      )}
    </span>
  );
}
