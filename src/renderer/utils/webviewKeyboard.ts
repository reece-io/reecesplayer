import type { WebviewElement } from '../pages/StreamPortalPage';

export interface WebviewInputInspection {
  found: boolean;
  value: string;
  caret: number;
  label: string;
  isPassword: boolean;
}

const INSPECT_FOCUSED_INPUT_SCRIPT = `
(() => {
  try {
    const getDeepActiveElement = (root) => {
      let active = root.activeElement;
      while (active && active.shadowRoot && active.shadowRoot.activeElement) {
        active = active.shadowRoot.activeElement;
      }
      return active;
    };

    const isTextControl = (el) => {
      if (!el || !el.tagName) return false;
      const tag = el.tagName.toLowerCase();
      if (tag === 'textarea') return !el.readOnly && !el.disabled;
      if (tag === 'input') {
        const t = (el.type || 'text').toLowerCase();
        if (['checkbox', 'radio', 'range', 'button', 'submit', 'reset', 'file', 'hidden', 'color'].includes(t)) {
          return false;
        }
        return !el.readOnly && !el.disabled;
      }
      return Boolean(el.isContentEditable);
    };

    let target = getDeepActiveElement(document);
    if (!isTextControl(target)) {
      target = null;
    }

    if (!target) {
      window.__reecesOskEl = null;
      return { found: false, value: '', caret: 0, label: 'Website Text Input', isPassword: false };
    }

    window.__reecesOskEl = target;
    const isContentEditable = Boolean(target.isContentEditable && target.tagName.toLowerCase() !== 'input' && target.tagName.toLowerCase() !== 'textarea');
    const val = isContentEditable ? (target.innerText || '') : (target.value || '');
    const caret = !isContentEditable && typeof target.selectionStart === 'number' ? target.selectionStart : val.length;
    const label =
      target.getAttribute('aria-label') ||
      target.getAttribute('placeholder') ||
      target.getAttribute('name') ||
      document.title ||
      'Website Text Input';
    const isPassword = target.tagName.toLowerCase() === 'input' && (target.type || '').toLowerCase() === 'password';
    return {
      found: true,
      value: String(val),
      caret: Number.isFinite(caret) ? caret : String(val).length,
      label: String(label).slice(0, 48),
      isPassword: Boolean(isPassword),
    };
  } catch {
    return { found: false, value: '', caret: 0, label: 'Website Text Input', isPassword: false };
  }
})();
`;

export async function inspectFocusedWebviewInput(
  wv: WebviewElement | null
): Promise<WebviewInputInspection> {
  if (!wv || typeof wv.executeJavaScript !== 'function') {
    return {
      found: false,
      value: '',
      caret: 0,
      label: 'Website Text Input',
      isPassword: false,
    };
  }
  try {
    const res = (await wv.executeJavaScript(INSPECT_FOCUSED_INPUT_SCRIPT)) as
      | Partial<WebviewInputInspection>
      | null;
    return {
      found: Boolean(res?.found),
      value: typeof res?.value === 'string' ? res.value : '',
      caret: typeof res?.caret === 'number' ? res.caret : 0,
      label: typeof res?.label === 'string' && res.label ? res.label : 'Website Text Input',
      isPassword: Boolean(res?.isPassword),
    };
  } catch {
    return {
      found: false,
      value: '',
      caret: 0,
      label: 'Website Text Input',
      isPassword: false,
    };
  }
}

export async function syncValueToWebviewInput(
  wv: WebviewElement | null,
  nextValue: string,
  caret: number
): Promise<boolean> {
  if (!wv || typeof wv.executeJavaScript !== 'function') return false;
  const payload = JSON.stringify({ nextValue, caret });
  try {
    const updated = await wv.executeJavaScript(`
      (() => {
        try {
          const { nextValue, caret } = ${payload};
          const el = window.__reecesOskEl;
          if (!el || !el.isConnected) return false;
          const tag = (el.tagName || '').toLowerCase();
          if (tag === 'input' || tag === 'textarea') {
            const proto = tag === 'textarea' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
            const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
            if (setter) setter.call(el, nextValue);
            else el.value = nextValue;
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
            if (typeof el.setSelectionRange === 'function') {
              try { el.setSelectionRange(caret, caret); } catch {}
            }
            return true;
          }
          if (el.isContentEditable) {
            el.innerText = nextValue;
            el.dispatchEvent(new Event('input', { bubbles: true }));
            return true;
          }
          return false;
        } catch {
          return false;
        }
      })();
    `);
    return Boolean(updated);
  } catch {
    return false;
  }
}

export async function submitWebviewInput(
  wv: WebviewElement | null,
  finalValue: string
): Promise<void> {
  if (!wv) return;
  const hadDomInput = await syncValueToWebviewInput(wv, finalValue, finalValue.length);
  try {
    wv.focus?.();
  } catch {
    // ignore
  }

  if (!hadDomInput && finalValue && typeof wv.sendInputEvent === 'function') {
    // Fallback for canvas/custom inputs: replay characters directly via Chromium input events
    for (const ch of finalValue) {
      try {
        wv.sendInputEvent({ type: 'keyDown', keyCode: ch });
        wv.sendInputEvent({ type: 'char', keyCode: ch });
        wv.sendInputEvent({ type: 'keyUp', keyCode: ch });
      } catch {
        break;
      }
    }
  }

  if (typeof wv.executeJavaScript === 'function') {
    await wv
      .executeJavaScript(`
        (() => {
          try {
            const el = window.__reecesOskEl;
            if (el && el.isConnected) {
              el.focus?.();
              const downEv = new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true });
              const pressEv = new KeyboardEvent('keypress', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true });
              const upEv = new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true });
              el.dispatchEvent(downEv);
              el.dispatchEvent(pressEv);
              el.dispatchEvent(upEv);
              const form = el.form || el.closest?.('form');
              if (form) {
                if (typeof form.requestSubmit === 'function') form.requestSubmit();
                else form.submit?.();
              }
            }
          } catch {}
        })();
      `)
      .catch(() => undefined);
  }

  if (typeof wv.sendInputEvent === 'function') {
    try {
      wv.sendInputEvent({ type: 'keyDown', keyCode: 'Return' });
      wv.sendInputEvent({ type: 'keyUp', keyCode: 'Return' });
    } catch {
      // ignore
    }
  }
}
