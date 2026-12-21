import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Mail, X } from 'lucide-react';
import { sendSchoolSuggestion } from '../backend';
import { SAVING_ENABLED, site } from '../config/site';
import { STATES } from '../data/geo';
import {
  emptySuggestion,
  MAX_SUGGESTION_NAME,
  MAX_SUGGESTION_URL,
  validateSuggestion,
  type SuggestionDraft,
} from '../logic/schoolSuggestion';
import { Field } from './parts/Field';
import { fieldControl, monoLabel, primaryButton, secondaryButton } from './parts/styles';

type SendState = 'idle' | 'sending' | 'sent' | 'failed' | 'not-saving';

/** mailto: link with the school filled in. Built only on click, so the address never sits in the page. */
export function suggestionMailto(email: string, schoolName: string): string {
  const name = schoolName.trim().replace(/\s+/g, ' ').slice(0, MAX_SUGGESTION_NAME);
  const subject = name ? `School suggestion: ${name}` : 'School suggestion for SAT Retake Advisor';
  const body = `Please add ${name || 'this school'} to SAT Retake Advisor.\n\n`;
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

const STATE_CODES = Object.keys(STATES).sort((a, b) => STATES[a]!.name.localeCompare(STATES[b]!.name));

/** "Suggest a school": name, optional state and website. Saved to Firestore when saving is configured. */
export function SuggestSchoolDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState<SuggestionDraft>(emptySuggestion);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<SendState>('idle');

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      setDraft(emptySuggestion());
      setErrors({});
      setState('idle');
      if (typeof d.showModal === 'function') d.showModal();
      else d.setAttribute('open', '');
    } else if (!open && d.open) {
      d.close();
    }
  }, [open]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const found = validateSuggestion(draft, STATE_CODES);
    setErrors(found);
    if (Object.keys(found).length) {
      requestAnimationFrame(() => ref.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    if (!SAVING_ENABLED) {
      setState('not-saving');
      return;
    }
    setState('sending');
    try {
      await sendSchoolSuggestion(draft);
      setState('sent');
    } catch {
      setState('failed');
    }
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="suggest-school-title"
      onClose={onClose}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] border-4 border-double border-ink bg-paper-light p-0 text-ink backdrop:bg-ink/50"
    >
      <div className="flex items-start justify-between gap-3 border-b-4 border-double border-ink px-5 py-4">
        <div>
          <p className={`${monoLabel} text-ink-muted`}>Missing a school?</p>
          <h2 id="suggest-school-title" className="mt-1 font-scoreDisplay text-xl font-bold">
            Suggest a school to add
          </h2>
        </div>
        <button
          type="button"
          onClick={() => ref.current?.close()}
          aria-label="Close"
          className="flex min-h-[44px] min-w-[44px] items-center justify-center text-ink hover:bg-paper"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      {state === 'sent' || state === 'not-saving' ? (
        <div className="space-y-4 px-5 py-5" role="status">
          <p className="text-base">
            {state === 'sent'
              ? 'Thank you. We’ll add it once we’ve read its official data.'
              : 'Suggestions open soon. Thank you.'}
          </p>
          <button type="button" className={secondaryButton} onClick={() => ref.current?.close()}>
            Close
          </button>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4 px-5 py-5">
          <Field label="School name" error={errors['name']}>
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                type="text"
                maxLength={MAX_SUGGESTION_NAME}
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                aria-invalid={invalid}
                aria-describedby={describedBy}
                className={fieldControl}
              />
            )}
          </Field>
          <Field label="State (optional)" error={errors['state']}>
            {({ id, describedBy, invalid }) => (
              <select
                id={id}
                value={draft.state}
                onChange={(e) => setDraft({ ...draft, state: e.target.value })}
                aria-invalid={invalid}
                aria-describedby={describedBy}
                className={fieldControl}
              >
                <option value="">Choose…</option>
                {STATE_CODES.map((s) => (
                  <option key={s} value={s}>
                    {STATES[s]!.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="School website (optional)" error={errors['website']}>
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                type="url"
                inputMode="url"
                maxLength={MAX_SUGGESTION_URL}
                placeholder="https://"
                value={draft.website}
                onChange={(e) => setDraft({ ...draft, website: e.target.value })}
                aria-invalid={invalid}
                aria-describedby={describedBy}
                className={fieldControl}
              />
            )}
          </Field>
          <p className="text-sm text-ink-muted">Please don&rsquo;t include your name or any personal details.</p>
          {state === 'failed' && (
            <p role="alert" className="text-sm font-semibold text-seal-red">
              Couldn&rsquo;t send right now. Please try again later.
            </p>
          )}
          <button type="submit" className={`${primaryButton} w-full`} disabled={state === 'sending'}>
            {state === 'sending' ? 'Sending…' : 'Send suggestion'}
          </button>
          {site.contactEmail && (
            <div className="space-y-2 border-t border-dashed border-rule pt-4">
              <p className="text-base text-ink-soft">Or email me, so I see your request sooner.</p>
              <button
                type="button"
                className={`${secondaryButton} w-full`}
                onClick={() => {
                  if (site.contactEmail) window.location.href = suggestionMailto(site.contactEmail, draft.name);
                }}
              >
                <Mail size={18} aria-hidden="true" /> Email me
              </button>
            </div>
          )}
        </form>
      )}
    </dialog>
  );
}
