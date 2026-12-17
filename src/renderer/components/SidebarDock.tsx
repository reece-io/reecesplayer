import React from 'react';
import { motion } from 'framer-motion';
import {
  Film,
  Gamepad2,
  Globe,
  Home,
  Joystick,
  Settings,
  Smartphone,
  Wrench,
} from 'lucide-react';
import { NavTab } from '@shared/types';
import { uiAudio } from '../utils/uiAudio';

interface SidebarDockProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  missingEmulatorsCount: number;
  classicUiMode: boolean;
  reduceMotion?: boolean;
}

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home', subtitle: 'TV Hub Dashboard', icon: Home },
  { id: 'vault', label: 'Retro Vault', subtitle: 'PS2 · PS1 · GC · Xbox · Atari', icon: Gamepad2 },
  { id: 'media', label: 'Media Player', subtitle: 'Universal 4K Local', icon: Film },
  { id: 'stream', label: 'Stream Portal', subtitle: 'Live Web & Ad Shield', icon: Globe },
  { id: 'games', label: 'Browser Games', subtitle: 'Free Web Games', icon: Joystick },
  { id: 'mobile', label: 'Mobile Games', subtitle: 'Touch & Android', icon: Smartphone },
  { id: 'setup', label: 'Engine Setup', subtitle: 'Emulators & Media', icon: Wrench },
  { id: 'settings', label: 'Settings', subtitle: 'Audio, BG & Pad', icon: Settings },
];

export const SidebarDock: React.FC<SidebarDockProps> = ({
  activeTab,
  onSelectTab,
  missingEmulatorsCount,
  classicUiMode,
  reduceMotion = false,
}) => {
  const skipMotion = classicUiMode || reduceMotion;
  return (
    <aside className="w-60 shrink-0 px-3 py-4 flex flex-col justify-between z-20">
      <nav className="glass-panel rounded-3xl p-2.5 flex flex-col gap-1.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              data-nav-item
              onClick={() => {
                if (!classicUiMode) uiAudio.playTabSwoosh();
                onSelectTab(item.id);
              }}
              className={`relative w-full text-left px-3.5 py-2.5 rounded-2xl flex items-center gap-3 transition-colors ${
                isActive ? 'text-white' : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {isActive &&
                (skipMotion ? (
                  <div
                    className="absolute inset-0 rounded-2xl border border-white/15 shadow-glow"
                    style={{
                      background:
                        'linear-gradient(135deg, rgba(34,211,238,0.22), rgba(168,85,247,0.16))',
                    }}
                  />
                ) : (
                  <motion.div
                    layoutId="sidebar-active-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-2xl border border-white/15 shadow-glow"
                    style={{
                      background:
                        'linear-gradient(135deg, rgba(34,211,238,0.22), rgba(168,85,247,0.16))',
                    }}
                  />
                ))}

              <div className="relative z-10 flex items-center gap-3 w-full">
                <div
                  className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 transition ${
                    isActive
                      ? 'bg-white/15 text-cyan-300'
                      : 'bg-white/5 text-slate-400'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold truncate">{item.label}</div>
                  <div className="text-[11px] text-slate-400 truncate">{item.subtitle}</div>
                </div>
                {item.id === 'setup' && missingEmulatorsCount > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-amber-500/25 text-amber-300 border border-amber-400/40">
                    {missingEmulatorsCount}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </nav>

      <div className="glass-panel rounded-2xl p-3.5 text-[11px] text-slate-400 space-y-1.5">
        <div className="flex items-center justify-between text-slate-300 font-medium">
          <span>Controller Nav</span>
          <span className="font-mono text-cyan-300">LB / RB</span>
        </div>
        <p className="leading-relaxed text-slate-400/90">
          D-Pad / Stick focus · <span className="text-slate-200">A</span> Launch ·{' '}
          <span className="text-slate-200">Start</span> Menu ·{' '}
          <span className="text-slate-200">Select</span> Fullscreen ·{' '}
          <span className="text-slate-200">L3+R3</span> Cursor
        </p>
      </div>
    </aside>
  );
};
