import { useEffect, useState } from 'react';
import { HeartHandshake, X } from 'lucide-react';
import { site } from '../config/site';
import { ExternalLink } from './parts/ExternalLink';
import { monoLabel, primaryButton } from './parts/styles';

const KEY = 'sra.supportNudge';
/** After it is closed (or the donate link is used), it stays away this long on this device. */
const QUIET_DAYS = 14;

function closedRecently(now: number): boolean {
  try {
    const at = Number(window.localStorage.getItem(KEY));
    return Number.isFinite(at) && at > 0 && now - at < QUIET_DAYS * 86_400_000;
  } catch {
    return false;
  }
}

function remember(now: number) {
  try {
    window.localStorage.setItem(KEY, String(now));
  } catch {
    // Private mode: it may show again next visit, which is fine.
  }
}

/**
 * A small "Support this tool" box in the corner, shown once `delayMs` after the page opens.
 * Not modal and never takes focus; it closes with X, "Not now" or Escape.
 */
export function SupportNudge({ delayMs = 10_000 }: { delayMs?: number }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!site.supportUrl || closedRecently(Date.now())) return;
    const t = window.setTimeout(() => setOpen(true), delayMs);
    return () => window.clearTimeout(t);
  }, [delayMs]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  function close() {
    remember(Date.now());
    setOpen(false);
  }

  if (!open || !site.supportUrl) return null;
  return (
    <aside
      aria-labelledby="support-nudge-title"
      className="fixed inset-x-3 bottom-3 z-40 border-4 border-double border-ink bg-paper-light p-4 text-ink shadow-[4px_4px_0_0_rgba(26,22,17,0.25)] sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-[22rem] print:hidden"
    >
      <div className="flex items-start justify-between gap-2">
        <h2 id="support-nudge-title" className="pt-2 font-scoreDisplay text-xl font-bold">
          Support this tool
        </h2>
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="-mr-2 -mt-2 flex min-h-[44px] min-w-[44px] items-center justify-center hover:bg-paper"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      <p className="mt-1 text-base text-ink-soft">
        It&rsquo;s free, with no ads. A small donation helps me update every school&rsquo;s numbers each year.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <ExternalLink href={site.supportUrl} className={`${primaryButton} bg-seal-red hover:bg-ink`} onClick={close}>
          <HeartHandshake size={18} aria-hidden="true" /> Donate
          <span className="sr-only"> on {site.supportPlatform}</span>
        </ExternalLink>
        <button type="button" onClick={close} className={`${monoLabel} min-h-[44px] px-2 text-ink-muted underline`}>
          Not now
        </button>
      </div>
    </aside>
  );
}
