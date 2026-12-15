import React from 'react';
import { ArrowRight, Play } from 'lucide-react';
import { uiAudio } from '../utils/uiAudio';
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

const BADGE_CLASSES: Record<HeroTone, string> = {
  cyan: 'bg-cyan-500/25 border-cyan-400/45 text-cyan-200',
  violet: 'bg-violet-500/25 border-violet-400/45 text-violet-200',
  emerald: 'bg-emerald-500/25 border-emerald-400/45 text-emerald-200',
  amber: 'bg-amber-500/25 border-amber-400/45 text-amber-200',
  rose: 'bg-rose-500/25 border-rose-400/45 text-rose-200',
};

const ASPECT_CLASSES: Record<RailAspect, { width: string; ratio: string }> = {
  '2:3': { width: 'w-40 lg:w-44 xl:w-48', ratio: 'aspect-[2/3]' },
  '16:9': { width: 'w-64 lg:w-72 xl:w-80', ratio: 'aspect-video' },
  '1:1': { width: 'w-36 lg:w-40', ratio: 'aspect-square' },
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
    <section aria-labelledby={`rail-${id}`} className="space-y-2.5">
      <div className="flex items-baseline justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          {icon && <span className="shrink-0">{icon}</span>}
          <h2
            id={`rail-${id}`}
            className="text-base lg:text-lg font-bold tracking-wide text-[#F1F5F9] truncate"
          >
            {title}
          </h2>
          {subtitle && (
            <span className="hidden sm:inline text-xs font-mono text-slate-400 truncate">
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
            className="text-xs lg:text-sm font-semibold text-slate-300 hover:text-cyan-300 transition flex items-center gap-1.5 px-2.5 py-1 rounded-xl shrink-0"
          >
            <span>{actionLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Horizontal spatial rail with extra vertical padding so Z-axis lift & focus glow never clip */}
      <div
        data-console-rail="true"
        className="flex gap-4 overflow-x-auto console-rail-scroll py-3 px-2 -mx-2"
      >
        {items.map((item) => {
          const isHighlighted = activeId === item.id;
          const badgeClass = BADGE_CLASSES[item.badgeTone ?? 'cyan'];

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
                isHighlighted ? 'border-white/35' : 'border-white/[0.09] hover:border-white/25'
              } focus:outline-none`}
            >
              {/* Artwork or Ambient Accent Surface */}
              {item.artworkUrl ? (
                <img
                  src={item.artworkUrl}
                  alt={item.title}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-[#131929] via-[#0c101b] to-[#080a0f]">
                  <div
                    className="absolute -right-8 -top-8 h-28 w-28 rounded-full blur-2xl opacity-30 group-hover:opacity-50 transition-opacity pointer-events-none"
                    style={{ backgroundColor: item.accentColor || 'var(--accent-primary)' }}
                  />
                </div>
              )}

              {/* Legibility Scrim */}
              <div
                className={`absolute inset-0 ${
                  item.artworkUrl
                    ? 'bg-gradient-to-t from-[#080a0f] via-[#080a0f]/45 to-black/15'
                    : 'bg-gradient-to-t from-[#080a0f]/95 via-transparent to-transparent'
                }`}
              />

              {/* Top Specular Highlight & Optional Badge */}
              <div className="relative z-10 h-full w-full p-3.5 flex flex-col justify-between">
                <div className="flex items-start justify-between gap-2">
                  {item.badge ? (
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border backdrop-blur-md ${badgeClass}`}
                    >
                      {item.badge}
                    </span>
                  ) : item.glyph ? (
                    <div className="h-10 w-10 rounded-xl bg-white/[0.08] border border-white/15 flex items-center justify-center backdrop-blur-md">
                      {item.glyph}
                    </div>
                  ) : (
                    <span />
                  )}

                  <span className="h-8 w-8 rounded-full bg-[#F1F5F9]/95 text-slate-950 flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity shadow-lg">
                    <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                  </span>
                </div>

                <div className="space-y-1 min-w-0">
                  {item.glyph && item.badge && (
                    <div className="mb-1.5">{item.glyph}</div>
                  )}
                  <div
                    className="text-sm lg:text-[15px] font-bold text-[#F1F5F9] truncate leading-snug"
                    title={item.title}
                  >
                    {item.title}
                  </div>
                  {(item.subtitle || item.footerRight) && (
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300/85">
                      <span className="truncate">{item.subtitle}</span>
                      {item.footerRight && (
                        <span className="font-mono text-slate-400 shrink-0">
                          {item.footerRight}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Optional Resume Progress Bar */}
              {typeof item.progressPercent === 'number' && item.progressPercent > 0 && (
                <div className="absolute inset-x-0 bottom-0 h-1 bg-white/15 z-20">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 to-violet-400"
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
