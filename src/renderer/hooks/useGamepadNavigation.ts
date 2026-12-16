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
  onVirtualMouseMove?: (x: number, y: number, held: { left: boolean; right: boolean }) => void;
  onVirtualMouseButton?: (x: number, y: number, button: 'left' | 'right', down: boolean) => void;
  onVirtualMouseWheel?: (x: number, y: number, deltaX: number, deltaY: number) => void;
  onVirtualCursorChange?: (enabled: boolean, source: 'l3r3' | 'back' | 'manual') => void;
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
  /** Keep Virtual Cursor active when pressing B so B acts as browser Back inside Stream Portal */
  keepVirtualCursorOnBack?: boolean;
  /** True while a native emulator process is running in the background */
  externalEmulatorRunning?: boolean;
  /** True when an interactive 3D Explorer owns Left Stick (orbit), Right Stick (zoom), and LB/RB */
  analogCameraMode?: boolean;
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

function getNavItems(): HTMLElement[] {
  const overlay = document.querySelector<HTMLElement>('[data-nav-overlay="true"]');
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
    const mainRoot =
      document.querySelector<HTMLElement>('[data-nav-overlay="true"]') ??
      document.querySelector<HTMLElement>('main');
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
  const overlay = document.querySelector<HTMLElement>('[data-nav-overlay="true"]');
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
    keepVirtualCursorOnBack = false,
    externalEmulatorRunning = false,
    analogCameraMode = false,
    onBackgroundGuideTrigger,
    focusKey,
    enableDiagnostics = false,
  } = options;

  const [connectedName, setConnectedName] = useState<string | null>(null);
  const [virtualCursorEnabled, setVirtualCursorEnabled] = useState(false);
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
  const preOverlayFocusRef = useRef<SavedFocusEntry | null>(null);
  const prevOverlayOpenRef = useRef<boolean>(overlayOpen);
  const pageKeyRef = useRef<string>(pageKey);
  const restoreFocusRef = useRef<(opts?: { forceOverlay?: boolean; fromOverlayClose?: boolean }) => void>(
    () => undefined
  );
  const virtualCursorRef = useRef(virtualCursorEnabled);
  const cursorPosRef = useRef(initialCursorPos);
  const cursorListenersRef = useRef<Set<(x: number, y: number, pressed?: boolean) => void>>(new Set());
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
    onVirtualMouseMove,
    onVirtualMouseButton,
    onVirtualMouseWheel,
    onVirtualCursorChange,
    onStartMenu,
    onGuideMenu,
    gamePassthrough,
    strictGameIsolation,
    keepVirtualCursorOnBack,
    externalEmulatorRunning,
    analogCameraMode,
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
    keepVirtualCursorOnBack,
    externalEmulatorRunning,
    analogCameraMode,
    onBackgroundGuideTrigger,
    enableDiagnostics,
  };

  // Preserve & restore focus smoothly on page changes or overlay open/close — never reset valid focus!
  useEffect(() => {
    const wasOverlayOpen = prevOverlayOpenRef.current;
    prevOverlayOpenRef.current = overlayOpen;

    if (!wasOverlayOpen && overlayOpen) {
      // Snapshot the page element right before entering an overlay so closing returns cleanly to it
      if (focusedElRef.current && !focusedElRef.current.closest('[data-nav-overlay="true"]')) {
        preOverlayFocusRef.current = {
          el: focusedElRef.current,
          fingerprint: getElementFingerprint(focusedElRef.current),
        };
      }
      const t1 = window.setTimeout(() => restoreFocusRef.current({ forceOverlay: true }), 90);
      return () => window.clearTimeout(t1);
    }

    if (wasOverlayOpen && !overlayOpen) {
      const t1 = window.setTimeout(() => restoreFocusRef.current({ fromOverlayClose: true }), 90);
      return () => window.clearTimeout(t1);
    }

    // Page changed or explicit focusKey refresh: wait briefly for AnimatePresence mount without clobbering user focus
    const t1 = window.setTimeout(() => restoreFocusRef.current(), 230);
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

    const L3R3_CHORD_WINDOW_MS = 220;
    const L3R3_DEBOUNCE_MS = 340;

    const pushCursorOverlay = () => {
      const pressed = leftMouseHeld || rightMouseHeld;
      const { x, y } = cursorPosRef.current;
      cursorListenersRef.current.forEach((cb) => cb(x, y, pressed));
    };

    const releaseHeldVirtualButtons = () => {
      const { x, y } = cursorPosRef.current;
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
      source: 'l3r3' | 'back' | 'manual'
    ) => {
      if (virtualCursorRef.current === nextEnabled) return;
      if (!nextEnabled) {
        releaseHeldVirtualButtons();
      }
      virtualCursorRef.current = nextEnabled;
      cursorVelRef.current = { vx: 0, vy: 0 };
      lastSentMouseX = -1;
      lastSentMouseY = -1;
      setVirtualCursorEnabled(nextEnabled);
      optionsRef.current.onVirtualCursorChange?.(nextEnabled, source);
    };

    const rememberFocusForCurrentPage = (el: HTMLElement | null) => {
      if (!el) return;
      if (el.closest('[data-nav-overlay="true"]')) return;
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
      const items = getNavItems();
      if (items.length === 0) return;

      const overlay = document.querySelector<HTMLElement>('[data-nav-overlay="true"]');
      if (overlay || opts?.forceOverlay) {
        // Inside an overlay, keep current focus if it's already inside the overlay
        if (focusedElRef.current && overlay?.contains(focusedElRef.current) && items.includes(focusedElRef.current)) {
          return;
        }
        const firstOverlayItem = items[0] ?? null;
        if (firstOverlayItem) setFocusedElement(firstOverlayItem, true);
        return;
      }

      // If closing an overlay, restore the element that was focused right before the overlay opened
      if (opts?.fromOverlayClose) {
        const restored = findMatchingSavedElement(preOverlayFocusRef.current, items);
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

        const overlayIsOpen = Boolean(document.querySelector('[data-nav-overlay="true"]'));
        if (overlayIsOpen && (leftMouseHeld || rightMouseHeld)) {
          releaseHeldVirtualButtons();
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
        const norm = readNormalizedInputs(activePad, dz);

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

        if (!strictIsolation) {
          // Menu / Start (button 9) opens Control Center immediately
          if (justPressed(9)) {
            exitTextEditing(true);
            uiAudio.playMenuOpen();
            optionsRef.current.onStartMenu?.();
          }

          // View / Back (button 8) toggles Fullscreen immediately
          if (!editingFieldRef.current && !overlayIsOpen && justPressed(8)) {
            uiAudio.playTabSwitch();
            optionsRef.current.onToggleFullscreen?.();
          }

          // Y (button 3) Quick Action / Search / Browser Games Menu
          if (!editingFieldRef.current && !overlayIsOpen && justPressed(3)) {
            uiAudio.playConfirm();
            optionsRef.current.onQuickAction?.();
          }

          // When playing inside an active windowed browser game (not in an overlay or Virtual Cursor),
          // yield D-Pad/Stick/A/B/LB/RB to the game cleanly!
          if (optionsRef.current.gamePassthrough && !overlayIsOpen && !virtualCursorRef.current) {
            prevButtonsByPad[activePad.index] = pressedNow;
            rafId = requestAnimationFrame(tick);
            return;
          }

          // LB / RB tab cycling is disabled while an overlay, text-editing, or active game owns navigation
          if (!overlayIsOpen && !editingFieldRef.current && justPressed(4)) {
            uiAudio.playTabSwitch();
            optionsRef.current.onPrevTab?.();
          }
          if (!overlayIsOpen && !editingFieldRef.current && justPressed(5)) {
            uiAudio.playTabSwitch();
            optionsRef.current.onNextTab?.();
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
                vContainer.scrollTop += scrollDeltaY;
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
                hContainer.scrollLeft += scrollDeltaX;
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

          let targetVx = 0;
          let targetVy = 0;
          if (mag > dz) {
            const normMag = Math.min(1, (mag - dz) / Math.max(0.05, 1 - dz));
            const curvedSpeed = 110 + Math.pow(normMag, 1.85) * 510;
            targetVx = (sx / mag) * curvedSpeed;
            targetVy = (sy / mag) * curvedSpeed;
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
              uiAudio.playConfirm();
              const clickable = underCursor?.closest<HTMLElement>(
                '[data-nav-item], button, a, input, select, label'
              );
              const domTarget = clickable ?? underCursor;
              if (domTarget && isTextFieldElement(domTarget)) {
                enterTextEditing(domTarget);
              } else {
                domTarget?.click();
              }
            }
          }
          if (justReleased(0) && leftMouseHeld) {
            leftMouseHeld = false;
            pushCursorOverlay();
            optionsRef.current.onVirtualMouseButton?.(curX, curY, 'left', false);
          }

          // X (button 2): true right mouseDown / mouseUp over <webview>
          if (justPressed(2) && isOverWebview) {
            rightMouseHeld = true;
            pushCursorOverlay();
            optionsRef.current.onVirtualMouseButton?.(curX, curY, 'right', true);
          }
          if (justReleased(2) && rightMouseHeld) {
            rightMouseHeld = false;
            pushCursorOverlay();
            optionsRef.current.onVirtualMouseButton?.(curX, curY, 'right', false);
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
              uiAudio.playConfirm();
              if (isTextFieldElement(target)) {
                if (editingFieldRef.current === target) {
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

        // B (button 1): blocked during Strict Fullscreen Game Isolation;
        // inside Stream Portal browser mode, B triggers Browser Back cleanly without turning off Virtual Cursor
        if (!strictIsolation && justPressed(1)) {
          uiAudio.playBack();
          if (editingFieldRef.current) {
            exitTextEditing(true);
          } else if (optionsRef.current.keepVirtualCursorOnBack && !overlayIsOpen) {
            optionsRef.current.onBack?.();
          } else if (virtualCursorRef.current) {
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
      const overlayIsOpen = Boolean(document.querySelector('[data-nav-overlay="true"]'));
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

    const onWindowFocus = () => {
      prevButtonsByPad = {};
      releaseHeldVirtualButtons();
      syncConnected();
      restoreFocusRef.current();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('focus', onWindowFocus);

    return () => {
      cancelAnimationFrame(rafId);
      releaseHeldVirtualButtons();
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

  return {
    connectedName,
    virtualCursorEnabled,
    setVirtualCursorEnabled,
    cursorPosRef,
    subscribeCursorMove,
    diagnostics,
  };
}
