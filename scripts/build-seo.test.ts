import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { AppSchool } from '../src/data/schema';
import { bandLines, esc, indexPage, llms, schoolPage, sitemap } from './build-seo';

const schools = JSON.parse(readFileSync('src/data/generated/schools.app.json', 'utf8')) as AppSchool[];
const byId = (id: string) => schools.find((s) => s.id === id)!;

function jsonLd(html: string): unknown[] {
  return [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map((m) => JSON.parse(m[1]!));
}

describe('school pages', () => {
  it('every page has a title, canonical link, valid JSON-LD and no missing values', () => {
    for (const s of schools) {
      const html = schoolPage(s);
      expect(html).toContain(`<link rel="canonical" href="https://app.satretake.workers.dev/sat/${s.id}/" />`);
      expect(html).toMatch(/<title>[^<]+<\/title>/);
      const [blocks] = jsonLd(html) as unknown[][];
      expect(blocks!.map((b) => (b as { "@type": string })["@type"])).toEqual(["BreadcrumbList", "FAQPage"]);
      expect(html).not.toMatch(/undefined|NaN|\[object Object\]|>null</);
      expect(html).toContain('not a chance of admission');
      expect(html).toContain('Not affiliated with or endorsed by College Board');
    }
  });

  it('uses the app rules for the score bands', () => {
    // Florida Poly: 1130/1230/1320, admit 75% → safety from the 75th percentile.
    expect(bandLines(byId('florida-poly'))).toEqual([
      'Below 1230: Reach by score (below the median).',
      '1230–1310: Target by score.',
      '1320 or higher: Safety by score.',
    ]);
    // Under 15% admit → reach at any score.
    expect(bandLines(byId('mit'))![0]).toMatch(/^Reach at any score/);
  });

  it('says test-blind schools do not consider the SAT', () => {
    const html = schoolPage(byId('ucla'));
    expect(html).toContain('does not consider SAT scores');
    expect(html).not.toContain('Reach by score');
  });

  it('escapes text', () => {
    expect(esc('<a "b">&')).toBe('&lt;a &quot;b&quot;&gt;&amp;');
    expect(schoolPage(byId('william-and-mary'))).toContain('William &amp; Mary');
  });
});

describe('index, sitemap and llms.txt', () => {
  it('list every school', () => {
    const idx = indexPage(schools);
    const map = sitemap(schools, '2026-12-12');
    const txt = llms(schools);
    for (const s of schools) {
      expect(idx).toContain(`/sat/${s.id}/`);
      expect(map).toContain(`/sat/${s.id}/</loc>`);
      expect(txt).toContain(`/sat/${s.id}/`);
    }
    expect(map.match(/<url>/g)).toHaveLength(schools.length + 2);
  });
});
