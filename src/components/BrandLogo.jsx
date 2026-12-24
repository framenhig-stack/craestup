import { useId } from "react";

export function BrandLogo({ className = "", showWordmark = true, size = 36 }) {
  const gradientId = `craestup-step-${useId().replace(/:/g, "")}`;

  return (
    <span className={`group inline-flex min-w-0 items-center gap-2 ${className}`}>
      <svg
        aria-hidden="true"
        viewBox="0 0 48 48"
        overflow="visible"
        style={{ width: size, height: size }}
        className="shrink-0"
      >
        <defs>
          <linearGradient id={gradientId} x1="10.5" y1="36.5" x2="37.5" y2="23.5" gradientUnits="userSpaceOnUse">
            <stop stopColor="#4338CA" />
            <stop offset="1" stopColor="#6366F1" />
          </linearGradient>
        </defs>
        <path
          d="M10.5 36.5 H23.5 V23.5 H37.5"
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth="8.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          cx="33.5"
          cy="11.5"
          r="4.8"
          fill="#F59E0B"
          className="origin-center transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:-translate-y-[3.5px] group-hover:scale-[1.06] group-focus-visible:-translate-y-[3.5px] group-focus-visible:scale-[1.06] motion-reduce:transition-none motion-reduce:transform-none"
        />
      </svg>
      {showWordmark && (
        <span className="whitespace-nowrap text-slate-900">
          Craest<span className="text-indigo-600">Up<sup aria-hidden="true" className="ml-0.5 text-[0.58em] text-amber-500">✦</sup></span>
        </span>
      )}
    </span>
  );
}

export default BrandLogo;
