// Data schema for data/schools.json and data/sat-dates.json.
// Used by scripts/check-data.ts and src/data/data.test.ts only. The app imports
// the types (type-only imports are erased), so zod never ships in the bundle.

import { z } from 'zod';
import { STATES } from './geo';

/**
 * Printed values (CDS, or the listed third-party site) that are not multiples of 10. Kept exactly as printed and
 * listed in docs/CHECKLIST.md §2 for a human to confirm. Key: `${id}.${section}.${pct}`.
 */
export const knownOddValues: ReadonlySet<string> = new Set([
  'columbia.rw.p75',
  'uw.total.p75',
  'boston-college.rw.p50',
  'uiuc.total.p50',
  'georgetown.total.p25',
  'pomona.rw.p50',
  'jhu.total.p75',
  // Printed this way in the 2025-26 CDS (read via Quadfile, 2026-12-04):
  'colorado-mines.total.p25', // 1115
  'colorado-mines.total.p75', // 1425
  'colorado-mines.rw.p25', // 575
  'colorado-mines.rw.p75', // 725
  'gonzaga.total.p75', // 1383
  'chapman.total.p25', // 1255
  'davidson.rw.p75', // 755
  'davidson.math.p25', // 695
  'delaware.rw.p25', // 623 (official 2025-26 CDS, checked on the page image)
  'njit.total.p25', // 1235 (official 2024-25 CDS spreadsheet, C9)
  'vcu.rw.p50', // 595 (official 2025-26 CDS, C9; checked on the page image)
  // Listed this way on BigFuture (College Board), read 2026-12-04:
  'smith.total.p25', // 1408
  'smith.rw.p25', // 718
  'rutgers-camden.total.p75', // 1255
  'rutgers-camden.rw.p75', // 625
]);

export const testPolicyValue = z.enum([
  'required',
  'optional',
  'test-blind',
  'required-with-alternatives',
  'not-announced',
]);
export const superscoreValue = z.enum(['yes', 'no', 'not stated', 'n/a']);
export const scoreSendingValue = z.enum([
  'score-choice',
  'all-scores-required',
  'all-scores-recommended',
  'not stated',
  'n/a',
]);
export const selfReportingValue = z.enum(['yes', 'no', 'not stated', 'n/a']);
export const testImportanceValue = z.enum(['very-important', 'important', 'considered', 'not-considered']);

// http:// is accepted (some official pages still use it) but reported as a warning.
const httpsUrl = z.string().regex(/^https?:\/\/\S+$/, 'must be an http(s):// URL');
const monthDay = z.string().regex(/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, 'must be MM-DD');
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'must be YYYY-MM-DD');
const dataYear = z.string().regex(/^\d{4}-\d{2}$/, 'must look like 2025-26');

const percentileRange = z.object({
  p25: z.number().int().nullable(),
  p50: z.number().int().nullable(),
  p75: z.number().int().nullable(),
});

const testPolicyEntry = z.object({
  fromEntryYear: z.number().int().min(2027),
  domestic: testPolicyValue,
  international: testPolicyValue,
  source: httpsUrl.nullable(),
  note: z.string().min(1).optional(),
});

export const schoolSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  category: z.enum(['national-university', 'liberal-arts-college', 'regional-university', 'regional-college']),
  /** Main campus, as listed on the school's BigFuture page (sources.location), read 2026-12-04. */
  location: z.object({
    city: z.string().min(1),
    state: z.string().refine((v) => v in STATES, 'must be a US state code or DC'),
  }),
  /** Rank in its US News 2027 list (category). null = not looked up yet; never guessed. */
  usNewsRank2027: z.number().int().positive().nullable(),
  admissions: z.object({
    applied: z.number().int().nonnegative().nullable(),
    admitted: z.number().int().nonnegative().nullable(),
    admitRate: z.number().min(0).max(1).nullable(),
  }),
  sat: z.object({
    total: percentileRange.nullable(),
    rw: percentileRange.nullable(),
    math: percentileRange.nullable(),
  }),
  pctSubmittingSAT: z.number().min(0).max(100).nullable(),
  /** CDS C7 "Standardized test scores" row, as checked by the school. null = not read yet. */
  testImportance: testImportanceValue.nullable(),
  dataYear: dataYear.nullable(),
  entryTerm: z.string().nullable(),
  testPolicy: z.array(testPolicyEntry).min(1),
  superscore: superscoreValue,
  scoreSending: scoreSendingValue,
  selfReporting: selfReportingValue,
  deadlines: z.object({
    ED: z.array(monthDay).nullable(),
    EA: monthDay.nullable(),
    eaType: z.string().nullable(),
    RD: monthDay.nullable(),
  }),
  sources: z.object({
    cds: httpsUrl.nullable(),
    policy: z.array(z.object({ url: httpsUrl, appliesTo: z.string() })).min(1),
    /** Further sources the values came from (e.g. the compiled sheet's "Other sources"). */
    other: z.array(httpsUrl).optional(),
    /** Where city and state were read (the school's BigFuture page). */
    location: httpsUrl,
    /**
     * A widely used site (not the school's own) that supplied values the school's site and CDS
     * didn't (Bibek's decision, 2026-12-04). `fields` lists exactly which values came from it.
     */
    thirdParty: z
      .object({
        name: z.string().min(1),
        url: httpsUrl,
        readOn: isoDate,
        fields: z.array(z.enum(['sat.total', 'sat.rw', 'sat.math', 'admissions'])).min(1),
      })
      .optional(),
  }),
  status: z.object({
    /** compiled-sheet = imported from a shared compiled spreadsheet (2026-12-04, used with permission), to re-check against the official CDS later. */
    /** third-party = SAT ranges from sources.thirdParty, because the school publishes none we could find. */
    scores: z.enum(['official-cds-read', 'compiled-sheet', 'third-party', 'needs-official-check']),
    policy: z.enum(['official-site-read', 'needs-official-check']),
  }),
  verified: z.boolean(),
  meta: z.object({
    policyCycle: z.string().nullable(),
    recentChange: z.string().nullable(),
    superscoreQuote: z.unknown(),
    scoreSendingQuote: z.unknown(),
    notes: z.unknown(),
  }),
});

export const satDateSchema = z.object({
  testDate: isoDate,
  registrationDeadline: isoDate.nullable(),
  lateRegistrationDeadline: isoDate.nullable(),
  scoreRelease: isoDate.nullable(),
  status: z.enum(['confirmed', 'anticipated']),
  note: z.string().optional(),
});

export const satDatesFileSchema = z.object({
  checked: isoDate,
  appliesTo: z.string(),
  note: z.string(),
  sources: z.object({ dates: httpsUrl, scoreRelease: httpsUrl.optional() }),
  dates: z.array(satDateSchema).min(1),
});

export type School = z.infer<typeof schoolSchema>;
/** A school as the app loads it: evidence fields (meta) are stripped at build time. */
export type AppSchool = Omit<School, 'meta'>;
export type TestPolicyValue = z.infer<typeof testPolicyValue>;
export type TestPolicyEntry = z.infer<typeof testPolicyEntry>;
export type PercentileRange = z.infer<typeof percentileRange>;
export type SatDate = z.infer<typeof satDateSchema>;
export type SatDatesFile = z.infer<typeof satDatesFileSchema>;

export interface DataIssue {
  where: string;
  message: string;
}

const SCALE = { total: [400, 1600], rw: [200, 800], math: [200, 800] } as const;

function hasAnyScore(s: School): boolean {
  return (['total', 'rw', 'math'] as const).some((k) => {
    const r = s.sat[k];
    return r !== null && (r.p25 !== null || r.p50 !== null || r.p75 !== null);
  });
}

/** Rules zod can't express on one record: cross-field and cross-record checks. */
export function checkSchools(input: unknown): { errors: DataIssue[]; warnings: DataIssue[] } {
  const errors: DataIssue[] = [];
  const warnings: DataIssue[] = [];

  const parsed = z.array(z.unknown()).safeParse(input);
  if (!parsed.success) return { errors: [{ where: 'schools.json', message: 'must be an array' }], warnings };

  const seen = new Set<string>();
  parsed.data.forEach((raw, i) => {
    const r = schoolSchema.safeParse(raw);
    const label = (raw as { id?: unknown })?.id ?? `#${i}`;
    if (!r.success) {
      for (const issue of r.error.issues) {
        errors.push({ where: `${String(label)}.${issue.path.join('.')}`, message: issue.message });
      }
      return;
    }
    const s = r.data;
    const at = (path: string) => `${s.id}.${path}`;

    if (seen.has(s.id)) errors.push({ where: at('id'), message: 'duplicate id' });
    seen.add(s.id);

    const anyAdmissions = Object.values(s.admissions).some((v) => v !== null);
    const tp = s.sources.thirdParty;
    // A third-party site may not say which year its figures describe; the card shows the date read instead.
    if ((hasAnyScore(s) || anyAdmissions) && s.dataYear === null && !tp) {
      errors.push({ where: at('dataYear'), message: 'required when any score or admissions value is present' });
    }
    if (hasAnyScore(s) && s.sources.cds === null && !s.sources.other?.length && !tp) {
      errors.push({ where: at('sources.cds'), message: 'required (or sources.other) when any score is present' });
    }

    for (const k of ['total', 'rw', 'math'] as const) {
      const range = s.sat[k];
      if (!range) continue;
      const [lo, hi] = SCALE[k];
      for (const p of ['p25', 'p50', 'p75'] as const) {
        const v = range[p];
        if (v === null) continue;
        if (v < lo || v > hi) errors.push({ where: at(`sat.${k}.${p}`), message: `${v} outside ${lo}-${hi}` });
        if (v % 10 !== 0) {
          if (knownOddValues.has(`${s.id}.${k}.${p}`)) {
            warnings.push({ where: at(`sat.${k}.${p}`), message: `${v} kept as printed (CHECKLIST §2)` });
          } else {
            errors.push({ where: at(`sat.${k}.${p}`), message: `${v} is not a multiple of 10` });
          }
        }
      }
      const ordered = [range.p25, range.p50, range.p75].filter((v): v is number => v !== null);
      if (ordered.some((v, j) => j > 0 && v < ordered[j - 1]!)) {
        errors.push({ where: at(`sat.${k}`), message: 'percentiles out of order (p25 <= p50 <= p75)' });
      }
    }

    const policyUrls = new Set(s.sources.policy.map((p) => p.url));
    s.testPolicy.forEach((e, j) => {
      const where = at(`testPolicy.${j}`);
      if (j === 0 && e.fromEntryYear !== 2027) errors.push({ where, message: 'first entry must start at 2027' });
      const prev = s.testPolicy[j - 1];
      if (prev && e.fromEntryYear <= prev.fromEntryYear) {
        errors.push({ where, message: 'entries must be sorted by fromEntryYear, no duplicates' });
      }
      const announced = e.domestic !== 'not-announced' || e.international !== 'not-announced';
      if (announced) {
        if (e.source === null) errors.push({ where, message: 'announced policy needs a source URL' });
        else if (!policyUrls.has(e.source)) {
          errors.push({ where, message: 'source must be one of this school\'s sources.policy URLs' });
        }
      } else if (!e.note) {
        errors.push({ where, message: 'not-announced entry needs a note' });
      }
    });

    const tpSat = tp?.fields.some((f) => f.startsWith('sat.')) ?? false;
    if ((s.status.scores === 'third-party') !== tpSat) {
      errors.push({ where: at('status.scores'), message: 'third-party exactly when sources.thirdParty lists sat fields' });
    }
    if (tp) {
      warnings.push({ where: at('sources.thirdParty'), message: `${tp.fields.join(', ')} from ${tp.name}, not the school's own site` });
    }
    if (s.status.scores === 'compiled-sheet') {
      warnings.push({ where: at('status.scores'), message: 'from the compiled sheet; re-check against the official CDS' });
    }
    for (const u of new Set([s.sources.cds, ...s.sources.policy.map((p) => p.url), ...(s.sources.other ?? [])])) {
      if (u?.startsWith('http://')) warnings.push({ where: at('sources'), message: `insecure URL kept as recorded: ${u}` });
    }

    if (!s.verified) warnings.push({ where: at('verified'), message: 'not yet checked by a tutor-admin' });
    if (s.status.scores === 'needs-official-check') {
      warnings.push({ where: at('status.scores'), message: 'scores need an official CDS check' });
    }
  });

  return { errors, warnings };
}

export function checkSatDates(input: unknown): { errors: DataIssue[]; warnings: DataIssue[] } {
  const errors: DataIssue[] = [];
  const warnings: DataIssue[] = [];
  const r = satDatesFileSchema.safeParse(input);
  if (!r.success) {
    for (const issue of r.error.issues) {
      errors.push({ where: `sat-dates.${issue.path.join('.')}`, message: issue.message });
    }
    return { errors, warnings };
  }
  r.data.dates.forEach((d, i) => {
    const where = `sat-dates.dates.${i} (${d.testDate})`;
    const prev = r.data.dates[i - 1];
    if (prev && d.testDate <= prev.testDate) errors.push({ where, message: 'dates must be sorted, no duplicates' });
    if (d.status === 'confirmed' && (d.registrationDeadline === null || d.lateRegistrationDeadline === null)) {
      errors.push({ where, message: 'confirmed date needs registration deadlines' });
    }
    if (d.registrationDeadline && d.registrationDeadline >= d.testDate) {
      errors.push({ where, message: 'registration deadline must be before the test date' });
    }
    if (d.scoreRelease && d.scoreRelease <= d.testDate) {
      errors.push({ where, message: 'score release must be after the test date' });
    }
    if (d.status === 'anticipated') warnings.push({ where, message: 'anticipated, not yet confirmed' });
  });
  return { errors, warnings };
}
