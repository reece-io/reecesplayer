import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Play, Sparkles } from 'lucide-react';
import { uiAudio } from '../utils/uiAudio';

export type HeroTone = 'cyan' | 'violet' | 'emerald' | 'amber' | 'rose';

export interface HeroItem {
  id: string;
  title: string;
  description: string;
  badge: string;
  badgeTone?: HeroTone;
  metaPills: string[];
  artworkUrl?: string | null;
  artworkAspect?: 'poster' | 'wide' | 'square';
  accentColor?: string;
  primaryLabel: string;
  onPrimaryAction: () => void;
  secondaryLabel?: string;
  onSecondaryAction?: () => void;
}

interface HeroStageProps {
  item: HeroItem;
  reduceMotion?: boolean;
}

const TONE_BADGE_STYLES: Record<HeroTone, string> = {
  cyan: 'bg-cyan-500/20 border-cyan-400/40 text-cyan-200',
  violet: 'bg-violet-500/20 border-violet-400/40 text-violet-200',
  emerald: 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200',
  amber: 'bg-amber-500/20 border-amber-400/40 text-amber-200',
  rose: 'bg-rose-500/20 border-rose-400/40 text-rose-200',
};

export const HeroStage: React.FC<HeroStageProps> = ({ item, reduceMotion = false }) => {
  const badgeStyle = TONE_BADGE_STYLES[item.badgeTone ?? 'cyan'];
  const glowColor = item.accentColor || 'var(--accent-primary)';

  const backdropLayer = (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {item.artworkUrl ? (
        <img
          src={item.artworkUrl}
          alt=""
          aria-hidden="true"
          className="w-full h-full object-cover object-center opacity-35 scale-105 blur-[18px] saturate-125"
        />
      ) : null}
      <div
        className="absolute -right-24 -top-24 h-96 w-96 rounded-full blur-[120px] opacity-30"
        style={{ background: glowColor }}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#080a0f] via-[#080a0f]/82 to-[#080a0f]/45" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#080a0f] via-transparent to-[#080a0f]/35" />
    </div>
  );

  return (
    <section className="relative rounded-[28px] overflow-hidden border border-white/[0.1] bg-[#080a0f] shadow-[0_28px_60px_-20px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.18)] min-h-[280px] lg:min-h-[320px] flex items-end">
      {/* Crossfading Full-Bleed Ambient Backdrop */}
      {reduceMotion ? (
        <div key={item.id} className="absolute inset-0">
          {backdropLayer}
        </div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={item.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="absolute inset-0"
          >
            {backdropLayer}
          </motion.div>
        </AnimatePresence>
      )}

      {/* Foreground Cinema Stage Content */}
      <div className="relative z-10 w-full p-7 lg:p-9 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-3.5 max-w-2xl min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold tracking-wider uppercase ${badgeStyle}`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{item.badge}</span>
            </span>

            {item.metaPills.map((pill) => (
              <span
                key={pill}
                className="px-2.5 py-1 rounded-full bg-white/[0.07] border border-white/[0.1] text-xs font-mono text-slate-200"
              >
                {pill}
              </span>
            ))}
          </div>

          <h1 className="text-3xl lg:text-4xl xl:text-5xl font-extrabold tracking-tight text-[#F1F5F9] leading-[1.08] truncate">
            {item.title}
          </h1>

          <p className="text-sm lg:text-base text-slate-300/95 leading-relaxed line-clamp-2">
            {item.description}
          </p>

          <div className="pt-1 flex flex-wrap items-center gap-3">
            <button
              type="button"
              data-nav-item
              onClick={() => {
                uiAudio.playConfirm();
                item.onPrimaryAction();
              }}
              className="px-6 py-3 rounded-2xl bg-[#F1F5F9] hover:bg-white text-slate-950 font-extrabold text-sm lg:text-base flex items-center gap-2.5 shadow-[0_12px_28px_-6px_rgba(241,245,249,0.35)] transition"
            >
              <Play className="h-4.5 w-4.5 fill-current" />
              <span>{item.primaryLabel}</span>
            </button>

            {item.secondaryLabel && item.onSecondaryAction && (
              <button
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playTabSwitch();
                  item.onSecondaryAction?.();
                }}
                className="glass-pill px-5 py-3 rounded-2xl text-sm lg:text-base font-semibold text-[#F1F5F9] hover:border-white/30 flex items-center gap-2 transition"
              >
                <span>{item.secondaryLabel}</span>
                <ArrowRight className="h-4 w-4 text-slate-300" />
              </button>
            )}
          </div>
        </div>

        {/* Optional Framed Cover Accent Card on Wide TV Viewports */}
        {item.artworkUrl && (
          <div className="hidden lg:block shrink-0">
            <div
              className={`rounded-2xl overflow-hidden border border-white/20 shadow-[0_24px_48px_-12px_rgba(0,0,0,0.85)] bg-black/40 ${
                item.artworkAspect === 'wide'
                  ? 'w-72 aspect-video'
                  : item.artworkAspect === 'square'
                  ? 'w-44 aspect-square'
                  : 'w-40 aspect-[2/3]'
              }`}
            >
              <img
                src={item.artworkUrl}
                alt={item.title}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
