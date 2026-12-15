import React from 'react';
import { NavTab } from '@shared/types';
import { uiAudio } from '../utils/uiAudio';

interface ConsoleActionBarProps {
  activeTab: NavTab;
  virtualCursorEnabled?: boolean;
  onQuickSearch: () => void;
  onOpenControlCenter: () => void;
  onCycleTab: (delta: number) => void;
  onToggleFullscreen: () => void;
  onBack: () => void;
}

const CONTEXT_ACTION_HINT: Record<NavTab, { keyLabel: string; text: string }> = {
  home: { keyLabel: 'START + SELECT', text: 'Virtual Cursor' },
  vault: { keyLabel: 'Y', text: 'Filter Library' },
  media: { keyLabel: 'Space / ← →', text: 'Play & Seek ±10s' },
  stream: { keyLabel: 'START + SELECT', text: 'Virtual Cursor' },
  setup: { keyLabel: 'A', text: 'Install Runtime' },
  settings: { keyLabel: '← →', text: 'Adjust Sliders' },
};

const KEY_CAP =
  'h-6 min-w-[24px] px-2 rounded-md bg-white/[0.12] border border-white/[0.18] font-mono text-[11px] font-bold text-[#F4F7FB] inline-flex items-center justify-center';

export const ConsoleActionBar: React.FC<ConsoleActionBarProps> = ({
  activeTab,
  virtualCursorEnabled = false,
  onQuickSearch,
  onOpenControlCenter,
  onCycleTab,
  onToggleFullscreen,
  onBack,
}) => {
  const contextHint = virtualCursorEnabled
    ? { keyLabel: 'STICK + A', text: 'Aim & Click · B to Exit Cursor' }
    : CONTEXT_ACTION_HINT[activeTab];

  const backLabel = virtualCursorEnabled
    ? 'Exit Cursor'
    : activeTab === 'home'
    ? 'Back'
    : 'Exit to Home';

  return (
    <footer className="console-safe-x h-12 flex items-center justify-between gap-4 border-t border-white/[0.08] bg-[#07090e]/64 backdrop-blur-[var(--glass-blur)] select-none z-30 shrink-0">
      <div className="flex items-center gap-3 text-xs lg:text-sm text-slate-200 overflow-x-auto console-rail-scroll py-1">
        <div className="flex items-center gap-2 shrink-0 px-1">
          <span className={KEY_CAP}>A</span>
          <span className="font-semibold text-[#F4F7FB]">Select</span>
        </div>

        <button
          type="button"
          data-nav-item
          onClick={() => {
            uiAudio.playBack();
            onBack();
          }}
          className="flex items-center gap-2 shrink-0 px-2.5 py-1 rounded-lg hover:bg-white/[0.08] hover:text-white"
        >
          <span className={KEY_CAP}>B</span>
          <span className="font-semibold">{backLabel}</span>
        </button>

        <button
          type="button"
          data-nav-item
          onClick={() => {
            uiAudio.playConfirm();
            onQuickSearch();
          }}
          className="flex items-center gap-2 shrink-0 px-2.5 py-1 rounded-lg hover:bg-white/[0.08] hover:text-white"
        >
          <span className={KEY_CAP}>Y</span>
          <span className="font-semibold">Search</span>
        </button>

        <button
          type="button"
          data-nav-item
          onClick={() => {
            uiAudio.playTabSwitch();
            onOpenControlCenter();
          }}
          className="flex items-center gap-2 shrink-0 px-2.5 py-1 rounded-lg hover:bg-white/[0.08] hover:text-white"
        >
          <span className={KEY_CAP}>START</span>
          <span className="font-semibold">Control Center</span>
        </button>

        <button
          type="button"
          data-nav-item
          onClick={() => {
            uiAudio.playTabSwitch();
            onCycleTab(1);
          }}
          className="hidden md:flex items-center gap-2 shrink-0 px-2.5 py-1 rounded-lg hover:bg-white/[0.08] hover:text-white"
        >
          <span className={KEY_CAP}>LB / RB</span>
          <span className="font-semibold">Switch App</span>
        </button>
      </div>

      <div className="hidden sm:flex items-center gap-3 text-xs lg:text-sm text-slate-200 shrink-0">
        <div className="flex items-center gap-2">
          <span className={KEY_CAP}>{contextHint.keyLabel}</span>
          <span className="font-medium">{contextHint.text}</span>
        </div>

        <button
          type="button"
          data-nav-item
          onClick={() => {
            uiAudio.playTabSwitch();
            onToggleFullscreen();
          }}
          className="hidden lg:flex items-center gap-2 px-2.5 py-1 rounded-lg hover:bg-white/[0.08] hover:text-white border-l border-white/10 pl-3"
        >
          <span className={KEY_CAP}>F11</span>
          <span className="font-semibold">Fullscreen</span>
        </button>
      </div>
    </footer>
  );
};
