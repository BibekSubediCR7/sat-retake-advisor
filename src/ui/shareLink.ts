// Share links: the report's inputs in the URL fragment (#r=…). Fragments are never sent to a
// server, and the link holds no name. Opening one shows the report without saving anything.
import { APPLICANT_TYPES, ENTRY_YEARS, ROUNDS, type StudentInput } from '../logic';
import type { AttemptDraft, FormState } from './form/formState';

const PREFIX = '#r=';
const MAX_HASH = 2000;

type Packed = {
  v: 1;
  s: [number, number]; // best sitting R&W, Math
  n: number; // times taken
  a: [number, number, string?][]; // other test dates: R&W, Math, "YYYY-MM"
  y: number;
  t: string;
  c: string | null;
  k: string[]; // school ids
  r: string;
};

function toBase64Url(s: string): string {
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(s: string): string {
  const b = s.replace(/-/g, '+').replace(/_/g, '/');
  return atob(b + '='.repeat((4 - (b.length % 4)) % 4));
}

export function encodeShare(input: StudentInput): string {
  const p: Packed = {
    v: 1,
    s: [input.latest.rw, input.latest.math],
    n: input.sittings,
    a: input.pastAttempts.map((x) => (x.testMonth ? [x.rw, x.math, x.testMonth] : [x.rw, x.math])),
    y: input.entryYear,
    t: input.applicantType,
    c: input.country,
    k: input.schoolIds,
    r: input.round,
  };
  return PREFIX + toBase64Url(JSON.stringify(p));
}

const int = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 1600;

/**
 * Reads a share fragment. Returns null for anything that isn't a well-formed v1 link; the
 * caller still runs validateInput, which checks the ranges and the school list.
 */
export function decodeShare(hash: string): StudentInput | null {
  if (!hash.startsWith(PREFIX) || hash.length > MAX_HASH) return null;
  let p: Partial<Packed>;
  try {
    p = JSON.parse(fromBase64Url(hash.slice(PREFIX.length))) as Partial<Packed>;
  } catch {
    return null;
  }
  if (!p || typeof p !== 'object' || p.v !== 1) return null;
  if (!Array.isArray(p.s) || p.s.length !== 2 || !p.s.every(int) || !int(p.n)) return null;
  if (!Array.isArray(p.a) || p.a.length > 5) return null;
  for (const a of p.a) {
    if (!Array.isArray(a) || a.length < 2 || a.length > 3 || !int(a[0]) || !int(a[1])) return null;
    if (a.length === 3 && (typeof a[2] !== 'string' || !/^\d{4}-\d{2}$/.test(a[2]))) return null;
  }
  if (!ENTRY_YEARS.includes(p.y as never) || !APPLICANT_TYPES.includes(p.t as never)) return null;
  if (!ROUNDS.includes(p.r as never)) return null;
  if (p.c !== null && (typeof p.c !== 'string' || !/^[A-Z]{2}$/.test(p.c))) return null;
  if (!Array.isArray(p.k) || p.k.length > 15 || !p.k.every((k) => typeof k === 'string' && /^[a-z0-9-]{1,60}$/.test(k))) {
    return null;
  }
  const [rw, math] = p.s;
  return {
    latest: { total: rw + math, rw, math },
    pastAttempts: p.a.map(([r, m, t]) => (t ? { rw: r, math: m, testMonth: t } : { rw: r, math: m })),
    sittings: p.n,
    entryYear: p.y as StudentInput['entryYear'],
    applicantType: p.t as StudentInput['applicantType'],
    country: p.c ?? null,
    round: p.r as StudentInput['round'],
    schoolIds: p.k,
  };
}

/** Back to the form's raw strings, so a shared report can be edited and re-checked. */
export function inputToForm(input: StudentInput): FormState {
  return {
    rw: String(input.latest.rw),
    math: String(input.latest.math),
    sittings: String(input.sittings),
    attempts: input.pastAttempts.map(
      (a, i): AttemptDraft => ({
        key: i + 1,
        rw: String(a.rw),
        math: String(a.math),
        year: a.testMonth?.slice(0, 4) ?? '',
        month: a.testMonth?.slice(5, 7) ?? '',
      }),
    ),
    entryYear: String(input.entryYear) as FormState['entryYear'],
    applicantType: input.applicantType,
    country: input.country ?? '',
  };
}
