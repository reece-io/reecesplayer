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
  Maximize2,
  Minimize2,
  Minus,
  Moon,
  MousePointerClick,
  Play,
  Settings,
  SlidersHorizontal,
  Sun,
  Wrench,
  X,
} from 'lucide-react';
import { HardwareProfileId, NavTab } from '@shared/types';
import { WeatherData } from '../hooks/useWeather';
import { uiAudio } from '../utils/uiAudio';

interface ConsoleTopBarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onCycleTab: (delta: number) => void;
  missingEmulatorsCount: number;
  connectedGamepad: string | null;
  virtualCursorEnabled: boolean;
  onToggleVirtualCursor: () => void;
  hardwareProfile: HardwareProfileId;
  weather: WeatherData & { refresh: () => void };
  reduceMotion: boolean;
  appVersion: string;
  onOpenControlCenter: () => void;
}

const HUB_TABS: Array<{
  id: NavTab;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'vault', label: 'Retro Vault', icon: Gamepad2 },
  { id: 'media', label: '4K Media', icon: Film },
  { id: 'stream', label: 'Stream Portal', icon: Globe },
  { id: 'setup', label: 'Setup', icon: Wrench },
  { id: 'settings', label: 'System', icon: Settings },
];

const PROFILE_SHORT_LABELS: Record<HardwareProfileId, string> = {
  'low-spec': 'Low-Spec',
  'balanced-1030': '1030 Balanced',
  'high-end': '4K High-End',
};

function WeatherGlyph({ code, isDay }: { code: number; isDay: boolean }) {
  if (code === 0) {
    return isDay ? (
      <Sun className="h-3.5 w-3.5 text-slate-200" />
    ) : (
      <Moon className="h-3.5 w-3.5 text-slate-300" />
    );
  }
  if (code >= 95) return <CloudLightning className="h-3.5 w-3.5 text-slate-200" />;
  if (code >= 71 && code <= 86) return <CloudSnow className="h-3.5 w-3.5 text-slate-200" />;
  if (code >= 51 && code <= 82) return <CloudRain className="h-3.5 w-3.5 text-slate-200" />;
  return <Cloud className="h-3.5 w-3.5 text-slate-300" />;
}

export const ConsoleTopBar: React.FC<ConsoleTopBarProps> = ({
  activeTab,
  onSelectTab,
  onCycleTab,
  missingEmulatorsCount,
  connectedGamepad,
  virtualCursorEnabled,
  onToggleVirtualCursor,
  hardwareProfile,
  weather,
  reduceMotion,
  appVersion,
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

  const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const profileLabel = PROFILE_SHORT_LABELS[hardwareProfile] ?? '1030 Balanced';

  return (
    <header className="app-drag console-safe-x h-[74px] flex items-center justify-between gap-4 border-b border-white/[0.08] bg-[#07090e]/56 backdrop-blur-[var(--glass-blur)] select-none z-40 shrink-0">
      {/* Left: Restrained Brand Emblem + PS5-Style Console Hub Navigation */}
      <div className="app-no-drag flex items-center gap-3 min-w-0">
        <div
          className="h-9 w-9 rounded-xl bg-white/[0.09] border border-white/[0.15] flex items-center justify-center text-[#F4F7FB] shrink-0"
          title={`Reece's Player v${appVersion}`}
        >
          <Play className="h-4 w-4 fill-current ml-0.5" />
        </div>

        <button
          type="button"
          data-nav-item
          onClick={() => {
            uiAudio.playTabSwitch();
            onCycleTab(-1);
          }}
          title="Previous App (LB)"
          className="hidden xl:inline-flex items-center px-2.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-mono font-semibold text-slate-200"
        >
          LB
        </button>

        <nav className="flex items-center gap-1.5 overflow-x-auto console-rail-scroll py-1.5">
          {HUB_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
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
                  isActive ? 'text-[#F4F7FB]' : 'text-slate-300 hover:text-white'
                }`}
              >
                {isActive &&
                  (reduceMotion ? (
                    <span className="absolute inset-0 rounded-full bg-white/[0.14] border border-white/[0.2]" />
                  ) : (
                    <motion.span
                      layoutId="console-hub-active-pill"
                      transition={{ duration: 0.17, ease: [0.23, 1, 0.32, 1] }}
                      className="absolute inset-0 rounded-full bg-white/[0.14] border border-white/[0.2]"
                    />
                  ))}
                <Icon
                  className={`relative z-10 h-4 w-4 ${
                    isActive ? 'text-[#F4F7FB]' : 'text-slate-400'
                  }`}
                />
                <span className="relative z-10">{tab.label}</span>
                {tab.id === 'setup' && missingEmulatorsCount > 0 && (
                  <span className="relative z-10 h-5 min-w-[20px] px-1.5 text-[11px] font-bold rounded-full bg-amber-400/20 text-amber-200 border border-amber-300/35 inline-flex items-center justify-center leading-none">
                    {missingEmulatorsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          data-nav-item
          onClick={() => {
            uiAudio.playTabSwitch();
            onCycleTab(1);
          }}
          title="Next App (RB)"
          className="hidden xl:inline-flex items-center px-2.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-mono font-semibold text-slate-200"
        >
          RB
        </button>
      </div>

      {/* Right: Cohesive Monochrome Living-Room Status Cluster */}
      <div className="app-no-drag flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          data-nav-item
          onClick={() => {
            uiAudio.playTabSwitch();
            onSelectTab('settings');
          }}
          title="Active Hardware Profile (click to configure)"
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
            title="Press Start + Select (or R3) to toggle Virtual Cursor"
            className={`console-btn flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs lg:text-sm font-semibold border ${
              virtualCursorEnabled
                ? 'bg-[#F4F7FB] border-white text-slate-950'
                : 'glass-pill text-[#F4F7FB] hover:bg-white/[0.1]'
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

        <button
          type="button"
          data-nav-item
          onClick={weather.refresh}
          title={`${weather.city}: ${weather.condition} — Click to refresh`}
          className="console-btn hidden md:flex items-center gap-2 glass-pill rounded-full px-3.5 py-1.5 text-xs lg:text-sm text-slate-200 hover:bg-white/[0.1]"
        >
          <WeatherGlyph code={weather.weatherCode} isDay={weather.isDay} />
          <span className="font-bold text-[#F4F7FB]">
            {weather.loading ? '--' : `${weather.temperature}°${weather.unit}`}
          </span>
          <span className="hidden xl:inline text-xs text-slate-400 max-w-[92px] truncate">
            {weather.city}
          </span>
        </button>

        <div className="px-2 py-1 text-base font-bold font-mono tracking-tight text-[#F4F7FB]">
          {timeString}
        </div>

        <button
          type="button"
          data-nav-item
          aria-label="Open Control Center"
          title="Open Control Center (Start)"
          onClick={() => {
            uiAudio.playTabSwitch();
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
