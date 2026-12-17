import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Disc3, Gamepad2, Loader2 } from 'lucide-react';
import { ConsolePlatform, GameRom } from '@shared/types';
import { TileArtwork, TileArtworkVariant } from './TileArtwork';

export type EmulatorLaunchStage = 'preparing' | 'launching' | 'active';

export interface EmulatorLaunchState {
  game: GameRom;
  stage: EmulatorLaunchStage;
  statusText: string;
}

interface EmulatorLaunchOverlayProps {
  state: EmulatorLaunchState | null;
  reduceMotion?: boolean;
  classicUiMode?: boolean;
}

const PLATFORM_NAMES: Record<ConsolePlatform, { name: string; emulator: string; variant: TileArtworkVariant; accent: string }> = {
  ps2: { name: 'PlayStation 2', emulator: 'PCSX2', variant: 'console-ps2', accent: '#38bdf8' },
  ps1: { name: 'PlayStation 1', emulator: 'DuckStation', variant: 'console-ps1', accent: '#94a3b8' },
  gamecube: { name: 'GameCube / Wii', emulator: 'Dolphin', variant: 'console-gamecube', accent: '#818cf8' },
  atari: { name: 'Atari 2600', emulator: 'Stella', variant: 'console-atari', accent: '#f59e0b' },
  xbox: { name: 'Original Xbox', emulator: 'xemu', variant: 'console-xbox', accent: '#22c55e' },
};

/**
 * Seamless console loading veil that covers the transition while an emulator boots
 * BIOS, controller bindings, and rendering surface in the background.
 */
export const EmulatorLaunchOverlay: React.FC<EmulatorLaunchOverlayProps> = ({
  state,
  reduceMotion = false,
  classicUiMode = false,
}) => {
  const meta = state ? PLATFORM_NAMES[state.game.platform] : null;
  const pct =
    state?.stage === 'preparing' ? 42 : state?.stage === 'launching' ? 84 : 100;

  return (
    <AnimatePresence>
      {state && meta && (
        <motion.div
          key={`emu-launch-${state.game.id}`}
          role="status"
          aria-live="polite"
          initial={
            classicUiMode
              ? false
              : reduceMotion
              ? { opacity: 0 }
              : { opacity: 0, transform: 'scale(1.02)' }
          }
          animate={{ opacity: 1, transform: 'scale(1)' }}
          exit={
            classicUiMode
              ? undefined
              : reduceMotion
              ? { opacity: 0 }
              : { opacity: 0, transform: 'scale(0.985)' }
          }
          transition={
            classicUiMode
              ? { duration: 0 }
              : reduceMotion
              ? { duration: 0.14 }
              : { duration: 0.22, ease: [0.23, 1, 0.32, 1] }
          }
          className="fixed inset-0 z-[120] flex items-center justify-center bg-[#04070e]/92 backdrop-blur-xl px-6"
        >
          <div className="relative w-full max-w-xl glass-panel rounded-[30px] overflow-hidden border border-white/20 p-7 lg:p-8 shadow-[0_32px_90px_rgba(0,0,0,0.92)]">
            <div className="absolute inset-0 opacity-25 pointer-events-none">
              <TileArtwork
                variant={meta.variant}
                accentColor={meta.accent}
                active
                reduceMotion={reduceMotion}
              />
            </div>

            <div className="relative z-10 space-y-6">
              <div className="flex items-center gap-4">
                {state.game.coverPath ? (
                  <img
                    src={`local-media://file?path=${encodeURIComponent(state.game.coverPath)}`}
                    alt={state.game.title}
                    className="h-24 w-18 rounded-2xl object-cover border border-white/25 shadow-xl shrink-0"
                  />
                ) : (
                  <div className="h-20 w-20 rounded-2xl bg-white/[0.08] border border-white/20 flex items-center justify-center shrink-0">
                    <Disc3
                      className={`h-9 w-9 text-slate-100 ${
                        reduceMotion ? '' : 'console-slow-spin'
                      }`}
                    />
                  </div>
                )}

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-white/[0.1] border border-white/15 text-[11px] font-mono uppercase tracking-[0.14em] text-slate-200">
                    <Gamepad2 className="h-3.5 w-3.5" style={{ color: meta.accent }} />
                    <span>
                      {meta.name} · {meta.emulator}
                    </span>
                  </div>
                  <h2 className="text-2xl lg:text-3xl font-extrabold tracking-tight text-[#F8FAFC] truncate">
                    {state.game.title}
                  </h2>
                  <p className="text-xs lg:text-sm text-slate-300 font-medium">
                    {state.statusText}
                  </p>
                </div>
              </div>

              {/* Smooth GPU Progress Bar */}
              <div className="space-y-2.5">
                <div className="h-2 w-full rounded-full bg-white/[0.1] overflow-hidden border border-white/10">
                  <div
                    className="h-full rounded-full origin-left transition-transform duration-300 [transition-timing-function:cubic-bezier(0.23,1,0.32,1)]"
                    style={{
                      transform: `scaleX(${pct / 100})`,
                      background: `linear-gradient(90deg, ${meta.accent}, #f8fafc)`,
                    }}
                  />
                </div>

                <div className="flex items-center justify-between text-xs font-mono text-slate-300">
                  <span className="inline-flex items-center gap-2">
                    {state.stage === 'active' ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-300" />
                    )}
                    <span>
                      {state.stage === 'preparing'
                        ? 'Preparing Emulator & BIOS…'
                        : state.stage === 'launching'
                        ? 'Launching Game…'
                        : 'Session Active'}
                    </span>
                  </span>
                  <span>Press Xbox Guide (Shift+Tab) for Overlay</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
