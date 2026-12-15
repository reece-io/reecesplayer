import React, { useId } from 'react';

interface AppLogoProps {
  size?: number;
  className?: string;
  withFrame?: boolean;
}

/**
 * Sleek, minimalist geometric console emblem for Reece's Player.
 * Architectural split-prism play blade nested inside a precision orbital arc.
 * Matches build/icon.ico, build/icon.png, and public/icon.png 1:1.
 */
export const AppLogo: React.FC<AppLogoProps> = ({
  size = 44,
  className = '',
  withFrame = true,
}) => {
  const uid = useId().replace(/:/g, '');
  const bgId = `rp-bg-${uid}`;
  const bladeId = `rp-blade-${uid}`;
  const accentId = `rp-accent-${uid}`;
  const rimId = `rp-rim-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="12" y1="8" x2="108" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#131b2e" />
          <stop offset="55%" stopColor="#0a0f1c" />
          <stop offset="100%" stopColor="#05070d" />
        </linearGradient>
        <linearGradient id={bladeId} x1="36" y1="26" x2="92" y2="92" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#DBEAFE" />
        </linearGradient>
        <linearGradient id={accentId} x1="28" y1="24" x2="92" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#818CF8" />
        </linearGradient>
        <linearGradient id={rimId} x1="14" y1="10" x2="106" y2="110" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="rgba(255,255,255,0.48)" />
          <stop offset="45%" stopColor="rgba(56,189,248,0.28)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0.08)" />
        </linearGradient>
      </defs>

      {withFrame && (
        <>
          {/* Architectural Obsidian Monolith Squircle */}
          <rect x="6" y="6" width="108" height="108" rx="28" fill={`url(#${bgId})`} />
          {/* Subtle top-left diagonal glass sheen */}
          <path
            d="M34 6 H86 C101.464 6 114 18.536 114 34 V46 C82 54 44 64 6 78 V34 C6 18.536 18.536 6 34 6 Z"
            fill="rgba(255,255,255,0.05)"
          />
          {/* Crisp Outer Specular Rim */}
          <rect
            x="6.75"
            y="6.75"
            width="106.5"
            height="106.5"
            rx="27.25"
            stroke={`url(#${rimId})`}
            strokeWidth="1.5"
          />
        </>
      )}

      {/* Minimalist Broken Precision Ring */}
      <path
        d="M31 31 A41 41 0 0 1 89 31"
        stroke="rgba(248,250,252,0.28)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M89 89 A41 41 0 0 1 31 89"
        stroke={`url(#${accentId})`}
        strokeWidth="2.8"
        strokeLinecap="round"
        opacity="0.9"
      />

      {/* Secondary Refracted Cyan Prism Facet (Architectural Depth) */}
      <path
        d="M37 33 L49 40 V80 L37 87 Z"
        fill={`url(#${accentId})`}
        opacity="0.92"
      />

      {/* Primary Pure-White Sculpted Prism Play Chevron */}
      <path
        d="M53 34.5 L90.5 56.5 C93.2 58.1 93.2 61.9 90.5 63.5 L53 85.5 L53 71.5 L73 60 L53 48.5 Z"
        fill={`url(#${bladeId})`}
      />
    </svg>
  );
};
