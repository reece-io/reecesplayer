/**
 * Real-OS-mouse input dispatcher for Electron <webview> elements (Stream Portal,
 * Browser Games, and 4K Media Dedicated Web Media).
 *
 * Maps viewport coordinates accurately into the <webview>'s local bounding box and
 * sends genuine Chromium mouseMove, mouseDown/mouseUp (left & right buttons with
 * held-button drag modifiers), and mouseWheel events via webview.sendInputEvent().
 */

export interface WebviewInputTarget extends HTMLElement {
  sendInputEvent?: (event: Record<string, unknown>) => void;
  executeJavaScript?: (code: string) => Promise<unknown>;
}

export interface WebviewMouseActions {
  onMouseMove: (x: number, y: number, held: { left: boolean; right: boolean }) => void;
  onMouseButton: (x: number, y: number, button: 'left' | 'right', down: boolean) => void;
  onMouseWheel: (x: number, y: number, deltaX: number, deltaY: number) => void;
}

function toLocalCoords(
  wv: WebviewInputTarget,
  viewportX: number,
  viewportY: number
): { x: number; y: number } | null {
  const rect = wv.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  const relX = Math.round(viewportX - rect.left);
  const relY = Math.round(viewportY - rect.top);
  if (relX < 0 || relY < 0 || relX > rect.width || relY > rect.height) {
    return null;
  }
  return { x: relX, y: relY };
}

export function createWebviewMouseActions(
  getWebview: () => WebviewInputTarget | null
): WebviewMouseActions {
  return {
    onMouseMove: (viewportX, viewportY, held) => {
      const wv = getWebview();
      if (!wv) return;
      const local = toLocalCoords(wv, viewportX, viewportY);
      if (!local) return;

      const modifiers: string[] = [];
      if (held.left) modifiers.push('leftButtonDown');
      if (held.right) modifiers.push('rightButtonDown');

      try {
        if (typeof wv.sendInputEvent === 'function') {
          wv.sendInputEvent({
            type: 'mouseMove',
            x: local.x,
            y: local.y,
            modifiers,
          });
        }
      } catch {
        // Ignore transient webview teardown errors
      }
    },

    onMouseButton: (viewportX, viewportY, button, down) => {
      const wv = getWebview();
      if (!wv) return;
      const local = toLocalCoords(wv, viewportX, viewportY);
      if (!local) return;

      if (down) {
        try {
          wv.focus?.();
        } catch {
          // ignore
        }
      }

      try {
        if (typeof wv.sendInputEvent === 'function') {
          wv.sendInputEvent({
            type: down ? 'mouseDown' : 'mouseUp',
            x: local.x,
            y: local.y,
            button,
            clickCount: 1,
          });
          return;
        }
      } catch {
        // Fallback below if sendInputEvent is unavailable
      }

      if (!down && button === 'left' && typeof wv.executeJavaScript === 'function') {
        wv.executeJavaScript(`
          (() => {
            const el = document.elementFromPoint(${local.x}, ${local.y});
            if (el) {
              el.focus && el.focus();
              el.click && el.click();
            }
          })();
        `).catch(() => undefined);
      }
    },

    onMouseWheel: (viewportX, viewportY, deltaX, deltaY) => {
      const wv = getWebview();
      if (!wv) return;
      const local = toLocalCoords(wv, viewportX, viewportY) ?? {
        x: Math.round(wv.getBoundingClientRect().width / 2),
        y: Math.round(wv.getBoundingClientRect().height / 2),
      };

      // Chromium sendInputEvent mouseWheel uses positive deltaY to scroll UP and negative to scroll DOWN.
      const wheelX = -Math.round(deltaX);
      const wheelY = -Math.round(deltaY);
      if (wheelX === 0 && wheelY === 0) return;

      try {
        if (typeof wv.sendInputEvent === 'function') {
          wv.sendInputEvent({
            type: 'mouseWheel',
            x: local.x,
            y: local.y,
            deltaX: wheelX,
            deltaY: wheelY,
            canScroll: true,
          });
          return;
        }
      } catch {
        // Fallback below
      }

      if (typeof wv.executeJavaScript === 'function') {
        wv.executeJavaScript(
          `window.scrollBy({ left: ${Math.round(deltaX)}, top: ${Math.round(deltaY)}, behavior: 'auto' });`
        ).catch(() => undefined);
      }
    },
  };
}
