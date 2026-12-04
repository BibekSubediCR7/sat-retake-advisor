import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Plus, Search } from 'lucide-react';
import { countries } from '../../data/countries';
import type { AppSchool } from '../../data/schema';
import {
  MAX_PAST_ATTEMPTS,
  MAX_SITTINGS,
  validateFinderInput,
  validateInput,
  type FieldError,
  type FinderInput,
  type Round,
  type StudentInput,
} from '../../logic';
import { Field } from '../parts/Field';
import { Section } from '../parts/Section';
import { fieldControl, linkButton, monoLabel, primaryButton, secondaryButton } from '../parts/styles';
import { emptyForm, toFinderInput, toStudentInput, type AttemptDraft, type FormState } from './formState';
import { SchoolPicker } from './SchoolPicker';

interface CandidateFormProps {
  schools: readonly AppSchool[];
  knownIds: ReadonlySet<string>;
  today: string;
  /** The round picked in the report's ED / EA / RD switch (RD until the student changes it). */
  round: Round;
  onSubmit: (input: StudentInput) => void;
  /** The chosen schools: kept in App so the school finder can add to them. */
  schoolIds: string[];
  onSchoolIdsChange: (ids: string[]) => void;
  /** "Find schools for my score": runs with only scores, start year and applicant type. */
  onFind: (input: FinderInput) => void;
  /** Shown under the submit button (e.g. the anonymous-saving notice in M4). */
  notice?: string | null;
  /** Starting values: restored from this device or opened from a share link. */
  initial?: FormState;
  /** Every edit, so App can remember the form on this device when asked to. */
  onFormChange?: (form: FormState) => void;
  /** "Remember my scores and schools on this device" (opt-in). */
  remember: boolean;
  onRememberChange: (on: boolean) => void;
  /** Shown at the top when the form was filled from this device or a share link. */
  restoredFrom?: 'device' | 'share' | null;
  /** Clears what this device remembers and empties the form. */
  onForget: () => void;
}

const ENTRY_OPTIONS = [
  ['2027', 'Fall 2027'],
  ['2028', 'Fall 2028'],
  ['2029', 'Fall 2029 or later'],
] as const;

const APPLICANT_OPTIONS = [
  ['domestic', 'Domestic (US citizen or permanent resident)'],
  ['international', 'International'],
] as const;

const SITTING_OPTIONS = Array.from({ length: MAX_SITTINGS }, (_, i) => {
  const n = i + 1;
  return [String(n), n === MAX_SITTINGS ? `${n} or more` : n === 1 ? 'Once' : `${n} times`] as const;
});

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Readable names for the error list at the top of the form. */
function fieldName(field: string): string {
  const m = /^pastAttempts\.(\d+)\.(rw|math|testMonth)$/.exec(field);
  if (m) {
    const part = { rw: 'R&W', math: 'Math', testMonth: 'month and year' }[m[2] as 'rw' | 'math' | 'testMonth'];
    return `Other test date ${Number(m[1]) + 1}, ${part}`;
  }
  return (
    {
      'latest.rw': 'Best sitting, R&W',
      'latest.math': 'Best sitting, Math',
      'latest.total': 'Best sitting',
      sittings: 'Times taken',
      pastAttempts: 'Other test dates',
      entryYear: 'Start college',
      applicantType: 'Applicant type',
      country: 'Country',
      round: 'Application round',
      schoolIds: 'Schools',
    }[field] ?? field
  );
}

/** Where a field's error sends the student: the total has no box of its own, so it goes to R&W. */
const FOCUS_KEY: Record<string, string> = { 'latest.total': 'latest.rw' };

/** "I. Candidate details": scores, other test dates, context and schools (FR-1, FR-2). */
export function CandidateForm({
  schools,
  knownIds,
  today,
  round,
  onSubmit,
  schoolIds,
  onSchoolIdsChange,
  onFind,
  notice,
  initial,
  onFormChange,
  remember,
  onRememberChange,
  restoredFrom,
  onForget,
}: CandidateFormProps) {
  const [form, setForm] = useState<FormState>(initial ?? emptyForm);
  const [errors, setErrors] = useState<FieldError[]>([]);
  const nextKey = useRef(Math.max(0, ...(initial?.attempts ?? []).map((a) => a.key)) + 1);
  const rememberId = useId();
  useEffect(() => {
    onFormChange?.(form);
  }, [form, onFormChange]);
  const formRef = useRef<HTMLFormElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);

  /** Clears errors for a field (and its children) as soon as the student edits it. */
  const clearErrors = (...prefixes: string[]) =>
    setErrors((list) => {
      const next = list.filter((e) => !prefixes.some((p) => e.field === p || e.field.startsWith(`${p}.`)));
      return next.length === list.length ? list : next;
    });
  const ERROR_KEY: Partial<Record<keyof FormState, string>> = { rw: 'latest.rw', math: 'latest.math' };
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    clearErrors(ERROR_KEY[key] ?? key);
    if (key === 'rw' || key === 'math') clearErrors('latest.total');
    if (key === 'attempts') clearErrors('sittings');
  };
  const setAttempt = (key: number, patch: Partial<AttemptDraft>) => {
    setForm((f) => ({ ...f, attempts: f.attempts.map((a) => (a.key === key ? { ...a, ...patch } : a)) }));
    const i = form.attempts.findIndex((a) => a.key === key);
    const fields = Object.keys(patch).map((k) => (k === 'month' || k === 'year' ? 'testMonth' : k));
    clearErrors(...fields.map((k) => `pastAttempts.${i}.${k}`));
  };
  const err = (field: string) => errors.find((e) => e.field === field)?.message;

  function focusField(field: string) {
    const box = formRef.current?.querySelector(`[data-field="${FOCUS_KEY[field] ?? field}"]`);
    const control = box?.querySelector<HTMLElement>('input, select, button') ?? null;
    control?.scrollIntoView?.({ block: 'center' });
    control?.focus({ preventScroll: true });
  }

  /** Shows the problems found; true when there are none. */
  function report(found: FieldError[]): boolean {
    setErrors(found);
    if (!found.length) return true;
    // Move to the list of problems at the top, once React has rendered it.
    requestAnimationFrame(() => {
      summaryRef.current?.scrollIntoView?.({ block: 'start' });
      summaryRef.current?.focus({ preventScroll: true });
    });
    return false;
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const input = toStudentInput(form, round, schoolIds);
    if (report(validateInput(input, knownIds, today))) onSubmit(input);
  }

  function find() {
    const input = toFinderInput(form);
    if (report(validateFinderInput(input, today))) onFind(input);
  }

  const rw = Number(form.rw);
  const math = Number(form.math);
  const bothSections = form.rw.trim() !== '' && form.math.trim() !== '' && Number.isFinite(rw + math);
  const thisYear = Number(today.slice(0, 4));
  const years = Array.from({ length: 5 }, (_, i) => String(thisYear - i));

  return (
    <Section id="candidate" numeral="I" title="Candidate details" kicker="Form SRA-1 · Should I retake?">
      <form ref={formRef} onSubmit={submit} noValidate className="space-y-7">
        {restoredFrom && (
          <p className="border border-dashed border-rule bg-paper-light px-3 py-2 text-sm text-ink-soft" role="status">
            {restoredFrom === 'device'
              ? 'Your details were restored from this device.'
              : 'Filled in from a share link. Nothing from it is saved.'}
            {restoredFrom === 'device' && (
              <>
                {' '}
                <button type="button" className={linkButton} onClick={onForget}>
                  Forget my details
                </button>
              </>
            )}
          </p>
        )}
        {errors.length > 0 && (
          <div
            ref={summaryRef}
            tabIndex={-1}
            role="alert"
            aria-labelledby="form-errors-title"
            className="border-2 border-seal-red bg-paper-light p-4 focus:outline-none focus-visible:outline-3 focus-visible:outline-seal-red"
          >
            <p id="form-errors-title" className="font-scoreSerif text-lg font-bold text-seal-red">
              Please fix {errors.length === 1 ? 'this' : `these ${errors.length} things`} first:
            </p>
            <ul className="mt-2 space-y-1 pl-0">
              {errors.map((e) => (
                <li key={e.field} className="list-none">
                  <button
                    type="button"
                    onClick={() => focusField(e.field)}
                    className="min-h-[44px] text-left text-base text-ink underline decoration-seal-red underline-offset-4 hover:text-seal-red"
                  >
                    <strong>{fieldName(e.field)}:</strong> {e.message}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <fieldset>
          <legend className={`${monoLabel} mb-3 text-seal-red`}>Your best SAT sitting</legend>
          <p className="-mt-2 mb-3 text-sm text-ink-muted">
            The test date with your highest total. Reading and Writing (R&amp;W) and Math are 200–800 each.
          </p>
          <div className="grid grid-cols-2 gap-3">
            {(['rw', 'math'] as const).map((k) => (
              <Field key={k} name={`latest.${k}`} label={k === 'rw' ? 'R&W' : 'Math'} error={err(`latest.${k}`)}>
                {({ id, describedBy, invalid }) => (
                  <input
                    id={id}
                    type="number"
                    inputMode="numeric"
                    min={200}
                    max={800}
                    step={10}
                    placeholder="200–800"
                    value={form[k]}
                    onChange={(e) => set(k, e.target.value)}
                    aria-invalid={invalid}
                    aria-describedby={describedBy}
                    className={`${fieldControl} text-lg`}
                  />
                )}
              </Field>
            ))}
          </div>
          <p className="mt-3 text-base text-ink-soft" aria-live="polite">
            Total: <strong className="text-lg text-ink">{bothSections ? rw + math : '—'}</strong>
            <span className="text-sm text-ink-muted"> (R&amp;W + Math, worked out for you)</span>
          </p>
          {err('latest.total') && <p className="mt-1 text-sm font-semibold text-seal-red">{err('latest.total')}</p>}
          <Field name="sittings" label="Times you have taken the SAT" error={err('sittings')} className="mt-4">
            {({ id, describedBy, invalid }) => (
              <select
                id={id}
                value={form.sittings}
                onChange={(e) => set('sittings', e.target.value)}
                aria-invalid={invalid}
                aria-describedby={describedBy}
                className={fieldControl}
              >
                <option value="">Choose…</option>
                {SITTING_OPTIONS.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </fieldset>

        <fieldset data-field="pastAttempts">
          <legend className={`${monoLabel} mb-3 text-seal-red`}>Other test dates (optional)</legend>
          <p className="-mt-2 mb-3 text-sm text-ink-muted">
            Scored higher in R&amp;W or Math on another date? Add it. Schools that superscore combine your best section
            scores from different dates.
          </p>
          {err('pastAttempts') && <p className="mb-2 text-sm font-semibold text-seal-red">{err('pastAttempts')}</p>}
          <ol className="space-y-3">
            {form.attempts.map((a, i) => (
              <li key={a.key} className="border border-dashed border-rule p-3">
                <div className="flex items-center justify-between">
                  <p className={`${monoLabel} text-ink-soft`}>Test date {i + 2}</p>
                  <button
                    type="button"
                    className={linkButton}
                    onClick={() => set('attempts', form.attempts.filter((x) => x.key !== a.key))}
                    aria-label={`Remove test date ${i + 2}`}
                  >
                    Remove
                  </button>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  {(['rw', 'math'] as const).map((k) => (
                    <Field
                      key={k}
                      name={`pastAttempts.${i}.${k}`}
                      label={k === 'rw' ? 'R&W' : 'Math'}
                      error={err(`pastAttempts.${i}.${k}`)}
                    >
                      {({ id, describedBy, invalid }) => (
                        <input
                          id={id}
                          type="number"
                          inputMode="numeric"
                          min={200}
                          max={800}
                          step={10}
                          placeholder="200–800"
                          value={a[k]}
                          onChange={(e) => setAttempt(a.key, { [k]: e.target.value })}
                          aria-invalid={invalid}
                          aria-describedby={describedBy}
                          className={fieldControl}
                        />
                      )}
                    </Field>
                  ))}
                  <Field name={`pastAttempts.${i}.testMonth`} label="Month (optional)" error={err(`pastAttempts.${i}.testMonth`)}>
                    {({ id, describedBy, invalid }) => (
                      <select
                        id={id}
                        value={a.month}
                        onChange={(e) => setAttempt(a.key, { month: e.target.value })}
                        aria-invalid={invalid}
                        aria-describedby={describedBy}
                        className={fieldControl}
                      >
                        <option value="">Month…</option>
                        {MONTHS.map((m, j) => (
                          <option key={m} value={String(j + 1).padStart(2, '0')}>
                            {m}
                          </option>
                        ))}
                      </select>
                    )}
                  </Field>
                  <Field label="Year (optional)">
                    {({ id, describedBy }) => (
                      <select
                        id={id}
                        value={a.year}
                        onChange={(e) => setAttempt(a.key, { year: e.target.value })}
                        aria-invalid={Boolean(err(`pastAttempts.${i}.testMonth`))}
                        aria-describedby={describedBy}
                        className={fieldControl}
                      >
                        <option value="">Year…</option>
                        {years.map((y) => (
                          <option key={y} value={y}>
                            {y}
                          </option>
                        ))}
                      </select>
                    )}
                  </Field>
                </div>
              </li>
            ))}
          </ol>
          {form.attempts.length < MAX_PAST_ATTEMPTS && (
            <button
              type="button"
              className={`${secondaryButton} mt-3 w-full border-dashed`}
              onClick={() =>
                set('attempts', [...form.attempts, { key: nextKey.current++, rw: '', math: '', month: '', year: '' }])
              }
            >
              <Plus size={16} aria-hidden="true" /> Add another test date
            </button>
          )}
        </fieldset>

        <fieldset>
          <legend className={`${monoLabel} mb-3 text-seal-red`}>About you</legend>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field name="entryYear" label="Start college in" error={err('entryYear')}>
              {({ id, describedBy, invalid }) => (
                <select
                  id={id}
                  value={form.entryYear}
                  onChange={(e) => set('entryYear', e.target.value as FormState['entryYear'])}
                  aria-invalid={invalid}
                  aria-describedby={describedBy}
                  className={fieldControl}
                >
                  <option value="">Choose…</option>
                  {ENTRY_OPTIONS.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field name="applicantType" label="Applicant type" error={err('applicantType')}>
              {({ id, describedBy, invalid }) => (
                <select
                  id={id}
                  value={form.applicantType}
                  onChange={(e) => {
                    set('applicantType', e.target.value as FormState['applicantType']);
                    clearErrors('country');
                  }}
                  aria-invalid={invalid}
                  aria-describedby={describedBy}
                  className={fieldControl}
                >
                  <option value="">Choose…</option>
                  {APPLICANT_OPTIONS.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            {form.applicantType === 'international' && (
              <Field name="country" label="Country" error={err('country')} className="sm:col-span-2">
                {({ id, describedBy, invalid }) => (
                  <select
                    id={id}
                    value={form.country}
                    onChange={(e) => set('country', e.target.value)}
                    aria-invalid={invalid}
                    aria-describedby={describedBy}
                    className={fieldControl}
                  >
                    <option value="">Choose…</option>
                    {countries.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
            )}
          </div>
        </fieldset>

        <fieldset data-field="schoolIds">
          <legend className={`${monoLabel} mb-3 text-seal-red`}>Schools you are applying to</legend>
          <SchoolPicker
            schools={schools}
            selected={schoolIds}
            onChange={(ids) => {
              onSchoolIdsChange(ids);
              clearErrors('schoolIds');
            }}
            error={err('schoolIds')}
          />
          <button type="button" className={`${secondaryButton} mt-3 w-full`} onClick={find}>
            <Search size={16} aria-hidden="true" /> Find schools for my score
          </button>
          <p className="mt-1 text-sm text-ink-muted">
            Not sure where to apply? Lists every school in this tool where your score is at or above its 25th
            percentile. Needs your best sitting, start year and applicant type.
          </p>
        </fieldset>

        <div>
          <button type="submit" className={`${primaryButton} w-full`}>
            Check my scores
          </button>
          {errors.length > 0 && (
            <p className="mt-2 text-center text-sm font-semibold text-seal-red">
              {errors.length === 1 ? '1 thing needs' : `${errors.length} things need`} fixing: see the list at the top of
              the form.
            </p>
          )}
          <p className="mt-2 text-center text-sm text-ink-muted">
            You pick Early Decision, Early Action or Regular Decision in the report.
          </p>
          <div className="mt-3 flex items-start gap-2">
            <input
              id={rememberId}
              type="checkbox"
              checked={remember}
              onChange={(e) => onRememberChange(e.target.checked)}
              aria-describedby={`${rememberId}-help`}
              className="mt-1 h-4 w-4 shrink-0 accent-seal-red"
            />
            <div>
              <label htmlFor={rememberId} className="text-base text-ink">
                Remember my scores and schools on this device
              </label>
              <p id={`${rememberId}-help`} className="text-sm text-ink-muted">
                Saved only in this browser, never sent anywhere. Don&rsquo;t use it on a shared computer.
              </p>
            </div>
          </div>
          {notice && <p className="mt-2 text-center text-sm text-ink-muted">{notice}</p>}
        </div>
      </form>
    </Section>
  );
}
