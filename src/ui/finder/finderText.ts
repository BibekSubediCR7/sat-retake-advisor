import type { FinderRow, ScoreUsed } from '../../logic';
import { policyText } from '../../logic';

const CATEGORY = {
  'national-university': 'National',
  'liberal-arts-college': 'Liberal Arts',
  'regional-university': 'Regional University',
  'regional-college': 'Regional College',
} as const;

/** "#21 National", "#14 Liberal Arts", "National (rank not listed)". */
export function rankText(r: Pick<FinderRow, 'rank' | 'category'>): string {
  const cat = CATEGORY[r.category];
  return r.rank === null ? `${cat} (rank not listed)` : `#${r.rank} ${cat}`;
}

/** "Middle 50%: 1400–1500 · you: 1460 (superscore)". */
export function rangeText(r: FinderRow): string | null {
  if (!r.totalRange) return null;
  return `Middle 50%: ${r.totalRange.p25}–${r.totalRange.p75} · you: ${scoreText(r.scoreUsed)}`;
}

export function scoreText(s: ScoreUsed): string {
  return s.basis === 'superscore' ? `${s.total} (superscore)` : String(s.total);
}

/** "Tallahassee, FL". */
export function locationText(l: FinderRow['location']): string {
  return `${l.city}, ${l.state}`;
}

export function policyShort(r: FinderRow): string {
  return policyText(r.policy);
}

/** Extra line for schools where the student is below the 25th percentile. */
export function belowNote(r: FinderRow): string | null {
  return r.policy.value === 'optional' ? 'Test-optional: you could apply without a score.' : null;
}

export function noRangeText(r: FinderRow): string {
  return r.unverified ? 'Data not yet verified.' : 'Total score range not published.';
}
