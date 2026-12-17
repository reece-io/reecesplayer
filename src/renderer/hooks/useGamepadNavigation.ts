import { useCallback, useEffect, useRef, useState } from 'react';
import { ActiveInputDevice } from '@shared/types';
import type { OskShortcutAction } from '../components/OnScreenKeyboard';
import { uiAudio } from '../utils/uiAudio';

export type VirtualCursorSpeedMode = 'precision' | 'normal' | 'rapid';

const CURSOR_SPEED_ORDER: VirtualCursorSpeedMode[] = ['precision', 'normal', 'rapid'];
const CURSOR_SPEED_MULT: Record<VirtualCursorSpeedMode, number> = {
  precision: 0.45,
  normal: 1.0,
  rapid: 1.6,
};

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
  onBack?: () => boolean | void;
  onQuickAction?: () => void;
  onToggleFullscreen?: () => void;
  onVirtualMouseMove?: (x: number, y: number, held: { left: boolean; right: boolean }) => void;
  onVirtualMouseButton?: (x: number, y: number, button: 'left' | 'right', down: boolean) => void;
  onVirtualMouseWheel?: (x: number, y: number, deltaX: number, deltaY: number) => void;
  onVirtualCursorChange?: (enabled: boolean, source: 'l3r3' | 'back' | 'manual' | 'mouse') => void;
  onStartMenu?: () => void;
  onGuideMenu?: () => void;
  /** Logical page scope (e.g. activeTab) used to remember & restore the user's last focused control */
  pageKey?: string;
  /** True when a modal/drawer overlay owns navigation */
  overlayOpen?: boolean;
  /** True when an embedded browser game owns D-Pad/Stick/A/B input (Y / GUIDE / L3+R3 still reclaim UI) */
  gamePassthrough?: boolean;
  /** True when a game is active in fullscreen: blocks ALL system shortcuts except Xbox Guide (16) and L3+R3 */
  strictGameIsolation?: boolean;
  /** True when an app/Stream Portal is in fullscreen: blocks LB/RB tab switching so bumpers cannot exit fullscreen */
  lockTabsInFullscreen?: boolean;
  /** Keep Virtual Cursor active when pressing B so B acts as browser Back inside Stream Portal */
  keepVirtualCursorOnBack?: boolean;
  /** True while a native emulator process is running in the background */
  externalEmulatorRunning?: boolean;
  /** True when an interactive 3D Explorer owns Left Stick (orbit), Right Stick (zoom), and LB/RB */
  analogCameraMode?: boolean;
  /** True when the On-Screen Xbox Keyboard overlay is active */
  oskOpen?: boolean;
  /** True when pressing A on a text input should auto-open the On-Screen Keyboard */
  autoOpenOskOnInput?: boolean;
  /** Triggered to open On-Screen Keyboard for a native text input/textarea */
  onOpenInputKeyboard?: (el: HTMLInputElement | HTMLTextAreaElement) => void;
  /** Triggered right after a Virtual Cursor click inside a <webview> so embedded textboxes can open OSK */
  onWebviewCursorClick?: (x: number, y: number) => void;
  /** Optional quick helper triggered by Y when Virtual Cursor is over a webview or text target */
  onVirtualCursorKeyboard?: () => boolean;
  /** Fast-typing controller shortcuts while On-Screen Keyboard is open */
  onOskShortcut?: (action: OskShortcutAction) => boolean;
  /** Invoked when Xbox Guide (16) is pressed while Reece's Player is unfocused/minimized during gameplay */
  onBackgroundGuideTrigger?: () => void;
  /** Optional explicit focus trigger (e.g. emulator exit or splash end) */
  focusKey?: string;
  enableDiagnostics?: boolean;
}

type Direction = 'up' | 'down' | 'left' | 'right';

interface SavedFocusEntry {
  el: HTMLElement | null;
  fingerprint: string;
}

function getActiveNavOverlay(): HTMLElement | null {
  const overlays = Array.from(document.querySelectorAll<HTMLElement>('[data-nav-overlay="true"]'));
  if (overlays.length === 0) return null;
  const topPriority = overlays.filter(
    (el) => el.getAttribute('data-nav-overlay-priority') === 'top'
  );
  if (topPriority.length > 0) return topPriority[topPriority.length - 1];
  return overlays[overlays.length - 1];
}

function getNavItems(explicitRoot?: HTMLElement | null): HTMLElement[] {
  const overlay = explicitRoot ?? getActiveNavOverlay();
  const root: ParentNode = overlay ?? document;
  return Array.from(root.querySelectorAll<HTMLElement>('[data-nav-item]')).filter((el) => {
    if (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true') return false;
    if (el.closest('[aria-hidden="true"]')) return false;
    const style = window.getComputedStyle(el);
    if (
      style.display === 'none' ||
      style.visibility === 'hidden' ||
      style.opacity === '0' ||
      style.pointerEvents === 'none'
    ) {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 1 && rect.height > 1;
  });
}

function pickInitialMenuFocus(container: HTMLElement, items: HTMLElement[]): HTMLElement | null {
  const scoped = items.filter((el) => container.contains(el));
  if (scoped.length === 0) return null;

  const explicitInitial = scoped.find((el) => el.getAttribute('data-nav-initial') === 'true');
  if (explicitInitial) return explicitInitial;

  const menuBody = container.querySelector<HTMLElement>('[data-nav-menu-body="true"]');
  const isCloseButton = (el: HTMLElement) =>
    el.getAttribute('data-nav-close') === 'true' ||
    /^(close|dismiss)\b/i.test(el.getAttribute('aria-label') || '');

  if (menuBody) {
    const bodyItem = scoped.find((el) => menuBody.contains(el) && !isCloseButton(el));
    if (bodyItem) return bodyItem;
  }

  return scoped.find((el) => !isCloseButton(el)) ?? scoped[0];
}

export function focusFirstNavItemInContainer(container: HTMLElement | null): void {
  if (!container) return;
  window.dispatchEvent(
    new CustomEvent('reeces:focus-container', { detail: { container } })
  );
}

function getElementFingerprint(el: HTMLElement): string {
  const tag = el.tagName.toLowerCase();
  const explicitId =
    el.id ||
    el.getAttribute('data-nav-id') ||
    el.getAttribute('data-settings-cat') ||
    el.getAttribute('aria-label') ||
    el.getAttribute('title') ||
    '';
  if (explicitId) return `${tag}::${explicitId.trim()}`;
  const text = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 48);
  return `${tag}::${text}`;
}

function getLogicalGroup(el: HTMLElement): HTMLElement | null {
  return el.closest<HTMLElement>(
    '[data-console-rail="true"], [data-nav-group], nav, header, footer, aside, section, [role="tablist"]'
  );
}

/**
 * Strict step-by-step vertical navigation inside [data-nav-sequential] containers
 * (Xbox Guide, Settings panels, vertical forms/drawers) so offset toggles, sliders,
 * and header action buttons can NEVER be skipped when pressing Up or Down.
 */
function findSequentialVerticalFocus(
  current: HTMLElement,
  dir: 'up' | 'down',
  allItems: HTMLElement[]
): HTMLElement | null {
  const seqContainer = current.closest<HTMLElement>('[data-nav-sequential]');
  if (!seqContainer) return null;

  const mode = seqContainer.getAttribute('data-nav-sequential');
  if (mode !== 'true' && mode !== 'strict') return null;

  const scoped = allItems.filter((el) => seqContainer.contains(el));
  if (scoped.length <= 1) return null;

  if (mode === 'strict') {
    const idx = scoped.indexOf(current);
    if (idx === -1) return null;
    const nextIdx = dir === 'down' ? idx + 1 : idx - 1;
    return nextIdx >= 0 && nextIdx < scoped.length ? scoped[nextIdx] : null;
  }

  // Group controls inside the sequential container into visual rows sorted strictly top-to-bottom.
  // Every visual row is guaranteed to be visited in order regardless of horizontal X offset.
  const entries = scoped.map((el) => {
    const rect = el.getBoundingClientRect();
    return {
      el,
      rect,
      cx: rect.left + rect.width / 2,
      cy: rect.top + rect.height / 2,
    };
  });

  entries.sort((a, b) => {
    const topDiff = a.rect.top - b.rect.top;
    if (Math.abs(topDiff) > 12) return topDiff;
    return a.rect.left - b.rect.left;
  });

  const rows: Array<typeof entries> = [];
  for (const entry of entries) {
    const lastRow = rows[rows.length - 1];
    if (lastRow) {
      const ref = lastRow[0];
      const overlapY =
        Math.min(ref.rect.bottom, entry.rect.bottom) - Math.max(ref.rect.top, entry.rect.top);
      const minH = Math.min(ref.rect.height, entry.rect.height);
      const sameRow =
        Math.abs(entry.cy - ref.cy) <= 18 || (minH > 0 && overlapY >= minH * 0.5);
      if (sameRow) {
        lastRow.push(entry);
        continue;
      }
    }
    rows.push([entry]);
  }

  for (const row of rows) {
    row.sort((a, b) => a.rect.left - b.rect.left);
  }

  const curRowIdx = rows.findIndex((row) => row.some((e) => e.el === current));
  if (curRowIdx === -1) return null;

  const targetRowIdx = dir === 'down' ? curRowIdx + 1 : curRowIdx - 1;
  if (targetRowIdx < 0 || targetRowIdx >= rows.length) {
    // At top/bottom boundary of the sequential container — let 2D solver handle adjacent headers/footers
    return null;
  }

  const curEntry = rows[curRowIdx].find((e) => e.el === current)!;
  const targetRow = rows[targetRowIdx];

  // Pick the item in the immediately adjacent row closest horizontally to the current control
  let best = targetRow[0];
  let bestDist = Math.abs(best.cx - curEntry.cx);
  for (let i = 1; i < targetRow.length; i++) {
    const dist = Math.abs(targetRow[i].cx - curEntry.cx);
    if (dist < bestDist) {
      bestDist = dist;
      best = targetRow[i];
    }
  }
  return best.el;
}

/**
 * High-precision directional spatial navigation solver.
 * Uses strict sequential row stepping inside [data-nav-sequential] panels/settings.
 * For Up/Down across multi-row grids & rails, enforces nearest-row/band priority first
 * so diagonal/offset buttons on the immediate next row are NEVER skipped in favor of
 * distant X-aligned items rows away.
 */
function findNextFocus(current: HTMLElement | null, dir: Direction): HTMLElement | null {
  const items = getNavItems();
  if (items.length === 0) return null;
  if (!current || !items.includes(current)) {
    const activeOverlay = getActiveNavOverlay();
    if (activeOverlay) {
      return pickInitialMenuFocus(activeOverlay, items) ?? items[0];
    }
    const mainRoot = document.querySelector<HTMLElement>('main');
    return items.find((el) => !mainRoot || mainRoot.contains(el)) ?? items[0];
  }

  if (dir === 'up' || dir === 'down') {
    const sequentialNext = findSequentialVerticalFocus(current, dir, items);
    if (sequentialNext) return sequentialNext;
  }

  const curRect = current.getBoundingClientRect();
  const cx = curRect.left + curRect.width / 2;
  const cy = curRect.top + curRect.height / 2;
  const curGroup = getLogicalGroup(current);
  const curSection = current.closest('section');

  const isHorizontal = dir === 'left' || dir === 'right';

  interface Candidate {
    item: HTMLElement;
    edgeGapPrimary: number;
    centerPrimary: number;
    edgeGapCross: number;
    centerCross: number;
    overlapCross: number;
    hasMeaningfulOverlap: boolean;
    sameGroup: boolean;
    sameSection: boolean;
  }

  const candidates: Candidate[] = [];

  for (const item of items) {
    if (item === current) continue;
    const r = item.getBoundingClientRect();
    const ix = r.left + r.width / 2;
    const iy = r.top + r.height / 2;
    const dx = ix - cx;
    const dy = iy - cy;

    const overlapX = Math.max(0, Math.min(curRect.right, r.right) - Math.max(curRect.left, r.left));
    const overlapY = Math.max(0, Math.min(curRect.bottom, r.bottom) - Math.max(curRect.top, r.top));
    const minCrossSpan = isHorizontal
      ? Math.min(curRect.height, r.height)
      : Math.min(curRect.width, r.width);

    let valid = false;
    let centerPrimary = 0;
    let edgeGapPrimary = 0;
    let centerCross = 0;
    let edgeGapCross = 0;
    let overlapCross = 0;

    if (dir === 'right') {
      if (dx > 6 && r.right > curRect.right - 2) {
        valid = true;
        centerPrimary = dx;
        edgeGapPrimary = Math.max(0, r.left - curRect.right);
        centerCross = Math.abs(dy);
        overlapCross = overlapY;
        edgeGapCross =
          overlapY > 0
            ? 0
            : Math.min(Math.abs(r.top - curRect.bottom), Math.abs(curRect.top - r.bottom));
      }
    } else if (dir === 'left') {
      if (dx < -6 && r.left < curRect.left + 2) {
        valid = true;
        centerPrimary = -dx;
        edgeGapPrimary = Math.max(0, curRect.left - r.right);
        centerCross = Math.abs(dy);
        overlapCross = overlapY;
        edgeGapCross =
          overlapY > 0
            ? 0
            : Math.min(Math.abs(r.top - curRect.bottom), Math.abs(curRect.top - r.bottom));
      }
    } else if (dir === 'down') {
      // Exclude tall side-by-side sibling columns (e.g. Hero tile beside 2x2 grid)
      const isSideColumn =
        overlapX === 0 &&
        overlapY > Math.min(curRect.height, r.height) * 0.45 &&
        r.top <= curRect.top + 18;
      if (!isSideColumn && dy > 6 && r.bottom > curRect.bottom - 2) {
        valid = true;
        centerPrimary = dy;
        edgeGapPrimary = Math.max(0, r.top - curRect.bottom);
        centerCross = Math.abs(dx);
        overlapCross = overlapX;
        edgeGapCross =
          overlapX > 0
            ? 0
            : Math.min(Math.abs(r.left - curRect.right), Math.abs(curRect.left - r.right));
      }
    } else if (dir === 'up') {
      const isSideColumn =
        overlapX === 0 &&
        overlapY > Math.min(curRect.height, r.height) * 0.45 &&
        r.bottom >= curRect.bottom - 18;
      if (!isSideColumn && dy < -6 && r.top < curRect.top + 2) {
        valid = true;
        centerPrimary = -dy;
        edgeGapPrimary = Math.max(0, curRect.top - r.bottom);
        centerCross = Math.abs(dx);
        overlapCross = overlapX;
        edgeGapCross =
          overlapX > 0
            ? 0
            : Math.min(Math.abs(r.left - curRect.right), Math.abs(curRect.left - r.right));
      }
    }

    if (!valid) continue;

    candidates.push({
      item,
      edgeGapPrimary,
      centerPrimary,
      edgeGapCross,
      centerCross,
      overlapCross,
      hasMeaningfulOverlap: overlapCross > Math.min(12, minCrossSpan * 0.2),
      sameGroup: Boolean(curGroup && getLogicalGroup(item) === curGroup),
      sameSection: Boolean(curSection && curSection.contains(item)),
    });
  }

  if (candidates.length === 0) return null;

  // Vertical Up / Down: Nearest row/band ALWAYS wins before cross-axis X alignment
  if (!isHorizontal) {
    let minPrimary = Infinity;
    for (const c of candidates) {
      if (c.edgeGapPrimary < minPrimary) {
        minPrimary = c.edgeGapPrimary;
      }
    }

    const strictBand = candidates.filter((c) => c.edgeGapPrimary <= minPrimary + 38);
    // Guard for rail headers: if the immediate row only holds a far corner action button (>180px off-axis),
    // allow horizontally aligned rail tiles directly below that header into the band too.
    const bandClosestCross = Math.min(...strictBand.map((c) => c.edgeGapCross));
    const bandPool =
      bandClosestCross > 180
        ? candidates.filter(
            (c) =>
              c.edgeGapPrimary <= minPrimary + 38 ||
              (c.edgeGapPrimary <= minPrimary + 78 && (c.hasMeaningfulOverlap || c.edgeGapCross <= 48))
          )
        : strictBand;

    let best = bandPool[0];
    let bestScore = Infinity;
    for (const c of bandPool) {
      const score =
        (c.hasMeaningfulOverlap ? 0 : 120 + c.edgeGapCross * 1.4) +
        c.centerCross * 0.35 +
        (c.edgeGapPrimary - minPrimary) * 0.8 +
        (c.sameGroup ? 0 : c.sameSection ? 16 : 32);
      if (score < bestScore) {
        bestScore = score;
        best = c;
      }
    }
    return best.item;
  }

  // Horizontal Left / Right: prefer overlapping/same-row elements first, then closest column
  let tier1Best: HTMLElement | null = null;
  let tier1Score = Infinity;
  let tier2Best: HTMLElement | null = null;
  let tier2Score = Infinity;
  let tier3Best: HTMLElement | null = null;
  let tier3Score = Infinity;
  let tier4Best: HTMLElement | null = null;
  let tier4Score = Infinity;

  for (const c of candidates) {
    const primaryMetric = c.edgeGapPrimary * 0.72 + c.centerPrimary * 0.28;

    if (c.sameGroup && (c.hasMeaningfulOverlap || c.edgeGapCross <= 16)) {
      const score = primaryMetric + c.edgeGapCross * 5.0 + c.centerCross * 2.2;
      if (score < tier1Score) {
        tier1Score = score;
        tier1Best = c.item;
      }
      continue;
    }

    if (c.hasMeaningfulOverlap || c.edgeGapCross <= 28) {
      const groupPenalty = c.sameGroup ? 0 : 22;
      const score = primaryMetric + groupPenalty + c.edgeGapCross * 5.5 + c.centerCross * 2.4;
      if (score < tier2Score) {
        tier2Score = score;
        tier2Best = c.item;
      }
      continue;
    }

    if (c.edgeGapCross <= Math.max(c.edgeGapPrimary, c.centerPrimary) * 0.95) {
      const score = primaryMetric + c.edgeGapCross * 7.2 + c.centerCross * 2.4;
      if (score < tier3Score) {
        tier3Score = score;
        tier3Best = c.item;
      }
      continue;
    }

    const score = primaryMetric + c.edgeGapCross * 9.5 + c.centerCross * 3.8;
    if (score < tier4Score) {
      tier4Score = score;
      tier4Best = c.item;
    }
  }

  return tier1Best ?? tier2Best ?? tier3Best ?? tier4Best;
}

/**
 * Finds the best scrollable container for Right-Stick smooth scrolling.
 */
function findScrollContainer(
  anchor: HTMLElement | null,
  axis: 'vertical' | 'horizontal'
): HTMLElement | null {
  const overlay = getActiveNavOverlay();
  const isScrollable = (el: HTMLElement): boolean => {
    const style = window.getComputedStyle(el);
    if (axis === 'vertical') {
      const oy = style.overflowY;
      return (oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 4;
    }
    const ox = style.overflowX;
    return (ox === 'auto' || ox === 'scroll') && el.scrollWidth > el.clientWidth + 4;
  };

  // Walk upward from anchor element first (stays inside overlay if overlay is open)
  let node: HTMLElement | null = anchor;
  while (node && node !== document.body) {
    if (overlay && !overlay.contains(node)) break;
    if (isScrollable(node)) return node;
    node = node.parentElement;
  }

  // If an overlay is open, search inside the overlay for a scrollable drawer/list
  if (overlay) {
    if (isScrollable(overlay)) return overlay;
    const inner = Array.from(overlay.querySelectorAll<HTMLElement>('*')).find(isScrollable);
    return inner ?? null;
  }

  // For vertical scrolling on regular pages, prefer <main> or any prominent scrollable pane
  if (axis === 'vertical') {
    const main = document.querySelector<HTMLElement>('main');
    if (main && isScrollable(main)) return main;
    const candidates = Array.from(document.querySelectorAll<HTMLElement>('main *')).filter(
      isScrollable
    );
    if (candidates.length > 0) {
      candidates.sort(
        (a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight
      );
      return candidates[0];
    }
  }

  return null;
}

/**
 * Normalizes D-Pad / Stick / Trigger inputs across standard XInput AND non-standard
 * third-party DirectInput/USB controllers (including Windows hat-switch axes[9]).
 */
function readNormalizedInputs(pad: Gamepad, dz: number): {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  ltPressed: boolean;
  rtPressed: boolean;
  lx: number;
  ly: number;
  rx: number;
  ry: number;
} {
  const lx = pad.axes[0] || 0;
  const ly = pad.axes[1] || 0;

  // Standard mapping uses axes[2], axes[3] for right stick; some DirectInput pads use axes[3/4]
  let rawRx = pad.axes[2] || 0;
  let rawRy = pad.axes[3] || 0;
  if (pad.mapping !== 'standard' && pad.axes.length >= 6) {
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

  // Left stick directional fallback (used when Virtual Cursor is OFF)
  const threshold = dz + 0.15;
  if (ly < -threshold) up = true;
  if (ly > threshold) down = true;
  if (lx < -threshold) left = true;
  if (lx > threshold) right = true;

  const ltPressed = Boolean(pad.buttons[6]?.pressed || (pad.buttons[6]?.value || 0) > 0.4);
  const rtPressed = Boolean(pad.buttons[7]?.pressed || (pad.buttons[7]?.value || 0) > 0.4);

  return { up, down, left, right, ltPressed, rtPressed, lx, ly, rx, ry };
}

function isTextFieldElement(el: HTMLElement | null): el is HTMLInputElement | HTMLTextAreaElement {
  if (!el) return false;
  const tag = el.tagName.toLowerCase();
  if (tag === 'textarea') return true;
  if (tag === 'input') {
    const inputType = ((el as HTMLInputElement).type || 'text').toLowerCase();
    return !['checkbox', 'radio', 'range', 'button', 'submit', 'reset'].includes(inputType);
  }
  return false;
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
    onVirtualMouseMove,
    onVirtualMouseButton,
    onVirtualMouseWheel,
    onVirtualCursorChange,
    onStartMenu,
    onGuideMenu,
    pageKey = 'home',
    overlayOpen = false,
    gamePassthrough = false,
    strictGameIsolation = false,
    lockTabsInFullscreen = false,
    keepVirtualCursorOnBack = false,
    externalEmulatorRunning = false,
    analogCameraMode = false,
    oskOpen = false,
    autoOpenOskOnInput = true,
    onOpenInputKeyboard,
    onWebviewCursorClick,
    onOskShortcut,
    onBackgroundGuideTrigger,
    focusKey,
    enableDiagnostics = false,
  } = options;

  const [connectedName, setConnectedName] = useState<string | null>(null);
  const [virtualCursorEnabled, setVirtualCursorEnabledState] = useState(false);
  const [virtualCursorSpeed, setVirtualCursorSpeedState] = useState<VirtualCursorSpeedMode>('normal');
  const [activeInputDevice, setActiveInputDevice] = useState<ActiveInputDevice>(() =>
    getConnectedControllerIds().length > 0 ? 'gamepad' : 'mouse'
  );
  const initialCursorPos = {
    x: typeof window !== 'undefined' ? Math.round(window.innerWidth * 0.5) : 640,
    y: typeof window !== 'undefined' ? Math.round(window.innerHeight * 0.5) : 400,
  };
  const [diagnostics, setDiagnostics] = useState<GamepadLiveState>({
    connected: false,
    name: null,
    connectedIds: [],
    activeButtons: [],
    axes: [0, 0, 0, 0],
  });

  const focusedElRef = useRef<HTMLElement | null>(null);
  const editingFieldRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const pageFocusMemoryRef = useRef<Map<string, SavedFocusEntry>>(new Map());
  const menuFocusMemoryRef = useRef<Map<string, SavedFocusEntry>>(new Map());
  const overlayStackRef = useRef<Array<{ key: string; saved: SavedFocusEntry | null }>>([]);
  const lastOverlayKeyRef = useRef<string | null>(null);
  const prevOverlayOpenRef = useRef<boolean>(overlayOpen);
  const pageKeyRef = useRef<string>(pageKey);
  const lastOriginAnchorRef = useRef<{
    side: 'left' | 'right' | 'center';
    xPct: number;
    yPct: number;
  }>({ side: 'left', xPct: 8, yPct: 12 });
  const restoreFocusRef = useRef<
    (opts?: {
      forceOverlay?: boolean;
      fromOverlayClose?: boolean;
      explicitSaved?: SavedFocusEntry | null;
      explicitContainer?: HTMLElement | null;
    }) => void
  >(() => undefined);
  const virtualCursorRef = useRef(virtualCursorEnabled);
  const virtualCursorSpeedRef = useRef<VirtualCursorSpeedMode>(virtualCursorSpeed);
  const activeInputDeviceRef = useRef<ActiveInputDevice>(activeInputDevice);
  const cursorPosRef = useRef(initialCursorPos);
  const lastPointerPosRef = useRef(initialCursorPos);
  const lastRealOsMousePosRef = useRef<{ x: number; y: number } | null>(null);
  const virtualCursorActivatedAtRef = useRef(0);
  const virtualCursorMovedByStickRef = useRef(false);
  const cursorListenersRef = useRef<Set<(x: number, y: number, pressed?: boolean) => void>>(new Set());
  const cursorVelRef = useRef({ vx: 0, vy: 0 });
  const connectedNameRef = useRef<string | null>(null);
  const applyVirtualCursorStateRef = useRef<
    (nextEnabled: boolean, source: 'l3r3' | 'back' | 'manual' | 'mouse') => void
  >(() => undefined);
  const optionsRef = useRef({
    deadzone,
    suspended,
    onPrevTab,
    onNextTab,
    onBack,
    onQuickAction,
    onToggleFullscreen,
    onVirtualMouseMove,
    onVirtualMouseButton,
    onVirtualMouseWheel,
    onVirtualCursorChange,
    onStartMenu,
    onGuideMenu,
    gamePassthrough,
    strictGameIsolation,
    lockTabsInFullscreen,
    keepVirtualCursorOnBack,
    externalEmulatorRunning,
    analogCameraMode,
    oskOpen,
    autoOpenOskOnInput,
    onOpenInputKeyboard,
    onWebviewCursorClick,
    onVirtualCursorKeyboard: options.onVirtualCursorKeyboard,
    onOskShortcut,
    onBackgroundGuideTrigger,
    enableDiagnostics,
  });

  virtualCursorRef.current = virtualCursorEnabled;
  pageKeyRef.current = pageKey;
  optionsRef.current = {
    deadzone,
    suspended,
    onPrevTab,
    onNextTab,
    onBack,
    onQuickAction,
    onToggleFullscreen,
    onVirtualMouseMove,
    onVirtualMouseButton,
    onVirtualMouseWheel,
    onVirtualCursorChange,
    onStartMenu,
    onGuideMenu,
    gamePassthrough,
    strictGameIsolation,
    lockTabsInFullscreen,
    keepVirtualCursorOnBack,
    externalEmulatorRunning,
    analogCameraMode,
    oskOpen,
    autoOpenOskOnInput,
    onOpenInputKeyboard,
    onWebviewCursorClick,
    onVirtualCursorKeyboard: options.onVirtualCursorKeyboard,
    onOskShortcut,
    onBackgroundGuideTrigger,
    enableDiagnostics,
  };

  // Smart First-Option Focus on Menu / Drawer / Modal / Sub-Menu Open,
  // while preserving underlying page/rail focus on close or non-menu page returns!
  useEffect(() => {
    const t1 = window.setTimeout(() => {
      const activeOverlay = getActiveNavOverlay();
      const nextKey = activeOverlay
        ? activeOverlay.getAttribute('data-nav-menu-key') ||
          activeOverlay.getAttribute('aria-label') ||
          'overlay'
        : null;
      const prevKey = lastOverlayKeyRef.current;

      if (nextKey && nextKey !== prevKey) {
        // Capture current origin focus from active overlay sub-menu or underlying page before switching
        const currentEl = focusedElRef.current;
        const prevOverlaySaved = prevKey ? menuFocusMemoryRef.current.get(prevKey) ?? null : null;
        const saved: SavedFocusEntry | null =
          prevKey !== null
            ? prevOverlaySaved ??
              (currentEl ? { el: currentEl, fingerprint: getElementFingerprint(currentEl) } : null)
            : currentEl && (!activeOverlay || !activeOverlay.contains(currentEl))
            ? { el: currentEl, fingerprint: getElementFingerprint(currentEl) }
            : pageFocusMemoryRef.current.get(pageKeyRef.current) ?? null;

        if (prevKey === null) {
          overlayStackRef.current = [{ key: nextKey, saved }];
        } else {
          // Returning to an ancestor menu key on the stack (e.g. guide:sub:appearance -> guide:main):
          // pop stack and restore the exact origin trigger item that opened that sub-menu!
          const existingIdx = overlayStackRef.current.findIndex((entry) => entry.key === nextKey);
          if (existingIdx !== -1) {
            const originSaved =
              menuFocusMemoryRef.current.get(nextKey) ??
              overlayStackRef.current[existingIdx + 1]?.saved ??
              null;
            overlayStackRef.current = overlayStackRef.current.slice(0, existingIdx + 1);
            lastOverlayKeyRef.current = nextKey;
            restoreFocusRef.current({ forceOverlay: true, explicitSaved: originSaved });
            return;
          }
          overlayStackRef.current.push({ key: nextKey, saved });
        }
        lastOverlayKeyRef.current = nextKey;
        restoreFocusRef.current({ forceOverlay: true });
        return;
      }

      if (!nextKey && prevKey !== null) {
        // Closed all overlays: restore the focus element from before the overlay stack opened
        const rootSaved =
          overlayStackRef.current[0]?.saved ??
          pageFocusMemoryRef.current.get(pageKeyRef.current) ??
          null;
        overlayStackRef.current = [];
        lastOverlayKeyRef.current = null;
        prevOverlayOpenRef.current = false;
        restoreFocusRef.current({ fromOverlayClose: true, explicitSaved: rootSaved });
        return;
      }

      prevOverlayOpenRef.current = overlayOpen;
      restoreFocusRef.current();
    }, 95);

    return () => window.clearTimeout(t1);
  }, [pageKey, overlayOpen, focusKey]);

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
    let l3r3ChordLatched = false;
    let lastL3R3ToggleAt = 0;
    let l3PressedAt = 0;
    let r3PressedAt = 0;
    let leftMouseHeld = false;
    let rightMouseHeld = false;
    let lastSentMouseX = -1;
    let lastSentMouseY = -1;
    let rafId = 0;
    let pendingCenterRaf = 0;
    let activeMagEl: HTMLElement | null = null;
    let heldHoldConfirmEl: HTMLElement | null = null;
    const rubberBandState = {
      el: null as HTMLElement | null,
      rawX: 0,
      rawY: 0,
      resetTimer: 0,
    };

    const clearMagneticTarget = () => {
      if (activeMagEl) {
        activeMagEl.removeAttribute('data-mag-active');
        activeMagEl.style.removeProperty('--mag-x');
        activeMagEl.style.removeProperty('--mag-y');
        activeMagEl = null;
      }
    };

    const updateMagneticTarget = (x: number, y: number) => {
      const reduced =
        document.documentElement.getAttribute('data-reduce-motion') === 'true' ||
        document.documentElement.getAttribute('data-classic-ui') === 'true';
      if (!virtualCursorRef.current || reduced) {
        clearMagneticTarget();
        return;
      }
      const under = document.elementFromPoint(x, y) as HTMLElement | null;
      const item =
        under?.tagName.toLowerCase() === 'webview'
          ? null
          : under?.closest<HTMLElement>('[data-nav-item]') ?? null;

      if (activeMagEl && activeMagEl !== item) {
        clearMagneticTarget();
      }
      if (!item) return;

      const rect = item.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const magX = Math.max(-6, Math.min(6, (x - cx) * 0.14));
      const magY = Math.max(-4, Math.min(4, (y - cy) * 0.14));
      activeMagEl = item;
      item.setAttribute('data-mag-active', 'true');
      item.style.setProperty('--mag-x', `${magX.toFixed(2)}px`);
      item.style.setProperty('--mag-y', `${magY.toFixed(2)}px`);
    };

    const resetRubberBand = () => {
      if (rubberBandState.resetTimer) {
        window.clearTimeout(rubberBandState.resetTimer);
        rubberBandState.resetTimer = 0;
      }
      const target = rubberBandState.el;
      rubberBandState.rawX = 0;
      rubberBandState.rawY = 0;
      if (target) {
        target.classList.add('console-rubber-band');
        target.style.transform = '';
      }
    };

    const applyRubberBandEdge = (
      container: HTMLElement,
      axis: 'horizontal' | 'vertical',
      overflowDelta: number
    ) => {
      const reduced =
        document.documentElement.getAttribute('data-reduce-motion') === 'true' ||
        document.documentElement.getAttribute('data-classic-ui') === 'true';
      if (reduced || Math.abs(overflowDelta) < 0.25) return;

      const target =
        axis === 'vertical'
          ? (container.firstElementChild as HTMLElement | null) ?? container
          : container;
      if (rubberBandState.el && rubberBandState.el !== target) {
        resetRubberBand();
      }
      rubberBandState.el = target;
      if (axis === 'horizontal') {
        rubberBandState.rawX = Math.max(-180, Math.min(180, rubberBandState.rawX - overflowDelta * 0.55));
      } else {
        rubberBandState.rawY = Math.max(-200, Math.min(200, rubberBandState.rawY - overflowDelta * 0.55));
      }
      const maxX = 20;
      const maxY = 24;
      const dx = maxX * Math.tanh(rubberBandState.rawX / 95);
      const dy = maxY * Math.tanh(rubberBandState.rawY / 110);
      target.classList.remove('console-rubber-band');
      target.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;

      if (rubberBandState.resetTimer) {
        window.clearTimeout(rubberBandState.resetTimer);
      }
      rubberBandState.resetTimer = window.setTimeout(resetRubberBand, 110);
    };

    const L3R3_CHORD_WINDOW_MS = 220;
    const L3R3_DEBOUNCE_MS = 340;

    const clampCursorPos = (x: number, y: number) => ({
      x: Math.max(6, Math.min(Math.max(12, window.innerWidth - 6), Math.round(x))),
      y: Math.max(6, Math.min(Math.max(12, window.innerHeight - 6), Math.round(y))),
    });

    const setInputDevice = (next: ActiveInputDevice) => {
      if (activeInputDeviceRef.current !== next) {
        activeInputDeviceRef.current = next;
        setActiveInputDevice(next);
      }
    };

    const pushCursorOverlay = () => {
      const pressed = leftMouseHeld || rightMouseHeld;
      const { x, y } = cursorPosRef.current;
      updateMagneticTarget(x, y);
      cursorListenersRef.current.forEach((cb) => cb(x, y, pressed));
    };

    const releaseHeldVirtualButtons = () => {
      const { x, y } = cursorPosRef.current;
      if (heldHoldConfirmEl) {
        heldHoldConfirmEl.dispatchEvent(new CustomEvent('reeces:hold-end'));
        heldHoldConfirmEl = null;
      }
      if (leftMouseHeld) {
        leftMouseHeld = false;
        optionsRef.current.onVirtualMouseButton?.(x, y, 'left', false);
      }
      if (rightMouseHeld) {
        rightMouseHeld = false;
        optionsRef.current.onVirtualMouseButton?.(x, y, 'right', false);
      }
      pushCursorOverlay();
    };

    const applyVirtualCursorState = (
      nextEnabled: boolean,
      source: 'l3r3' | 'back' | 'manual' | 'mouse'
    ) => {
      if (virtualCursorRef.current === nextEnabled) return;
      if (!nextEnabled) {
        clearMagneticTarget();
        releaseHeldVirtualButtons();
        virtualCursorMovedByStickRef.current = false;
      } else {
        // Sync starting Virtual Cursor coordinates to the last known OS pointer position for zero jump
        const synced = clampCursorPos(
          lastPointerPosRef.current.x,
          lastPointerPosRef.current.y
        );
        cursorPosRef.current = synced;
        virtualCursorMovedByStickRef.current = false;
        virtualCursorActivatedAtRef.current = performance.now();
        void window.electronAPI?.window
          .getCursorPosition?.()
          .then((pos) => {
            if (pos?.inside) {
              const osPos = clampCursorPos(pos.x, pos.y);
              lastRealOsMousePosRef.current = osPos;
              if (virtualCursorRef.current && !virtualCursorMovedByStickRef.current) {
                lastPointerPosRef.current = osPos;
                cursorPosRef.current = osPos;
                pushCursorOverlay();
              }
            }
          })
          .catch(() => undefined);
      }
      virtualCursorRef.current = nextEnabled;
      cursorVelRef.current = { vx: 0, vy: 0 };
      lastSentMouseX = -1;
      lastSentMouseY = -1;
      setVirtualCursorEnabledState(nextEnabled);
      if (nextEnabled) {
        pushCursorOverlay();
      }
      optionsRef.current.onVirtualCursorChange?.(nextEnabled, source);
    };
    applyVirtualCursorStateRef.current = applyVirtualCursorState;

    const handoverToPhysicalMouse = (clientX: number, clientY: number) => {
      if (!Number.isFinite(clientX) || !Number.isFinite(clientY)) return;
      const clamped = clampCursorPos(clientX, clientY);
      lastRealOsMousePosRef.current = clamped;
      lastPointerPosRef.current = clamped;
      cursorPosRef.current = clamped;
      setInputDevice('mouse');
      if (virtualCursorRef.current) {
        applyVirtualCursorState(false, 'mouse');
      }
    };

    const recordOriginAnchor = (el: HTMLElement | null) => {
      if (!el || typeof window === 'undefined') return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const xPct = Math.max(4, Math.min(96, Math.round((cx / vw) * 100)));
      const yPct = Math.max(4, Math.min(96, Math.round((cy / vh) * 100)));
      lastOriginAnchorRef.current = {
        side: xPct < 42 ? 'left' : xPct > 58 ? 'right' : 'center',
        xPct,
        yPct,
      };
    };

    const rememberFocusForCurrentPage = (el: HTMLElement | null) => {
      if (!el) return;
      recordOriginAnchor(el);
      const overlayRoot = el.closest<HTMLElement>('[data-nav-overlay="true"]');
      if (overlayRoot) {
        const menuKey =
          overlayRoot.getAttribute('data-nav-menu-key') ||
          overlayRoot.getAttribute('aria-label') ||
          'overlay';
        menuFocusMemoryRef.current.set(menuKey, {
          el,
          fingerprint: getElementFingerprint(el),
        });
        return;
      }
      const scope = pageKeyRef.current;
      if (!scope) return;
      pageFocusMemoryRef.current.set(scope, {
        el,
        fingerprint: getElementFingerprint(el),
      });
    };

    const exitTextEditing = (keepNavHighlight = true) => {
      const editing = editingFieldRef.current;
      if (editing) {
        editing.removeAttribute('data-nav-editing');
        editingFieldRef.current = null;
        if (document.activeElement === editing) {
          editing.blur();
        }
        if (keepNavHighlight && editing.isConnected) {
          editing.setAttribute('data-nav-focused', 'true');
          focusedElRef.current = editing;
        }
      }
    };

    const enterTextEditing = (el: HTMLInputElement | HTMLTextAreaElement) => {
      if (editingFieldRef.current && editingFieldRef.current !== el) {
        editingFieldRef.current.removeAttribute('data-nav-editing');
      }
      editingFieldRef.current = el;
      el.setAttribute('data-nav-editing', 'true');
      el.setAttribute('data-nav-focused', 'true');
      focusedElRef.current = el;
      el.focus({ preventScroll: true });
      try {
        const len = el.value?.length ?? 0;
        if (typeof el.setSelectionRange === 'function') {
          el.setSelectionRange(len, len);
        }
      } catch {
        // Number/date inputs may not support setSelectionRange
      }
    };

    const clearFocusedMarker = () => {
      exitTextEditing(false);
      if (focusedElRef.current) {
        focusedElRef.current.removeAttribute('data-nav-focused');
        focusedElRef.current = null;
      }
    };

    const setFocusedElement = (
      el: HTMLElement | null,
      silent = false,
      direction?: Direction,
      fromPointerOrNativeFocus = false
    ) => {
      if (editingFieldRef.current && editingFieldRef.current !== el) {
        exitTextEditing(false);
      }
      if (focusedElRef.current && focusedElRef.current !== el) {
        focusedElRef.current.removeAttribute('data-nav-focused');
      }
      focusedElRef.current = el;
      if (el) {
        rememberFocusForCurrentPage(el);
        const reduceMotion =
          document.documentElement.querySelector('[data-reduce-motion="true"]') !== null;
        el.setAttribute('data-nav-focused', 'true');

        // Never trap focus inside a text field merely by navigating onto it with D-Pad / Stick / Arrows!
        if (isTextFieldElement(el)) {
          if (fromPointerOrNativeFocus) {
            enterTextEditing(el);
          } else {
            exitTextEditing(true);
            const active = document.activeElement as HTMLElement | null;
            if (active && active !== document.body && active !== el) {
              active.blur();
            }
          }
        } else {
          el.focus({ preventScroll: true });
        }

        const insideRail = Boolean(el.closest('[data-console-rail="true"]'));
        const centerInScroll = Boolean(el.closest('[data-scroll-center="true"]'));
        if (centerInScroll) {
          if (pendingCenterRaf) {
            cancelAnimationFrame(pendingCenterRaf);
          }
          pendingCenterRaf = requestAnimationFrame(() => {
            pendingCenterRaf = 0;
            if (!el.isConnected) return;
            const scroller = findScrollContainer(el, 'vertical');
            if (!scroller) return;
            const elRect = el.getBoundingClientRect();
            const scRect = scroller.getBoundingClientRect();
            const desiredTop =
              scroller.scrollTop +
              (elRect.top - scRect.top) -
              Math.max(0, (scRect.height - elRect.height) / 2);
            const maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
            const clampedTop = Math.max(0, Math.min(maxScroll, Math.round(desiredTop)));
            scroller.scrollTo({
              top: clampedTop,
              behavior: silent || reduceMotion ? 'auto' : 'smooth',
            });
          });
        } else {
          el.scrollIntoView({
            behavior: silent || reduceMotion ? 'auto' : 'smooth',
            block: 'nearest',
            inline: insideRail ? 'center' : 'nearest',
          });
        }
        if (!silent) {
          if (direction === 'up' || direction === 'down') {
            uiAudio.playNavVertical();
          } else {
            uiAudio.playNavHorizontal();
          }
        }
      }
    };

    const findMatchingSavedElement = (
      saved: SavedFocusEntry | null | undefined,
      items: HTMLElement[]
    ): HTMLElement | null => {
      if (!saved) return null;
      if (saved.el && saved.el.isConnected && items.includes(saved.el)) {
        return saved.el;
      }
      if (saved.fingerprint) {
        return items.find((item) => getElementFingerprint(item) === saved.fingerprint) ?? null;
      }
      return null;
    };

    restoreFocusRef.current = (opts) => {
      if (opts?.explicitContainer) {
        const containerItems = getNavItems(opts.explicitContainer);
        const firstInPane = pickInitialMenuFocus(opts.explicitContainer, containerItems);
        if (firstInPane) {
          setFocusedElement(firstInPane, true);
        }
        return;
      }

      const items = getNavItems();
      if (items.length === 0) return;

      const overlay = getActiveNavOverlay();
      if (overlay || opts?.forceOverlay) {
        if (opts?.explicitSaved) {
          const restoredInOverlay = findMatchingSavedElement(opts.explicitSaved, items);
          if (restoredInOverlay) {
            setFocusedElement(restoredInOverlay, true);
            return;
          }
        }
        if (overlay) {
          const firstOverlayItem = pickInitialMenuFocus(overlay, items);
          if (firstOverlayItem) {
            setFocusedElement(firstOverlayItem, true);
            return;
          }
        }
        if (items[0]) setFocusedElement(items[0], true);
        return;
      }

      // If closing an overlay, restore the element that was focused right before the overlay opened
      if (opts?.fromOverlayClose) {
        const restored = findMatchingSavedElement(opts.explicitSaved, items);
        if (restored) {
          setFocusedElement(restored, true);
          return;
        }
      }

      // If the user already has a valid, visible focused item on this page, preserve it!
      const current = focusedElRef.current;
      if (current && current.isConnected && items.includes(current)) {
        return;
      }

      // Otherwise restore the last remembered element for this page (even across unmount/remount)
      const remembered = findMatchingSavedElement(
        pageFocusMemoryRef.current.get(pageKeyRef.current),
        items
      );
      if (remembered) {
        setFocusedElement(remembered, true);
        return;
      }

      // First visit to this page: prefer the first interactive item inside <main> rather than the top nav bar
      const mainRoot = document.querySelector<HTMLElement>('main');
      const firstMainItem = items.find((el) => !mainRoot || mainRoot.contains(el)) ?? items[0] ?? null;
      if (firstMainItem) setFocusedElement(firstMainItem, true);
    };

    const syncFocusFromPointer = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      const item = target?.closest<HTMLElement>('[data-nav-item]');
      if (item) {
        if (item !== focusedElRef.current || isTextFieldElement(item)) {
          setFocusedElement(item, true, undefined, true);
        }
      } else {
        clearFocusedMarker();
      }
    };

    const syncFocusFromKeyboard = (event: FocusEvent) => {
      const target = event.target as HTMLElement | null;
      const item = target?.closest<HTMLElement>('[data-nav-item]');
      if (item) {
        if (isTextFieldElement(item)) {
          if (editingFieldRef.current !== item) {
            enterTextEditing(item);
          }
        } else if (item !== focusedElRef.current) {
          setFocusedElement(item, true);
        }
      }
    };

    const syncBlurFromTextField = (event: FocusEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && target === editingFieldRef.current) {
        target.removeAttribute('data-nav-editing');
        editingFieldRef.current = null;
      }
    };

    document.addEventListener('pointerdown', syncFocusFromPointer, true);
    document.addEventListener('focusin', syncFocusFromKeyboard);
    document.addEventListener('focusout', syncBlurFromTextField);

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
        const rawNext = Math.max(min, Math.min(max, Number(input.value) + delta * step));
        // Avoid floating point drift like 0.30000000000000004 on 0.05-step sliders
        const next = Math.round(rawNext * 1000) / 1000;
        if (next !== Number(input.value)) {
          const nativeSetter = Object.getOwnPropertyDescriptor(
            window.HTMLInputElement.prototype,
            'value'
          )?.set;
          if (nativeSetter) {
            nativeSetter.call(input, String(next));
          } else {
            input.value = String(next);
          }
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
        releaseHeldVirtualButtons();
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

      const activePad =
        pads.find((p) => p.buttons.some((b) => b.pressed) || p.axes.some((a) => Math.abs(a) > 0.35)) ||
        pads[0];

      if (activePad) {
        const dz = optionsRef.current.deadzone;
        const pressedNow = activePad.buttons.map((b) => b.pressed || b.value > 0.55);
        const prevButtons = prevButtonsByPad[activePad.index] || [];
        const justPressed = (idx: number) => Boolean(pressedNow[idx] && !prevButtons[idx]);
        const justReleased = (idx: number) => Boolean(!pressedNow[idx] && prevButtons[idx]);

        // While an external emulator has OS focus, ignore all in-game pad buttons except Guide (16)
        const windowUnfocusedDuringGame =
          Boolean(optionsRef.current.externalEmulatorRunning) &&
          (document.hidden || !document.hasFocus());
        if (windowUnfocusedDuringGame) {
          if (justPressed(16)) {
            optionsRef.current.onBackgroundGuideTrigger?.();
          }
          prevButtonsByPad[activePad.index] = pressedNow;
          rafId = requestAnimationFrame(tick);
          return;
        }

        // Unlock Web Audio cleanly on first controller button interaction too
        if (pressedNow.some(Boolean)) {
          uiAudio.unlock();
        }

        const norm = readNormalizedInputs(activePad, dz);
        const anyPadInput =
          pressedNow.some(Boolean) ||
          norm.up ||
          norm.down ||
          norm.left ||
          norm.right ||
          norm.ltPressed ||
          norm.rtPressed ||
          Math.hypot(norm.lx, norm.ly) > dz ||
          Math.hypot(norm.rx, norm.ry) > dz;
        if (anyPadInput) {
          setInputDevice('gamepad');
        }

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

        const overlayIsOpen = Boolean(getActiveNavOverlay());
        if (overlayIsOpen && (leftMouseHeld || rightMouseHeld)) {
          releaseHeldVirtualButtons();
        }

        // 0. If On-Screen Xbox Keyboard is open, fast-typing shortcuts take precedence!
        if (optionsRef.current.oskOpen && !optionsRef.current.suspended) {
          if (justPressed(2)) optionsRef.current.onOskShortcut?.('backspace');
          if (justPressed(3)) optionsRef.current.onOskShortcut?.('space');
          if (justPressed(4)) optionsRef.current.onOskShortcut?.('caret-left');
          if (justPressed(5)) optionsRef.current.onOskShortcut?.('caret-right');
          if (justPressed(6)) optionsRef.current.onOskShortcut?.('shift');
          if (justPressed(7) || justPressed(9)) optionsRef.current.onOskShortcut?.('submit');
          if (justPressed(8)) {
            uiAudio.playBack();
            optionsRef.current.onBack?.();
          }
        }

        // 1. Xbox Guide / Home button (W3C standard index 16) ALWAYS works from anywhere (including Strict Fullscreen Game Isolation)
        if (justPressed(16)) {
          exitTextEditing(true);
          releaseHeldVirtualButtons();
          uiAudio.playMenuOpen();
          optionsRef.current.onGuideMenu?.();
          prevButtonsByPad[activePad.index] = pressedNow;
          rafId = requestAnimationFrame(tick);
          return;
        }

        // 2. L3 (10) + R3 (11) simultaneous thumbstick click chord ALWAYS toggles Virtual Cursor cleanly
        const l3Down = Boolean(pressedNow[10]);
        const r3Down = Boolean(pressedNow[11]);
        if (justPressed(10)) l3PressedAt = now;
        if (justPressed(11)) r3PressedAt = now;

        if (l3r3ChordLatched && !l3Down && !r3Down) {
          l3r3ChordLatched = false;
        }

        if (
          l3Down &&
          r3Down &&
          !l3r3ChordLatched &&
          Math.abs(l3PressedAt - r3PressedAt) <= L3R3_CHORD_WINDOW_MS &&
          now - lastL3R3ToggleAt > L3R3_DEBOUNCE_MS
        ) {
          l3r3ChordLatched = true;
          lastL3R3ToggleAt = now;
          exitTextEditing(true);
          uiAudio.playTabSwitch();
          applyVirtualCursorState(!virtualCursorRef.current, 'l3r3');
        }

        const strictIsolation = optionsRef.current.strictGameIsolation && !overlayIsOpen;

        // ============================================================
        // STRICT FULLSCREEN GAME ISOLATION:
        // Block ALL system bindings (LB, RB, B, Y, Menu, View, UI nav, UI scroll)
        // ONLY Xbox Guide (16) and L3+R3 Virtual Cursor are permitted!
        // ============================================================
        if (strictIsolation && !virtualCursorRef.current) {
          prevButtonsByPad[activePad.index] = pressedNow;
          rafId = requestAnimationFrame(tick);
          return;
        }

        if (!strictIsolation && !optionsRef.current.oskOpen) {
          // Menu / Start (button 9) opens Control Center immediately
          if (justPressed(9)) {
            exitTextEditing(true);
            uiAudio.playMenuOpen();
            optionsRef.current.onStartMenu?.();
          }

          // View / Back (button 8) MUST NEVER exit fullscreen (fullscreen exit is locked to Xbox Guide Menu only)

          // Y (button 3) Quick Action / Search / Browser Games Menu (or open OSK on focused text field / Virtual Cursor target)
          if (!overlayIsOpen && justPressed(3)) {
            if (virtualCursorRef.current) {
              const under = document.elementFromPoint(
                Math.round(cursorPosRef.current.x),
                Math.round(cursorPosRef.current.y)
              ) as HTMLElement | null;
              const field = under?.closest('input, textarea') as HTMLElement | null;
              if (field && isTextFieldElement(field) && optionsRef.current.onOpenInputKeyboard) {
                uiAudio.playMenuOpen();
                optionsRef.current.onOpenInputKeyboard(field);
              } else if (optionsRef.current.onVirtualCursorKeyboard?.()) {
                uiAudio.playMenuOpen();
              } else {
                uiAudio.playConfirm();
                optionsRef.current.onQuickAction?.();
              }
            } else if (focusedElRef.current && isTextFieldElement(focusedElRef.current) && optionsRef.current.onOpenInputKeyboard) {
              exitTextEditing(true);
              uiAudio.playMenuOpen();
              optionsRef.current.onOpenInputKeyboard(focusedElRef.current);
            } else if (!editingFieldRef.current) {
              uiAudio.playConfirm();
              optionsRef.current.onQuickAction?.();
            }
          }

          // When playing inside an active windowed browser game (not in an overlay or Virtual Cursor),
          // yield D-Pad/Stick/A/B/LB/RB to the game cleanly!
          if (optionsRef.current.gamePassthrough && !overlayIsOpen && !virtualCursorRef.current) {
            prevButtonsByPad[activePad.index] = pressedNow;
            rafId = requestAnimationFrame(tick);
            return;
          }

          // When Virtual Cursor is ON (and not in an overlay), LB/RB adjust cursor precision speed cleanly
          if (!overlayIsOpen && !editingFieldRef.current && virtualCursorRef.current) {
            if (justPressed(4) || justPressed(5)) {
              const delta = justPressed(4) ? -1 : 1;
              const curIdx = CURSOR_SPEED_ORDER.indexOf(virtualCursorSpeedRef.current);
              const nextIdx =
                (curIdx + delta + CURSOR_SPEED_ORDER.length) % CURSOR_SPEED_ORDER.length;
              const nextSpeed = CURSOR_SPEED_ORDER[nextIdx];
              virtualCursorSpeedRef.current = nextSpeed;
              setVirtualCursorSpeedState(nextSpeed);
              pushCursorOverlay();
              uiAudio.playNavHorizontal();
            }
          } else {
            // LB / RB tab cycling is disabled while an overlay, text-editing, or fullscreen app locks tabs
            const lockTabs = Boolean(optionsRef.current.lockTabsInFullscreen) && !overlayIsOpen;
            if (!overlayIsOpen && !editingFieldRef.current && !lockTabs && justPressed(4)) {
              uiAudio.playTabSwitch();
              optionsRef.current.onPrevTab?.();
            }
            if (!overlayIsOpen && !editingFieldRef.current && !lockTabs && justPressed(5)) {
              uiAudio.playTabSwitch();
              optionsRef.current.onNextTab?.();
            }
          }
        }

        // ============================================================
        // RIGHT STICK: Real-Mouse Wheel over <webview> OR Global Smooth Scroll
        // (Yielded in analogCameraMode so Right Stick controls 3D camera zoom)
        // ============================================================
        const rMag = Math.hypot(norm.rx, norm.ry);
        if (rMag > dz && !optionsRef.current.analogCameraMode) {
          const normRx =
            Math.abs(norm.rx) > dz
              ? Math.sign(norm.rx) *
                Math.pow(Math.min(1, (Math.abs(norm.rx) - dz) / Math.max(0.05, 1 - dz)), 1.55)
              : 0;
          const normRy =
            Math.abs(norm.ry) > dz
              ? Math.sign(norm.ry) *
                Math.pow(Math.min(1, (Math.abs(norm.ry) - dz) / Math.max(0.05, 1 - dz)), 1.55)
              : 0;

          const scrollDeltaY = normRy * 1080 * dt;
          const scrollDeltaX = normRx * 960 * dt;

          let scrolledWebview = false;
          if (
            (Math.abs(scrollDeltaY) > 0.2 || Math.abs(scrollDeltaX) > 0.2) &&
            virtualCursorRef.current &&
            !overlayIsOpen
          ) {
            const underCursor = document.elementFromPoint(
              cursorPosRef.current.x,
              cursorPosRef.current.y
            ) as HTMLElement | null;
            if (underCursor?.tagName.toLowerCase() === 'webview') {
              optionsRef.current.onVirtualMouseWheel?.(
                cursorPosRef.current.x,
                cursorPosRef.current.y,
                scrollDeltaX,
                scrollDeltaY
              );
              scrolledWebview = true;
            }
          }

          if (!scrolledWebview && !strictIsolation) {
            const anchorEl =
              virtualCursorRef.current && !overlayIsOpen
                ? ((document.elementFromPoint(
                    cursorPosRef.current.x,
                    cursorPosRef.current.y
                  ) as HTMLElement | null) ?? focusedElRef.current)
                : focusedElRef.current;

            if (Math.abs(scrollDeltaY) > 0.2) {
              const vContainer = findScrollContainer(anchorEl, 'vertical');
              if (vContainer) {
                const prevTop = vContainer.scrollTop;
                const maxTop = Math.max(0, vContainer.scrollHeight - vContainer.clientHeight);
                vContainer.scrollTop += scrollDeltaY;
                if (
                  (prevTop <= 0 && scrollDeltaY < 0) ||
                  (prevTop >= maxTop - 1 && scrollDeltaY > 0)
                ) {
                  applyRubberBandEdge(vContainer, 'vertical', scrollDeltaY);
                }
              } else if (optionsRef.current.onVirtualMouseWheel && !overlayIsOpen) {
                optionsRef.current.onVirtualMouseWheel(
                  cursorPosRef.current.x,
                  cursorPosRef.current.y,
                  0,
                  scrollDeltaY
                );
              }
            }

            if (Math.abs(scrollDeltaX) > 0.2) {
              const hContainer = findScrollContainer(anchorEl, 'horizontal');
              if (hContainer) {
                const prevLeft = hContainer.scrollLeft;
                const maxLeft = Math.max(0, hContainer.scrollWidth - hContainer.clientWidth);
                hContainer.scrollLeft += scrollDeltaX;
                if (
                  (prevLeft <= 0 && scrollDeltaX < 0) ||
                  (prevLeft >= maxLeft - 1 && scrollDeltaX > 0)
                ) {
                  applyRubberBandEdge(hContainer, 'horizontal', scrollDeltaX);
                }
              }
            }
          }
        }

        // ============================================================
        // LEFT STICK: Real-OS-Mouse Virtual Cursor (ON) OR Spatial Nav (OFF)
        // ============================================================
        if (virtualCursorRef.current && !overlayIsOpen) {
          const sx = norm.lx;
          const sy = norm.ly;
          const mag = Math.hypot(sx, sy);

          const speedMult = CURSOR_SPEED_MULT[virtualCursorSpeedRef.current] ?? 1.0;
          let targetVx = 0;
          let targetVy = 0;
          if (mag > dz) {
            const normMag = Math.min(1, (mag - dz) / Math.max(0.05, 1 - dz));
            const curvedSpeed = (110 + Math.pow(normMag, 1.85) * 510) * speedMult;
            targetVx = (sx / mag) * curvedSpeed;
            targetVy = (sy / mag) * curvedSpeed;
          }

          // D-Pad pinpoint micro-nudge while Virtual Cursor is active
          const dpadStep = Math.round(18 * speedMult);
          if (
            (pressedNow[12] || pressedNow[13] || pressedNow[14] || pressedNow[15]) &&
            now - lastMoveAt > 95
          ) {
            lastMoveAt = now;
            const nx = pressedNow[14] ? -dpadStep : pressedNow[15] ? dpadStep : 0;
            const ny = pressedNow[12] ? -dpadStep : pressedNow[13] ? dpadStep : 0;
            if (nx !== 0 || ny !== 0) {
              virtualCursorMovedByStickRef.current = true;
              cursorPosRef.current = {
                x: Math.max(6, Math.min(window.innerWidth - 6, cursorPosRef.current.x + nx)),
                y: Math.max(6, Math.min(window.innerHeight - 6, cursorPosRef.current.y + ny)),
              };
              lastPointerPosRef.current = { ...cursorPosRef.current };
              pushCursorOverlay();
            }
          }

          const smoothAlpha = 1 - Math.exp(-16 * dt);
          const nextVx =
            cursorVelRef.current.vx + (targetVx - cursorVelRef.current.vx) * smoothAlpha;
          const nextVy =
            cursorVelRef.current.vy + (targetVy - cursorVelRef.current.vy) * smoothAlpha;
          cursorVelRef.current = {
            vx: Math.abs(nextVx) < 0.8 ? 0 : nextVx,
            vy: Math.abs(nextVy) < 0.8 ? 0 : nextVy,
          };

          if (cursorVelRef.current.vx !== 0 || cursorVelRef.current.vy !== 0) {
            virtualCursorMovedByStickRef.current = true;
            const nextX = Math.max(
              6,
              Math.min(window.innerWidth - 6, cursorPosRef.current.x + cursorVelRef.current.vx * dt)
            );
            const nextY = Math.max(
              6,
              Math.min(
                window.innerHeight - 6,
                cursorPosRef.current.y + cursorVelRef.current.vy * dt
              )
            );
            cursorPosRef.current = { x: nextX, y: nextY };
            lastPointerPosRef.current = { x: nextX, y: nextY };
            pushCursorOverlay();
          }

          const curX = Math.round(cursorPosRef.current.x);
          const curY = Math.round(cursorPosRef.current.y);
          const underCursor = document.elementFromPoint(curX, curY) as HTMLElement | null;
          const isOverWebview = underCursor?.tagName.toLowerCase() === 'webview';

          // Continuous real OS mouseMove events over <webview> (hover states, video controls, aim/drag)
          if (isOverWebview && (curX !== lastSentMouseX || curY !== lastSentMouseY)) {
            lastSentMouseX = curX;
            lastSentMouseY = curY;
            optionsRef.current.onVirtualMouseMove?.(curX, curY, {
              left: leftMouseHeld,
              right: rightMouseHeld,
            });
          }

          // A (button 0): true left mouseDown on press, true left mouseUp on release (supports drag & hold!)
          if (justPressed(0)) {
            if (isOverWebview) {
              leftMouseHeld = true;
              pushCursorOverlay();
              optionsRef.current.onVirtualMouseButton?.(curX, curY, 'left', true);
            } else {
              const clickable = underCursor?.closest<HTMLElement>(
                '[data-nav-item], button, a, input, select, label'
              );
              const domTarget = clickable ?? underCursor;
              if (domTarget?.getAttribute('data-hold-confirm') === 'true') {
                heldHoldConfirmEl = domTarget;
                leftMouseHeld = true;
                pushCursorOverlay();
                domTarget.dispatchEvent(new CustomEvent('reeces:hold-start'));
              } else {
                uiAudio.playConfirm();
                if (domTarget && isTextFieldElement(domTarget)) {
                  enterTextEditing(domTarget);
                } else {
                  domTarget?.click();
                }
              }
            }
          }
          if (justReleased(0)) {
            if (heldHoldConfirmEl) {
              heldHoldConfirmEl.dispatchEvent(new CustomEvent('reeces:hold-end'));
              heldHoldConfirmEl = null;
            }
            if (leftMouseHeld) {
              leftMouseHeld = false;
              pushCursorOverlay();
              if (isOverWebview) {
                optionsRef.current.onVirtualMouseButton?.(curX, curY, 'left', false);
                optionsRef.current.onWebviewCursorClick?.(curX, curY);
              }
            }
          }

          // X (button 2): true right mouseDown / mouseUp over <webview>, or DOM contextmenu
          if (justPressed(2)) {
            if (isOverWebview) {
              rightMouseHeld = true;
              pushCursorOverlay();
              optionsRef.current.onVirtualMouseButton?.(curX, curY, 'right', true);
            } else if (underCursor) {
              rightMouseHeld = true;
              pushCursorOverlay();
              underCursor.dispatchEvent(
                new MouseEvent('contextmenu', {
                  bubbles: true,
                  cancelable: true,
                  clientX: curX,
                  clientY: curY,
                })
              );
            }
          }
          if (justReleased(2) && rightMouseHeld) {
            rightMouseHeld = false;
            pushCursorOverlay();
            if (isOverWebview) {
              optionsRef.current.onVirtualMouseButton?.(curX, curY, 'right', false);
            }
          }

          // LT / RT quick wheel nudge over <webview>
          if (norm.ltPressed && isOverWebview) {
            optionsRef.current.onVirtualMouseWheel?.(curX, curY, 0, -140);
          }
          if (norm.rtPressed && isOverWebview) {
            optionsRef.current.onVirtualMouseWheel?.(curX, curY, 0, 140);
          }
        } else {
          // Standard Spatial / Sequential UI Navigation (D-Pad only when analogCameraMode is active)
          const camMode = Boolean(optionsRef.current.analogCameraMode);
          let dir: Direction | null = null;
          if (camMode ? Boolean(pressedNow[12]) : norm.up) dir = 'up';
          else if (camMode ? Boolean(pressedNow[13]) : norm.down) dir = 'down';
          else if (camMode ? Boolean(pressedNow[14]) : norm.left) dir = 'left';
          else if (camMode ? Boolean(pressedNow[15]) : norm.right) dir = 'right';

          if (dir && now - lastMoveAt > 155) {
            lastMoveAt = now;
            // Pressing Up/Down (or any direction when not editing) ALWAYS moves cleanly off a text field
            if (editingFieldRef.current) {
              if (dir === 'up' || dir === 'down') {
                const fromField = editingFieldRef.current;
                exitTextEditing(true);
                const next = findNextFocus(fromField, dir);
                if (next) setFocusedElement(next, false, dir);
              }
            } else {
              const adjusted = adjustFocusedFormControl(dir);
              if (!adjusted) {
                const next = findNextFocus(focusedElRef.current, dir);
                if (next) setFocusedElement(next, false, dir);
              }
            }
          }

          if (justPressed(0)) {
            const target = focusedElRef.current ?? getNavItems()[0] ?? null;
            if (target) {
              if (target.getAttribute('data-hold-confirm') === 'true') {
                setFocusedElement(target, true);
                heldHoldConfirmEl = target;
                target.dispatchEvent(new CustomEvent('reeces:hold-start'));
              } else {
                uiAudio.playConfirm();
                if (isTextFieldElement(target)) {
                  if (optionsRef.current.autoOpenOskOnInput && optionsRef.current.onOpenInputKeyboard) {
                    exitTextEditing(true);
                    optionsRef.current.onOpenInputKeyboard(target);
                  } else if (editingFieldRef.current === target) {
                    exitTextEditing(true);
                  } else {
                    enterTextEditing(target);
                  }
                } else {
                  setFocusedElement(target, true);
                  target.click();
                }
              }
            }
          }
          if (justReleased(0) && heldHoldConfirmEl) {
            heldHoldConfirmEl.dispatchEvent(new CustomEvent('reeces:hold-end'));
            heldHoldConfirmEl = null;
          }
        }

        // B (button 1): blocked during Strict Fullscreen Game Isolation;
        // inside Stream Portal browser mode, B triggers Browser Back cleanly without turning off Virtual Cursor
        if (!strictIsolation && justPressed(1)) {
          if (editingFieldRef.current) {
            uiAudio.playBack();
            exitTextEditing(true);
          } else if (optionsRef.current.keepVirtualCursorOnBack && !overlayIsOpen) {
            if (optionsRef.current.onBack?.() !== false) {
              uiAudio.playBack();
            }
          } else if (virtualCursorRef.current) {
            uiAudio.playBack();
            applyVirtualCursorState(false, 'back');
          } else if (optionsRef.current.onBack?.() !== false) {
            uiAudio.playBack();
          }
        }

        prevButtonsByPad[activePad.index] = pressedNow;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    const onKeyDown = (e: KeyboardEvent) => {
      if (optionsRef.current.suspended) return;
      setInputDevice('keyboard');
      const overlayIsOpen = Boolean(getActiveNavOverlay());
      const strictIsolation = optionsRef.current.strictGameIsolation && !overlayIsOpen;
      const activeEl = document.activeElement as HTMLElement | null;
      const activeTag = activeEl?.tagName.toLowerCase();
      const currentlyEditingText = isTextFieldElement(activeEl) || Boolean(editingFieldRef.current);

      // Home / Shift+Tab ALWAYS opens Xbox Guide (even during Strict Fullscreen Game Isolation!)
      if (!currentlyEditingText && (e.key === 'Home' || (e.key === 'Tab' && e.shiftKey))) {
        e.preventDefault();
        exitTextEditing(true);
        uiAudio.playMenuOpen();
        optionsRef.current.onGuideMenu?.();
        return;
      }

      // During Strict Fullscreen Game Isolation, let all other keyboard keys go straight to the game
      if (strictIsolation) return;

      // Active text editing: Escape or Enter (on single-line input) exits editing cleanly while keeping focus on the field!
      if (currentlyEditingText) {
        const textEl = editingFieldRef.current ?? (isTextFieldElement(activeEl) ? activeEl : null);
        if (e.key === 'Escape') {
          e.preventDefault();
          exitTextEditing(true);
          if (textEl && document.activeElement === textEl) textEl.blur();
          uiAudio.playBack();
          return;
        }
        if (e.key === 'Enter' && textEl && textEl.tagName.toLowerCase() === 'input') {
          e.preventDefault();
          exitTextEditing(true);
          if (document.activeElement === textEl) textEl.blur();
          uiAudio.playConfirm();
          return;
        }
        // Pressing ArrowUp / ArrowDown on a single-line text field immediately moves to prev/next setting!
        if (
          (e.key === 'ArrowUp' || e.key === 'ArrowDown') &&
          textEl &&
          textEl.tagName.toLowerCase() === 'input'
        ) {
          e.preventDefault();
          const dir: Direction = e.key === 'ArrowUp' ? 'up' : 'down';
          exitTextEditing(true);
          if (document.activeElement === textEl) textEl.blur();
          const next = findNextFocus(textEl, dir);
          if (next) setFocusedElement(next, false, dir);
          return;
        }
        return;
      }

      // If highlighting (not editing) a text field: Enter enters editing mode, or typing a character enters editing!
      const focusedEl = focusedElRef.current;
      if (focusedEl && isTextFieldElement(focusedEl)) {
        if (e.key === 'Enter') {
          e.preventDefault();
          uiAudio.playConfirm();
          enterTextEditing(focusedEl);
          return;
        }
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          enterTextEditing(focusedEl);
          return;
        }
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        if (activeTag === 'select') {
          activeEl?.blur();
          return;
        }
        optionsRef.current.onBack?.();
        return;
      }

      if (activeTag === 'select' || activeTag === 'webview') {
        return;
      }

      if (!overlayIsOpen && e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        uiAudio.playConfirm();
        optionsRef.current.onQuickAction?.();
        return;
      }

      if (
        !overlayIsOpen &&
        !optionsRef.current.lockTabsInFullscreen &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        (e.key === '[' || e.key === ']')
      ) {
        e.preventDefault();
        uiAudio.playTabSwitch();
        if (e.key === '[') optionsRef.current.onPrevTab?.();
        else optionsRef.current.onNextTab?.();
        return;
      }

      let dir: Direction | null = null;
      if (e.key === 'ArrowUp') dir = 'up';
      else if (e.key === 'ArrowDown') dir = 'down';
      else if (e.key === 'ArrowLeft') dir = 'left';
      else if (e.key === 'ArrowRight') dir = 'right';

      if (dir) {
        e.preventDefault();
        const anchor =
          (activeEl?.closest<HTMLElement>('[data-nav-item]') ?? null) || focusedElRef.current;
        const next = findNextFocus(anchor, dir);
        if (next) setFocusedElement(next, false, dir);
      }
    };

    const onPhysicalPointerMove = (e: MouseEvent | PointerEvent) => {
      if (e instanceof PointerEvent && e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') {
        return;
      }
      if (virtualCursorRef.current) {
        // Ignore synthetic mouse events during CSS cursor:none suppression transition
        if (performance.now() - virtualCursorActivatedAtRef.current < 350) {
          lastRealOsMousePosRef.current = { x: e.clientX, y: e.clientY };
          return;
        }
        // Only hand back control to the Windows cursor when the REAL physical mouse moved,
        // NOT because Virtual Cursor stick coordinates diverged from stationary OS mouse coords!
        const prevReal = lastRealOsMousePosRef.current;
        if (!prevReal) {
          lastRealOsMousePosRef.current = { x: e.clientX, y: e.clientY };
          return;
        }
        const realDist = Math.hypot(e.clientX - prevReal.x, e.clientY - prevReal.y);
        if (realDist >= 8) {
          handoverToPhysicalMouse(e.clientX, e.clientY);
        }
        return;
      }

      const dist = Math.hypot(
        e.clientX - lastPointerPosRef.current.x,
        e.clientY - lastPointerPosRef.current.y
      );
      lastRealOsMousePosRef.current = { x: e.clientX, y: e.clientY };
      if (dist >= 1 || e.movementX !== 0 || e.movementY !== 0) {
        handoverToPhysicalMouse(e.clientX, e.clientY);
      } else {
        setInputDevice('mouse');
      }
    };

    const onPhysicalPointerDown = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      if (virtualCursorRef.current) {
        // Only treat physical click outside synthetic target moves as mouse handover if moved from parked spot
        const prevReal = lastRealOsMousePosRef.current;
        if (prevReal && Math.hypot(e.clientX - prevReal.x, e.clientY - prevReal.y) < 4) {
          return;
        }
      }
      handoverToPhysicalMouse(e.clientX, e.clientY);
    };

    const onPhysicalWheel = (e: WheelEvent) => {
      handoverToPhysicalMouse(e.clientX, e.clientY);
      const target = e.target as HTMLElement | null;
      if (target?.tagName.toLowerCase() === 'webview') return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 2) {
        const hContainer = findScrollContainer(target, 'horizontal');
        if (hContainer) {
          const maxLeft = Math.max(0, hContainer.scrollWidth - hContainer.clientWidth);
          if (
            (hContainer.scrollLeft <= 0 && e.deltaX < 0) ||
            (hContainer.scrollLeft >= maxLeft - 1 && e.deltaX > 0)
          ) {
            applyRubberBandEdge(hContainer, 'horizontal', e.deltaX * 0.25);
          }
        }
      } else if (Math.abs(e.deltaY) > 2) {
        const vContainer = findScrollContainer(target, 'vertical');
        if (vContainer) {
          const maxTop = Math.max(0, vContainer.scrollHeight - vContainer.clientHeight);
          if (
            (vContainer.scrollTop <= 0 && e.deltaY < 0) ||
            (vContainer.scrollTop >= maxTop - 1 && e.deltaY > 0)
          ) {
            applyRubberBandEdge(vContainer, 'vertical', e.deltaY * 0.25);
          }
        }
      }
    };

    const unsubMainMouse = window.electronAPI?.window.onPhysicalMouseActivity?.((pos) => {
      handoverToPhysicalMouse(pos.x, pos.y);
    });

    const onWindowFocus = () => {
      prevButtonsByPad = {};
      releaseHeldVirtualButtons();
      syncConnected();
      restoreFocusRef.current();
    };

    const onFocusContainerRequest = (event: Event) => {
      const custom = event as CustomEvent<{ container?: HTMLElement | null }>;
      const container = custom.detail?.container;
      if (!container) return;
      window.setTimeout(() => {
        restoreFocusRef.current({ explicitContainer: container });
      }, 95);
    };

    window.addEventListener('reeces:focus-container', onFocusContainerRequest);
    window.addEventListener('pointermove', onPhysicalPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPhysicalPointerDown, { passive: true });
    window.addEventListener('wheel', onPhysicalWheel, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('focus', onWindowFocus);

    return () => {
      cancelAnimationFrame(rafId);
      if (pendingCenterRaf) cancelAnimationFrame(pendingCenterRaf);
      clearMagneticTarget();
      resetRubberBand();
      releaseHeldVirtualButtons();
      unsubMainMouse?.();
      window.removeEventListener('reeces:focus-container', onFocusContainerRequest);
      window.removeEventListener('pointermove', onPhysicalPointerMove);
      window.removeEventListener('pointerdown', onPhysicalPointerDown);
      window.removeEventListener('wheel', onPhysicalWheel);
      window.removeEventListener('gamepadconnected', syncConnected);
      window.removeEventListener('gamepaddisconnected', syncConnected);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('focus', onWindowFocus);
      document.removeEventListener('pointerdown', syncFocusFromPointer, true);
      document.removeEventListener('focusin', syncFocusFromKeyboard);
      document.removeEventListener('focusout', syncBlurFromTextField);
    };
  }, []);

  // Backup 80ms interval ONLY while an emulator is active so Guide button (16) still wakes the app
  // if Chromium throttles requestAnimationFrame while BrowserWindow is minimized.
  useEffect(() => {
    if (!externalEmulatorRunning) return;
    let prevGuideDown = false;
    let lastTriggerAt = 0;

    const timer = window.setInterval(() => {
      if (!document.hidden && document.hasFocus()) {
        prevGuideDown = false;
        return;
      }
      const pads = navigator.getGamepads
        ? (Array.from(navigator.getGamepads()).filter(Boolean) as Gamepad[])
        : [];
      const guideDown = pads.some((p) => {
        const b = p.buttons?.[16];
        return Boolean(b && (b.pressed || b.value > 0.55));
      });
      const now = performance.now();
      if (guideDown && !prevGuideDown && now - lastTriggerAt > 650) {
        lastTriggerAt = now;
        optionsRef.current.onBackgroundGuideTrigger?.();
      }
      prevGuideDown = guideDown;
    }, 80);

    return () => window.clearInterval(timer);
  }, [externalEmulatorRunning]);

  const subscribeCursorMove = useRef(
    (listener: (x: number, y: number, pressed?: boolean) => void) => {
      cursorListenersRef.current.add(listener);
      listener(cursorPosRef.current.x, cursorPosRef.current.y, false);
      return () => {
        cursorListenersRef.current.delete(listener);
      };
    }
  ).current;

  const setVirtualCursorEnabled = useCallback((next: boolean) => {
    applyVirtualCursorStateRef.current(next, 'manual');
  }, []);

  return {
    connectedName,
    activeInputDevice,
    virtualCursorEnabled,
    virtualCursorSpeed,
    setVirtualCursorEnabled,
    setVirtualCursorSpeed: (mode: VirtualCursorSpeedMode) => {
      virtualCursorSpeedRef.current = mode;
      setVirtualCursorSpeedState(mode);
    },
    cursorPosRef,
    subscribeCursorMove,
    lastOriginAnchorRef,
    diagnostics,
  };
}
