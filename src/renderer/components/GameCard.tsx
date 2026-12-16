import React from 'react';
import { Play } from 'lucide-react';
import { GameRom } from '@shared/types';
import { getCoverImageUrl } from '../utils/coverArt';

interface GameCardProps {
  game: GameRom;
  onLaunch: (game: GameRom) => void;
  compact?: boolean;
  reduceMotion?: boolean;
}

const PLATFORM_META: Record<GameRom['platform'], { label: string; accent: string }> = {
  ps2: { label: 'PS2', accent: '#38bdf8' },
  ps1: { label: 'PS1', accent: '#a855f7' },
  gamecube: { label: 'GC / WII', accent: '#818cf8' },
  atari: { label: 'ATARI', accent: '#f59e0b' },
  xbox: { label: 'XBOX', accent: '#22c55e' },
};

export const GameCard: React.FC<GameCardProps> = ({
  game,
  onLaunch,
  compact = false,
  reduceMotion = false,
}) => {
  const coverUrl = getCoverImageUrl(game.coverPath, game.title, game.platform);
  const platform = PLATFORM_META[game.platform];
  const playTimeLabel =
    game.playTimeMinutes >= 60
      ? `${(game.playTimeMinutes / 60).toFixed(1)}h`
      : game.playTimeMinutes > 0
      ? `${game.playTimeMinutes}m`
      : null;

  return (
    <button
      type="button"
      data-nav-item
      onClick={() => onLaunch(game)}
      className={`${
        reduceMotion ? '' : 'console-tile '
      }group relative w-full text-left rounded-2xl overflow-hidden glass-panel border border-white/[0.11] hover:border-white/30 ${
        compact ? 'aspect-[4/3]' : 'aspect-[2/3]'
      }`}
    >
      {/* Full-bleed edge-to-edge console box art */}
      <img
        src={coverUrl}
        alt={game.title}
        loading="lazy"
        className={`absolute inset-0 w-full h-full object-cover ${
          reduceMotion
            ? ''
            : 'transition-transform duration-300 ease-out group-hover:scale-[1.035] group-focus-visible:scale-[1.035]'
        }`}
      />

      {/* Top specular reflection hairline & bottom cinema legibility scrim */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/45 to-transparent z-10" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#05070c]/96 via-[#05070c]/30 to-transparent" />

      {/* Focus / Hover Play Emblem */}
      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150 z-10 pointer-events-none">
        <div className="h-12 w-12 rounded-full bg-[#F4F7FB]/95 text-slate-950 flex items-center justify-center shadow-[0_12px_30px_rgba(0,0,0,0.75)]">
          <Play className="h-5 w-5 fill-current ml-0.5" />
        </div>
      </div>

      {/* Minimal Console Cover Overlay: Platform Pill + Optional Playtime + Crisp Title */}
      <div className="relative z-10 h-full w-full p-3.5 flex flex-col justify-between">
        <div className="flex items-start justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#06080e]/85 border border-white/22 text-[10px] lg:text-[11px] font-bold uppercase tracking-[0.12em] text-[#F4F7FB] shadow-[0_4px_12px_rgba(0,0,0,0.7)]">
            <span
              className="h-1.5 w-1.5 rounded-full shrink-0"
              style={{ backgroundColor: platform.accent }}
            />
            <span>{platform.label}</span>
          </span>
          {playTimeLabel && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#06080e]/85 border border-white/18 text-[10px] font-mono font-bold text-slate-200 shadow-[0_4px_12px_rgba(0,0,0,0.7)]">
              {playTimeLabel}
            </span>
          )}
        </div>

        <div className="min-w-0">
          <div
            className="text-base lg:text-lg font-extrabold tracking-tight text-[#F4F7FB] leading-snug line-clamp-2 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
            title={game.title}
          >
            {game.title}
          </div>
        </div>
      </div>
    </button>
  );
};
