// "Remember my scores and schools on this device": opt-in, localStorage only, never sent anywhere.
import { ROUNDS, type Round } from '../logic';
import { emptyForm, type AttemptDraft, type FormState } from './form/formState';

const KEY = 'sra.saved.v1';

export interface SavedInputs {
  form: FormState;
  schoolIds: string[];
  round: Round;
}

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function safeStorage(): Store | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

const isStr = (v: unknown, max = 20): v is string => typeof v === 'string' && v.length <= max;

function readAttempt(v: unknown, i: number): AttemptDraft | null {
  if (!v || typeof v !== 'object') return null;
  const a = v as Record<string, unknown>;
  if (![a.rw, a.math, a.month, a.year].every((x) => isStr(x))) return null;
  return { key: i + 1, rw: a.rw as string, math: a.math as string, month: a.month as string, year: a.year as string };
}

/** Checks the stored shape field by field; anything unexpected means "nothing saved". */
export function parseSaved(raw: string | null): SavedInputs | null {
  if (!raw || raw.length > 10_000) return null;
  let d: unknown;
  try {
    d = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!d || typeof d !== 'object') return null;
  const o = d as Record<string, unknown>;
  const f = o.form as Record<string, unknown> | undefined;
  if (o.v !== 1 || !f || typeof f !== 'object') return null;
  if (!['rw', 'math', 'sittings', 'entryYear', 'applicantType', 'country'].every((k) => isStr(f[k]))) return null;
  if (!Array.isArray(f.attempts) || f.attempts.length > 5) return null;
  const attempts = f.attempts.map(readAttempt);
  if (attempts.some((a) => a === null)) return null;
  if (!Array.isArray(o.schoolIds) || o.schoolIds.length > 15 || !o.schoolIds.every((s) => isStr(s, 60))) return null;
  if (!ROUNDS.includes(o.round as Round)) return null;
  if (!['', '2027', '2028', '2029'].includes(f.entryYear as string)) return null;
  if (!['', 'domestic', 'international'].includes(f.applicantType as string)) return null;
  return {
    form: {
      ...emptyForm,
      rw: f.rw as string,
      math: f.math as string,
      sittings: f.sittings as string,
      attempts: attempts as AttemptDraft[],
      entryYear: f.entryYear as FormState['entryYear'],
      applicantType: f.applicantType as FormState['applicantType'],
      country: f.country as string,
    },
    schoolIds: o.schoolIds as string[],
    round: o.round as Round,
  };
}

export function loadSaved(storage: Store | null = safeStorage()): SavedInputs | null {
  try {
    const saved = parseSaved(storage?.getItem(KEY) ?? null);
    if (!saved) storage?.removeItem(KEY);
    return saved;
  } catch {
    return null;
  }
}

export function saveInputs(data: SavedInputs, storage: Store | null = safeStorage()): void {
  try {
    storage?.setItem(KEY, JSON.stringify({ v: 1, ...data }));
  } catch {
    // storage full or blocked: remembering is best-effort
  }
}

export function clearSaved(storage: Store | null = safeStorage()): void {
  try {
    storage?.removeItem(KEY);
  } catch {
    // nothing to clear
  }
}
