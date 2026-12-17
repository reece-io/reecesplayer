import React, { createContext, useContext } from 'react';
import { ActiveInputDevice } from '@shared/types';

const InputDeviceContext = createContext<ActiveInputDevice>('gamepad');

export const InputDeviceProvider = InputDeviceContext.Provider;

export function useActiveInputDevice(): ActiveInputDevice {
  return useContext(InputDeviceContext);
}

export type XboxGlyphType =
  | 'A'
  | 'B'
  | 'X'
  | 'Y'
  | 'LB'
  | 'RB'
  | 'LT'
  | 'RT'
  | 'MENU'
  | 'VIEW'
  | 'GUIDE'
  | 'L3'
  | 'R3'
  | 'DPAD';

export type XboxGlyphSize = 'xs' | 'sm' | 'md' | 'lg';

interface XboxButtonGlyphProps {
  button: XboxGlyphType;
  size?: XboxGlyphSize;
  className?: string;
  device?: ActiveInputDevice;
  forceGamepad?: boolean;
}

const ROUND_SIZE_PX: Record<XboxGlyphSize, number> = {
  xs: 18,
  sm: 22,
  md: 26,
  lg: 32,
};

const BUMPER_DIMS: Record<XboxGlyphSize, { w: number; h: number }> = {
  xs: { w: 28, h: 17 },
  sm: { w: 34, h: 20 },
  md: { w: 40, h: 24 },
  lg: { w: 48, h: 28 },
};

const DROP_SHADOW_STYLE: React.CSSProperties = {
  filter: 'drop-shadow(0 2px 5px rgba(0, 0, 0, 0.72))',
};

const KEYCAP_TEXT_SIZE: Record<XboxGlyphSize, string> = {
  xs: 'text-[10px] px-1.5 h-[18px]',
  sm: 'text-[11px] px-2 h-[22px]',
  md: 'text-xs px-2.5 h-[26px]',
  lg: 'text-sm px-3 h-[30px]',
};

const KEYBOARD_LABELS: Record<XboxGlyphType, string> = {
  A: 'Enter',
  B: 'Esc',
  X: 'Space',
  Y: '/',
  LB: '[',
  RB: ']',
  LT: 'Shift',
  RT: 'Enter',
  MENU: 'Menu',
  VIEW: 'F11',
  GUIDE: 'Home',
  L3: 'L3',
  R3: 'R3',
  DPAD: '↑↓←→',
};

function renderMouseIcon(button: XboxGlyphType, px: number, className: string): React.ReactNode | null {
  if (button === 'A' || button === 'X' || button === 'R3') {
    const highlightLeft = button === 'A';
    const highlightRight = button === 'X';
    const highlightWheel = button === 'R3';
    return (
      <svg
        width={px}
        height={px}
        viewBox="0 0 28 28"
        fill="none"
        aria-hidden="true"
        style={DROP_SHADOW_STYLE}
        className={`inline-block shrink-0 ${className}`}
      >
        <rect
          x="6.5"
          y="3"
          width="15"
          height="22"
          rx="7.5"
          fill="rgba(10, 14, 22, 0.72)"
          stroke="#F8FAFC"
          strokeWidth="1.9"
        />
        {highlightLeft && (
          <path
            d="M7.5 10.5 C7.5 6.8 10.2 4 13.5 4 L13.5 12 L7.5 12 Z"
            fill="#FFFFFF"
            fillOpacity="0.9"
          />
        )}
        {highlightRight && (
          <path
            d="M20.5 10.5 C20.5 6.8 17.8 4 14.5 4 L14.5 12 L20.5 12 Z"
            fill="#FFFFFF"
            fillOpacity="0.9"
          />
        )}
        <line x1="7" y1="12.2" x2="21" y2="12.2" stroke="#F8FAFC" strokeWidth="1.4" opacity="0.7" />
        <line x1="14" y1="3.5" x2="14" y2="12.2" stroke="#F8FAFC" strokeWidth="1.4" opacity="0.7" />
        <rect
          x="12.7"
          y="6.2"
          width="2.6"
          height="4.4"
          rx="1.3"
          fill={highlightWheel ? '#FFFFFF' : 'rgba(248, 250, 252, 0.55)'}
        />
      </svg>
    );
  }
  return null;
}

const MOUSE_TEXT_LABELS: Partial<Record<XboxGlyphType, string>> = {
  B: 'Esc',
  Y: 'Search',
  LB: '‹',
  RB: '›',
  LT: 'Shift',
  RT: 'Click',
  MENU: 'Menu',
  VIEW: 'F11',
  GUIDE: 'Home',
  DPAD: 'Scroll',
};

/**
 * Authentic modern monochrome Xbox console button glyphs that dynamically adapt
 * to Keyboard keycaps or Mouse pointer glyphs when those input devices are active.
 * Strictly pure luminous white (#F8FAFC / #FFFFFF) with sculpted dark-translucent depth.
 */
export const XboxButtonGlyph: React.FC<XboxButtonGlyphProps> = ({
  button,
  size = 'sm',
  className = '',
  device,
  forceGamepad = false,
}) => {
  const ctxDevice = useActiveInputDevice();
  const activeDevice: ActiveInputDevice = forceGamepad ? 'gamepad' : device ?? ctxDevice;
  const px = ROUND_SIZE_PX[size];
  const bumper = BUMPER_DIMS[size];

  if (activeDevice === 'mouse') {
    const mouseSvg = renderMouseIcon(button, px, className);
    if (mouseSvg) return mouseSvg;
    const label = MOUSE_TEXT_LABELS[button] ?? KEYBOARD_LABELS[button];
    return (
      <span
        aria-hidden="true"
        style={DROP_SHADOW_STYLE}
        className={`inline-flex items-center justify-center rounded-md border-[1.5px] border-[#F8FAFC]/85 bg-[#0a0e16]/80 font-mono font-extrabold text-[#FFFFFF] leading-none tracking-tight select-none shrink-0 ${KEYCAP_TEXT_SIZE[size]} ${className}`}
      >
        {label}
      </span>
    );
  }

  if (activeDevice === 'keyboard') {
    return (
      <span
        aria-hidden="true"
        style={DROP_SHADOW_STYLE}
        className={`inline-flex items-center justify-center rounded-md border-[1.5px] border-[#F8FAFC]/85 bg-[#0a0e16]/80 font-mono font-extrabold text-[#FFFFFF] leading-none tracking-tight select-none shrink-0 ${KEYCAP_TEXT_SIZE[size]} ${className}`}
      >
        {KEYBOARD_LABELS[button]}
      </span>
    );
  }

  // Face buttons: A, B, X, Y (monochrome sculpted white ring + inner dark depth + crisp geometric glyph)
  if (button === 'A' || button === 'B' || button === 'X' || button === 'Y') {
    return (
      <svg
        width={px}
        height={px}
        viewBox="0 0 28 28"
        fill="none"
        aria-hidden="true"
        style={DROP_SHADOW_STYLE}
        className={`inline-block shrink-0 ${className}`}
      >
        <circle
          cx="14"
          cy="14"
          r="12.25"
          fill="rgba(10, 14, 22, 0.68)"
          stroke="#F8FAFC"
          strokeWidth="2"
        />
        <circle
          cx="14"
          cy="14"
          r="10.25"
          fill="url(#xbox-face-depth)"
          opacity="0.35"
        />
        <defs>
          <linearGradient id="xbox-face-depth" x1="14" y1="3" x2="14" y2="25" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFFFFF" stopOpacity="0.65" />
            <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>
        <text
          x="14"
          y="18.6"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="13.5"
          fontWeight="800"
          fontFamily="Segoe UI, Inter, system-ui, sans-serif"
        >
          {button}
        </text>
      </svg>
    );
  }

  // Shoulder bumpers: LB / RB
  if (button === 'LB' || button === 'RB') {
    const isLeft = button === 'LB';
    return (
      <svg
        width={bumper.w}
        height={bumper.h}
        viewBox="0 0 44 26"
        fill="none"
        aria-hidden="true"
        style={DROP_SHADOW_STYLE}
        className={`inline-block shrink-0 ${className}`}
      >
        <path
          d={
            isLeft
              ? 'M8 5 C15 2.5 31 2.5 38 4.5 C40.5 5.2 42 7.2 42 9.8 L42 18.5 C42 21.5 39.6 23.5 36.6 23.5 L7.5 23.5 C4.2 23.5 2 21.1 2 17.8 L2 11.4 C2 8.2 4.4 6.2 8 5 Z'
              : 'M36 5 C29 2.5 13 2.5 6 4.5 C3.5 5.2 2 7.2 2 9.8 L2 18.5 C2 21.5 4.4 23.5 7.4 23.5 L36.5 23.5 C39.8 23.5 42 21.1 42 17.8 L42 11.4 C42 8.2 39.6 6.2 36 5 Z'
          }
          fill="rgba(10, 14, 22, 0.72)"
          stroke="#F8FAFC"
          strokeWidth="2"
        />
        <text
          x="22"
          y="17.5"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="11.5"
          fontWeight="800"
          letterSpacing="0.5"
          fontFamily="Segoe UI, Inter, system-ui, sans-serif"
        >
          {button}
        </text>
      </svg>
    );
  }

  // Triggers: LT / RT
  if (button === 'LT' || button === 'RT') {
    const isLeft = button === 'LT';
    return (
      <svg
        width={bumper.w}
        height={bumper.h + 2}
        viewBox="0 0 40 28"
        fill="none"
        aria-hidden="true"
        style={DROP_SHADOW_STYLE}
        className={`inline-block shrink-0 ${className}`}
      >
        <path
          d={
            isLeft
              ? 'M11 3 L32 3 C35 3 37 5.2 37 8.2 L37 18.5 C37 22.5 33.8 25.5 29.8 25.5 L12.5 25.5 C7.5 25.5 4 21.8 4.8 16.5 L6.4 7.8 C6.9 5 8.6 3 11 3 Z'
              : 'M29 3 L8 3 C5 3 3 5.2 3 8.2 L3 18.5 C3 22.5 6.2 25.5 10.2 25.5 L27.5 25.5 C32.5 25.5 36 21.8 35.2 16.5 L33.6 7.8 C33.1 5 31.4 3 29 3 Z'
          }
          fill="rgba(10, 14, 22, 0.72)"
          stroke="#F8FAFC"
          strokeWidth="2"
        />
        <text
          x="20"
          y="18.2"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="11.5"
          fontWeight="800"
          fontFamily="Segoe UI, Inter, system-ui, sans-serif"
        >
          {button}
        </text>
      </svg>
    );
  }

  // Menu button (three horizontal lines)
  if (button === 'MENU') {
    return (
      <svg
        width={px}
        height={px}
        viewBox="0 0 28 28"
        fill="none"
        aria-hidden="true"
        style={DROP_SHADOW_STYLE}
        className={`inline-block shrink-0 ${className}`}
      >
        <circle
          cx="14"
          cy="14"
          r="12.25"
          fill="rgba(10, 14, 22, 0.68)"
          stroke="#F8FAFC"
          strokeWidth="2"
        />
        <rect x="8.5" y="9.2" width="11" height="2" rx="1" fill="#FFFFFF" />
        <rect x="8.5" y="13" width="11" height="2" rx="1" fill="#FFFFFF" />
        <rect x="8.5" y="16.8" width="11" height="2" rx="1" fill="#FFFFFF" />
      </svg>
    );
  }

  // View button (two overlapping rectangles)
  if (button === 'VIEW') {
    return (
      <svg
        width={px}
        height={px}
        viewBox="0 0 28 28"
        fill="none"
        aria-hidden="true"
        style={DROP_SHADOW_STYLE}
        className={`inline-block shrink-0 ${className}`}
      >
        <circle
          cx="14"
          cy="14"
          r="12.25"
          fill="rgba(10, 14, 22, 0.68)"
          stroke="#F8FAFC"
          strokeWidth="2"
        />
        <rect
          x="8.2"
          y="9.2"
          width="7.8"
          height="6.4"
          rx="1.2"
          stroke="#FFFFFF"
          strokeWidth="1.75"
        />
        <rect
          x="12"
          y="12.4"
          width="7.8"
          height="6.4"
          rx="1.2"
          fill="rgba(10, 14, 22, 0.9)"
          stroke="#FFFFFF"
          strokeWidth="1.75"
        />
      </svg>
    );
  }

  // Xbox Guide Sphere emblem (pure luminous monochrome white sphere + sculpted curved X arcs)
  if (button === 'GUIDE') {
    return (
      <svg
        width={px}
        height={px}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        style={DROP_SHADOW_STYLE}
        className={`inline-block shrink-0 ${className}`}
      >
        <circle
          cx="16"
          cy="16"
          r="13.5"
          fill="rgba(12, 16, 26, 0.78)"
          stroke="#FFFFFF"
          strokeWidth="2.2"
        />
        <path
          d="M9.6 7.8 C13.2 9.9 18.8 15.2 22.8 23.4"
          stroke="#FFFFFF"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M22.4 7.8 C18.8 9.9 13.2 15.2 9.2 23.4"
          stroke="#FFFFFF"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <circle cx="16" cy="16" r="11.2" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
      </svg>
    );
  }

  // Thumbstick clicks: L3 / R3
  if (button === 'L3' || button === 'R3') {
    return (
      <svg
        width={px + 2}
        height={px + 2}
        viewBox="0 0 30 30"
        fill="none"
        aria-hidden="true"
        style={DROP_SHADOW_STYLE}
        className={`inline-block shrink-0 ${className}`}
      >
        <circle
          cx="15"
          cy="15"
          r="13"
          fill="rgba(10, 14, 22, 0.7)"
          stroke="#F8FAFC"
          strokeWidth="2"
        />
        <circle
          cx="15"
          cy="15"
          r="9.2"
          stroke="rgba(248, 250, 252, 0.38)"
          strokeWidth="1.2"
        />
        <text
          x="15"
          y="18.8"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="10.2"
          fontWeight="800"
          fontFamily="Segoe UI, Inter, system-ui, sans-serif"
        >
          {button}
        </text>
      </svg>
    );
  }

  // D-Pad four-way cross
  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      style={DROP_SHADOW_STYLE}
      className={`inline-block shrink-0 ${className}`}
    >
      <path
        d="M11 4.2 C11 3.3 11.7 2.6 12.6 2.6 L15.4 2.6 C16.3 2.6 17 3.3 17 4.2 L17 11 L23.8 11 C24.7 11 25.4 11.7 25.4 12.6 L25.4 15.4 C25.4 16.3 24.7 17 23.8 17 L17 17 L17 23.8 C17 24.7 16.3 25.4 15.4 25.4 L12.6 25.4 C11.7 25.4 11 24.7 11 23.8 L11 17 L4.2 17 C3.3 17 2.6 16.3 2.6 15.4 L2.6 12.6 C2.6 11.7 3.3 11 4.2 11 L11 11 Z"
        fill="rgba(10, 14, 22, 0.72)"
        stroke="#F8FAFC"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="14" cy="14" r="2" fill="#FFFFFF" />
    </svg>
  );
};

interface XboxGlyphComboProps {
  buttons: XboxGlyphType[];
  size?: XboxGlyphSize;
  separator?: '+' | '/';
  className?: string;
  device?: ActiveInputDevice;
  forceGamepad?: boolean;
}

export const XboxGlyphCombo: React.FC<XboxGlyphComboProps> = ({
  buttons,
  size = 'sm',
  separator = '+',
  className = '',
  device,
  forceGamepad = false,
}) => {
  const ctxDevice = useActiveInputDevice();
  const activeDevice: ActiveInputDevice = forceGamepad ? 'gamepad' : device ?? ctxDevice;

  const resolvedButtons =
    activeDevice !== 'gamepad' &&
    buttons.length === 2 &&
    ((buttons[0] === 'MENU' && buttons[1] === 'B') ||
      (buttons[0] === 'B' && buttons[1] === 'MENU'))
      ? (['B'] as XboxGlyphType[])
      : buttons;

  return (
    <span className={`inline-flex items-center gap-1 shrink-0 ${className}`}>
      {resolvedButtons.map((btn, idx) => (
        <React.Fragment key={`${btn}-${idx}`}>
          {idx > 0 && (
            <span className="text-[11px] font-bold text-slate-300/90 leading-none px-0.5">
              {separator}
            </span>
          )}
          <XboxButtonGlyph
            button={btn}
            size={size}
            device={activeDevice}
            forceGamepad={forceGamepad}
          />
        </React.Fragment>
      ))}
    </span>
  );
};
