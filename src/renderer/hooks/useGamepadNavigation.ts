import { useEffect, useRef, useState } from 'react';
import { uiAudio } from '../utils/uiAudio';

export interface GamepadLiveState {
  connected: boolean;
  name: string | null;
  connectedIds: string[];
  activeButtons: number[];
  axes: number[];
}

interface UseGamepadOptions {
  deadzone?: number;
  onPrevTab?: () => void;
  onNextTab?: () => void;
  onBack?: () => void;
  onQuickAction?: () => void;
  onToggleFullscreen?: () => void;
  onVirtualClick?: (x: number, y: number) => void;
  onVirtualScroll?: (deltaY: number) => void;
  enableDiagnostics?: boolean;
}

type Direction = 'up' | 'down' | 'left' | 'right';

function getNavItems(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>('[data-nav-item]')).filter((el) => {
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  });
}

function findNextFocus(current: HTMLElement | null, dir: Direction): HTMLElement | null {
  const items = getNavItems();
  if (items.length === 0) return null;
  if (!current || !items.includes(current)) {
    return items[0];
  }

  const curRect = current.getBoundingClientRect();
  const cx = curRect.left + curRect.width / 2;
  const cy = curRect.top + curRect.height / 2;

  let best: HTMLElement | null = null;
  let bestScore = Infinity;

  for (const item of items) {
    if (item === current) continue;
    const r = item.getBoundingClientRect();
    const ix = r.left + r.width / 2;
    const iy = r.top + r.height / 2;
    const dx = ix - cx;
    const dy = iy - cy;

    let valid = false;
    let primaryDist = 0;
    let crossDist = 0;

    if (dir === 'right' && dx > 12) {
      valid = true;
      primaryDist = dx;
      crossDist = Math.abs(dy);
    } else if (dir === 'left' && dx < -12) {
      valid = true;
      primaryDist = -dx;
      crossDist = Math.abs(dy);
    } else if (dir === 'down' && dy > 12) {
      valid = true;
      primaryDist = dy;
      crossDist = Math.abs(dx);
    } else if (dir === 'up' && dy < -12) {
      valid = true;
      primaryDist = -dy;
      crossDist = Math.abs(dx);
    }

    if (!valid) continue;
    const score = primaryDist + crossDist * 2.2;
    if (score < bestScore) {
      bestScore = score;
      best = item;
    }
  }

  return best;
}

/**
 * Normalizes D-Pad / Stick / Trigger inputs across standard XInput AND non-standard
 * third-party DirectInput/USB controllers (including Windows hat-switch axes[9]).
 */
function readNormalizedDirections(pad: Gamepad, dz: number): {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  ltPressed: boolean;
  rtPressed: boolean;
  rx: number;
  ry: number;
} {
  const ax0 = pad.axes[0] || 0;
  const ax1 = pad.axes[1] || 0;

  // Standard mapping uses axes[2], axes[3] for right stick; some DirectInput pads use axes[2/5] or [3/4]
  let rawRx = pad.axes[2] || 0;
  let rawRy = pad.axes[3] || 0;
  if (pad.mapping !== 'standard' && pad.axes.length >= 6) {
    // Common Windows DirectInput Xbox clone layout: 0/1 Left, 3/4 Right, 2/5 Triggers
    if (Math.abs(pad.axes[3] || 0) > dz || Math.abs(pad.axes[4] || 0) > dz) {
      rawRx = pad.axes[3] || 0;
      rawRy = pad.axes[4] || 0;
    }
  }

  const rx = Math.abs(rawRx) > dz ? rawRx : 0;
  const ry = Math.abs(rawRy) > dz ? rawRy : 0;

  // Standard D-Pad buttons 12..15
  let up = Boolean(pad.buttons[12]?.pressed);
  let down = Boolean(pad.buttons[13]?.pressed);
  let left = Boolean(pad.buttons[14]?.pressed);
  let right = Boolean(pad.buttons[15]?.pressed);

  // Hat switch fallback on axes[9] for non-standard third-party controllers
  if (pad.axes.length > 9) {
    const hat = pad.axes[9];
    if (hat >= -1.05 && hat <= 1.05) {
      if (Math.abs(hat - -1.0) < 0.15 || Math.abs(hat - -0.714) < 0.15 || Math.abs(hat - 1.0) < 0.15) {
        if (hat < -0.5) up = true;
      }
      if (Math.abs(hat - -0.714) < 0.15 || Math.abs(hat - -0.428) < 0.15 || Math.abs(hat - -0.142) < 0.15) {
        right = true;
      }
      if (Math.abs(hat - -0.142) < 0.15 || Math.abs(hat - 0.142) < 0.15 || Math.abs(hat - 0.428) < 0.15) {
        down = true;
      }
      if (Math.abs(hat - 0.428) < 0.15 || Math.abs(hat - 0.714) < 0.15 || Math.abs(hat - 1.0) < 0.15) {
        if (hat > 0.35 && hat < 1.05) left = true;
      }
    }
  }

  // Left stick directional fallback
  const threshold = dz + 0.15;
  if (ax1 < -threshold) up = true;
  if (ax1 > threshold) down = true;
  if (ax0 < -threshold) left = true;
  if (ax0 > threshold) right = true;

  const ltPressed = Boolean(pad.buttons[6]?.pressed || (pad.buttons[6]?.value || 0) > 0.4);
  const rtPressed = Boolean(pad.buttons[7]?.pressed || (pad.buttons[7]?.value || 0) > 0.4);

  return { up, down, left, right, ltPressed, rtPressed, rx, ry };
}

export function getConnectedControllerIds(): string[] {
  if (!navigator.getGamepads) return [];
  return Array.from(navigator.getGamepads())
    .filter((p): p is Gamepad => Boolean(p && p.connected))
    .map((p) => p.id);
}

export function useGamepadNavigation(options: UseGamepadOptions) {
  const {
    deadzone = 0.25,
    onPrevTab,
    onNextTab,
    onBack,
    onQuickAction,
    onToggleFullscreen,
    onVirtualClick,
    onVirtualScroll,
    enableDiagnostics = false,
  } = options;

  const [connectedName, setConnectedName] = useState<string | null>(null);
  const [virtualCursorEnabled, setVirtualCursorEnabled] = useState(false);
  const [cursorPos, setCursorPos] = useState({ x: 640, y: 400 });
  const [diagnostics, setDiagnostics] = useState<GamepadLiveState>({
    connected: false,
    name: null,
    connectedIds: [],
    activeButtons: [],
    axes: [0, 0, 0, 0],
  });

  const focusedElRef = useRef<HTMLElement | null>(null);
  const virtualCursorRef = useRef(virtualCursorEnabled);
  const cursorPosRef = useRef(cursorPos);
  const connectedNameRef = useRef<string | null>(null);
  const optionsRef = useRef({
    deadzone,
    onPrevTab,
    onNextTab,
    onBack,
    onQuickAction,
    onToggleFullscreen,
    onVirtualClick,
    onVirtualScroll,
    enableDiagnostics,
  });

  virtualCursorRef.current = virtualCursorEnabled;
  cursorPosRef.current = cursorPos;
  optionsRef.current = {
    deadzone,
    onPrevTab,
    onNextTab,
    onBack,
    onQuickAction,
    onToggleFullscreen,
    onVirtualClick,
    onVirtualScroll,
    enableDiagnostics,
  };

  useEffect(() => {
    const syncConnected = () => {
      const pads = navigator.getGamepads
        ? (Array.from(navigator.getGamepads()).filter(Boolean) as Gamepad[])
        : [];
      const first = pads[0];
      const nextName = first ? first.id : null;
      if (connectedNameRef.current !== nextName) {
        connectedNameRef.current = nextName;
        setConnectedName(nextName);
      }
    };

    window.addEventListener('gamepadconnected', syncConnected);
    window.addEventListener('gamepaddisconnected', syncConnected);
    syncConnected();

    let prevButtonsByPad: Record<number, boolean[]> = {};
    let lastMoveAt = 0;
    let lastDiagAt = 0;
    let lastHotplugCheck = 0;
    let rafId = 0;

    const setFocusedElement = (el: HTMLElement | null, silent = false) => {
      if (focusedElRef.current && focusedElRef.current !== el) {
        focusedElRef.current.removeAttribute('data-nav-focused');
      }
      focusedElRef.current = el;
      if (el) {
        el.setAttribute('data-nav-focused', 'true');
        el.focus({ preventScroll: false });
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
        if (!silent) uiAudio.playFocusChime();
      }
    };

    const tick = (now: number) => {
      const pads = navigator.getGamepads
        ? (Array.from(navigator.getGamepads()).filter(Boolean) as Gamepad[])
        : [];

      if (now - lastHotplugCheck > 800) {
        lastHotplugCheck = now;
        syncConnected();
      }

      // Accept input from ANY connected controller (supports multiple plugged-in Xbox / 3rd-party pads)
      const activePad =
        pads.find((p) => p.buttons.some((b) => b.pressed) || p.axes.some((a) => Math.abs(a) > 0.35)) ||
        pads[0];

      if (activePad) {
        const dz = optionsRef.current.deadzone;
        const pressedNow = activePad.buttons.map((b) => b.pressed || b.value > 0.55);
        const prevButtons = prevButtonsByPad[activePad.index] || [];
        const justPressed = (idx: number) => Boolean(pressedNow[idx] && !prevButtons[idx]);

        if (optionsRef.current.enableDiagnostics && now - lastDiagAt > 50) {
          lastDiagAt = now;
          const activeButtons: number[] = [];
          pressedNow.forEach((p, idx) => {
            if (p) activeButtons.push(idx);
          });
          setDiagnostics({
            connected: true,
            name: activePad.id,
            connectedIds: pads.map((p) => p.id),
            activeButtons,
            axes: activePad.axes.map((a) => Math.round(a * 100) / 100),
          });
        }

        // LB / RB tab cycling
        if (justPressed(4)) {
          uiAudio.playTabSwoosh();
          optionsRef.current.onPrevTab?.();
        }
        if (justPressed(5)) {
          uiAudio.playTabSwoosh();
          optionsRef.current.onNextTab?.();
        }

        // Y (button 3) Quick Action / Search
        if (justPressed(3)) {
          uiAudio.playSelectChord();
          optionsRef.current.onQuickAction?.();
        }

        // Back / Select (button 8) Fullscreen Toggle
        if (justPressed(8)) {
          uiAudio.playTabSwoosh();
          optionsRef.current.onToggleFullscreen?.();
        }

        // Right Stick Click (R3, button 11) toggles Virtual Cursor
        if (justPressed(11)) {
          uiAudio.playFocusChime();
          setVirtualCursorEnabled((v) => !v);
        }

        const norm = readNormalizedDirections(activePad, dz);

        if (virtualCursorRef.current) {
          const lx = Math.abs(activePad.axes[0] || 0) > dz ? activePad.axes[0] : 0;
          const ly = Math.abs(activePad.axes[1] || 0) > dz ? activePad.axes[1] : 0;
          const moveX = norm.rx !== 0 ? norm.rx : lx;
          const moveY = norm.ry !== 0 ? norm.ry : ly;

          if (moveX !== 0 || moveY !== 0) {
            const nextX = Math.max(
              8,
              Math.min(window.innerWidth - 8, cursorPosRef.current.x + moveX * 15)
            );
            const nextY = Math.max(
              8,
              Math.min(window.innerHeight - 8, cursorPosRef.current.y + moveY * 15)
            );
            setCursorPos({ x: nextX, y: nextY });
          }

          if (justPressed(0)) {
            uiAudio.playSelectChord();
            const target = document.elementFromPoint(
              cursorPosRef.current.x,
              cursorPosRef.current.y
            ) as HTMLElement | null;
            if (target?.tagName.toLowerCase() === 'webview') {
              optionsRef.current.onVirtualClick?.(cursorPosRef.current.x, cursorPosRef.current.y);
            } else {
              target?.click();
            }
          }

          if (norm.ltPressed) optionsRef.current.onVirtualScroll?.(-220);
          if (norm.rtPressed) optionsRef.current.onVirtualScroll?.(220);
        } else {
          let dir: Direction | null = null;
          if (norm.up) dir = 'up';
          else if (norm.down) dir = 'down';
          else if (norm.left) dir = 'left';
          else if (norm.right) dir = 'right';

          if (dir && now - lastMoveAt > 165) {
            lastMoveAt = now;
            const next = findNextFocus(focusedElRef.current, dir);
            if (next) setFocusedElement(next);
          }

          if (justPressed(0)) {
            const target = focusedElRef.current ?? getNavItems()[0] ?? null;
            if (target) {
              uiAudio.playSelectChord();
              setFocusedElement(target, true);
              target.click();
            }
          }
        }

        if (justPressed(1)) {
          uiAudio.playBackTone();
          if (virtualCursorRef.current) {
            setVirtualCursorEnabled(false);
          } else {
            optionsRef.current.onBack?.();
          }
        }

        prevButtonsByPad[activePad.index] = pressedNow;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    const onKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName.toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'webview') return;

      let dir: Direction | null = null;
      if (e.key === 'ArrowUp') dir = 'up';
      else if (e.key === 'ArrowDown') dir = 'down';
      else if (e.key === 'ArrowLeft') dir = 'left';
      else if (e.key === 'ArrowRight') dir = 'right';

      if (dir) {
        e.preventDefault();
        const next = findNextFocus(
          (document.activeElement as HTMLElement) || focusedElRef.current,
          dir
        );
        if (next) setFocusedElement(next);
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('gamepadconnected', syncConnected);
      window.removeEventListener('gamepaddisconnected', syncConnected);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return {
    connectedName,
    virtualCursorEnabled,
    setVirtualCursorEnabled,
    cursorPos,
    diagnostics,
  };
}
