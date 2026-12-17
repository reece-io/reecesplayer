import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, MotionStyle } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Delete,
  Eye,
  EyeOff,
  Keyboard,
  Space,
  Trash2,
  X,
} from 'lucide-react';
import { OnScreenKeyboardSettings, OnScreenKeyboardStyleMode } from '@shared/types';
import { uiAudio } from '../utils/uiAudio';
import { XboxButtonGlyph } from './XboxButtonGlyph';

export type OskShortcutAction =
  | 'backspace'
  | 'space'
  | 'caret-left'
  | 'caret-right'
  | 'shift'
  | 'submit';

interface OnScreenKeyboardProps {
  open: boolean;
  targetLabel: string;
  value: string;
  caret: number;
  isPassword?: boolean;
  settings: OnScreenKeyboardSettings;
  reduceMotion?: boolean;
  xboxOneUiMode?: boolean;
  onChange: (nextValue: string, nextCaret: number) => void;
  onSubmit: (finalValue: string) => void;
  onClose: () => void;
  registerShortcutHandler?: (handler: ((action: OskShortcutAction) => boolean) | null) => void;
}

const LETTERS_QWERTY_ROWS: string[][] = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', "'"],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'],
];

const LETTERS_COMPACT_ROWS: string[][] = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', '-'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm', '.', '/', '@'],
];

const SYMBOLS_ROWS: string[][] = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['!', '@', '#', '$', '%', '^', '&', '*', '(', ')'],
  ['-', '_', '+', '=', '[', ']', '{', '}', ':', ';'],
  ['"', "'", '<', '>', '?', '/', '\\', '|', '~', '`'],
];

const QUICK_URL_TOKENS = ['.com', 'https://', '.org', '@gmail.com'];

const STYLE_CONTAINER_CLASSES: Record<OnScreenKeyboardStyleMode, string> = {
  'ui-default': 'glass-panel border border-white/18',
  'xbox-dark': 'bg-[#121418] border border-white/18 shadow-[0_28px_80px_rgba(0,0,0,0.92)]',
  'crystal-glass':
    'bg-[#0a1324]/78 backdrop-blur-xl border border-sky-200/30 shadow-[0_28px_84px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(255,255,255,0.45)]',
  'oled-black': 'bg-black border border-white/25 shadow-[0_28px_90px_rgba(0,0,0,0.98)]',
  'high-contrast': 'bg-[#020202] border-2 border-white shadow-[0_28px_90px_rgba(0,0,0,0.98)]',
};

export const OnScreenKeyboard: React.FC<OnScreenKeyboardProps> = ({
  open,
  targetLabel,
  value,
  caret,
  isPassword = false,
  settings,
  reduceMotion = false,
  xboxOneUiMode = false,
  onChange,
  onSubmit,
  onClose,
  registerShortcutHandler,
}) => {
  const [layer, setLayer] = useState<'letters' | 'symbols'>('letters');
  const [shiftActive, setShiftActive] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [selectAllActive, setSelectAllActive] = useState(false);
  const [peekPassword, setPeekPassword] = useState(false);

  useEffect(() => {
    if (!open) {
      setSelectAllActive(false);
      setPeekPassword(false);
      setShiftActive(false);
    }
  }, [open]);

  const insertToken = useCallback(
    (token: string) => {
      uiAudio.playNavHorizontal();
      const base = selectAllActive ? '' : value;
      const safeCaret = selectAllActive
        ? 0
        : Math.max(0, Math.min(base.length, caret));
      const out =
        layer === 'letters' && (shiftActive || capsLock) && /^[a-z]$/i.test(token)
          ? token.toUpperCase()
          : token;
      const next = base.slice(0, safeCaret) + out + base.slice(safeCaret);
      setSelectAllActive(false);
      if (shiftActive && !capsLock) {
        setShiftActive(false);
      }
      onChange(next, safeCaret + out.length);
    },
    [capsLock, caret, layer, onChange, selectAllActive, shiftActive, value]
  );

  const handleBackspace = useCallback(() => {
    uiAudio.playBack();
    if (selectAllActive) {
      setSelectAllActive(false);
      onChange('', 0);
      return;
    }
    const safeCaret = Math.max(0, Math.min(value.length, caret));
    if (safeCaret <= 0) return;
    const next = value.slice(0, safeCaret - 1) + value.slice(safeCaret);
    onChange(next, safeCaret - 1);
  }, [caret, onChange, selectAllActive, value]);

  const handleClear = useCallback(() => {
    uiAudio.playBack();
    setSelectAllActive(false);
    onChange('', 0);
  }, [onChange]);

  const handleMoveCaret = useCallback(
    (delta: -1 | 1) => {
      uiAudio.playNavHorizontal();
      setSelectAllActive(false);
      const nextCaret = Math.max(0, Math.min(value.length, caret + delta));
      onChange(value, nextCaret);
    },
    [caret, onChange, value]
  );

  const handleShiftCycle = useCallback(() => {
    uiAudio.playConfirm();
    if (!shiftActive && !capsLock) {
      setShiftActive(true);
    } else if (shiftActive && !capsLock) {
      setShiftActive(false);
      setCapsLock(true);
    } else {
      setShiftActive(false);
      setCapsLock(false);
    }
  }, [capsLock, shiftActive]);

  const handleSubmit = useCallback(() => {
    uiAudio.playConfirm();
    onSubmit(value);
  }, [onSubmit, value]);

  // Register Xbox controller fast-typing shortcuts while On-Screen Keyboard is open
  useEffect(() => {
    if (!open || !registerShortcutHandler) return;
    registerShortcutHandler((action) => {
      switch (action) {
        case 'backspace':
          handleBackspace();
          return true;
        case 'space':
          insertToken(' ');
          return true;
        case 'caret-left':
          handleMoveCaret(-1);
          return true;
        case 'caret-right':
          handleMoveCaret(1);
          return true;
        case 'shift':
          handleShiftCycle();
          return true;
        case 'submit':
          handleSubmit();
          return true;
        default:
          return false;
      }
    });
    return () => registerShortcutHandler(null);
  }, [
    handleBackspace,
    handleMoveCaret,
    handleShiftCycle,
    handleSubmit,
    insertToken,
    open,
    registerShortcutHandler,
  ]);

  const rows =
    layer === 'symbols'
      ? SYMBOLS_ROWS
      : settings.layout === 'compact-grid'
      ? LETTERS_COMPACT_ROWS
      : LETTERS_QWERTY_ROWS;

  const isUpper = layer === 'letters' && (shiftActive || capsLock);

  const sizeContainerMaxW =
    settings.size === 'compact'
      ? 'max-w-[720px]'
      : settings.size === 'large'
      ? 'max-w-[1060px]'
      : 'max-w-[880px]';

  const keyHeightClass =
    settings.size === 'compact'
      ? 'h-10 text-sm'
      : settings.size === 'large'
      ? 'h-13 sm:h-14 text-lg'
      : 'h-11 sm:h-12 text-base';

  const keyStyleClass =
    settings.styleMode === 'high-contrast'
      ? 'bg-black border-2 border-white/85 text-white hover:bg-white/20'
      : settings.styleMode === 'oled-black'
      ? 'bg-[#080a0f] border border-white/18 text-[#F8FAFC] hover:border-white/45'
      : settings.styleMode === 'xbox-dark'
      ? 'bg-[#22252b] border border-white/12 text-[#F8FAFC] hover:bg-[#2f333b]'
      : 'bg-white/[0.08] border border-white/16 text-[#F8FAFC] hover:bg-white/[0.16] hover:border-white/35';

  const safeCaret = Math.max(0, Math.min(value.length, caret));
  const displayRaw = isPassword && !peekPassword ? '•'.repeat(value.length) : value;
  const beforeCaret = displayRaw.slice(0, safeCaret);
  const afterCaret = displayRaw.slice(safeCaret);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          data-nav-overlay="true"
          data-nav-overlay-priority="top"
          data-nav-menu-key="osk"
          role="dialog"
          aria-label={`On-Screen Keyboard: ${targetLabel}`}
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={reduceMotion ? { duration: 0 } : { duration: 0.14 }}
          onClick={() => {
            uiAudio.playBack();
            onClose();
          }}
          className="fixed inset-0 z-[130] flex items-end sm:items-center justify-center p-3 sm:p-6 bg-[#03050a]/78 backdrop-blur-[8px]"
        >
          <motion.div
            data-nav-menu-body="true"
            initial={
              reduceMotion
                ? false
                : { opacity: 0, transform: 'translate3d(0, 22px, 0) scale(0.975)' }
            }
            animate={{ opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' }}
            exit={
              reduceMotion
                ? undefined
                : { opacity: 0, transform: 'translate3d(0, 14px, 0) scale(0.985)' }
            }
            transition={
              reduceMotion ? { duration: 0 } : { duration: 0.18, ease: [0.23, 1, 0.32, 1] }
            }
            onClick={(e) => e.stopPropagation()}
            style={
              settings.styleMode === 'ui-default'
                ? ({
                    '--console-panel-opacity': (
                      Math.max(50, Math.min(98, settings.opacity ?? 88)) / 100
                    ).toFixed(2),
                  } as MotionStyle)
                : {
                    opacity: Math.max(0.75, Math.min(1, (settings.opacity ?? 88) / 100)),
                  }
            }
            className={`w-full ${sizeContainerMaxW} ${
              xboxOneUiMode && settings.styleMode === 'ui-default'
                ? 'rounded-none'
                : 'rounded-[26px]'
            } ${STYLE_CONTAINER_CLASSES[settings.styleMode]} p-4 sm:p-5 space-y-3.5 select-none`}
          >
            {/* Header & Live Preview Field */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="settings-icon-badge h-9 w-9 rounded-xl flex items-center justify-center shrink-0">
                    <Keyboard className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-slate-400">
                      Xbox On-Screen Keyboard
                    </div>
                    <div className="text-sm font-extrabold text-[#F8FAFC] truncate">
                      {targetLabel || 'Text Input'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isPassword && (
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => setPeekPassword((v) => !v)}
                      aria-label={peekPassword ? 'Hide password' : 'Show password'}
                      className="console-btn glass-pill h-9 px-3 rounded-xl text-xs font-bold text-slate-200 flex items-center gap-1.5"
                    >
                      {peekPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      <span>{peekPassword ? 'Hide' : 'Peek'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    data-nav-item
                    data-nav-close="true"
                    onClick={() => {
                      uiAudio.playBack();
                      onClose();
                    }}
                    aria-label="Close Keyboard"
                    className="console-btn glass-pill h-9 w-9 rounded-xl flex items-center justify-center text-slate-200 hover:text-white"
                  >
                    <X className="h-4.5 w-4.5" />
                  </button>
                </div>
              </div>

              {/* Live Editable Text Preview Bar */}
              <div
                className={`w-full min-h-[48px] px-4 py-2.5 rounded-2xl border flex items-center justify-between gap-2 overflow-x-auto console-rail-scroll ${
                  selectAllActive
                    ? 'bg-sky-500/20 border-sky-300/60'
                    : 'bg-[#04060b]/85 border-white/18'
                }`}
              >
                <div className="font-mono text-base sm:text-lg font-semibold text-[#F8FAFC] whitespace-pre flex items-center">
                  {displayRaw.length === 0 ? (
                    <>
                      <span
                        className="inline-block w-[2.5px] h-5 rounded-full mr-1"
                        style={{ backgroundColor: 'var(--accent-primary)' }}
                      />
                      <span className="text-slate-500 text-sm">Type using keys below...</span>
                    </>
                  ) : (
                    <>
                      <span className={selectAllActive ? 'bg-white/25 px-1 rounded' : ''}>
                        {beforeCaret}
                      </span>
                      {!selectAllActive && (
                        <span
                          className="inline-block w-[2.5px] h-5 rounded-full mx-[1px]"
                          style={{ backgroundColor: 'var(--accent-primary)' }}
                        />
                      )}
                      <span>{afterCaret}</span>
                    </>
                  )}
                </div>
                <span className="text-[11px] font-mono text-slate-400 shrink-0">
                  {value.length} chars
                </span>
              </div>
            </div>

            {/* Key Matrix */}
            <div className="space-y-1.5">
              {rows.map((row, rIdx) => (
                <div key={`row-${rIdx}`} className="grid grid-cols-10 gap-1.5">
                  {row.map((ch, cIdx) => {
                    const label = isUpper ? ch.toUpperCase() : ch;
                    const isFirstDefaultKey =
                      (settings.layout === 'compact-grid' && rIdx === 0 && cIdx === 0) ||
                      (settings.layout !== 'compact-grid' && rIdx === 1 && cIdx === 0);
                    return (
                      <button
                        key={`${rIdx}-${ch}`}
                        type="button"
                        data-nav-item
                        data-nav-initial={isFirstDefaultKey ? 'true' : undefined}
                        onClick={() => insertToken(ch)}
                        className={`console-btn ${keyHeightClass} ${keyStyleClass} rounded-xl font-bold flex items-center justify-center transition-colors`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              ))}

              {/* Quick URL / Email Chips (visible on Symbols layer or standard QWERTY) */}
              {layer === 'symbols' && (
                <div className="grid grid-cols-4 gap-1.5 pt-0.5">
                  {QUICK_URL_TOKENS.map((tok) => (
                    <button
                      key={tok}
                      type="button"
                      data-nav-item
                      onClick={() => insertToken(tok)}
                      className={`console-btn h-9 ${keyStyleClass} rounded-xl text-xs font-mono font-bold flex items-center justify-center`}
                    >
                      {tok}
                    </button>
                  ))}
                </div>
              )}

              {/* Bottom Control Bar: Shift/Caps, Symbols, Left/Right, Space, Backspace, Clear, Select All, Done */}
              <div className="grid grid-cols-12 gap-1.5 pt-1">
                <button
                  type="button"
                  data-nav-item
                  onClick={handleShiftCycle}
                  className={`console-btn col-span-2 ${keyHeightClass} rounded-xl font-extrabold text-xs sm:text-sm border flex items-center justify-center gap-1.5 ${
                    capsLock || shiftActive
                      ? 'bg-[#F8FAFC] border-white text-slate-950'
                      : keyStyleClass
                  }`}
                >
                  <ArrowUp className="h-4 w-4 shrink-0" />
                  <span>{capsLock ? 'CAPS' : shiftActive ? 'SHIFT' : 'Shift'}</span>
                </button>

                <button
                  type="button"
                  data-nav-item
                  onClick={() => {
                    uiAudio.playTabSwitch();
                    setLayer((prev) => (prev === 'letters' ? 'symbols' : 'letters'));
                  }}
                  className={`console-btn col-span-2 ${keyHeightClass} rounded-xl font-extrabold text-xs sm:text-sm border flex items-center justify-center ${
                    layer === 'symbols'
                      ? 'bg-[#F8FAFC] border-white text-slate-950'
                      : keyStyleClass
                  }`}
                >
                  {layer === 'letters' ? '&123' : 'ABC'}
                </button>

                <button
                  type="button"
                  data-nav-item
                  onClick={() => handleMoveCaret(-1)}
                  aria-label="Move Caret Left"
                  className={`console-btn col-span-1 ${keyHeightClass} ${keyStyleClass} rounded-xl flex items-center justify-center`}
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  data-nav-item
                  onClick={() => handleMoveCaret(1)}
                  aria-label="Move Caret Right"
                  className={`console-btn col-span-1 ${keyHeightClass} ${keyStyleClass} rounded-xl flex items-center justify-center`}
                >
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  data-nav-item
                  onClick={() => insertToken(' ')}
                  className={`console-btn col-span-3 ${keyHeightClass} ${keyStyleClass} rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5`}
                >
                  <Space className="h-4 w-4 shrink-0" />
                  <span>Space</span>
                </button>

                <button
                  type="button"
                  data-nav-item
                  onClick={handleBackspace}
                  aria-label="Backspace"
                  className={`console-btn col-span-1 ${keyHeightClass} ${keyStyleClass} rounded-xl flex items-center justify-center`}
                >
                  <Delete className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  data-nav-item
                  onClick={handleSubmit}
                  className={`console-btn col-span-2 ${keyHeightClass} rounded-xl bg-[#F8FAFC] hover:bg-white text-slate-950 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5`}
                >
                  <Check className="h-4 w-4 shrink-0" />
                  <span>Done</span>
                </button>
              </div>

              {/* Utility Row: Select All, Clear, Cancel */}
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  data-nav-item
                  onClick={() => {
                    uiAudio.playConfirm();
                    setSelectAllActive((v) => !v);
                  }}
                  className={`console-btn h-9 rounded-xl text-xs font-bold border flex items-center justify-center ${
                    selectAllActive
                      ? 'bg-[#F8FAFC] border-white text-slate-950'
                      : keyStyleClass
                  }`}
                >
                  {selectAllActive ? 'All Selected' : 'Select All'}
                </button>

                <button
                  type="button"
                  data-nav-item
                  onClick={handleClear}
                  className={`console-btn h-9 ${keyStyleClass} rounded-xl text-xs font-bold flex items-center justify-center gap-1.5`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear</span>
                </button>

                <button
                  type="button"
                  data-nav-item
                  onClick={() => {
                    uiAudio.playBack();
                    onClose();
                  }}
                  className={`console-btn h-9 ${keyStyleClass} rounded-xl text-xs font-bold flex items-center justify-center gap-1.5`}
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Dismiss</span>
                </button>
              </div>
            </div>

            {/* Bottom Console Shortcuts Legend */}
            {settings.showQuickHints && (
              <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <XboxButtonGlyph button="A" size="xs" />
                  <span>Type Key</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <XboxButtonGlyph button="X" size="xs" />
                  <span>Backspace</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <XboxButtonGlyph button="Y" size="xs" />
                  <span>Space</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <XboxButtonGlyph button="LT" size="xs" />
                  <span>Shift / Caps</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <XboxButtonGlyph button="LB" size="xs" />
                  <XboxButtonGlyph button="RB" size="xs" />
                  <span>Caret</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <XboxButtonGlyph button="RT" size="xs" />
                  <span>Done</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <XboxButtonGlyph button="B" size="xs" />
                  <span>Close</span>
                </span>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
