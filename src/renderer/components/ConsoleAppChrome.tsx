import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Film,
  Gamepad2,
  Globe,
  Joystick,
  Maximize2,
  Minimize2,
  Minus,
  MousePointerClick,
  Settings,
  SlidersHorizontal,
  Smartphone,
  Wrench,
  X,
} from 'lucide-react';
import { NavTab } from '@shared/types';
import { uiAudio } from '../utils/uiAudio';
import { XboxButtonGlyph } from './XboxButtonGlyph';

export interface ConsoleAppMeta {
  id: Exclude<NavTab, 'home'>;
  name: string;
  tagline: string;
  accent: string;
  icon: React.FC<{ className?: string }>;
}

export const CONSOLE_APP_META: Record<Exclude<NavTab, 'home'>, ConsoleAppMeta> = {
  vault: {
    id: 'vault',
    name: 'Retro Vault',
    tagline: 'PS2 · PS1 · GameCube · Atari 2600 · Xbox',
    accent: '#34d399',
    icon: Gamepad2,
  },
  media: {
    id: 'media',
    name: '4K Media Player',
    tagline: 'Local Cinema · FFmpeg & Native mpv',
    accent: '#a78bfa',
    icon: Film,
  },
  stream: {
    id: 'stream',
    name: 'Stream Portal',
    tagline: 'Smart TV Browser · Ad & Popup Shield',
    accent: '#38bdf8',
    icon: Globe,
  },
  games: {
    id: 'games',
    name: 'Browser Games',
    tagline: 'Poki · CrazyGames · itch.io · Armor · Coolmath',
    accent: '#f472b6',
    icon: Joystick,
  },
  mobile: {
    id: 'mobile',
    name: 'Mobile Games',
    tagline: 'Touch Portals · Google Play Games · BlueStacks · LDPlayer',
    accent: '#14b8a6',
    icon: Smartphone,
  },
  setup: {
    id: 'setup',
    name: 'Engine Setup',
    tagline: 'Portable Emulators, BIOS & Runtimes',
    accent: '#fbbf24',
    icon: Wrench,
  },
  settings: {
    id: 'settings',
    name: 'System Settings',
    tagline: 'Hardware Profiles, Display & Controller',
    accent: '#94a3b8',
    icon: Settings,
  },
};

interface ConsoleAppChromeProps {
  activeApp: Exclude<NavTab, 'home'>;
  connectedGamepad: string | null;
  virtualCursorEnabled: boolean;
  onExitToHome: () => void;
  onToggleVirtualCursor: () => void;
  onOpenControlCenter: () => void;
}

export const ConsoleAppChrome: React.FC<ConsoleAppChromeProps> = ({
  activeApp,
  connectedGamepad,
  virtualCursorEnabled,
  onExitToHome,
  onToggleVirtualCursor,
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

  const meta = CONSOLE_APP_META[activeApp];
  const AppIcon = meta.icon;
  const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <header className="app-drag console-safe-x h-[74px] flex items-center justify-between gap-4 border-b border-white/[0.09] bg-[#06080d]/68 backdrop-blur-[var(--glass-blur)] select-none z-40 shrink-0">
      {/* Left: Consistent Standalone App Return-to-Home Badge + App Identity */}
      <div className="app-no-drag flex items-center gap-4 min-w-0">
        <button
          type="button"
          data-nav-item
          onClick={() => {
            uiAudio.playBack();
            onExitToHome();
          }}
          className="console-btn glass-pill px-4 py-2 rounded-full flex items-center gap-2.5 text-sm lg:text-[15px] font-bold text-[#F4F7FB] hover:bg-white/[0.12] shrink-0"
          title="Return to Console Home (B / Esc)"
        >
          <ArrowLeft className="h-4 w-4 text-slate-200" />
          <span>Home</span>
          <XboxButtonGlyph button="B" size="xs" />
        </button>

        <div className="h-6 w-px bg-white/12 hidden sm:block shrink-0" />

        <div className="flex items-center gap-3 min-w-0">
          <div className="h-10 w-10 rounded-xl bg-white/[0.08] border border-white/[0.15] flex items-center justify-center relative shrink-0">
            <AppIcon className="h-5 w-5 text-[#F4F7FB]" />
            <span
              className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#07090e]"
              style={{ backgroundColor: meta.accent }}
            />
          </div>
          <div className="min-w-0">
            <div className="text-base lg:text-lg font-extrabold tracking-tight text-[#F4F7FB] leading-tight truncate">
              {meta.name}
            </div>
            <div className="hidden md:block text-xs text-slate-400 truncate">{meta.tagline}</div>
          </div>
        </div>
      </div>

      {/* Right: Compact Standalone App Status & Window Controls */}
      <div className="app-no-drag flex items-center gap-2.5 shrink-0">
        {connectedGamepad ? (
          <button
            type="button"
            data-nav-item
            onClick={onToggleVirtualCursor}
            title="Click L3 + R3 together to toggle Virtual Cursor"
            className={`console-btn flex items-center gap-2 px-3.5 py-2 rounded-full text-xs lg:text-sm font-semibold border ${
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
            <span className="hidden lg:inline">
              {virtualCursorEnabled ? 'Cursor Active' : 'Controller Ready'}
            </span>
          </button>
        ) : (
          <button
            type="button"
            data-nav-item
            onClick={onToggleVirtualCursor}
            title="Toggle Virtual Cursor overlay"
            className={`console-btn hidden lg:flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold border ${
              virtualCursorEnabled
                ? 'bg-[#F4F7FB] border-white text-slate-950'
                : 'glass-pill text-slate-300 hover:text-white'
            }`}
          >
            <MousePointerClick className="h-3.5 w-3.5" />
            <span>{virtualCursorEnabled ? 'Cursor ON' : 'KB / Mouse'}</span>
          </button>
        )}

        <div className="px-2.5 py-1 text-base font-bold font-mono tracking-tight text-[#F4F7FB]">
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
