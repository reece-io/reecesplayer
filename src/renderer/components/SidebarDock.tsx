import React from 'react';
import { motion } from 'framer-motion';
import {
  Film,
  Gamepad2,
  Home,
  Settings,
  Wrench,
} from 'lucide-react';
import { NavTab } from '@shared/types';

interface SidebarDockProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  missingEmulatorsCount: number;
}

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home', subtitle: 'Hub Dashboard', icon: Home },
  { id: 'vault', label: 'Retro Vault', subtitle: 'PS2 · PS1 · GC · Atari', icon: Gamepad2 },
  { id: 'cinema', label: '4K Cinema & Live', subtitle: 'Player & Stream Portal', icon: Film },
  { id: 'setup', label: 'Engine Setup', subtitle: 'Emulators & Runtimes', icon: Wrench },
  { id: 'settings', label: 'Settings', subtitle: 'Paths & Controller', icon: Settings },
];

export const SidebarDock: React.FC<SidebarDockProps> = ({
  activeTab,
  onSelectTab,
  missingEmulatorsCount,
}) => {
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
              onClick={() => onSelectTab(item.id)}
              className={`relative w-full text-left px-3.5 py-3 rounded-2xl flex items-center gap-3 transition-colors ${
                isActive ? 'text-white' : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="sidebar-active-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-2xl border border-white/15 shadow-glow"
                  style={{
                    background:
                      'linear-gradient(135deg, rgba(34,211,238,0.22), rgba(168,85,247,0.16))',
                  }}
                />
              )}

              <div className="relative z-10 flex items-center gap-3 w-full">
                <div
                  className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 transition ${
                    isActive
                      ? 'bg-white/15 text-cyan-300'
                      : 'bg-white/5 text-slate-400'
                  }`}
                >
                  <Icon className="h-4.5 w-4.5" />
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
          D-Pad / Stick to focus · <span className="text-slate-200">A</span> Launch ·{' '}
          <span className="text-slate-200">R3</span> Virtual Cursor
        </p>
      </div>
    </aside>
  );
};
