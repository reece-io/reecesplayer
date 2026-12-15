import React from 'react';
import { motion } from 'framer-motion';
import { Clock, Play } from 'lucide-react';
import { GameRom } from '@shared/types';
import { getCoverImageUrl } from '../utils/coverArt';

interface GameCardProps {
  game: GameRom;
  onLaunch: (game: GameRom) => void;
  compact?: boolean;
  reduceMotion?: boolean;
}

const PLATFORM_BADGES: Record<GameRom['platform'], { label: string; color: string }> = {
  ps2: { label: 'PS2', color: 'bg-sky-500/25 text-sky-300 border-sky-400/40' },
  ps1: { label: 'PS1', color: 'bg-purple-500/25 text-purple-300 border-purple-400/40' },
  gamecube: { label: 'GC', color: 'bg-indigo-500/25 text-indigo-300 border-indigo-400/40' },
  atari: { label: 'ATARI', color: 'bg-amber-500/25 text-amber-300 border-amber-400/40' },
  xbox: { label: 'XBOX', color: 'bg-emerald-500/25 text-emerald-300 border-emerald-400/40' },
};

function formatSize(bytes: number): string {
  if (!bytes) return '';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
  return `${mb.toFixed(0)} MB`;
}

export const GameCard: React.FC<GameCardProps> = ({
  game,
  onLaunch,
  compact = false,
  reduceMotion = false,
}) => {
  const coverUrl = getCoverImageUrl(game.coverPath, game.title, game.platform);
  const badge = PLATFORM_BADGES[game.platform];
  const cardClassName = `${
    reduceMotion ? '' : 'console-tile '
  }group relative text-left rounded-2xl overflow-hidden glass-panel border border-white/[0.1] hover:border-cyan-400/50 transition-colors focus:outline-none`;

  const cardBody = (
    <>
      <div className={`relative w-full overflow-hidden ${compact ? 'aspect-[4/3]' : 'aspect-[3/4]'}`}>
        <img
          src={coverUrl}
          alt={game.title}
          loading="lazy"
          className={`w-full h-full object-cover ${
            reduceMotion ? '' : 'transition-transform duration-500 group-hover:scale-105'
          }`}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080a0f] via-[#080a0f]/30 to-transparent" />

        <span
          className={`absolute top-2.5 left-2.5 text-[11px] font-bold px-2 py-0.5 rounded-full border backdrop-blur-md ${badge.color}`}
        >
          {badge.label}
        </span>

        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="h-12 w-12 rounded-full bg-cyan-400 text-slate-950 flex items-center justify-center shadow-[0_0_24px_rgba(34,211,238,0.8)]">
            <Play className="h-5 w-5 fill-current ml-0.5" />
          </div>
        </div>
      </div>

      <div className="p-3.5">
        <div className="text-base font-bold text-[#F1F5F9] truncate" title={game.title}>
          {game.title}
        </div>
        <div className="mt-1 flex items-center justify-between text-xs text-slate-400">
          <span className="font-mono uppercase">{game.extension.replace('.', '')}</span>
          {game.playTimeMinutes > 0 ? (
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {game.playTimeMinutes}m
            </span>
          ) : (
            <span>{formatSize(game.sizeBytes)}</span>
          )}
        </div>
      </div>
    </>
  );

  if (reduceMotion) {
    return (
      <button
        type="button"
        data-nav-item
        onClick={() => onLaunch(game)}
        className={cardClassName}
      >
        {cardBody}
      </button>
    );
  }

  return (
    <motion.button
      type="button"
      data-nav-item
      whileHover={{ y: -5, scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 380, damping: 24 }}
      onClick={() => onLaunch(game)}
      className={cardClassName}
    >
      {cardBody}
    </motion.button>
  );
};
