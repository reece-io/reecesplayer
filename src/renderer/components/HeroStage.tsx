import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Play } from 'lucide-react';
import { uiAudio } from '../utils/uiAudio';
import { AnimatedHeading } from './AnimatedHeading';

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

export const HeroStage: React.FC<HeroStageProps> = ({ item, reduceMotion = false }) => {
  const accentDot = item.accentColor || 'var(--accent-primary)';
  const compactMeta = item.metaPills.slice(0, 3);

  const backdropLayer = (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {item.artworkUrl ? (
        <img
          src={item.artworkUrl}
          alt=""
          aria-hidden="true"
          className="w-full h-full object-cover object-center opacity-34 scale-105 blur-[14px] saturate-110"
        />
      ) : null}
      <div
        className="absolute -right-24 -top-24 h-80 w-80 rounded-full blur-[96px] opacity-24"
        style={{ background: accentDot }}
      />
      {/* Cinema gradient scrims keep 10-foot typography crisp while letting ambient light through */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#06080d]/94 via-[#06080d]/70 to-[#06080d]/22" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#06080d]/88 via-transparent to-[#06080d]/24" />
    </div>
  );

  return (
    <section className="relative rounded-[28px] overflow-hidden border border-white/[0.12] bg-[#090c14]/48 backdrop-blur-[var(--glass-blur)] shadow-[0_24px_56px_-22px_rgba(0,0,0,0.82),inset_0_1px_0_rgba(255,255,255,0.16)] min-h-[296px] lg:min-h-[336px] flex items-end">
      {/* Damped Crossfading Ambient Backdrop */}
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
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="absolute inset-0"
          >
            {backdropLayer}
          </motion.div>
        </AnimatePresence>
      )}

      {/* Foreground 10-Foot Stage Content */}
      <div className="relative z-10 w-full p-7 lg:p-9 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-4 max-w-3xl min-w-0">
          <AnimatedHeading
            as="h1"
            size="hero"
            motionKey={item.id}
            reduceMotion={reduceMotion}
            title={item.title}
            eyebrow={
              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs lg:text-sm">
                <span className="inline-flex items-center gap-2 font-bold uppercase tracking-[0.15em] text-[#F4F7FB]">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: accentDot }}
                  />
                  <span>{item.badge}</span>
                </span>

                {compactMeta.length > 0 && (
                  <span className="text-slate-300/90 font-mono text-xs lg:text-sm">
                    {compactMeta.join('  ·  ')}
                  </span>
                )}
              </div>
            }
            subtitle={<p className="line-clamp-2 max-w-2xl">{item.description}</p>}
          />

          <div className="pt-1 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              data-nav-item
              onClick={() => {
                uiAudio.playConfirm();
                item.onPrimaryAction();
              }}
              className="console-btn px-7 py-3 rounded-2xl bg-[#F4F7FB] hover:bg-white text-slate-950 font-extrabold text-base lg:text-lg flex items-center gap-2.5"
            >
              <Play className="h-5 w-5 fill-current" />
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
                className="console-btn glass-pill px-6 py-3 rounded-2xl text-base lg:text-lg font-bold text-[#F4F7FB] hover:bg-white/[0.12] flex items-center gap-2.5"
              >
                <span>{item.secondaryLabel}</span>
                <ArrowRight className="h-5 w-5 text-slate-300" />
              </button>
            )}
          </div>
        </div>

        {/* Clean Framed Cover Art Preview on Wide Living-Room Screens */}
        {item.artworkUrl && (
          <div className="hidden lg:block shrink-0">
            <div
              className={`rounded-2xl overflow-hidden border border-white/[0.2] shadow-[0_22px_48px_-12px_rgba(0,0,0,0.9)] bg-[#07090e]/60 ${
                item.artworkAspect === 'wide'
                  ? 'w-80 aspect-video'
                  : item.artworkAspect === 'square'
                  ? 'w-44 aspect-square'
                  : 'w-44 aspect-[2/3]'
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
