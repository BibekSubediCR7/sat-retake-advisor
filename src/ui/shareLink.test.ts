import { describe, expect, it } from 'vitest';
import { makeInput } from '../logic/fixtures';
import { decodeShare, encodeShare, inputToForm } from './shareLink';

describe('share links', () => {
  it('round-trips the inputs through the #r= fragment', () => {
    const input = makeInput({
      pastAttempts: [{ rw: 650, math: 760, testMonth: '2026-03' }, { rw: 690, math: 700 }],
      sittings: 3,
      applicantType: 'international',
      country: 'NP',
      round: 'ED',
      schoolIds: ['mit', 'duke'],
    });
    const hash = encodeShare(input);
    expect(hash).toMatch(/^#r=[A-Za-z0-9_-]+$/);
    expect(decodeShare(hash)).toEqual(input);
  });

  it('rejects anything that is not a well-formed v1 link', () => {
    const b64 = (o: unknown) => '#r=' + btoa(JSON.stringify(o)).replace(/=+$/, '');
    const good = JSON.parse(atob(encodeShare(makeInput()).slice(3).replace(/-/g, '+').replace(/_/g, '/')));
    expect(decodeShare('#r=%%%not-base64')).toBeNull();
    expect(decodeShare('#x=abc')).toBeNull();
    expect(decodeShare(b64({ ...good, v: 2 }))).toBeNull();
    expect(decodeShare(b64({ ...good, k: ['<script>'] }))).toBeNull();
    expect(decodeShare(b64({ ...good, s: ['700', 720] }))).toBeNull();
    expect(decodeShare(b64({ ...good, c: 'nepal' }))).toBeNull();
    expect(decodeShare(b64({ ...good, a: Array(6).fill([600, 600]) }))).toBeNull();
    expect(decodeShare('#r=' + 'A'.repeat(3000))).toBeNull();
    expect(decodeShare(b64(good))).not.toBeNull();
  });

  it('turns an input back into form values', () => {
    const f = inputToForm(makeInput({ pastAttempts: [{ rw: 650, math: 760, testMonth: '2026-03' }], sittings: 2 }));
    expect(f).toMatchObject({ rw: '700', math: '720', sittings: '2', entryYear: '2028', applicantType: 'domestic', country: '' });
    expect(f.attempts).toEqual([{ key: 1, rw: '650', math: '760', year: '2026', month: '03' }]);
  });
});
