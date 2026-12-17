import React from 'react';
import { ProfileAvatarId } from '@shared/types';

export const PROFILE_AVATARS: Array<{
  id: ProfileAvatarId;
  label: string;
  characterName: string;
  gradient: string;
  accent: string;
}> = [
  {
    id: 'nebula-prism',
    label: 'Nebula Prism',
    characterName: 'Astro Pilot',
    gradient: 'linear-gradient(145deg, #071b34 0%, #0ea5e9 46%, #4f46e5 100%)',
    accent: '#38bdf8',
  },
  {
    id: 'emerald-crest',
    label: 'Emerald Crest',
    characterName: 'Cyber Guardian',
    gradient: 'linear-gradient(145deg, #052218 0%, #10b981 48%, #047857 100%)',
    accent: '#34d399',
  },
  {
    id: 'crimson-visor',
    label: 'Crimson Visor',
    characterName: 'Neon Racer',
    gradient: 'linear-gradient(145deg, #270713 0%, #f43f5e 48%, #9f1239 100%)',
    accent: '#fb7185',
  },
  {
    id: 'amber-spark',
    label: 'Amber Spark',
    characterName: 'Solar Phoenix',
    gradient: 'linear-gradient(145deg, #271504 0%, #f59e0b 48%, #c2410c 100%)',
    accent: '#fbbf24',
  },
  {
    id: 'violet-orbit',
    label: 'Violet Orbit',
    characterName: 'Astral Mystic',
    gradient: 'linear-gradient(145deg, #1b0a33 0%, #a855f7 50%, #4338ca 100%)',
    accent: '#c084fc',
  },
  {
    id: 'arctic-wave',
    label: 'Arctic Wave',
    characterName: 'Frost Fox',
    gradient: 'linear-gradient(145deg, #05202a 0%, #2dd4bf 48%, #0284c7 100%)',
    accent: '#5eead4',
  },
];

interface ProfileAvatarProps {
  avatarId: ProfileAvatarId;
  name: string;
  customAvatarPath?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  animated?: boolean | 'focus-only';
  reduceMotion?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg' | 'xl', string> = {
  sm: 'h-9 w-9 rounded-xl',
  md: 'h-12 w-12 rounded-2xl',
  lg: 'h-24 w-24 rounded-[26px]',
  xl: 'h-28 w-28 lg:h-32 lg:w-32 rounded-[32px]',
};

function renderAnimatedCharacter(avatarId: ProfileAvatarId, accent: string): React.ReactNode {
  switch (avatarId) {
    case 'nebula-prism':
      // Astro Pilot: orbital helmet + glowing prism visor + rotating star ring
      return (
        <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
          <g className="avatar-anim-orbit">
            <circle
              cx="50"
              cy="50"
              r="38"
              fill="none"
              stroke="#ffffff"
              strokeOpacity="0.24"
              strokeWidth="1.5"
              strokeDasharray="6 6"
            />
            <circle cx="84" cy="34" r="3" fill="#e0f2fe" />
            <circle cx="17" cy="68" r="2.2" fill={accent} />
          </g>
          <g className="avatar-anim-float">
            {/* Shoulders / Suit */}
            <path
              d="M22 92 C24 72 36 66 50 66 C64 66 76 72 78 92 Z"
              fill="#0b1222"
              fillOpacity="0.88"
              stroke="#f8fafc"
              strokeOpacity="0.35"
              strokeWidth="1.8"
            />
            {/* Helmet */}
            <circle
              cx="50"
              cy="44"
              r="22"
              fill="#0f172a"
              stroke="#f8fafc"
              strokeWidth="2.4"
            />
            {/* Visor */}
            <rect
              x="34"
              y="35"
              width="32"
              height="17"
              rx="8.5"
              fill={accent}
              fillOpacity="0.9"
              stroke="#ffffff"
              strokeWidth="1.6"
            />
            <g className="avatar-anim-sweep">
              <path d="M39 40 L49 40 L44 48 L36 48 Z" fill="#ffffff" fillOpacity="0.55" />
            </g>
            {/* Helmet antenna */}
            <line x1="72" y1="30" x2="72" y2="44" stroke="#f8fafc" strokeWidth="2" strokeLinecap="round" />
            <circle cx="72" cy="27" r="2.8" fill="#ffffff" className="avatar-anim-pulse" />
          </g>
        </svg>
      );

    case 'emerald-crest':
      // Cyber Guardian: sculpted Spartan/Mecha visor + pulsing chest core
      return (
        <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
          <g className="avatar-anim-orbit">
            <polygon
              points="50,8 88,29 88,71 50,92 12,71 12,29"
              fill="none"
              stroke="#ffffff"
              strokeOpacity="0.18"
              strokeWidth="1.6"
            />
          </g>
          <g className="avatar-anim-float">
            <path
              d="M20 92 L28 70 L50 64 L72 70 L80 92 Z"
              fill="#062019"
              stroke="#ecfdf5"
              strokeOpacity="0.4"
              strokeWidth="1.8"
            />
            <polygon points="50,70 57,78 50,86 43,78" fill={accent} className="avatar-anim-pulse" />
            {/* Armored Helm */}
            <path
              d="M30 34 C30 22 40 16 50 16 C60 16 70 22 70 34 L67 57 C62 63 56 65 50 65 C44 65 38 63 33 57 Z"
              fill="#0b1f1a"
              stroke="#f8fafc"
              strokeWidth="2.3"
            />
            {/* Tactical T-Visor */}
            <path
              d="M35 37 L65 37 L61 46 L53 46 L50 53 L47 46 L39 46 Z"
              fill={accent}
              stroke="#ffffff"
              strokeWidth="1.4"
              className="avatar-anim-pulse"
            />
          </g>
        </svg>
      );

    case 'crimson-visor':
      // Neon Racer: sleek hooded cyber silhouette + twin glowing eyes + speed streaks
      return (
        <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
          <g className="avatar-anim-sweep">
            <line x1="10" y1="28" x2="36" y2="28" stroke="#fda4af" strokeOpacity="0.5" strokeWidth="2" strokeLinecap="round" />
            <line x1="66" y1="68" x2="90" y2="68" stroke="#fda4af" strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" />
          </g>
          <g className="avatar-anim-float">
            <path
              d="M21 92 C24 72 36 65 50 65 C64 65 76 72 79 92 Z"
              fill="#190812"
              stroke="#ffe4e6"
              strokeOpacity="0.35"
              strokeWidth="1.8"
            />
            {/* Sleek Hood */}
            <path
              d="M27 48 C27 25 38 16 50 16 C62 16 73 25 73 48 L67 64 L50 68 L33 64 Z"
              fill="#12060d"
              stroke="#f8fafc"
              strokeWidth="2.3"
            />
            {/* Dual Cyber Visor Band */}
            <path
              d="M34 40 L48 43 L48 47 L35 46 Z"
              fill="#ffffff"
              className="avatar-anim-pulse"
            />
            <path
              d="M66 40 L52 43 L52 47 L65 46 Z"
              fill={accent}
              className="avatar-anim-pulse"
            />
          </g>
        </svg>
      );

    case 'amber-spark':
      // Solar Phoenix: stylized golden guardian crest + floating wings + solar halo
      return (
        <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
          <g className="avatar-anim-orbit">
            <circle
              cx="50"
              cy="44"
              r="30"
              fill="none"
              stroke="#fde68a"
              strokeOpacity="0.32"
              strokeWidth="1.8"
              strokeDasharray="10 5"
            />
          </g>
          <g className="avatar-anim-float">
            {/* Phoenix Crest Wings */}
            <path
              d="M16 52 L34 38 L38 56 L22 64 Z"
              fill="#fef3c7"
              fillOpacity="0.82"
            />
            <path
              d="M84 52 L66 38 L62 56 L78 64 Z"
              fill="#fef3c7"
              fillOpacity="0.82"
            />
            {/* Body */}
            <path
              d="M30 90 L38 66 L50 60 L62 66 L70 90 Z"
              fill="#1c1106"
              stroke="#fef3c7"
              strokeWidth="1.8"
            />
            {/* Head */}
            <polygon
              points="50,18 65,36 58,58 42,58 35,36"
              fill="#1c1106"
              stroke="#ffffff"
              strokeWidth="2.3"
            />
            <polygon points="41,38 48,42 41,45" fill={accent} className="avatar-anim-pulse" />
            <polygon points="59,38 52,42 59,45" fill={accent} className="avatar-anim-pulse" />
            <polygon points="50,45 53,51 50,54 47,51" fill="#ffffff" />
          </g>
        </svg>
      );

    case 'violet-orbit':
      // Astral Mystic: hooded starlight mage + orbiting twin moons + glowing third-eye crystal
      return (
        <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
          <g className="avatar-anim-orbit">
            <ellipse
              cx="50"
              cy="50"
              rx="40"
              ry="20"
              transform="rotate(-24 50 50)"
              fill="none"
              stroke="#e9d5ff"
              strokeOpacity="0.32"
              strokeWidth="1.5"
            />
            <circle cx="85" cy="36" r="3.4" fill="#f3e8ff" />
            <circle cx="16" cy="64" r="2.6" fill={accent} />
          </g>
          <g className="avatar-anim-float">
            <path
              d="M23 92 C26 73 37 66 50 66 C63 66 74 73 77 92 Z"
              fill="#140926"
              stroke="#f3e8ff"
              strokeOpacity="0.38"
              strokeWidth="1.8"
            />
            {/* Mystic Hood */}
            <path
              d="M50 14 L72 44 L63 65 L37 65 L28 44 Z"
              fill="#160a2c"
              stroke="#ffffff"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Astral Crystal */}
            <polygon
              points="50,26 56,35 50,44 44,35"
              fill={accent}
              stroke="#ffffff"
              strokeWidth="1.3"
              className="avatar-anim-pulse"
            />
            {/* Glowing Eyes */}
            <circle cx="42" cy="51" r="2.6" fill="#ffffff" className="avatar-anim-pulse" />
            <circle cx="58" cy="51" r="2.6" fill="#ffffff" className="avatar-anim-pulse" />
          </g>
        </svg>
      );

    case 'arctic-wave':
    default:
      // Frost Fox: geometric cryo-fox mascot + aurora halo + glowing eyes
      return (
        <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
          <g className="avatar-anim-pulse">
            <circle cx="50" cy="48" r="34" fill={accent} fillOpacity="0.16" />
          </g>
          <g className="avatar-anim-float">
            <path
              d="M24 92 C27 73 38 66 50 66 C62 66 73 73 76 92 Z"
              fill="#071e29"
              stroke="#ccfbf1"
              strokeOpacity="0.4"
              strokeWidth="1.8"
            />
            {/* Fox Ears */}
            <polygon points="28,40 26,16 44,30" fill="#0b2634" stroke="#ffffff" strokeWidth="2.2" strokeLinejoin="round" />
            <polygon points="72,40 74,16 56,30" fill="#0b2634" stroke="#ffffff" strokeWidth="2.2" strokeLinejoin="round" />
            <polygon points="31,35 30,22 40,30" fill={accent} fillOpacity="0.7" />
            <polygon points="69,35 70,22 60,30" fill={accent} fillOpacity="0.7" />
            {/* Face */}
            <polygon
              points="28,40 50,27 72,40 64,61 50,67 36,61"
              fill="#0a202d"
              stroke="#ffffff"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Eyes */}
            <ellipse cx="41" cy="46" rx="3.5" ry="2.4" fill="#ffffff" className="avatar-anim-pulse" />
            <ellipse cx="59" cy="46" rx="3.5" ry="2.4" fill="#ffffff" className="avatar-anim-pulse" />
            <polygon points="50,55 53,58 50,61 47,58" fill={accent} />
          </g>
        </svg>
      );
  }
}

export const ProfileAvatar: React.FC<ProfileAvatarProps> = ({
  avatarId,
  name,
  customAvatarPath,
  size = 'lg',
  animated = true,
  reduceMotion = false,
  className = '',
}) => {
  const preset = PROFILE_AVATARS.find((a) => a.id === avatarId) ?? PROFILE_AVATARS[0];
  const initial = (name.trim().charAt(0) || 'P').toUpperCase();
  const animMode =
    reduceMotion || animated === false
      ? 'false'
      : animated === 'focus-only'
      ? 'focus-only'
      : 'true';

  if (customAvatarPath) {
    return (
      <div
        className={`relative overflow-hidden border border-white/28 shadow-[0_14px_34px_rgba(0,0,0,0.65)] shrink-0 ${SIZE_CLASSES[size]} ${className}`}
      >
        <img
          src={`local-media://file?path=${encodeURIComponent(customAvatarPath)}`}
          alt={name}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      data-avatar-animated={animMode}
      className={`relative overflow-hidden border border-white/30 flex items-center justify-center shadow-[0_16px_38px_rgba(0,0,0,0.62),inset_0_1px_0_rgba(255,255,255,0.45)] shrink-0 ${SIZE_CLASSES[size]} ${className}`}
      style={{ background: preset.gradient }}
    >
      {/* Subtle diagonal specular reflection */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(132deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.03) 34%, transparent 56%)',
        }}
      />
      <div className="relative z-10 h-full w-full p-0.5">
        {renderAnimatedCharacter(preset.id, preset.accent)}
      </div>
      {/* Tiny corner initial badge on lg/xl avatars */}
      {(size === 'lg' || size === 'xl') && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2 left-2.5 px-1.5 py-0.5 rounded-md bg-black/55 border border-white/20 text-[10px] font-mono font-extrabold text-white/95 leading-none"
        >
          {initial}
        </span>
      )}
    </div>
  );
};
