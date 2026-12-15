import React from 'react';
import { ProfileAvatarId } from '@shared/types';

export const PROFILE_AVATARS: Array<{
  id: ProfileAvatarId;
  label: string;
  gradient: string;
  accent: string;
}> = [
  {
    id: 'nebula-prism',
    label: 'Nebula Prism',
    gradient: 'linear-gradient(135deg, #0ea5e9 0%, #3b82f6 52%, #6366f1 100%)',
    accent: '#38bdf8',
  },
  {
    id: 'emerald-crest',
    label: 'Emerald Crest',
    gradient: 'linear-gradient(135deg, #10b981 0%, #22c55e 52%, #059669 100%)',
    accent: '#34d399',
  },
  {
    id: 'crimson-visor',
    label: 'Crimson Visor',
    gradient: 'linear-gradient(135deg, #f43f5e 0%, #e11d48 52%, #9f1239 100%)',
    accent: '#fb7185',
  },
  {
    id: 'amber-spark',
    label: 'Amber Spark',
    gradient: 'linear-gradient(135deg, #f59e0b 0%, #f97316 52%, #d97706 100%)',
    accent: '#fbbf24',
  },
  {
    id: 'violet-orbit',
    label: 'Violet Orbit',
    gradient: 'linear-gradient(135deg, #a855f7 0%, #8b5cf6 52%, #6366f1 100%)',
    accent: '#c084fc',
  },
  {
    id: 'arctic-wave',
    label: 'Arctic Wave',
    gradient: 'linear-gradient(135deg, #2dd4bf 0%, #06b6d4 52%, #0284c7 100%)',
    accent: '#5eead4',
  },
];

interface ProfileAvatarProps {
  avatarId: ProfileAvatarId;
  name: string;
  customAvatarPath?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg' | 'xl', string> = {
  sm: 'h-9 w-9 rounded-xl text-sm',
  md: 'h-12 w-12 rounded-2xl text-base',
  lg: 'h-24 w-24 rounded-[26px] text-3xl',
  xl: 'h-28 w-28 lg:h-32 lg:w-32 rounded-[32px] text-4xl',
};

export const ProfileAvatar: React.FC<ProfileAvatarProps> = ({
  avatarId,
  name,
  customAvatarPath,
  size = 'lg',
  className = '',
}) => {
  const preset = PROFILE_AVATARS.find((a) => a.id === avatarId) ?? PROFILE_AVATARS[0];
  const initial = (name.trim().charAt(0) || 'P').toUpperCase();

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
      className={`relative overflow-hidden border border-white/28 flex items-center justify-center font-extrabold text-white shadow-[0_16px_38px_rgba(0,0,0,0.62),inset_0_1px_0_rgba(255,255,255,0.45)] shrink-0 ${SIZE_CLASSES[size]} ${className}`}
      style={{ background: preset.gradient }}
    >
      {/* Subtle geometric specular crest behind initial */}
      <svg
        viewBox="0 0 100 100"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
        aria-hidden="true"
      >
        <circle cx="80" cy="20" r="38" fill="#ffffff" fillOpacity="0.22" />
        <path d="M0 78 Q50 56 100 72 L100 100 L0 100 Z" fill="#05070d" fillOpacity="0.28" />
      </svg>
      <span className="relative z-10 drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)] tracking-tight">
        {initial}
      </span>
    </div>
  );
};
