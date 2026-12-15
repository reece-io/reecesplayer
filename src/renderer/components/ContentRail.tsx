import React from 'react';
import { ArrowRight } from 'lucide-react';
import { uiAudio } from '../utils/uiAudio';
import { AnimatedHeading } from './AnimatedHeading';
import { HeroTone } from './HeroStage';

export type RailAspect = '2:3' | '16:9' | '1:1';

export interface RailTileItem {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  badgeTone?: HeroTone;
  artworkUrl?: string | null;
  glyph?: React.ReactNode;
  accentColor?: string;
  progressPercent?: number;
  footerRight?: string;
  isGameCover?: boolean;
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
  reduceMotion?: boolean;
  onFocusItem?: (item: RailTileItem) => void;
  onSelectItem: (item: RailTileItem) => void;
}

const ASPECT_CLASSES: Record<RailAspect, { width: string; ratio: string }> = {
  '2:3': { width: 'w-44 lg:w-52 xl:w-56', ratio: 'aspect-[2/3]' },
  '16:9': { width: 'w-72 lg:w-80', ratio: 'aspect-video' },
  '1:1': { width: 'w-36 lg:w-44', ratio: 'aspect-square' },
};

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
  reduceMotion = false,
  onFocusItem,
  onSelectItem,
}) => {
  if (items.length === 0) return null;
  const dims = ASPECT_CLASSES[aspect];

  return (
    <section aria-labelledby={`rail-${id}`} className="space-y-3">
      <div className="flex items-end justify-between gap-4">
        <div className="flex items-baseline gap-3 min-w-0">
          <AnimatedHeading
            as="h2"
            size="section"
            title={title}
            icon={icon}
            motionKey={`rail-heading-${id}`}
            reduceMotion={reduceMotion}
          />
          {subtitle && (
            <span className="hidden sm:inline text-xs lg:text-sm font-mono text-slate-400 truncate">
              {subtitle}
            </span>
          )}
        </div>

        {actionLabel && onAction && (
          <button
            type="button"
            data-nav-item
            onClick={() => {
              uiAudio.playTabSwitch();
              onAction();
            }}
            className="console-btn text-sm lg:text-base font-bold text-slate-200 hover:text-white flex items-center gap-2 px-4 py-2 rounded-xl glass-pill shrink-0"
          >
            <span>{actionLabel}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Horizontal spatial rail with generous padding so focus halo + Z-lift never clip */}
      <div
        data-console-rail="true"
        className="flex gap-4 lg:gap-5 overflow-x-auto console-rail-scroll py-3.5 px-3 -mx-3"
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
                e.currentTarget.scrollIntoView({
                  behavior: reduceMotion ? 'auto' : 'smooth',
                  inline: 'center',
                  block: 'nearest',
                });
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
              {/* Edge-to-Edge Artwork or Smoked-Glass App Surface */}
              {item.artworkUrl ? (
                <img
                  src={item.artworkUrl}
                  alt={item.title}
                  loading="lazy"
                  className={`absolute inset-0 w-full h-full object-cover ${
                    reduceMotion
                      ? ''
                      : 'transition-transform duration-300 ease-out group-hover:scale-[1.035] group-focus-visible:scale-[1.035]'
                  }`}
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-[#161c2c]/86 via-[#0d111b]/88 to-[#07090e]/94">
                  <div
                    className="absolute -right-8 -top-8 h-28 w-28 rounded-full blur-2xl opacity-24 pointer-events-none"
                    style={{ backgroundColor: item.accentColor || 'var(--accent-primary)' }}
                  />
                </div>
              )}

              {/* Subtle Top Specular Hairline */}
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent z-10" />

              {/* High-Contrast Legibility Scrim */}
              <div
                className={`absolute inset-0 ${
                  isCover
                    ? 'bg-gradient-to-t from-[#05070c]/96 via-[#05070c]/32 to-transparent'
                    : item.artworkUrl
                    ? 'bg-gradient-to-t from-[#06080d]/95 via-[#06080d]/35 to-transparent'
                    : 'bg-gradient-to-t from-[#06080d]/92 via-transparent to-transparent'
                }`}
              />

              {isCover ? (
                /* Modern PS5 / Xbox Series X Game Cover: Edge-to-Edge Art + Subtle Platform Badge + Sculptural Title */
                <div className="relative z-10 h-full w-full p-3.5 lg:p-4 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    {item.badge ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#06080e]/74 backdrop-blur-md border border-white/18 text-[10px] lg:text-[11px] font-bold uppercase tracking-[0.12em] text-[#F4F7FB]">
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
                        : 'transition-transform duration-200 ease-out group-focus-visible:-translate-y-0.5 group-hover:-translate-y-0.5'
                    }`}
                  >
                    <div
                      className="text-base lg:text-lg font-extrabold tracking-tight text-[#F4F7FB] leading-snug line-clamp-2 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
                      title={item.title}
                    >
                      {item.title}
                    </div>
                  </div>
                </div>
              ) : (
                /* App / Media Tile: Glyph + Clean 10-Foot Title + Single Meta Line */
                <div className="relative z-10 h-full w-full p-4 flex flex-col justify-between">
                  {item.glyph ? (
                    <div className="h-11 w-11 rounded-xl bg-white/[0.09] border border-white/[0.14] flex items-center justify-center">
                      {item.glyph}
                    </div>
                  ) : (
                    <span />
                  )}

                  <div className="min-w-0">
                    <div
                      className="text-base lg:text-lg font-bold text-[#F4F7FB] truncate leading-snug"
                      title={item.title}
                    >
                      {item.title}
                    </div>
                    {compactMeta && (
                      <div className="text-xs lg:text-[13px] text-slate-300/85 truncate mt-0.5">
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
                    className="h-full bg-[#F4F7FB]"
                    style={{ width: `${Math.min(100, Math.max(4, item.progressPercent))}%` }}
                  />
                </div>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
};
