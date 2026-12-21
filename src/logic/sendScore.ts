import type { SchoolResult } from './types';

/**
 * "Should I send my score?" for one school, from its test policy and where the student's score sits in
 * the school's published total range. Based on score ranges only, like the other labels.
 * - send: test-optional and at or above the median (published or estimated)
 * - your-call: test-optional, at or above the 25th percentile but below the median
 * - withhold: test-optional and below the 25th percentile
 * - required: the school requires a score for this applicant type and entry year
 * null: test-blind, policy not announced, or no verified total range to compare with.
 */
export type SendAdvice = 'send' | 'your-call' | 'withhold' | 'required';

export function sendScoreAdvice(r: SchoolResult): SendAdvice | null {
  const policy = r.policy.value;
  if (policy === 'required' || policy === 'required-with-alternatives') return 'required';
  if (policy !== 'optional' || r.status !== 'labeled' || !r.totalRange) return null;
  const s = r.scoreUsed.total;
  if (s >= r.totalRange.median.value) return 'send';
  if (s >= r.totalRange.p25) return 'your-call';
  return 'withhold';
}

export const SEND_ADVICE_TEXT: Record<SendAdvice, { short: string; detail: string }> = {
  send: { short: 'Send it', detail: 'Your score is at or above this school’s median, and sending is optional.' },
  'your-call': {
    short: 'Your call',
    detail: 'Your score is between this school’s 25th percentile and median, and sending is optional.',
  },
  withhold: {
    short: 'Consider applying without it',
    detail: 'Your score is below this school’s 25th percentile, and sending is optional.',
  },
  required: { short: 'Required', detail: 'This school requires a test score for you.' },
};
