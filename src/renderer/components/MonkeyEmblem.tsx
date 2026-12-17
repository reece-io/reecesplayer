import React, { useId } from 'react';

interface MonkeyEmblemProps {
  size?: number;
  className?: string;
  spinning?: boolean;
}

/**
 * Crisp HD vector monkey emblem crafted for the Reece's Player top-corner console badge.
 * Rotates smoothly via `.console-slow-spin` (GPU-composited transform, paused in reduceMotion/classic).
 */
export const MonkeyEmblem: React.FC<MonkeyEmblemProps> = ({
  size = 34,
  className = '',
  spinning = true,
}) => {
  const uid = useId().replace(/:/g, '');
  const ringGradId = `mk-ring-${uid}`;
  const furGradId = `mk-fur-${uid}`;
  const faceGradId = `mk-face-${uid}`;
  const visorGradId = `mk-visor-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`${spinning ? 'console-slow-spin' : ''} ${className}`}
    >
      <defs>
        <linearGradient id={ringGradId} x1="10" y1="10" x2="110" y2="110" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
          <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#A78BFA" stopOpacity="0.88" />
        </linearGradient>
        <radialGradient id={furGradId} cx="42%" cy="32%" r="65%">
          <stop offset="0%" stopColor="#5C4033" />
          <stop offset="55%" stopColor="#3B261C" />
          <stop offset="100%" stopColor="#1E130F" />
        </radialGradient>
        <linearGradient id={faceGradId} x1="36" y1="42" x2="84" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F5D3B3" />
          <stop offset="65%" stopColor="#DEAA7D" />
          <stop offset="100%" stopColor="#BA7F56" />
        </linearGradient>
        <linearGradient id={visorGradId} x1="32" y1="46" x2="88" y2="68" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.34" />
          <stop offset="55%" stopColor="#818CF8" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#0F172A" stopOpacity="0.85" />
        </linearGradient>
      </defs>

      {/* Precision Orbital Console Crest Ring */}
      <circle
        cx="60"
        cy="60"
        r="54"
        fill="rgba(7, 11, 20, 0.9)"
        stroke={`url(#${ringGradId})`}
        strokeWidth="2.6"
      />
      <path
        d="M20 42 A44 44 0 0 1 76 19"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M100 78 A44 44 0 0 1 44 101"
        stroke="#38BDF8"
        strokeWidth="2"
        strokeLinecap="round"
        strokeOpacity="0.7"
      />

      {/* Sculpted HD Vector Ears */}
      <circle cx="24" cy="58" r="14" fill={`url(#${furGradId})`} stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
      <circle cx="24" cy="58" r="8.2" fill="#D59B70" />
      <circle cx="24" cy="58" r="4.5" fill="#9E6240" opacity="0.65" />

      <circle cx="96" cy="58" r="14" fill={`url(#${furGradId})`} stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
      <circle cx="96" cy="58" r="8.2" fill="#D59B70" />
      <circle cx="96" cy="58" r="4.5" fill="#9E6240" opacity="0.65" />

      {/* Cranium Silhouette & Top Tuft */}
      <path
        d="M52 24 C56 17, 63 17, 67 23 C71 21, 74 25, 71 29 C84 33, 91 45, 90 61 C89 80, 77 95, 60 95 C43 95, 31 80, 30 61 C29 45, 37 33, 49 29 C46 25, 49 21, 52 24 Z"
        fill={`url(#${furGradId})`}
        stroke="rgba(255,255,255,0.2)"
        strokeWidth="1.4"
      />

      {/* Sculpted Face Mask & Snout */}
      <path
        d="M42 48 C42 40, 52 38, 60 44 C68 38, 78 40, 78 48 C81 55, 81 64, 78 69 C81 78, 72 90, 60 90 C48 90, 39 78, 42 69 C39 64, 39 55, 42 48 Z"
        fill={`url(#${faceGradId})`}
      />

      {/* Brow Shading & Architectural Specular Highlight */}
      <path
        d="M43 49 Q52 44 60 48 Q68 44 77 49"
        stroke="#7C4E34"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.65"
      />

      {/* Crisp Expressive Eyes with Glossy Catchlights */}
      <ellipse cx="49" cy="57" rx="5.2" ry="5.8" fill="#130D0B" />
      <circle cx="47.5" cy="55.2" r="2" fill="#FFFFFF" />
      <circle cx="51" cy="59" r="0.9" fill="#38BDF8" opacity="0.9" />

      <ellipse cx="71" cy="57" rx="5.2" ry="5.8" fill="#130D0B" />
      <circle cx="69.5" cy="55.2" r="2" fill="#FFFFFF" />
      <circle cx="73" cy="59" r="0.9" fill="#38BDF8" opacity="0.9" />

      {/* Subtle Sleek Optical Forehead Sheen */}
      <path
        d="M39 53 C46 50, 74 50, 81 53 C80 61, 74 63, 60 61 C46 63, 40 61, 39 53 Z"
        fill={`url(#${visorGradId})`}
        opacity="0.28"
      />

      {/* Nostrils & Warm Smile */}
      <ellipse cx="55" cy="70.5" rx="2.1" ry="1.4" transform="rotate(-14 55 70.5)" fill="#7A492E" />
      <ellipse cx="65" cy="70.5" rx="2.1" ry="1.4" transform="rotate(14 65 70.5)" fill="#7A492E" />
      <path
        d="M49 77.5 Q60 85 71 77.5"
        stroke="#6B3C23"
        strokeWidth="2.6"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M52 78.8 Q60 83 68 78.8"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="1"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
};
