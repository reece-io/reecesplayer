import React, { useEffect, useState } from 'react';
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
  Settings,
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
import { XboxButtonGlyph } from './XboxButtonGlyph';

interface ConsoleTopBarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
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
  onOpenHardwareSettings?: () => void;
  onOpenGuideMenu: () => void;
  onOpenControlCenter: () => void;
}

const HUB_TABS: Array<{
  id: Exclude<NavTab, 'setup'>;
  label: string;
  badge?: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'vault', label: 'Retro Vault', icon: Gamepad2 },
  { id: 'media', label: '4K Media', icon: Film },
  { id: 'stream', label: 'Stream Portal', icon: Globe },
  { id: 'games', label: 'Browser Games', badge: 'BETA', icon: Joystick },
  { id: 'settings', label: 'Settings', icon: Settings },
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

export const ConsoleTopBar: React.FC<ConsoleTopBarProps> = ({
  activeTab,
  onSelectTab,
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
  const [now, setNow] = useState(() => new Date());
  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    window.electronAPI?.window.isMaximized().then(setIsMaximized).catch(() => undefined);
    const unsub = window.electronAPI?.window.onMaximizedChange(setIsMaximized);
    return () => unsub?.();
  }, []);

  const timeString = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: clockFormat !== '24h',
  });
  const activeTierPreset =
    HARDWARE_PROFILES[effectiveHardwareTier] ?? HARDWARE_PROFILES['balanced-1030'];
  const profileLabel =
    hardwareProfile === 'auto'
      ? `Auto · ${activeTierPreset.shortLabel}`
      : activeTierPreset.shortLabel;

  return (
    <header className="app-drag console-safe-x h-[76px] flex items-center justify-between gap-4 border-b border-white/[0.09] bg-[#07090e]/64 backdrop-blur-[var(--glass-blur)] select-none z-40 shrink-0">
      {/* Left: Subtle Guide Menu Trigger + Non-Interactive LB/RB Bumper Helpers + 5 Persistent Top Tabs */}
      <div className="app-no-drag flex items-center gap-3 min-w-0">
        <button
          type="button"
          data-nav-item
          aria-label="Open Main Guide Menu"
          title={`Open Main Guide Menu (Xbox Button / Home / Shift+Tab) — Reece's Player v${appVersion}`}
          onClick={() => {
            uiAudio.playMenuOpen();
            onOpenGuideMenu();
          }}
          className="console-btn glass-pill h-11 w-11 rounded-2xl flex items-center justify-center hover:bg-white/[0.12] shrink-0"
        >
          <XboxButtonGlyph button="GUIDE" size="md" />
        </button>

        {/* Non-interactive visual LB bumper helper */}
        <span
          aria-hidden="true"
          className="hidden xl:inline-flex items-center pointer-events-none select-none opacity-85"
        >
          <XboxButtonGlyph button="LB" size="sm" />
        </span>

        <nav
          aria-label="Primary Console Navigation"
          className="flex items-center gap-1.5 overflow-x-auto console-rail-scroll py-1.5"
        >
          {HUB_TABS.map((tab) => {
            const Icon = tab.icon;
            // When inside Engine Setup (launched from Retro Vault), keep Retro Vault highlighted
            const isActive =
              activeTab === tab.id || (activeTab === 'setup' && tab.id === 'vault');
            return (
              <button
                key={tab.id}
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playTabSwitch();
                  onSelectTab(tab.id);
                }}
                className={`console-btn relative px-4 py-2 rounded-full flex items-center gap-2 text-sm lg:text-[15px] font-bold tracking-tight whitespace-nowrap ${
                  isActive ? 'text-[#FFFFFF]' : 'text-slate-300 hover:text-white'
                }`}
              >
                {isActive &&
                  (reduceMotion ? (
                    <span className="absolute inset-0 rounded-full bg-white/[0.16] border border-white/[0.26]" />
                  ) : (
                    <motion.span
                      layoutId="console-hub-active-pill"
                      transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                      className="absolute inset-0 rounded-full bg-white/[0.16] border border-white/[0.26]"
                    />
                  ))}
                <Icon
                  className={`relative z-10 h-4 w-4 ${
                    isActive ? 'text-[#FFFFFF]' : 'text-slate-400'
                  }`}
                />
                <span className="relative z-10">{tab.label}</span>
                {tab.badge && (
                  <span className="relative z-10 px-1.5 py-0.5 text-[9px] font-mono font-extrabold uppercase tracking-wider rounded-md bg-white/[0.14] border border-white/25 text-[#F8FAFC] leading-none">
                    {tab.badge}
                  </span>
                )}
                {tab.id === 'vault' && missingEmulatorsCount > 0 && (
                  <span
                    className="relative z-10 h-5 min-w-[20px] px-1.5 text-[11px] font-bold rounded-full bg-amber-400/20 text-amber-200 border border-amber-300/35 inline-flex items-center justify-center leading-none"
                    title={`${missingEmulatorsCount} emulator engine(s) not installed`}
                  >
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
              </button>
            );
          })}
        </nav>

        {/* Non-interactive visual RB bumper helper */}
        <span
          aria-hidden="true"
          className="hidden xl:inline-flex items-center pointer-events-none select-none opacity-85"
        >
          <XboxButtonGlyph button="RB" size="sm" />
        </span>
      </div>

      {/* Right: Cohesive Living-Room Status Cluster */}
      <div className="app-no-drag flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          data-nav-item
          onClick={() => {
            uiAudio.playTabSwitch();
            if (onOpenHardwareSettings) {
              onOpenHardwareSettings();
            } else {
              onSelectTab('settings');
            }
          }}
          title="Active Hardware Profile (click to open Hardware & Performance)"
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

        <div className="px-2 py-1 text-base font-bold font-mono tracking-tight text-[#F8FAFC]">
          {timeString}
        </div>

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
