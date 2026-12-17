import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { uiAudio } from '../utils/uiAudio';
import { AnimatedHeading } from './AnimatedHeading';
import { HeroTone } from './HeroStage';
import { TileArtwork, TileArtworkVariant } from './TileArtwork';

export type RailAspect = '2:3' | '16:9' | '1:1';

export interface RailTileItem {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  badgeTone?: HeroTone;
  artworkUrl?: string | null;
  artworkVariant?: TileArtworkVariant;
  glyph?: React.ReactNode;
  accentColor?: string;
  progressPercent?: number;
  footerRight?: string;
  isGameCover?: boolean;
  statusLabel?: string;
  statusTone?: 'ready' | 'setup' | 'neutral';
}

interface ContentRailProps {
  id: string;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  aspect: RailAspect;
  actionLabel?: string;
  onAction?: () => void;
  items: RailTileItem[];
  activeId?: string | null;
  staggerIndex?: number;
  reduceMotion?: boolean;
  onFocusItem?: (item: RailTileItem) => void;
  onSelectItem: (item: RailTileItem) => void;
}

const ASPECT_CLASSES: Record<RailAspect, { width: string; ratio: string }> = {
  '2:3': { width: 'w-44 lg:w-52 xl:w-56', ratio: 'aspect-[2/3]' },
  '16:9': { width: 'w-72 lg:w-80', ratio: 'aspect-video' },
  '1:1': { width: 'w-36 lg:w-44', ratio: 'aspect-square' },
};

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

export const ContentRail: React.FC<ContentRailProps> = ({
  id,
  title,
  subtitle,
  icon,
  aspect,
  actionLabel,
  onAction,
  items,
  activeId,
  staggerIndex = 0,
  reduceMotion = false,
  onFocusItem,
  onSelectItem,
}) => {
  const scrollRafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (scrollRafRef.current !== null) {
        cancelAnimationFrame(scrollRafRef.current);
      }
    };
  }, []);

  if (items.length === 0) return null;
  const dims = ASPECT_CLASSES[aspect];
  const hasActiveItem = Boolean(activeId && items.some((i) => i.id === activeId));

  const centerRailTile = (tileEl: HTMLElement) => {
    if (scrollRafRef.current !== null) {
      cancelAnimationFrame(scrollRafRef.current);
    }
    scrollRafRef.current = requestAnimationFrame(() => {
      scrollRafRef.current = null;
      const rail = tileEl.closest<HTMLElement>('[data-console-rail="true"]');
      if (!rail) {
        tileEl.scrollIntoView({
          behavior: reduceMotion ? 'auto' : 'smooth',
          inline: 'center',
          block: 'nearest',
        });
        return;
      }
      const railRect = rail.getBoundingClientRect();
      const tileRect = tileEl.getBoundingClientRect();
      const targetLeft =
        rail.scrollLeft + (tileRect.left - railRect.left) - (railRect.width - tileRect.width) / 2;
      const maxScroll = Math.max(0, rail.scrollWidth - rail.clientWidth);
      const clamped = Math.max(0, Math.min(maxScroll, targetLeft));
      if (Math.abs(rail.scrollLeft - clamped) < 2) return;
      rail.scrollTo({
        left: clamped,
        behavior: reduceMotion ? 'auto' : 'smooth',
      });
    });
  };

  const sectionContent = (
    <>
      <div className="flex flex-wrap items-center gap-3.5">
        <div className="flex items-center gap-3 min-w-0">
          <span
            aria-hidden="true"
            className={`h-2 w-2 rounded-full shrink-0 transition-opacity duration-150 ${
              hasActiveItem ? 'bg-[#F8FAFC] opacity-100' : 'bg-white/25 opacity-60'
            }`}
          />
          <AnimatedHeading
            as="h2"
            size="section"
            title={title}
            icon={icon}
            motionKey={`rail-heading-${id}`}
            reduceMotion={reduceMotion}
          />
        </div>

        {actionLabel && onAction && (
          <button
            type="button"
            data-nav-item
            onClick={() => {
              uiAudio.playTabSwitch();
              onAction();
            }}
            className="console-btn glass-pill text-sm lg:text-base font-bold text-[#F8FAFC] hover:text-white flex items-center gap-2 px-4 py-2 rounded-xl border border-white/22 bg-white/[0.08] hover:bg-white/[0.15] backdrop-blur-[var(--glass-pill-blur)] shrink-0"
          >
            <span>{actionLabel}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        )}

        {subtitle && (
          <span className="hidden sm:inline text-xs lg:text-sm font-mono text-slate-400 truncate">
            {subtitle}
          </span>
        )}
      </div>

      {/* Horizontal spatial rail with generous padding so focus halo + Z-lift never clip */}
      <div
        data-console-rail="true"
        className="console-rail-row flex overflow-x-auto console-rail-scroll py-5 px-5 -mx-5"
      >
        {items.map((item) => {
          const isHighlighted = activeId === item.id;
          const isCover = Boolean(item.isGameCover && item.artworkUrl);
          const compactMeta = [item.badge, item.subtitle || item.footerRight]
            .filter(Boolean)
            .slice(0, 2)
            .join(' · ');

          return (
            <button
              key={item.id}
              type="button"
              data-nav-item
              onFocus={(e) => {
                centerRailTile(e.currentTarget);
                onFocusItem?.(item);
              }}
              onMouseEnter={() => onFocusItem?.(item)}
              onClick={() => {
                uiAudio.playConfirm();
                onSelectItem(item);
              }}
              className={`console-tile group relative shrink-0 ${dims.width} ${dims.ratio} rounded-2xl overflow-hidden text-left glass-panel border ${
                isHighlighted ? 'border-white/35' : 'border-white/[0.11] hover:border-white/28'
              }`}
            >
              {/* Edge-to-Edge Artwork, Bespoke Console TileArtwork, or Smoked-Glass Fallback */}
              {item.artworkUrl ? (
                <img
                  src={item.artworkUrl}
                  alt={item.title}
                  loading="lazy"
                  className={`absolute inset-0 w-full h-full object-cover ${
                    reduceMotion
                      ? ''
                      : 'transition-transform duration-[220ms] [transition-timing-function:cubic-bezier(0.23,1,0.32,1)] group-hover:scale-[1.03] group-focus-visible:scale-[1.03]'
                  }`}
                />
              ) : item.artworkVariant ? (
                <TileArtwork
                  variant={item.artworkVariant}
                  accentColor={item.accentColor}
                  active={isHighlighted}
                  reduceMotion={reduceMotion}
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-[#161d2f]/34 via-[#0d121e]/40 to-[#06080e]/48">
                  <div
                    className="absolute -right-8 -top-8 h-32 w-32 rounded-full blur-2xl opacity-26 pointer-events-none"
                    style={{ backgroundColor: item.accentColor || 'var(--accent-primary)' }}
                  />
                  <div
                    className="absolute -left-10 -bottom-10 h-24 w-24 rounded-full blur-2xl opacity-12 pointer-events-none"
                    style={{ backgroundColor: item.accentColor || '#f8fafc' }}
                  />
                </div>
              )}

              {/* Crisp Top Specular Reflection Hairline */}
              <div className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/45 to-transparent z-10" />

              {/* High-Contrast Translucent Legibility Scrim */}
              <div
                className={`absolute inset-0 ${
                  isCover
                    ? 'bg-gradient-to-t from-[#05070c]/88 via-[#05070c]/26 to-transparent'
                    : item.artworkUrl
                    ? 'bg-gradient-to-t from-[#06080d]/84 via-[#06080d]/26 to-transparent'
                    : 'bg-gradient-to-t from-[#06080d]/62 via-[#06080d]/14 to-transparent'
                }`}
              />

              {isCover ? (
                /* Modern PS5 / Xbox Series X Game Cover: Edge-to-Edge Art + Subtle Platform Badge + Sculptural Title */
                <div className="console-tile-titles relative z-10 h-full w-full p-3.5 lg:p-4 flex flex-col justify-between">
                  <div className="console-tile-extra-meta flex items-start justify-between gap-2">
                    {item.badge ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#06080e]/85 border border-white/22 text-[10px] lg:text-[11px] font-bold uppercase tracking-[0.12em] text-[#F8FAFC] shadow-[0_4px_12px_rgba(0,0,0,0.7)]">
                        <span
                          className="h-1.5 w-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.accentColor || 'var(--accent-primary)' }}
                        />
                        <span>{item.badge}</span>
                      </span>
                    ) : (
                      <span />
                    )}
                  </div>

                  <div
                    className={`min-w-0 ${
                      reduceMotion
                        ? ''
                        : 'transition-transform duration-[180ms] [transition-timing-function:cubic-bezier(0.23,1,0.32,1)] group-focus-visible:-translate-y-0.5 group-hover:-translate-y-0.5'
                    }`}
                  >
                    <div
                      className="text-base lg:text-lg font-extrabold tracking-tight text-[#F8FAFC] leading-snug line-clamp-2 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
                      title={item.title}
                    >
                      {item.title}
                    </div>
                  </div>
                </div>
              ) : (
                /* Rich App / Station / Media Tile: Glyph + Optional Status Pill + Clean 10-Foot Title + Single Meta Line */
                <div className="console-tile-titles relative z-10 h-full w-full p-4 flex flex-col justify-between">
                  <div className="console-tile-extra-meta flex items-start justify-between gap-2">
                    {item.glyph ? (
                      <div className="h-11 w-11 rounded-xl bg-white/[0.09] border border-white/[0.15] flex items-center justify-center shrink-0">
                        {item.glyph}
                      </div>
                    ) : (
                      <span />
                    )}

                    {item.statusLabel && (
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-mono font-bold uppercase tracking-wider shrink-0 ${
                          item.statusTone === 'ready'
                            ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                            : item.statusTone === 'setup'
                            ? 'bg-amber-500/18 border-amber-400/40 text-amber-200'
                            : 'bg-white/[0.08] border-white/16 text-slate-200'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            item.statusTone === 'ready'
                              ? 'bg-emerald-400'
                              : item.statusTone === 'setup'
                              ? 'bg-amber-400'
                              : 'bg-slate-300'
                          }`}
                        />
                        <span>{item.statusLabel}</span>
                      </span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <div
                      className="text-base lg:text-lg font-extrabold tracking-tight text-[#F8FAFC] truncate leading-snug drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]"
                      title={item.title}
                    >
                      {item.title}
                    </div>
                    {compactMeta && (
                      <div className="console-tile-extra-meta text-xs lg:text-[13px] text-slate-200/90 truncate mt-0.5 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
                        {compactMeta}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Subtle Active Focus Bottom Luminous Bar */}
              <div
                className={`pointer-events-none absolute inset-x-4 bottom-0 h-[2px] rounded-full transition-opacity duration-150 z-20 ${
                  isHighlighted
                    ? 'opacity-90'
                    : 'opacity-0 group-focus-visible:opacity-95 group-hover:opacity-60'
                }`}
                style={{
                  background: `linear-gradient(90deg, transparent, ${
                    item.accentColor || '#f8fafc'
                  }, transparent)`,
                }}
              />

              {/* Clean Bottom Progress Line for Resumable Media */}
              {typeof item.progressPercent === 'number' && item.progressPercent > 0 && (
                <div className="absolute inset-x-0 bottom-0 h-1.5 bg-white/15 z-20">
                  <div
                    className="h-full bg-[#F8FAFC]"
                    style={{ width: `${Math.min(100, Math.max(4, item.progressPercent))}%` }}
                  />
                </div>
              )}
            </button>
          );
        })}
      </div>
    </>
  );

  if (reduceMotion) {
    return (
      <section aria-labelledby={`rail-${id}`} className="console-rail-section space-y-2.5">
        {sectionContent}
      </section>
    );
  }

  return (
    <motion.section
      aria-labelledby={`rail-${id}`}
      initial={{ opacity: 0, transform: 'translate3d(0, 12px, 0) scale(0.992)' }}
      animate={{ opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' }}
      transition={{
        duration: 0.22,
        delay: Math.min(0.24, staggerIndex * 0.045),
        ease: EASE_OUT,
      }}
      className="console-rail-section space-y-2.5"
    >
      {sectionContent}
    </motion.section>
  );
};
