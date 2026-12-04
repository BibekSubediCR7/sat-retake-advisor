import type { ApplicantType, EntryYear, Round, Sitting, StudentInput } from '../../logic';

export interface AttemptDraft {
  key: number;
  rw: string;
  math: string;
  /** "01".."12" or "" */
  month: string;
  /** "2026" or "" */
  year: string;
}

/** What the form holds: raw strings, so half-typed values survive editing. */
export interface FormState {
  rw: string;
  math: string;
  /** "How many times have you taken the SAT?": "1".."6" or "". */
  sittings: string;
  attempts: AttemptDraft[];
  entryYear: `${EntryYear}` | '';
  applicantType: ApplicantType | '';
  country: string;
  schoolIds: string[];
}

export const emptyForm: FormState = {
  rw: '',
  math: '',
  sittings: '',
  attempts: [],
  entryYear: '',
  applicantType: '',
  country: '',
  schoolIds: [],
};

/** Empty or non-numeric text becomes NaN, which validateInput reports as "Enter your … score". */
function num(s: string): number {
  return s.trim() === '' ? Number.NaN : Number(s);
}

/** "YYYY-MM", a half-filled value that validation rejects ("2026-", "-03"), or nothing. */
function testMonth(a: AttemptDraft): Pick<Sitting, 'testMonth'> {
  return a.month || a.year ? { testMonth: `${a.year}-${a.month}` } : {};
}

/** The round isn't asked in the form: the report has an ED / EA / RD switch. */
export function toStudentInput(f: FormState, round: Round): StudentInput {
  const rw = num(f.rw);
  const math = num(f.math);
  return {
    latest: { total: rw + math, rw, math },
    pastAttempts: f.attempts.map((a) => ({ rw: num(a.rw), math: num(a.math), ...testMonth(a) })),
    sittings: num(f.sittings),
    entryYear: Number(f.entryYear) as EntryYear,
    applicantType: f.applicantType as ApplicantType,
    country: f.applicantType === 'international' ? f.country : null,
    round,
    schoolIds: f.schoolIds,
  };
}
