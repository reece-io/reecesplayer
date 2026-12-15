import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Play } from 'lucide-react';
import { uiAudio } from '../utils/uiAudio';
import { AnimatedHeading } from './AnimatedHeading';
import { TileArtwork, TileArtworkVariant } from './TileArtwork';
import { XboxButtonGlyph } from './XboxButtonGlyph';

export type HeroTone = 'cyan' | 'violet' | 'emerald' | 'amber' | 'rose';

export interface HeroItem {
  id: string;
  title: string;
  description: string;
  badge: string;
  badgeTone?: HeroTone;
  metaPills: string[];
  artworkUrl?: string | null;
  artworkVariant?: TileArtworkVariant;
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
          className="w-full h-full object-cover object-center opacity-44 scale-105 blur-[8px] saturate-120"
        />
      ) : item.artworkVariant ? (
        <div
          className={`absolute inset-0 ${
            reduceMotion ? '' : 'transition-transform duration-700 ease-out'
          }`}
        >
          <TileArtwork
            variant={item.artworkVariant}
            accentColor={item.accentColor}
            bannerMode
            reduceMotion={reduceMotion}
          />
        </div>
      ) : null}
      {/* Ambient spotlight bloom with gentle GPU drift */}
      <motion.div
        animate={
          reduceMotion
            ? undefined
            : {
                transform: [
                  'translate3d(0px, 0px, 0) scale(1)',
                  'translate3d(-18px, 12px, 0) scale(1.06)',
                  'translate3d(0px, 0px, 0) scale(1)',
                ],
              }
        }
        transition={reduceMotion ? undefined : { duration: 14, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -right-24 -top-24 h-96 w-96 rounded-full blur-[96px] opacity-26"
        style={{ background: accentDot }}
      />
      {/* Editorial cinema gradient scrims keep 10-foot typography razor-sharp while showcasing right-side art */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#05070d]/96 via-[#05070d]/72 to-[#05070d]/15" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#05070d]/90 via-transparent to-[#05070d]/22" />
    </div>
  );

  return (
    <section className="glass-panel relative rounded-[28px] overflow-hidden min-h-[304px] lg:min-h-[344px] flex items-end">
      {/* Crisp top-edge architectural light reflection */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/45 to-transparent z-20" />
      {/* Damped Crossfading Ambient Backdrop */}
      {reduceMotion ? (
        <div key={item.id} className="absolute inset-0">
          {backdropLayer}
        </div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={item.id}
            initial={{ opacity: 0, transform: 'scale(1.015)' }}
            animate={{ opacity: 1, transform: 'scale(1)' }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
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
                <span className="inline-flex items-center gap-2 font-bold uppercase tracking-[0.15em] text-[#F8FAFC]">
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
              className="console-btn px-7 py-3 rounded-2xl bg-[#F8FAFC] hover:bg-white text-slate-950 font-extrabold text-base lg:text-lg flex items-center gap-3"
            >
              <XboxButtonGlyph button="A" size="sm" />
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
                className="console-btn glass-pill px-6 py-3 rounded-2xl text-base lg:text-lg font-bold text-[#F8FAFC] hover:bg-white/[0.12] flex items-center gap-2.5"
              >
                <span>{item.secondaryLabel}</span>
                <ArrowRight className="h-5 w-5 text-slate-300" />
              </button>
            )}
          </div>
        </div>

        {/* Clean Framed Cover Art Preview on Wide Living-Room Screens */}
        {item.artworkUrl && (
          <motion.div
            key={`art-${item.id}`}
            initial={reduceMotion ? false : { opacity: 0, transform: 'scale(0.96) translate3d(8px, 0, 0)' }}
            animate={{ opacity: 1, transform: 'scale(1) translate3d(0, 0, 0)' }}
            transition={reduceMotion ? { duration: 0 } : { duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            className="hidden lg:block shrink-0"
          >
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
          </motion.div>
        )}
      </div>
    </section>
  );
};
