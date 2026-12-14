import { useEffect, useRef, useState } from 'react';

export interface GamepadLiveState {
  connected: boolean;
  name: string | null;
  activeButtons: number[];
  axes: number[];
}

interface UseGamepadOptions {
  deadzone?: number;
  onPrevTab?: () => void;
  onNextTab?: () => void;
  onBack?: () => void;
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

export function useGamepadNavigation(options: UseGamepadOptions) {
  const {
    deadzone = 0.25,
    onPrevTab,
    onNextTab,
    onBack,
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
    activeButtons: [],
    axes: [0, 0, 0, 0],
  });

  const focusedElRef = useRef<HTMLElement | null>(null);
  const virtualCursorRef = useRef(virtualCursorEnabled);
  const cursorPosRef = useRef(cursorPos);
  const optionsRef = useRef({
    deadzone,
    onPrevTab,
    onNextTab,
    onBack,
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
    onVirtualClick,
    onVirtualScroll,
    enableDiagnostics,
  };

  useEffect(() => {
    const updateConnected = () => {
      const pads = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter(Boolean) : [];
      const first = pads[0] as Gamepad | undefined;
      setConnectedName(first ? first.id : null);
    };

    window.addEventListener('gamepadconnected', updateConnected);
    window.addEventListener('gamepaddisconnected', updateConnected);
    updateConnected();

    let prevButtons: boolean[] = [];
    let lastMoveAt = 0;
    let lastDiagAt = 0;
    let rafId = 0;

    const setFocusedElement = (el: HTMLElement | null) => {
      if (focusedElRef.current && focusedElRef.current !== el) {
        focusedElRef.current.removeAttribute('data-nav-focused');
      }
      focusedElRef.current = el;
      if (el) {
        el.setAttribute('data-nav-focused', 'true');
        el.focus({ preventScroll: false });
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
      }
    };

    const tick = (now: number) => {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads[0] || pads[1] || pads[2] || pads[3];

      if (pad) {
        const dz = optionsRef.current.deadzone;
        const pressedNow = pad.buttons.map((b) => b.pressed);
        const justPressed = (idx: number) => Boolean(pressedNow[idx] && !prevButtons[idx]);

        if (optionsRef.current.enableDiagnostics && now - lastDiagAt > 50) {
          lastDiagAt = now;
          const activeButtons: number[] = [];
          pressedNow.forEach((p, idx) => {
            if (p) activeButtons.push(idx);
          });
          setDiagnostics({
            connected: true,
            name: pad.id,
            activeButtons,
            axes: pad.axes.map((a) => Math.round(a * 100) / 100),
          });
        }

        // LB / RB tab cycling
        if (justPressed(4)) optionsRef.current.onPrevTab?.();
        if (justPressed(5)) optionsRef.current.onNextTab?.();

        // Right Stick Click (R3) toggles virtual cursor
        if (justPressed(11)) {
          setVirtualCursorEnabled((v) => !v);
        }

        // Virtual Cursor movement via Right Stick (axes 2, 3) or Left Stick when active
        if (virtualCursorRef.current) {
          const rx = Math.abs(pad.axes[2] || 0) > dz ? pad.axes[2] : 0;
          const ry = Math.abs(pad.axes[3] || 0) > dz ? pad.axes[3] : 0;
          const lx = Math.abs(pad.axes[0] || 0) > dz ? pad.axes[0] : 0;
          const ly = Math.abs(pad.axes[1] || 0) > dz ? pad.axes[1] : 0;
          const moveX = rx !== 0 ? rx : lx;
          const moveY = ry !== 0 ? ry : ly;

          if (moveX !== 0 || moveY !== 0) {
            const nextX = Math.max(
              8,
              Math.min(window.innerWidth - 8, cursorPosRef.current.x + moveX * 14)
            );
            const nextY = Math.max(
              8,
              Math.min(window.innerHeight - 8, cursorPosRef.current.y + moveY * 14)
            );
            setCursorPos({ x: nextX, y: nextY });
          }

          if (justPressed(0)) {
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

          // LT/RT scroll
          if (pad.buttons[6]?.pressed) optionsRef.current.onVirtualScroll?.(-220);
          if (pad.buttons[7]?.pressed) optionsRef.current.onVirtualScroll?.(220);
        } else {
          // Standard spatial UI navigation
          const ax0 = pad.axes[0] || 0;
          const ax1 = pad.axes[1] || 0;
          let dir: Direction | null = null;
          if (pressedNow[12] || ax1 < -dz - 0.15) dir = 'up';
          else if (pressedNow[13] || ax1 > dz + 0.15) dir = 'down';
          else if (pressedNow[14] || ax0 < -dz - 0.15) dir = 'left';
          else if (pressedNow[15] || ax0 > dz + 0.15) dir = 'right';

          if (dir && now - lastMoveAt > 170) {
            lastMoveAt = now;
            const next = findNextFocus(focusedElRef.current, dir);
            if (next) setFocusedElement(next);
          }

          if (justPressed(0)) {
            const target = focusedElRef.current ?? getNavItems()[0] ?? null;
            if (target) {
              setFocusedElement(target);
              target.click();
            }
          }
        }

        if (justPressed(1)) {
          if (virtualCursorRef.current) {
            setVirtualCursorEnabled(false);
          } else {
            optionsRef.current.onBack?.();
          }
        }

        prevButtons = pressedNow;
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
      window.removeEventListener('gamepadconnected', updateConnected);
      window.removeEventListener('gamepaddisconnected', updateConnected);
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
