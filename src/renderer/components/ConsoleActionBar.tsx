import React from 'react';
import { SlidersHorizontal, Search } from 'lucide-react';
import { ActiveInputDevice, NavTab } from '@shared/types';
import { uiAudio } from '../utils/uiAudio';
import {
  useActiveInputDevice,
  XboxButtonGlyph,
  XboxGlyphCombo,
  XboxGlyphType,
} from './XboxButtonGlyph';

interface ConsoleActionBarProps {
  activeTab: NavTab;
  activeInputDevice?: ActiveInputDevice;
  virtualCursorEnabled?: boolean;
  overlayOpen?: boolean;
  onQuickSearch: () => void;
  onOpenGuideMenu: () => void;
  onOpenControlCenter: () => void;
  onToggleVirtualCursor: () => void;
  onToggleFullscreen: () => void;
  onBack: () => boolean | void;
}

interface ContextHint {
  glyph: XboxGlyphType;
  label: string;
  action?: 'search' | 'fullscreen';
}

const CONTEXT_ACTION_BY_TAB: Record<NavTab, ContextHint> = {
  home: { glyph: 'Y', label: 'Quick Search', action: 'search' },
  vault: { glyph: 'Y', label: 'Filter Library', action: 'search' },
  media: { glyph: 'DPAD', label: 'Seek ±10s' },
  stream: { glyph: 'Y', label: 'Search Site', action: 'search' },
  games: { glyph: 'Y', label: 'Games & Controls', action: 'search' },
  mobile: { glyph: 'Y', label: 'Mobile Menu', action: 'search' },
  setup: { glyph: 'A', label: 'Install Engine' },
  settings: { glyph: 'DPAD', label: 'Adjust Controls' },
};

export const ConsoleActionBar: React.FC<ConsoleActionBarProps> = ({
  activeTab,
  activeInputDevice,
  virtualCursorEnabled = false,
  overlayOpen = false,
  onQuickSearch,
  onOpenGuideMenu,
  onOpenControlCenter,
  onToggleVirtualCursor,
  onToggleFullscreen,
  onBack,
}) => {
  const ctxDevice = useActiveInputDevice();
  const inputDevice = activeInputDevice ?? ctxDevice;
  const isGamepad = inputDevice === 'gamepad';
  const contextHint = CONTEXT_ACTION_BY_TAB[activeTab];

  const backLabel = overlayOpen
    ? 'Close'
    : activeTab === 'stream'
    ? 'Browser Back'
    : virtualCursorEnabled
    ? 'Exit Cursor'
    : activeTab === 'setup'
    ? 'Retro Vault'
    : 'Back';

  const handleContextAction = () => {
    if (contextHint.action === 'search') {
      uiAudio.playConfirm();
      onQuickSearch();
    } else if (contextHint.action === 'fullscreen') {
      uiAudio.playTabSwitch();
      onToggleFullscreen();
    }
  };

  return (
    <footer className="console-safe-x h-14 flex items-center justify-between gap-6 border-t border-white/[0.09] bg-[#07090e]/68 backdrop-blur-[var(--glass-blur)] select-none z-30 shrink-0">
      {/* Left: Spacious Primary Context Actions */}
      <div className="flex items-center gap-5 lg:gap-7 text-sm lg:text-[15px] text-slate-200 min-w-0">
        <div className="flex items-center gap-2.5 shrink-0">
          <XboxButtonGlyph button="A" size="sm" device={inputDevice} />
          <span className="font-bold text-[#F8FAFC]">
            {virtualCursorEnabled || inputDevice === 'mouse' ? 'Click' : 'Select'}
          </span>
        </div>

        <button
          type="button"
          data-nav-item
          onClick={() => {
            if (onBack() !== false) {
              uiAudio.playBack();
            }
          }}
          className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl hover:bg-white/[0.08] text-slate-100 font-semibold shrink-0 transition-[background-color,transform] duration-[165ms] [transition-timing-function:cubic-bezier(0.23,1,0.32,1)]"
        >
          <XboxButtonGlyph button="B" size="sm" device={inputDevice} />
          <span>{backLabel}</span>
        </button>

        {!overlayOpen && !virtualCursorEnabled && (
          contextHint.action ? (
            <button
              type="button"
              data-nav-item
              onClick={handleContextAction}
              className="hidden sm:flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl hover:bg-white/[0.08] text-slate-200 font-semibold shrink-0 transition-[background-color,transform] duration-[165ms] [transition-timing-function:cubic-bezier(0.23,1,0.32,1)]"
            >
              {inputDevice === 'mouse' ? (
                <Search className="h-4 w-4 text-slate-200 shrink-0" />
              ) : (
                <XboxButtonGlyph button={contextHint.glyph} size="sm" device={inputDevice} />
              )}
              <span>{contextHint.label}</span>
            </button>
          ) : (
            <div className="hidden sm:flex items-center gap-2.5 text-slate-300 font-medium shrink-0">
              <XboxButtonGlyph button={contextHint.glyph} size="sm" device={inputDevice} />
              <span>{contextHint.label}</span>
            </div>
          )
        )}

        {isGamepad && virtualCursorEnabled && (
          <div className="hidden sm:flex items-center gap-2.5 text-slate-200 font-medium shrink-0">
            <XboxButtonGlyph button="R3" size="xs" device="gamepad" />
            <span>Right Stick Scroll</span>
          </div>
        )}
      </div>

      {/* Right: Global Console Shortcuts */}
      <div className="flex items-center gap-4 lg:gap-6 text-sm lg:text-[15px] text-slate-200 shrink-0">
        <button
          type="button"
          data-nav-item
          onClick={() => {
            uiAudio.playMenuOpen();
            onOpenGuideMenu();
          }}
          title="Open Global Xbox Guide Menu (Xbox Button / Home / Shift+Tab)"
          className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl hover:bg-white/[0.08] text-[#F8FAFC] font-bold shrink-0 transition-[background-color,transform] duration-[165ms] [transition-timing-function:cubic-bezier(0.23,1,0.32,1)]"
        >
          <XboxButtonGlyph button="GUIDE" size="sm" device={inputDevice} />
          <span>Guide &amp; Settings</span>
        </button>

        {isGamepad && (
          <button
            type="button"
            data-nav-item
            onClick={() => {
              uiAudio.playTabSwitch();
              onToggleVirtualCursor();
            }}
            title="Toggle Controller Virtual Cursor (Click L3 + R3 together)"
            className="hidden md:flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl hover:bg-white/[0.08] text-slate-200 font-semibold shrink-0 transition-[background-color,transform] duration-[165ms] [transition-timing-function:cubic-bezier(0.23,1,0.32,1)]"
          >
            <XboxGlyphCombo buttons={['L3', 'R3']} size="sm" device="gamepad" />
            <span>{virtualCursorEnabled ? 'Cursor ON' : 'Cursor'}</span>
          </button>
        )}

        <button
          type="button"
          data-nav-item
          onClick={() => {
            uiAudio.playMenuOpen();
            onOpenControlCenter();
          }}
          title={isGamepad ? 'Open Quick Control Center (Menu)' : 'Open Quick Control Center'}
          className="hidden lg:flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl hover:bg-white/[0.08] text-slate-200 font-semibold shrink-0 transition-[background-color,transform] duration-[165ms] [transition-timing-function:cubic-bezier(0.23,1,0.32,1)]"
        >
          {isGamepad ? (
            <XboxButtonGlyph button="MENU" size="sm" device="gamepad" />
          ) : (
            <SlidersHorizontal className="h-4 w-4 text-slate-200 shrink-0" />
          )}
          <span>{activeTab === 'stream' && !overlayOpen ? 'Sites & Controls' : 'Quick Panel'}</span>
        </button>
      </div>
    </footer>
  );
};
