// jsdom gaps used by the UI: <dialog>, scrollIntoView, matchMedia.
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup();
  // "Remember on this device" and share links must not leak between tests.
  if (typeof window !== 'undefined') {
    window.localStorage?.clear();
    if (window.location.hash) window.history.replaceState(null, '', window.location.pathname);
  }
});

if (typeof window !== 'undefined') {
  // Newer Node versions shadow jsdom's localStorage with an unusable global; use a simple in-memory one.
  if (!globalThis.localStorage || typeof globalThis.localStorage.getItem !== 'function') {
    const m = new Map<string, string>();
    const store: Storage = {
      get length() {
        return m.size;
      },
      clear: () => m.clear(),
      getItem: (k) => m.get(k) ?? null,
      key: (i) => [...m.keys()][i] ?? null,
      removeItem: (k) => void m.delete(k),
      setItem: (k, v) => void m.set(k, String(v)),
    };
    Object.defineProperty(globalThis, 'localStorage', { value: store, configurable: true });
    Object.defineProperty(window, 'localStorage', { value: store, configurable: true });
  }
  const proto = window.HTMLDialogElement?.prototype;
  if (proto && !proto.showModal) {
    proto.showModal = function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    proto.close = function (this: HTMLDialogElement) {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    };
  }
  window.HTMLElement.prototype.scrollIntoView ??= function () {};
  window.matchMedia ??= ((q: string) => ({
    matches: false,
    media: q,
    onchange: null,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
}
