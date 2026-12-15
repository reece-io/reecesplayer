import React from 'react';
import { NavTab } from '@shared/types';
import { uiAudio } from '../utils/uiAudio';

interface ConsoleActionBarProps {
  activeTab: NavTab;
  onQuickSearch: () => void;
  onOpenControlCenter: () => void;
  onCycleTab: (delta: number) => void;
  onToggleFullscreen: () => void;
  onBack: () => void;
}

const CONTEXT_ACTION_HINT: Record<NavTab, { keyLabel: string; text: string }> = {
  home: { keyLabel: 'D-Pad', text: 'Browse Spatial Rails' },
  vault: { keyLabel: 'Y', text: 'Filter Retro Library' },
  media: { keyLabel: 'Space / ← →', text: 'Play & Seek ±10s' },
  stream: { keyLabel: 'R3', text: 'Toggle Virtual Cursor' },
  setup: { keyLabel: 'A', text: 'Install & Configure Runtimes' },
  settings: { keyLabel: '← →', text: 'Adjust Profiles & Sliders' },
};

export const ConsoleActionBar: React.FC<ConsoleActionBarProps> = ({
  activeTab,
  onQuickSearch,
  onOpenControlCenter,
  onCycleTab,
  onToggleFullscreen,
  onBack,
}) => {
  const contextHint = CONTEXT_ACTION_HINT[activeTab];

  return (
    <footer className="console-safe-x h-11 flex items-center justify-between gap-4 border-t border-white/[0.08] bg-[#080a0f]/86 backdrop-blur-xl select-none z-30 shrink-0">
      <div className="flex items-center gap-4 text-xs text-slate-300 overflow-x-auto console-rail-scroll">
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="h-5 min-w-[20px] px-1.5 rounded-full bg-emerald-400/20 border border-emerald-400/45 text-emerald-300 font-bold text-[10px] inline-flex items-center justify-center">
            A
          </span>
          <span className="font-medium text-slate-200">Select</span>
        </div>

        <button
          type="button"
          onClick={() => {
            uiAudio.playBack();
            onBack();
          }}
          className="flex items-center gap-1.5 shrink-0 hover:text-white transition"
        >
          <span className="h-5 min-w-[20px] px-1.5 rounded-full bg-rose-400/20 border border-rose-400/45 text-rose-300 font-bold text-[10px] inline-flex items-center justify-center">
            B
          </span>
          <span className="font-medium">Back</span>
        </button>

        <button
          type="button"
          onClick={() => {
            uiAudio.playConfirm();
            onQuickSearch();
          }}
          className="flex items-center gap-1.5 shrink-0 hover:text-white transition"
        >
          <span className="h-5 min-w-[20px] px-1.5 rounded-full bg-amber-400/20 border border-amber-400/45 text-amber-300 font-bold text-[10px] inline-flex items-center justify-center">
            Y
          </span>
          <span className="font-medium">Quick Search</span>
        </button>

        <button
          type="button"
          onClick={() => {
            uiAudio.playTabSwitch();
            onOpenControlCenter();
          }}
          className="flex items-center gap-1.5 shrink-0 hover:text-white transition"
        >
          <span className="px-1.5 py-0.5 rounded-md bg-white/10 border border-white/15 font-mono text-[10px] font-bold text-slate-200">
            START
          </span>
          <span className="font-medium">Control Center</span>
        </button>

        <button
          type="button"
          onClick={() => {
            uiAudio.playTabSwitch();
            onCycleTab(1);
          }}
          className="hidden md:flex items-center gap-1.5 shrink-0 hover:text-white transition"
        >
          <span className="px-1.5 py-0.5 rounded-md bg-white/10 border border-white/15 font-mono text-[10px] font-bold text-cyan-300">
            LB / RB
          </span>
          <span className="font-medium">Switch Hub</span>
        </button>
      </div>

      <div className="hidden sm:flex items-center gap-3 text-xs text-slate-400 shrink-0">
        <div className="flex items-center gap-1.5">
          <span className="px-1.5 py-0.5 rounded-md bg-white/[0.07] border border-white/10 font-mono text-[10px] text-cyan-200">
            {contextHint.keyLabel}
          </span>
          <span className="text-slate-300">{contextHint.text}</span>
        </div>

        <button
          type="button"
          onClick={() => {
            uiAudio.playTabSwitch();
            onToggleFullscreen();
          }}
          className="hidden lg:flex items-center gap-1.5 hover:text-white transition pl-3 border-l border-white/10"
        >
          <span className="px-1.5 py-0.5 rounded-md bg-white/[0.07] border border-white/10 font-mono text-[10px] text-violet-300">
            F11 / Select
          </span>
          <span>Fullscreen</span>
        </button>
      </div>
    </footer>
  );
};
