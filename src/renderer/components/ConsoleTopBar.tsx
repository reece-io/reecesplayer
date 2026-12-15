import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Cloud,
  CloudLightning,
  CloudRain,
  CloudSnow,
  Film,
  Gamepad2,
  Globe,
  Home,
  Joystick,
  Maximize2,
  Minimize2,
  Minus,
  Moon,
  MousePointerClick,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import {
  ClockFormat,
  HardwareProfileId,
  HardwareTierId,
  NavTab,
} from '@shared/types';
import { HARDWARE_PROFILES } from '@shared/defaults';
import { WeatherData } from '../hooks/useWeather';
import { uiAudio } from '../utils/uiAudio';
import { AppLogo } from './AppLogo';
import { XboxButtonGlyph } from './XboxButtonGlyph';

export type RibbonTabId = 'home' | 'vault' | 'media' | 'stream' | 'games';

interface ConsoleTopBarProps {
  activeTab: NavTab;
  onCycleTab: (delta: number) => void;
  missingEmulatorsCount: number;
  connectedGamepad: string | null;
  virtualCursorEnabled: boolean;
  onToggleVirtualCursor: () => void;
  hardwareProfile: HardwareProfileId;
  effectiveHardwareTier: HardwareTierId;
  showWeatherWidget: boolean;
  clockFormat: ClockFormat;
  weather: WeatherData & { refresh: () => void };
  reduceMotion: boolean;
  appVersion: string;
  onOpenHardwareSettings: () => void;
  onOpenGuideMenu: () => void;
  onOpenControlCenter: () => void;
}

const HUB_TABS: Array<{
  id: RibbonTabId;
  label: string;
  badge?: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'vault', label: 'Retro Vault', icon: Gamepad2 },
  { id: 'media', label: '4K Media', icon: Film },
  { id: 'stream', label: 'Stream Portal', icon: Globe },
  { id: 'games', label: 'Browser Games', icon: Joystick },
];

function WeatherGlyph({ code, isDay }: { code: number; isDay: boolean }) {
  if (code === 0) {
    return isDay ? (
      <Sun className="h-4 w-4 text-slate-200" />
    ) : (
      <Moon className="h-4 w-4 text-slate-300" />
    );
  }
  if (code >= 95) return <CloudLightning className="h-4 w-4 text-slate-200" />;
  if (code >= 71 && code <= 86) return <CloudSnow className="h-4 w-4 text-slate-200" />;
  if (code >= 51 && code <= 82) return <CloudRain className="h-4 w-4 text-slate-200" />;
  return <Cloud className="h-4 w-4 text-slate-300" />;
}

/** Isolated clock leaf so ConsoleTopBar never re-renders on clock ticks */
const ConsoleClock: React.FC<{ clockFormat: ClockFormat }> = React.memo(({ clockFormat }) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  const timeString = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: clockFormat !== '24h',
  });

  return (
    <div className="px-2 py-1 text-base font-bold font-mono tracking-tight text-[#F8FAFC]">
      {timeString}
    </div>
  );
});

const ConsoleTopBarInner: React.FC<ConsoleTopBarProps> = ({
  activeTab,
  onCycleTab,
  missingEmulatorsCount,
  connectedGamepad,
  virtualCursorEnabled,
  onToggleVirtualCursor,
  hardwareProfile,
  effectiveHardwareTier,
  showWeatherWidget,
  clockFormat,
  weather,
  reduceMotion,
  appVersion,
  onOpenHardwareSettings,
  onOpenGuideMenu,
  onOpenControlCenter,
}) => {
  const [isMaximized, setIsMaximized] = useState(false);
  const ribbonScrollRef = useRef<HTMLDivElement | null>(null);
  const tabItemRefs = useRef<Record<string, HTMLSpanElement | null>>({});

  useEffect(() => {
    window.electronAPI?.window.isMaximized().then(setIsMaximized).catch(() => undefined);
    const unsub = window.electronAPI?.window.onMaximizedChange(setIsMaximized);
    return () => unsub?.();
  }, []);

  // Resolve active ribbon item (Engine Setup maps under Retro Vault)
  const effectiveRibbonTab: RibbonTabId =
    activeTab === 'setup'
      ? 'vault'
      : activeTab === 'settings'
      ? 'home'
      : activeTab;

  // Dynamically scroll & center the active app pill so it NEVER clips or gets half-cut-off
  useEffect(() => {
    const centerActivePill = (instant = false) => {
      const container = ribbonScrollRef.current;
      const activeEl = tabItemRefs.current[effectiveRibbonTab];
      if (!container || !activeEl) return;

      const targetLeft =
        activeEl.offsetLeft - (container.clientWidth - activeEl.offsetWidth) / 2;
      const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
      const clampedLeft = Math.max(0, Math.min(maxScroll, targetLeft));

      container.scrollTo({
        left: clampedLeft,
        behavior: instant || reduceMotion ? 'auto' : 'smooth',
      });
    };

    const rafId = requestAnimationFrame(() => centerActivePill(false));
    const onResize = () => centerActivePill(true);
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [effectiveRibbonTab, reduceMotion]);

  const activeTierPreset =
    HARDWARE_PROFILES[effectiveHardwareTier] ?? HARDWARE_PROFILES['balanced-1030'];
  const profileLabel =
    hardwareProfile === 'auto'
      ? `Auto · ${activeTierPreset.shortLabel}`
      : activeTierPreset.shortLabel;

  return (
    <header className="app-drag console-safe-x h-[76px] flex items-center justify-between gap-3 border-b border-white/[0.09] bg-[#07090e]/74 backdrop-blur-[10px] select-none z-40 shrink-0">
      {/* Left: App Logo Guide & Settings Trigger */}
      <div className="app-no-drag flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          data-nav-item
          aria-label="Open Xbox Guide and Settings Menu"
          title={`Open Xbox Guide & Settings (Xbox Button / Home / Shift+Tab) — Reece's Player v${appVersion}`}
          onClick={() => {
            uiAudio.playMenuOpen();
            onOpenGuideMenu();
          }}
          className="console-btn glass-pill h-11 w-11 rounded-2xl flex items-center justify-center hover:bg-white/[0.12] shrink-0 p-1"
        >
          <AppLogo size={34} />
        </button>
      </div>

      {/* Center: Bumper-Only App Selection Ribbon (LB / RB clickable for mouse; tab labels strictly non-clickable) */}
      <div className="app-no-drag flex-1 min-w-0 flex items-center justify-center gap-2 px-1">
        <button
          type="button"
          tabIndex={-1}
          data-bumper-button="true"
          aria-label="Previous App (LB)"
          title="Previous App (LB)"
          onClick={() => {
            uiAudio.playTabSwitch();
            onCycleTab(-1);
          }}
          className="h-10 px-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.15] active:scale-95 border border-white/[0.12] hover:border-white/30 inline-flex items-center justify-center cursor-pointer transition-transform duration-150 shrink-0"
        >
          <XboxButtonGlyph button="LB" size="sm" />
        </button>

        <div
          ref={ribbonScrollRef}
          aria-label="Active Console App Ribbon (use LB and RB to switch)"
          className="relative flex-1 max-w-[780px] min-w-0 overflow-x-auto console-rail-scroll py-1.5"
        >
          <div className="flex items-center justify-start xl:justify-center gap-1.5 w-max min-w-full px-3">
            {HUB_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = effectiveRibbonTab === tab.id;
              return (
                <span
                  key={tab.id}
                  ref={(node) => {
                    tabItemRefs.current[tab.id] = node;
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`pointer-events-none select-none relative px-4 py-2 rounded-full inline-flex items-center gap-2 text-sm lg:text-[15px] font-bold tracking-tight whitespace-nowrap shrink-0 transition-opacity duration-150 ${
                    isActive ? 'text-[#FFFFFF] opacity-100' : 'text-slate-300/75 opacity-75'
                  }`}
                >
                  {isActive &&
                    (reduceMotion ? (
                      <span className="absolute inset-0 rounded-full bg-white/[0.16] border border-white/[0.28]" />
                    ) : (
                      <motion.span
                        layoutId="console-hub-active-pill"
                        transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                        className="absolute inset-0 rounded-full bg-white/[0.16] border border-white/[0.28]"
                      />
                    ))}
                  <Icon
                    className={`relative z-10 h-[18px] w-[18px] ${
                      isActive ? 'text-[#FFFFFF] console-icon-active' : 'text-slate-300'
                    }`}
                  />
                  <span className="relative z-10">{tab.label}</span>
                  {tab.badge && (
                    <span className="relative z-10 px-1.5 py-0.5 text-[9px] font-mono font-extrabold uppercase tracking-wider rounded-md bg-white/[0.14] border border-white/25 text-[#F8FAFC] leading-none">
                      {tab.badge}
                    </span>
                  )}
                  {tab.id === 'vault' && missingEmulatorsCount > 0 && (
                    <span className="relative z-10 h-5 min-w-[20px] px-1.5 text-[11px] font-bold rounded-full bg-amber-400/20 text-amber-200 border border-amber-300/35 inline-flex items-center justify-center leading-none">
                      {missingEmulatorsCount}
                    </span>
                  )}
                  {isActive &&
                    (reduceMotion ? (
                      <span className="pointer-events-none absolute inset-x-5 -bottom-[1px] h-[2.5px] rounded-full bg-[#F8FAFC]" />
                    ) : (
                      <motion.span
                        layoutId="console-hub-active-underline"
                        transition={{ duration: 0.19, ease: [0.23, 1, 0.32, 1] }}
                        className="pointer-events-none absolute inset-x-5 -bottom-[1px] h-[2.5px] rounded-full bg-[#F8FAFC] shadow-[0_0_10px_rgba(248,250,252,0.75)]"
                      />
                    ))}
                </span>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          tabIndex={-1}
          data-bumper-button="true"
          aria-label="Next App (RB)"
          title="Next App (RB)"
          onClick={() => {
            uiAudio.playTabSwitch();
            onCycleTab(1);
          }}
          className="h-10 px-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.15] active:scale-95 border border-white/[0.12] hover:border-white/30 inline-flex items-center justify-center cursor-pointer transition-transform duration-150 shrink-0"
        >
          <XboxButtonGlyph button="RB" size="sm" />
        </button>
      </div>

      {/* Right: Cohesive Living-Room Status Cluster */}
      <div className="app-no-drag flex items-center gap-2 shrink-0">
        <button
          type="button"
          data-nav-item
          onClick={() => {
            uiAudio.playTabSwitch();
            onOpenHardwareSettings();
          }}
          title="Active Hardware Profile (click to open Hardware & Performance in Guide)"
          className="console-btn hidden 2xl:flex items-center gap-2 glass-pill rounded-full px-3.5 py-1.5 text-xs font-semibold text-slate-100 hover:bg-white/[0.1]"
        >
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <span>{profileLabel}</span>
        </button>

        {connectedGamepad ? (
          <button
            type="button"
            data-nav-item
            onClick={onToggleVirtualCursor}
            title="Click L3 + R3 together to toggle Virtual Cursor"
            className={`console-btn flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs lg:text-sm font-semibold border ${
              virtualCursorEnabled
                ? 'bg-[#F8FAFC] border-white text-slate-950'
                : 'glass-pill text-[#F8FAFC] hover:bg-white/[0.1]'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                virtualCursorEnabled ? 'bg-slate-950' : 'bg-emerald-400'
              }`}
            />
            {virtualCursorEnabled ? (
              <MousePointerClick className="h-4 w-4" />
            ) : (
              <Gamepad2 className="h-4 w-4 text-slate-200" />
            )}
            <span className="hidden xl:inline">
              {virtualCursorEnabled ? 'Cursor Active' : 'Pad Ready'}
            </span>
          </button>
        ) : (
          <div
            className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-full text-xs text-slate-300 bg-white/[0.04] border border-white/[0.07]"
            title="Keyboard & Mouse active"
          >
            <Gamepad2 className="h-4 w-4 opacity-60" />
            <span className="hidden xl:inline">KB / Mouse</span>
          </div>
        )}

        {showWeatherWidget && (
          <button
            type="button"
            data-nav-item
            onClick={weather.refresh}
            title={`${weather.city}: ${weather.condition} — Click to refresh`}
            className="console-btn hidden md:flex items-center gap-2 glass-pill rounded-full px-3.5 py-1.5 text-xs lg:text-sm text-slate-200 hover:bg-white/[0.1]"
          >
            <WeatherGlyph code={weather.weatherCode} isDay={weather.isDay} />
            <span className="font-bold text-[#F8FAFC]">
              {weather.loading ? '--' : `${weather.temperature}°${weather.unit}`}
            </span>
            <span className="hidden xl:inline text-xs text-slate-400 max-w-[92px] truncate">
              {weather.city}
            </span>
          </button>
        )}

        <ConsoleClock clockFormat={clockFormat} />

        <button
          type="button"
          data-nav-item
          aria-label="Open Control Center"
          title="Open Quick Control Center (Menu)"
          onClick={() => {
            uiAudio.playMenuOpen();
            onOpenControlCenter();
          }}
          className="console-btn glass-pill h-11 w-11 rounded-full flex items-center justify-center text-slate-200 hover:bg-white/[0.12] hover:text-white"
        >
          <SlidersHorizontal className="h-4 w-4" />
        </button>

        <div className="flex items-center pl-1.5 border-l border-white/10 gap-1">
          <button
            type="button"
            data-nav-item
            aria-label="Minimize"
            onClick={() => window.electronAPI?.window.minimize()}
            className="h-10 w-10 flex items-center justify-center rounded-xl text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            data-nav-item
            aria-label="Maximize"
            onClick={() => window.electronAPI?.window.maximizeToggle()}
            className="h-10 w-10 flex items-center justify-center rounded-xl text-slate-300 hover:bg-white/10 hover:text-white"
          >
            {isMaximized ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            data-nav-item
            aria-label="Close"
            onClick={() => window.electronAPI?.window.close()}
            className="h-10 w-10 flex items-center justify-center rounded-xl text-slate-300 hover:bg-rose-500/80 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
};

export const ConsoleTopBar = React.memo(ConsoleTopBarInner);
