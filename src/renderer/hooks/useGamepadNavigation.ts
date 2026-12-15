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
  suspended?: boolean;
  onPrevTab?: () => void;
  onNextTab?: () => void;
  onBack?: () => void;
  onQuickAction?: () => void;
  onToggleFullscreen?: () => void;
  onVirtualClick?: (x: number, y: number) => void;
  onVirtualScroll?: (deltaY: number) => void;
  onVirtualCursorChange?: (enabled: boolean, source: 'chord' | 'r3' | 'back' | 'manual') => void;
  onStartMenu?: () => void;
  onGuideMenu?: () => void;
  focusKey?: string;
  enableDiagnostics?: boolean;
}

type Direction = 'up' | 'down' | 'left' | 'right';

function getNavItems(): HTMLElement[] {
  const overlay = document.querySelector<HTMLElement>('[data-nav-overlay="true"]');
  const root: ParentNode = overlay ?? document;
  return Array.from(root.querySelectorAll<HTMLElement>('[data-nav-item]')).filter((el) => {
    const style = window.getComputedStyle(el);
    if (
      style.display === 'none' ||
      style.visibility === 'hidden' ||
      style.opacity === '0' ||
      style.pointerEvents === 'none'
    ) {
      return false;
    }
    if (el.hasAttribute('disabled')) return false;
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
  let fallback: HTMLElement | null = null;
  let fallbackScore = Infinity;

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

    if (dir === 'right' && dx > 10) {
      valid = true;
      primaryDist = dx;
      crossDist = Math.abs(dy);
    } else if (dir === 'left' && dx < -10) {
      valid = true;
      primaryDist = -dx;
      crossDist = Math.abs(dy);
    } else if (dir === 'down' && dy > 10) {
      valid = true;
      primaryDist = dy;
      crossDist = Math.abs(dx);
    } else if (dir === 'up' && dy < -10) {
      valid = true;
      primaryDist = -dy;
      crossDist = Math.abs(dx);
    }

    if (!valid) continue;

    // Prefer items aligned on the orthogonal axis, with a relaxed fallback so wide rows never dead-end
    const aligned =
      dir === 'left' || dir === 'right'
        ? crossDist < Math.max(curRect.height, r.height) * 1.45
        : crossDist < Math.max(curRect.width, r.width) * 2.2;

    const score = primaryDist + crossDist * (aligned ? 1.85 : 2.6);
    if (aligned && score < bestScore) {
      bestScore = score;
      best = item;
    } else if (score < fallbackScore) {
      fallbackScore = score;
      fallback = item;
    }
  }

  return best ?? fallback;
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
    suspended = false,
    onPrevTab,
    onNextTab,
    onBack,
    onQuickAction,
    onToggleFullscreen,
    onVirtualClick,
    onVirtualScroll,
    onVirtualCursorChange,
    onStartMenu,
    onGuideMenu,
    focusKey,
    enableDiagnostics = false,
  } = options;

  const [connectedName, setConnectedName] = useState<string | null>(null);
  const [virtualCursorEnabled, setVirtualCursorEnabled] = useState(false);
  const [cursorPos, setCursorPos] = useState(() => ({
    x: typeof window !== 'undefined' ? Math.round(window.innerWidth * 0.5) : 640,
    y: typeof window !== 'undefined' ? Math.round(window.innerHeight * 0.5) : 400,
  }));
  const [diagnostics, setDiagnostics] = useState<GamepadLiveState>({
    connected: false,
    name: null,
    connectedIds: [],
    activeButtons: [],
    axes: [0, 0, 0, 0],
  });

  const focusedElRef = useRef<HTMLElement | null>(null);
  const focusFirstRef = useRef<() => void>(() => undefined);
  const virtualCursorRef = useRef(virtualCursorEnabled);
  const cursorPosRef = useRef(cursorPos);
  const cursorVelRef = useRef({ vx: 0, vy: 0 });
  const connectedNameRef = useRef<string | null>(null);
  const optionsRef = useRef({
    deadzone,
    suspended,
    onPrevTab,
    onNextTab,
    onBack,
    onQuickAction,
    onToggleFullscreen,
    onVirtualClick,
    onVirtualScroll,
    onVirtualCursorChange,
    onStartMenu,
    onGuideMenu,
    enableDiagnostics,
  });

  virtualCursorRef.current = virtualCursorEnabled;
  cursorPosRef.current = cursorPos;
  optionsRef.current = {
    deadzone,
    suspended,
    onPrevTab,
    onNextTab,
    onBack,
    onQuickAction,
    onToggleFullscreen,
    onVirtualClick,
    onVirtualScroll,
    onVirtualCursorChange,
    onStartMenu,
    onGuideMenu,
    enableDiagnostics,
  };

  useEffect(() => {
    const timer = window.setTimeout(() => focusFirstRef.current(), 80);
    return () => window.clearTimeout(timer);
  }, [focusKey]);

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
    let lastTickAt = performance.now();
    let pendingChordBtn: 8 | 9 | null = null;
    let pendingChordAt = 0;
    let chordConsumedUntilRelease = false;
    let lastChordToggleAt = 0;
    let rafId = 0;

    const CHORD_WINDOW_MS = 145;
    const CHORD_DEBOUNCE_MS = 320;

    const applyVirtualCursorState = (
      nextEnabled: boolean,
      source: 'chord' | 'r3' | 'back' | 'manual'
    ) => {
      if (virtualCursorRef.current === nextEnabled) return;
      virtualCursorRef.current = nextEnabled;
      cursorVelRef.current = { vx: 0, vy: 0 };
      setVirtualCursorEnabled(nextEnabled);
      optionsRef.current.onVirtualCursorChange?.(nextEnabled, source);
    };

    const clearFocusedMarker = () => {
      if (focusedElRef.current) {
        focusedElRef.current.removeAttribute('data-nav-focused');
        focusedElRef.current = null;
      }
    };

    const setFocusedElement = (
      el: HTMLElement | null,
      silent = false,
      direction?: Direction
    ) => {
      if (focusedElRef.current && focusedElRef.current !== el) {
        focusedElRef.current.removeAttribute('data-nav-focused');
      }
      focusedElRef.current = el;
      if (el) {
        const reduceMotion = document.documentElement
          .querySelector('[data-reduce-motion="true"]') !== null;
        el.setAttribute('data-nav-focused', 'true');
        el.focus({ preventScroll: true });
        const insideRail = Boolean(el.closest('[data-console-rail="true"]'));
        el.scrollIntoView({
          behavior: silent || reduceMotion ? 'auto' : 'smooth',
          block: 'nearest',
          inline: insideRail ? 'center' : 'nearest',
        });
        if (!silent) {
          if (direction === 'up' || direction === 'down') {
            uiAudio.playNavVertical();
          } else {
            uiAudio.playNavHorizontal();
          }
        }
      }
    };

    focusFirstRef.current = () => {
      const items = getNavItems();
      const root =
        document.querySelector<HTMLElement>('[data-nav-overlay="true"]') ??
        document.querySelector<HTMLElement>('main');
      const first = items.find((el) => !root || root.contains(el)) ?? items[0] ?? null;
      if (first) setFocusedElement(first, true);
    };

    const syncFocusFromPointer = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      const item = target?.closest<HTMLElement>('[data-nav-item]');
      if (item) {
        if (item !== focusedElRef.current) setFocusedElement(item, true);
      } else {
        clearFocusedMarker();
      }
    };

    const syncFocusFromKeyboard = (event: FocusEvent) => {
      const target = event.target as HTMLElement | null;
      const item = target?.closest<HTMLElement>('[data-nav-item]');
      if (item && item !== focusedElRef.current) {
        setFocusedElement(item, true);
      }
    };

    document.addEventListener('pointerdown', syncFocusFromPointer, true);
    document.addEventListener('focusin', syncFocusFromKeyboard);

    const adjustFocusedFormControl = (direction: Direction): boolean => {
      const el = focusedElRef.current;
      if (!el || (direction !== 'left' && direction !== 'right')) return false;

      const delta = direction === 'right' ? 1 : -1;

      if (el.tagName.toLowerCase() === 'select') {
        const select = el as HTMLSelectElement;
        if (select.options.length === 0) return false;
        const next = Math.max(
          0,
          Math.min(select.options.length - 1, select.selectedIndex + delta)
        );
        if (next !== select.selectedIndex) {
          select.selectedIndex = next;
          select.dispatchEvent(new Event('change', { bubbles: true }));
          uiAudio.playNavHorizontal();
        }
        return true;
      }

      if (el.tagName.toLowerCase() === 'input') {
        const input = el as HTMLInputElement;
        if (input.type !== 'range') return false;
        const step = Number(input.step) || 1;
        const min = Number(input.min) || 0;
        const max = Number(input.max) || 100;
        const next = Math.max(min, Math.min(max, Number(input.value) + delta * step));
        if (next !== Number(input.value)) {
          input.value = String(next);
          input.dispatchEvent(new Event('input', { bubbles: true }));
          input.dispatchEvent(new Event('change', { bubbles: true }));
          uiAudio.playNavHorizontal();
        }
        return true;
      }

      return false;
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTickAt) / 1000));
      lastTickAt = now;

      if (optionsRef.current.suspended) {
        prevButtonsByPad = {};
        rafId = requestAnimationFrame(tick);
        return;
      }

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

        // Do not steal input while the user is typing. B blurs the field so
        // controller navigation can continue without changing layouts.
        const editable = document.activeElement as HTMLElement | null;
        const editableTag = editable?.tagName.toLowerCase();
        const editableInputType =
          editableTag === 'input' ? (editable as HTMLInputElement).type.toLowerCase() : '';
        const isTyping =
          editableTag === 'textarea' ||
          (editableTag === 'input' &&
            !['checkbox', 'radio', 'range', 'button', 'submit', 'reset'].includes(
              editableInputType
            ));

        const selectDown = Boolean(pressedNow[8]);
        const startDown = Boolean(pressedNow[9]);

        // Xbox Guide / Home button (W3C standard index 16) opens Global Guide Menu from anywhere
        if (justPressed(16)) {
          if (isTyping) editable?.blur();
          uiAudio.playTabSwitch();
          optionsRef.current.onGuideMenu?.();
          prevButtonsByPad[activePad.index] = pressedNow;
          rafId = requestAnimationFrame(tick);
          return;
        }

        // Reset chord latch once both Start (9) and Select/Back (8) are released
        if (chordConsumedUntilRelease && !selectDown && !startDown) {
          chordConsumedUntilRelease = false;
        }

        // Simultaneous Start (9) + Select/Back (8) chord toggles Virtual Cursor without firing Start alone
        if (
          selectDown &&
          startDown &&
          !chordConsumedUntilRelease &&
          now - lastChordToggleAt > CHORD_DEBOUNCE_MS
        ) {
          pendingChordBtn = null;
          chordConsumedUntilRelease = true;
          lastChordToggleAt = now;
          if (isTyping) editable?.blur();
          uiAudio.playTabSwitch();
          applyVirtualCursorState(!virtualCursorRef.current, 'chord');
        } else if (!chordConsumedUntilRelease) {
          if (justPressed(9)) {
            pendingChordBtn = 9;
            pendingChordAt = now;
          } else if (justPressed(8)) {
            pendingChordBtn = 8;
            pendingChordAt = now;
          }
        }

        const overlayOpen = Boolean(document.querySelector('[data-nav-overlay="true"]'));

        // Fire deferred single-button Start (Control Center) or Select (Fullscreen) once chord window closes
        if (pendingChordBtn !== null && !chordConsumedUntilRelease) {
          const btn = pendingChordBtn;
          const released = !pressedNow[btn];
          const elapsed = now - pendingChordAt >= CHORD_WINDOW_MS;
          if (released || elapsed) {
            pendingChordBtn = null;
            if (btn === 9) {
              if (isTyping) editable?.blur();
              uiAudio.playTabSwitch();
              optionsRef.current.onStartMenu?.();
            } else if (btn === 8 && !isTyping && !overlayOpen) {
              uiAudio.playTabSwitch();
              optionsRef.current.onToggleFullscreen?.();
            }
          }
        }

        if (isTyping && !virtualCursorRef.current) {
          if (justPressed(1)) {
            editable?.blur();
            uiAudio.playBack();
          }
          prevButtonsByPad[activePad.index] = pressedNow;
          rafId = requestAnimationFrame(tick);
          return;
        }

        // LB / RB tab cycling is disabled while an overlay owns navigation.
        if (!overlayOpen && justPressed(4)) {
          uiAudio.playTabSwitch();
          optionsRef.current.onPrevTab?.();
        }
        if (!overlayOpen && justPressed(5)) {
          uiAudio.playTabSwitch();
          optionsRef.current.onNextTab?.();
        }

        // Y (button 3) Quick Action / Search
        if (!overlayOpen && justPressed(3)) {
          uiAudio.playConfirm();
          optionsRef.current.onQuickAction?.();
        }

        // Right Stick Click (R3, button 11) also toggles Virtual Cursor
        if (justPressed(11)) {
          uiAudio.playTabSwitch();
          applyVirtualCursorState(!virtualCursorRef.current, 'r3');
        }

        const norm = readNormalizedDirections(activePad, dz);

        if (virtualCursorRef.current && !overlayOpen) {
          // Precision analog cursor: lower max speed + exponential response curve + velocity damping
          const rawLx = activePad.axes[0] || 0;
          const rawLy = activePad.axes[1] || 0;
          const rawRx = norm.rx;
          const rawRy = norm.ry;
          const useRight = Math.hypot(rawRx, rawRy) > dz;
          const sx = useRight ? rawRx : rawLx;
          const sy = useRight ? rawRy : rawLy;
          const mag = Math.hypot(sx, sy);

          let targetVx = 0;
          let targetVy = 0;
          if (mag > dz) {
            const normMag = Math.min(1, (mag - dz) / Math.max(0.05, 1 - dz));
            // Non-linear curve: fine aiming on small tilts, controlled sweep at full deflection
            const curvedSpeed = (110 + Math.pow(normMag, 1.85) * 510); // px/sec (smooth & controlled)
            targetVx = (sx / mag) * curvedSpeed;
            targetVy = (sy / mag) * curvedSpeed;
          }

          // Exponential velocity damping for smooth inertia-free control
          const smoothAlpha = 1 - Math.exp(-16 * dt);
          const nextVx = cursorVelRef.current.vx + (targetVx - cursorVelRef.current.vx) * smoothAlpha;
          const nextVy = cursorVelRef.current.vy + (targetVy - cursorVelRef.current.vy) * smoothAlpha;
          cursorVelRef.current = {
            vx: Math.abs(nextVx) < 0.8 ? 0 : nextVx,
            vy: Math.abs(nextVy) < 0.8 ? 0 : nextVy,
          };

          if (cursorVelRef.current.vx !== 0 || cursorVelRef.current.vy !== 0) {
            const nextX = Math.max(
              6,
              Math.min(window.innerWidth - 6, cursorPosRef.current.x + cursorVelRef.current.vx * dt)
            );
            const nextY = Math.max(
              6,
              Math.min(window.innerHeight - 6, cursorPosRef.current.y + cursorVelRef.current.vy * dt)
            );
            cursorPosRef.current = { x: nextX, y: nextY };
            setCursorPos({ x: nextX, y: nextY });
          }

          if (justPressed(0)) {
            uiAudio.playConfirm();
            const target = document.elementFromPoint(
              cursorPosRef.current.x,
              cursorPosRef.current.y
            ) as HTMLElement | null;
            if (target?.tagName.toLowerCase() === 'webview') {
              optionsRef.current.onVirtualClick?.(cursorPosRef.current.x, cursorPosRef.current.y);
            } else {
              const clickable = target?.closest<HTMLElement>(
                '[data-nav-item], button, a, input, select, label'
              );
              (clickable ?? target)?.click();
            }
          }

          if (norm.ltPressed) optionsRef.current.onVirtualScroll?.(-160);
          if (norm.rtPressed) optionsRef.current.onVirtualScroll?.(160);
        } else {
          let dir: Direction | null = null;
          if (norm.up) dir = 'up';
          else if (norm.down) dir = 'down';
          else if (norm.left) dir = 'left';
          else if (norm.right) dir = 'right';

          if (dir && now - lastMoveAt > 155) {
            lastMoveAt = now;
            const adjusted = adjustFocusedFormControl(dir);
            if (!adjusted) {
              const next = findNextFocus(focusedElRef.current, dir);
              if (next) setFocusedElement(next, false, dir);
            }
          }

          if (justPressed(0)) {
            const target = focusedElRef.current ?? getNavItems()[0] ?? null;
            if (target) {
              uiAudio.playConfirm();
              setFocusedElement(target, true);
              target.click();
            }
          }
        }

        if (justPressed(1)) {
          uiAudio.playBack();
          if (virtualCursorRef.current) {
            applyVirtualCursorState(false, 'back');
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
      if (optionsRef.current.suspended) return;
      const activeEl = document.activeElement as HTMLElement | null;
      const activeTag = activeEl?.tagName.toLowerCase();

      // Keyboard shortcut for Global Xbox Guide Menu: Home or Shift+Tab (when not typing in a field)
      const isTextField =
        activeTag === 'textarea' ||
        (activeTag === 'input' &&
          !['checkbox', 'radio', 'range', 'button', 'submit', 'reset'].includes(
            (activeEl as HTMLInputElement).type.toLowerCase()
          ));

      if (!isTextField && (e.key === 'Home' || (e.key === 'Tab' && e.shiftKey))) {
        e.preventDefault();
        uiAudio.playTabSwitch();
        optionsRef.current.onGuideMenu?.();
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select') {
          activeEl?.blur();
          return;
        }
        optionsRef.current.onBack?.();
        return;
      }

      if (
        activeTag === 'input' ||
        activeTag === 'textarea' ||
        activeTag === 'select' ||
        activeTag === 'webview'
      ) {
        return;
      }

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
        if (next) setFocusedElement(next, false, dir);
      }
    };

    const onWindowFocus = () => {
      // Clear previous button edges so buttons held while closing an emulator don't trigger UI actions.
      prevButtonsByPad = {};
      syncConnected();
      const current = focusedElRef.current;
      if (current && current.isConnected && getNavItems().includes(current)) {
        setFocusedElement(current, true);
      } else {
        focusFirstRef.current();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('focus', onWindowFocus);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('gamepadconnected', syncConnected);
      window.removeEventListener('gamepaddisconnected', syncConnected);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('focus', onWindowFocus);
      document.removeEventListener('pointerdown', syncFocusFromPointer, true);
      document.removeEventListener('focusin', syncFocusFromKeyboard);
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
