import type { AppSchool } from '../data/schema';
import { fitLabel } from './labels';
import { policyFor } from './policy';
import { rangeView } from './ranges';
import { allSittings, scoreForSchool } from './superscore';
import type { FitLabel, PolicyLookup, RangeView, ScoreUsed, StudentInput } from './types';

/** What the school finder needs: no schools, round, country or times taken. */
export type FinderInput = Pick<StudentInput, 'latest' | 'pastAttempts' | 'entryYear' | 'applicantType'>;

export type FinderBucket = 'fits' | 'below' | 'blind' | 'noRange';

export interface FinderRow {
  schoolId: string;
  name: string;
  category: AppSchool['category'];
  location: AppSchool['location'];
  rank: number | null;
  bucket: FinderBucket;
  policy: PolicyLookup;
  scoreUsed: ScoreUsed;
  /** Only for fits / below. */
  totalRange: RangeView | null;
  /** Only for fits. */
  fitLabel: FitLabel | null;
  /** noRange only: scores need an official check (vs. no total published). */
  unverified: boolean;
}

export interface FinderResult {
  fits: FinderRow[];
  below: FinderRow[];
  blind: FinderRow[];
  noRange: FinderRow[];
}

const FIT_ORDER: Record<FitLabel, number> = { safety: 0, target: 1, reach: 2 };

function byRankThenName(a: FinderRow, b: FinderRow): number {
  const ra = a.rank ?? Number.POSITIVE_INFINITY;
  const rb = b.rank ?? Number.POSITIVE_INFINITY;
  if (ra !== rb) return ra - rb;
  return a.name.localeCompare(b.name);
}

/**
 * Sorts every school into one bucket, with the same order of checks as evaluateSchool:
 * test-blind, unverified scores, no published total, below the 25th percentile, then fits
 * (at or above the 25th) with its reach / target / safety label. Score ranges only.
 */
export function findSchools(input: FinderInput, schools: readonly AppSchool[]): FinderResult {
  const sittings = allSittings(input);
  const result: FinderResult = { fits: [], below: [], blind: [], noRange: [] };

  for (const school of schools) {
    const policy = policyFor(school, input.entryYear, input.applicantType);
    const scoreUsed = scoreForSchool(school, sittings);
    const base = {
      schoolId: school.id,
      name: school.name,
      category: school.category,
      location: school.location,
      rank: school.usNewsRank2027,
      policy,
      scoreUsed,
      totalRange: null,
      fitLabel: null,
      unverified: false,
    };

    if (policy.value === 'test-blind') {
      result.blind.push({ ...base, bucket: 'blind' });
      continue;
    }
    if (school.status.scores === 'needs-official-check') {
      result.noRange.push({ ...base, bucket: 'noRange', unverified: true });
      continue;
    }
    const totalRange = rangeView(school.sat.total);
    if (!totalRange) {
      result.noRange.push({ ...base, bucket: 'noRange' });
      continue;
    }
    if (scoreUsed.total < totalRange.p25) {
      result.below.push({ ...base, bucket: 'below', totalRange });
      continue;
    }
    result.fits.push({
      ...base,
      bucket: 'fits',
      totalRange,
      fitLabel: fitLabel(scoreUsed.total, totalRange, school.admissions.admitRate),
    });
  }

  result.fits.sort((a, b) => FIT_ORDER[a.fitLabel!] - FIT_ORDER[b.fitLabel!] || byRankThenName(a, b));
  result.below.sort(byRankThenName);
  result.blind.sort(byRankThenName);
  result.noRange.sort(byRankThenName);
  return result;
}
