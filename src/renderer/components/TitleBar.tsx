import React, { useEffect, useState } from 'react';
import {
  Gamepad2,
  Maximize2,
  Minimize2,
  Minus,
  MousePointerClick,
  Play,
  X,
} from 'lucide-react';

interface TitleBarProps {
  connectedGamepad: string | null;
  virtualCursorEnabled: boolean;
  isFullscreen?: boolean;
  onToggleVirtualCursor: () => void;
  appVersion: string;
}

export const TitleBar: React.FC<TitleBarProps> = ({
  connectedGamepad,
  virtualCursorEnabled,
  isFullscreen = false,
  onToggleVirtualCursor,
  appVersion,
}) => {
  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    window.electronAPI?.window.isMaximized().then(setIsMaximized).catch(() => undefined);
    const unsub = window.electronAPI?.window.onMaximizedChange(setIsMaximized);
    return () => unsub?.();
  }, []);

  return (
    <header className="app-drag h-11 px-4 flex items-center justify-between border-b border-white/[0.08] bg-[#07090e]/62 backdrop-blur-xl select-none z-40 shrink-0">
      <div className="flex items-center gap-3">
        <div className="h-6 w-6 rounded-lg bg-white/[0.11] border border-white/20 flex items-center justify-center">
          <Play className="h-3 w-3 text-[#F4F7FB] fill-current ml-0.5" />
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-sm font-bold tracking-wide text-[#F4F7FB]">
            REECE&apos;S PLAYER
          </span>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.06] text-slate-400 border border-white/10">
            4K HUB v{appVersion}
          </span>
        </div>
      </div>

      <div className="app-no-drag flex items-center gap-2">
        {connectedGamepad ? (
          <button
            type="button"
            data-nav-item
            onClick={onToggleVirtualCursor}
            title="Click or press L3 + R3 together on controller to toggle Virtual Cursor"
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition ${
              virtualCursorEnabled
                ? 'bg-[#F4F7FB] border-white text-slate-950 font-semibold'
                : 'bg-white/[0.06] border-white/14 text-slate-200 hover:bg-white/[0.1]'
            }`}
          >
            {virtualCursorEnabled ? (
              <MousePointerClick className="h-3.5 w-3.5" />
            ) : (
              <Gamepad2 className="h-3.5 w-3.5 text-emerald-400" />
            )}
            <span>
              {virtualCursorEnabled ? 'Virtual Cursor Active' : 'XInput Ready'}
            </span>
          </button>
        ) : (
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] text-slate-400 bg-white/5 border border-white/5">
            <Gamepad2 className="h-3.5 w-3.5 opacity-60" />
            <span>KB / Mouse</span>
          </div>
        )}

        {!isFullscreen && (
          <div className="flex items-center ml-2">
            <button
              type="button"
              data-nav-item
              aria-label="Minimize"
              onClick={() => window.electronAPI?.window.minimize()}
              className="h-8 w-10 flex items-center justify-center rounded-md text-slate-300 hover:bg-white/10 hover:text-white transition"
            >
              <Minus className="h-4 w-4" />
            </button>
            <button
              type="button"
              data-nav-item
              aria-label="Maximize"
              onClick={() => window.electronAPI?.window.maximizeToggle()}
              className="h-8 w-10 flex items-center justify-center rounded-md text-slate-300 hover:bg-white/10 hover:text-white transition"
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
              className="h-8 w-10 flex items-center justify-center rounded-md text-slate-300 hover:bg-rose-500/80 hover:text-white transition"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
