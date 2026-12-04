import { describe, expect, it } from 'vitest';
import { findSchools, type FinderInput } from './finder';
import { makeSchool, realSchools } from './fixtures';
import { validateFinderInput } from './validate';

const input = (rw: number, math: number, extra: Partial<FinderInput> = {}): FinderInput => ({
  latest: { total: rw + math, rw, math },
  pastAttempts: [],
  entryYear: 2028,
  applicantType: 'domestic',
  ...extra,
});
const ids = (rows: { schoolId: string }[]) => rows.map((r) => r.schoolId);

describe('findSchools', () => {
  // Test University: 1400 / 1450 / 1500, admit rate 40%.
  it('counts the 25th percentile itself as fitting', () => {
    expect(ids(findSchools(input(700, 700), [makeSchool()]).fits)).toEqual(['test-u']);
    expect(ids(findSchools(input(700, 690), [makeSchool()]).below)).toEqual(['test-u']);
  });

  it('labels fits reach / target / safety with the card rules', () => {
    const fit = (rw: number, math: number, admitRate = 0.4) =>
      findSchools(input(rw, math), [makeSchool({ admissions: { applied: 1, admitted: 1, admitRate } })]).fits[0]
        ?.fitLabel;
    expect(fit(700, 720)).toBe('reach'); // 1420: above p25, below median
    expect(fit(720, 740)).toBe('target'); // 1460
    expect(fit(750, 750)).toBe('safety'); // 1500 at p75, admit rate 40%
    expect(fit(750, 750, 0.1)).toBe('reach'); // admit rate under 15%
  });

  it('uses the superscore only where the school superscores', () => {
    const past = { pastAttempts: [{ rw: 600, math: 790 }] };
    const yes = makeSchool({ id: 'yes', superscore: 'yes' });
    const no = makeSchool({ id: 'no', superscore: 'no' });
    const r = findSchools(input(700, 690, past), [yes, no]); // superscore 700 + 790 = 1490; best sitting 1390
    expect(ids(r.fits)).toEqual(['yes']);
    expect(ids(r.below)).toEqual(['no']);
  });

  it('puts test-blind (for this applicant type), unverified and no-total schools in their own lists', () => {
    const intlBlind = makeSchool({
      id: 'intl-blind',
      testPolicy: [{ fromEntryYear: 2027, domestic: 'required', international: 'test-blind', source: 'https://example.edu/testing' }],
    });
    const unverified = makeSchool({ id: 'unv', name: 'Unverified U', status: { scores: 'needs-official-check', policy: 'official-site-read' } });
    const noTotal = makeSchool({ id: 'no-total', name: 'No Total U', sat: { total: null, rw: null, math: null } });
    const schools = [intlBlind, unverified, noTotal];
    const dom = findSchools(input(750, 750), schools);
    expect(ids(dom.fits)).toEqual(['intl-blind']);
    expect(dom.noRange.map((r) => [r.schoolId, r.unverified])).toEqual([
      ['no-total', false],
      ['unv', true],
    ]);
    const intl = findSchools(input(750, 750, { applicantType: 'international' }), schools);
    expect(ids(intl.blind)).toEqual(['intl-blind']);
  });

  it('sorts fits safety → target → reach, then by rank (unranked last), then name', () => {
    const s = (id: string, rank: number | null, admitRate: number) =>
      makeSchool({ id, name: id, usNewsRank2027: rank, admissions: { applied: 1, admitted: 1, admitRate } });
    const r = findSchools(input(750, 750), [s('b', null, 0.5), s('a', null, 0.5), s('c', 5, 0.5), s('d', 1, 0.1)]);
    expect(ids(r.fits)).toEqual(['c', 'a', 'b', 'd']);
  });

  it('places every real school in exactly one list', () => {
    for (const applicantType of ['domestic', 'international'] as const) {
      for (const entryYear of [2027, 2028, 2029] as const) {
        const r = findSchools(input(690, 740, { applicantType, entryYear }), realSchools);
        const all = [...r.fits, ...r.below, ...r.blind, ...r.noRange].map((x) => x.schoolId);
        expect(new Set(all).size).toBe(realSchools.length);
        expect(all).toHaveLength(realSchools.length);
      }
    }
  });
});

describe('validateFinderInput', () => {
  it('needs only scores, start year and applicant type', () => {
    expect(validateFinderInput(input(700, 720), '2026-12-04')).toEqual([]);
    const bad = { ...input(Number.NaN, 720), entryYear: Number.NaN, applicantType: '' } as unknown as FinderInput;
    expect(validateFinderInput(bad, '2026-12-04').map((e) => e.field)).toEqual(['latest.rw', 'entryYear', 'applicantType']);
  });
});
