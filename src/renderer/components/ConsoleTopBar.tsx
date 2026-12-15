import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Cloud,
  CloudLightning,
  CloudRain,
  CloudSnow,
  Cpu,
  Film,
  Gamepad2,
  Globe,
  Home,
  Maximize2,
  Minimize2,
  Minus,
  Moon,
  MousePointerClick,
  Settings,
  SlidersHorizontal,
  Sparkles,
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

const PROFILE_PILL_LABELS: Record<HardwareProfileId, { short: string; tone: string }> = {
  'low-spec': { short: 'Low-Spec', tone: 'text-amber-300 border-amber-400/30 bg-amber-500/10' },
  'balanced-1030': {
    short: '1030 Balanced',
    tone: 'text-emerald-300 border-emerald-400/30 bg-emerald-500/10',
  },
  'high-end': { short: '4K High-End', tone: 'text-cyan-300 border-cyan-400/30 bg-cyan-500/10' },
};

function WeatherGlyph({ code, isDay }: { code: number; isDay: boolean }) {
  if (code === 0) {
    return isDay ? (
      <Sun className="h-3.5 w-3.5 text-amber-300" />
    ) : (
      <Moon className="h-3.5 w-3.5 text-indigo-300" />
    );
  }
  if (code >= 95) return <CloudLightning className="h-3.5 w-3.5 text-amber-400" />;
  if (code >= 71 && code <= 86) return <CloudSnow className="h-3.5 w-3.5 text-sky-200" />;
  if (code >= 51 && code <= 82) return <CloudRain className="h-3.5 w-3.5 text-cyan-300" />;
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
  const profileBadge = PROFILE_PILL_LABELS[hardwareProfile] ?? PROFILE_PILL_LABELS['balanced-1030'];

  return (
    <header className="app-drag console-safe-x h-[72px] flex items-center justify-between gap-4 border-b border-white/[0.08] bg-[#080a0f]/78 backdrop-blur-xl select-none z-40 shrink-0">
      {/* Left: Brand + PS5-Style Console Hub Navigation */}
      <div className="app-no-drag flex items-center gap-3 min-w-0">
        <div
          className="h-9 w-9 rounded-xl flex items-center justify-center shadow-glow shrink-0"
          style={{
            background:
              'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
          }}
          title={`Reece's Player v${appVersion}`}
        >
          <Sparkles className="h-4.5 w-4.5 text-slate-950" />
        </div>

        <button
          type="button"
          onClick={() => {
            uiAudio.playTabSwitch();
            onCycleTab(-1);
          }}
          title="Previous Tab (LB)"
          className="hidden xl:inline-flex items-center px-2 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-[10px] font-mono font-bold text-slate-300 transition"
        >
          LB
        </button>

        <nav className="flex items-center gap-1 overflow-x-auto console-rail-scroll">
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
                className={`relative px-3.5 py-2 rounded-full flex items-center gap-2 text-sm font-semibold tracking-wide transition-colors whitespace-nowrap ${
                  isActive ? 'text-white' : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {isActive &&
                  (reduceMotion ? (
                    <span className="absolute inset-0 rounded-full bg-white/[0.12] border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]" />
                  ) : (
                    <motion.span
                      layoutId="console-hub-active-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-white/[0.12] border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]"
                    />
                  ))}
                <Icon
                  className={`relative z-10 h-4 w-4 ${
                    isActive ? 'text-cyan-300' : 'text-slate-400'
                  }`}
                />
                <span className="relative z-10">{tab.label}</span>
                {tab.id === 'setup' && missingEmulatorsCount > 0 && (
                  <span className="relative z-10 px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-amber-500/25 text-amber-300 border border-amber-400/40 leading-none">
                    {missingEmulatorsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => {
            uiAudio.playTabSwitch();
            onCycleTab(1);
          }}
          title="Next Tab (RB)"
          className="hidden xl:inline-flex items-center px-2 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-[10px] font-mono font-bold text-slate-300 transition"
        >
          RB
        </button>
      </div>

      {/* Right: Compact Living-Room Status Cluster + Window Controls */}
      <div className="app-no-drag flex items-center gap-2 shrink-0">
        {/* Hardware Profile Pill */}
        <button
          type="button"
          data-nav-item
          onClick={() => {
            uiAudio.playTabSwitch();
            onSelectTab('settings');
          }}
          title="Active Hardware & Performance Profile (click to change)"
          className={`hidden 2xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-semibold border transition hover:brightness-110 ${profileBadge.tone}`}
        >
          <Cpu className="h-3.5 w-3.5" />
          <span>{profileBadge.short}</span>
        </button>

        {/* Controller Indicator */}
        {connectedGamepad ? (
          <button
            type="button"
            data-nav-item
            onClick={onToggleVirtualCursor}
            title="Press R3 or click to toggle Virtual Cursor"
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-semibold border transition ${
              virtualCursorEnabled
                ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                : 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
            }`}
          >
            {virtualCursorEnabled ? (
              <MousePointerClick className="h-3.5 w-3.5" />
            ) : (
              <Gamepad2 className="h-3.5 w-3.5" />
            )}
            <span className="hidden xl:inline">
              {virtualCursorEnabled ? 'Cursor (R3)' : 'Pad Ready'}
            </span>
          </button>
        ) : (
          <div
            className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] text-slate-400 bg-white/[0.04] border border-white/[0.06]"
            title="Keyboard & Mouse active"
          >
            <Gamepad2 className="h-3.5 w-3.5 opacity-60" />
            <span className="hidden xl:inline">KB / Mouse</span>
          </div>
        )}

        {/* Weather Pill */}
        <button
          type="button"
          data-nav-item
          onClick={weather.refresh}
          title={`${weather.city}: ${weather.condition} — Click to refresh`}
          className="hidden md:flex items-center gap-1.5 glass-pill rounded-full px-3 py-1.5 text-xs text-slate-200 hover:border-white/25 transition"
        >
          <WeatherGlyph code={weather.weatherCode} isDay={weather.isDay} />
          <span className="font-semibold text-white">
            {weather.loading ? '--' : `${weather.temperature}°${weather.unit}`}
          </span>
          <span className="hidden xl:inline text-[11px] text-slate-400 max-w-[90px] truncate">
            {weather.city}
          </span>
        </button>

        {/* Clock */}
        <div className="glass-pill rounded-full px-3.5 py-1.5 flex items-center gap-2">
          <span className="text-sm font-bold font-mono tracking-tight text-[#F1F5F9]">
            {timeString}
          </span>
        </div>

        {/* Control Center Quick Trigger */}
        <button
          type="button"
          data-nav-item
          aria-label="Open Control Center"
          title="Open Control Center (Start)"
          onClick={() => {
            uiAudio.playTabSwitch();
            onOpenControlCenter();
          }}
          className="glass-pill h-9 w-9 rounded-full flex items-center justify-center text-slate-200 hover:text-cyan-300 hover:border-cyan-400/40 transition"
        >
          <SlidersHorizontal className="h-4 w-4" />
        </button>

        {/* Window Controls */}
        <div className="flex items-center pl-1 border-l border-white/10">
          <button
            type="button"
            data-nav-item
            aria-label="Minimize"
            onClick={() => window.electronAPI?.window.minimize()}
            className="h-8 w-8 flex items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white transition"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            data-nav-item
            aria-label="Maximize"
            onClick={() => window.electronAPI?.window.maximizeToggle()}
            className="h-8 w-8 flex items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white transition"
          >
            {isMaximized ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            type="button"
            data-nav-item
            aria-label="Close"
            onClick={() => window.electronAPI?.window.close()}
            className="h-8 w-8 flex items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/80 hover:text-white transition"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
};
