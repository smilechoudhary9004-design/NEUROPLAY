import { BRAND } from '@/src/config/brand';

interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className = '' }: BrandMarkProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="np-hex-stroke" x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#9B5CF6" />
            <stop offset="55%" stopColor="#5AA5CD" />
            <stop offset="100%" stopColor="#27E6EC" />
          </linearGradient>
          <linearGradient id="np-n-fill" x1="9" y1="9" x2="23" y2="23" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F1EFFA" />
            <stop offset="100%" stopColor="#27E6EC" />
          </linearGradient>
        </defs>
        <path
          d="M16 2.5L27.7 9.25V22.75L16 29.5L4.3 22.75V9.25L16 2.5Z"
          fill="#120C1F"
          stroke="url(#np-hex-stroke)"
          strokeWidth="1.75"
        />
        <path
          d="M11 22V10L21 22V10"
          stroke="url(#np-n-fill)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="font-display text-lg font-bold tracking-[0.14em] text-[#F1EFFA]">
        {BRAND.name}
      </span>
    </span>
  );
}
