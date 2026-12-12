// Writes crawlable pages after `vite build`: one static page per school (/sat/<id>/), a school
// index (/sat/), sitemap.xml, robots.txt and llms.txt. Search engines and AI assistants that don't
// run JavaScript can read these. Every number comes from data/schools.json, with its source link.
// Usage: npx tsx scripts/build-seo.ts   (after vite build; writes into dist/)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import type { AppSchool } from '../src/data/schema';
import { SITE_URL } from '../src/config/siteUrl';
import { STATES } from '../src/data/geo';
import { policyFor, policyText } from '../src/logic/policy';
import { rangeView } from '../src/logic/ranges';
import {
  admitRateText,
  scoreSendingText,
  submittingText,
  superscoreText,
  testImportanceText,
  thirdPartyText,
} from '../src/ui/report/cardText';

const DISCLAIMER =
  'Not affiliated with or endorsed by College Board or any university. SAT is a trademark of College Board.';
const CATEGORY: Record<AppSchool['category'], string> = {
  'national-university': 'National Universities',
  'liberal-arts-college': 'National Liberal Arts Colleges',
  'regional-university': 'Regional Universities',
  'regional-college': 'Regional Colleges',
};
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** JSON for a <script type="application/ld+json"> block; "<" is escaped so it can't close the tag. */
const ld = (o: unknown) => JSON.stringify(o).replace(/</g, '\\u003c');

export const schoolUrl = (id: string) => `${SITE_URL}/sat/${id}/`;

function monthDay(md: string): string {
  const [m, d] = md.split('-').map(Number);
  return `${MONTHS[m! - 1]} ${d}`;
}

function rankText(s: AppSchool): string {
  return s.usNewsRank2027 === null ? CATEGORY[s.category] : `#${s.usNewsRank2027} in US News 2027 ${CATEGORY[s.category]}`;
}

function deadlineLines(s: AppSchool): string[] {
  const d = s.deadlines;
  const out: string[] = [];
  if (d.ED === null) out.push('Early Decision: not yet verified');
  else if (d.ED.length === 0) out.push('Early Decision: not offered');
  else out.push(`Early Decision: ${d.ED.map((x, i) => (d.ED!.length > 1 ? `ED ${'I'.repeat(i + 1)} ${monthDay(x)}` : monthDay(x))).join(', ')}`);
  if (d.eaType?.toLowerCase().startsWith('not offered')) out.push('Early Action: not offered');
  else if (d.EA) out.push(`Early Action: ${monthDay(d.EA)}${d.eaType?.startsWith('restrictive') ? ' (restrictive)' : ''}`);
  else out.push('Early Action: not yet verified');
  out.push(d.RD ? `Regular Decision: ${monthDay(d.RD)}` : 'Regular Decision: not yet verified');
  return out;
}

/** Score bands for reach / target / safety, using the app's rules. Null when there is no total range. */
export function bandLines(s: AppSchool): string[] | null {
  const r = rangeView(s.sat.total);
  if (!r) return null;
  const med = `${r.median.value}${r.median.estimated ? ' (estimated midpoint)' : ''}`;
  const rate = s.admissions.admitRate;
  if (rate !== null && rate < 0.15) {
    return [`Reach at any score: the school admits under 15% of applicants.`, `Middle 50%: ${r.p25}–${r.p75}, median ${med}.`];
  }
  return [
    `Below ${r.median.value}: Reach by score (below the median${r.median.estimated ? ', estimated' : ''}).`,
    `${r.median.value}–${r.p75 - 10}: Target by score.`,
    rate !== null && rate >= 0.3
      ? `${r.p75} or higher: Safety by score.`
      : `${r.p75} or higher: Target by score (the admit rate is under 30%${rate === null ? ' or not published' : ''}, so never Safety).`,
  ];
}

function faq(s: AppSchool): { q: string; a: string }[] {
  const out: { q: string; a: string }[] = [];
  const dom = policyFor(s, 2027, 'domestic');
  const r = rangeView(s.sat.total);
  if (dom.value === 'test-blind') {
    out.push({ q: `Does ${s.name} consider the SAT?`, a: `No. ${s.name} is test-blind: SAT scores are not considered for fall 2027 entry.` });
    return out;
  }
  if (r) {
    out.push({
      q: `What SAT score do you need for ${s.name}?`,
      a: `The middle 50% of enrolled students who sent SAT scores scored ${r.p25}–${r.p75}, with a median of ${r.median.value}${r.median.estimated ? ' (estimated midpoint)' : ''} (${s.dataYear ?? 'latest published data'}). A score at or above the median makes it a Target or Safety by score; below the median it is a Reach. This is based on score ranges only, not a chance of admission.`,
    });
  }
  out.push({ q: `Is ${s.name} test-optional for fall 2027?`, a: `${policyText(dom)} for domestic applicants, as published for the fall 2027 cycle.` });
  if (s.superscore === 'yes' || s.superscore === 'no') {
    out.push({
      q: `Does ${s.name} superscore the SAT?`,
      a: s.superscore === 'yes' ? `Yes. ${s.name} combines your best section scores across test dates.` : `No. ${s.name} uses your best single test date.`,
    });
  }
  return out;
}

const head = (title: string, description: string, canonical: string, extra = '') => `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<link rel="canonical" href="${canonical}" />
<meta property="og:type" content="article" />
<meta property="og:site_name" content="SAT Retake Advisor" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:url" content="${canonical}" />
<meta name="twitter:card" content="summary" />
<meta property="og:image" content="${SITE_URL}/logo-512.png" />
<link rel="icon" href="/favicon.ico" sizes="48x48" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Courier+Prime:wght@400;700&family=Playfair+Display:wght@600..900&family=Source+Serif+4:wght@400..700&display=swap" />
<link rel="stylesheet" href="/sat/sat.css" />
${extra}</head>`;

const tail = `<footer><p>${esc(DISCLAIMER)}</p><p><a href="/">SAT Retake Advisor</a> · free, by Bibek Subedi and the Digital SAT Questions group</p></footer>
<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "52b62d1996184e11b6028ae5d664b335"}'></script>
</body>
</html>
`;

const link = (url: string, text: string) => `<a href="${esc(url)}" rel="noopener">${esc(text)}</a>`;

export function schoolPage(s: AppSchool): string {
  const url = schoolUrl(s.id);
  const r = rangeView(s.sat.total);
  const dom = policyFor(s, 2027, 'domestic');
  const intl = policyFor(s, 2027, 'international');
  const blind = dom.value === 'test-blind';
  const title = `${s.name} SAT Scores and Retake Advice (Fall 2027) | SAT Retake Advisor`;
  const description = blind
    ? `${s.name} is test-blind for fall 2027: SAT scores are not considered. Deadlines, admit rate and sources.`
    : r
      ? `${s.name} SAT middle 50%: ${r.p25}–${r.p75}, median ${r.median.value}. ${policyText(dom)}. See if your score is a reach, target or safety and whether to retake.`
      : `${s.name} SAT section ranges, test policy, superscore rules and deadlines, with official sources.`;
  const qa = faq(s);
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'SAT Retake Advisor', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Schools', item: `${SITE_URL}/sat/` },
        { '@type': 'ListItem', position: 3, name: s.name, item: url },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: qa.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })),
    },
  ];
  const facts: [string, string][] = [];
  if (!blind) {
    const sec = (label: string, x: AppSchool['sat']['rw']) => {
      const v = rangeView(x);
      return v ? `${label}: ${v.p25}–${v.p75}, median ${v.median.value}${v.median.estimated ? ' (estimated)' : ''}` : `${label}: not published`;
    };
    facts.push(['Total SAT (middle 50%)', r ? `${r.p25}–${r.p75}, median ${r.median.value}${r.median.estimated ? ' (estimated midpoint)' : ''}` : 'Not published']);
    facts.push(['Sections', `${sec('Reading and Writing', s.sat.rw)}; ${sec('Math', s.sat.math)}`]);
  }
  facts.push(['Test policy (fall 2027)', dom.value === intl.value ? policyText(dom) : `Domestic: ${policyText(dom)}. International: ${policyText(intl)}`]);
  const imp = testImportanceText(s);
  if (imp && !blind) facts.push(['Test weight', imp]);
  const sup = superscoreText(s.superscore);
  if (sup && !blind) facts.push(['Superscore', sup]);
  const send = scoreSendingText(s.scoreSending);
  if (send && !blind) facts.push(['Score sending', send]);
  facts.push(['Admissions', [admitRateText(s), submittingText(s)].filter(Boolean).join(' · ')]);
  facts.push(['Deadlines (fall 2027 cycle)', deadlineLines(s).join(' · ')]);
  const bands = blind ? null : bandLines(s);
  const sources = [
    s.sources.cds && link(s.sources.cds, `Common Data Set${s.dataYear ? ` ${s.dataYear}` : ''}`),
    ...s.sources.policy.map((p) => link(p.url, `Admissions page (${p.appliesTo})`)),
    ...(s.sources.other ?? []).map((u) => link(u, 'Other source')),
    s.sources.thirdParty && link(s.sources.thirdParty.url, s.sources.thirdParty.name),
  ].filter(Boolean);
  const tp = thirdPartyText(s);
  const state = STATES[s.location.state]?.name ?? s.location.state;

  return `${head(title, description, url, `<script type="application/ld+json">${ld(jsonLd)}</script>\n`)}
<body>
<header><p class="kicker"><a href="/">SAT Retake Advisor</a> · <a href="/sat/">All schools</a></p>
<h1>${esc(s.name)}: SAT scores and retake advice</h1>
<p class="meta">${esc(`${s.location.city}, ${state}`)} · ${esc(rankText(s))}</p></header>
<main>
<section>
<h2>Should you retake the SAT for ${esc(s.name)}?</h2>
${bands ? `<ul>${bands.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : blind ? `<p>No. ${esc(s.name)} does not consider SAT scores for fall 2027 entry.</p>` : '<p>The school publishes no total score range, so there is no reach, target or safety label by score.</p>'}
<p class="note">Based on published score ranges only, not a chance of admission. Grades, courses and essays usually count for more than test scores.</p>
<p><a class="button" href="/?school=${encodeURIComponent(s.id)}">Check my score for ${esc(s.name)}</a></p>
</section>
<section>
<h2>Admissions data</h2>
<dl>${facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
${tp ? `<p class="note">${esc(tp)}</p>` : ''}
</section>
<section>
<h2>Questions</h2>
${qa.map((x) => `<h3>${esc(x.q)}</h3><p>${esc(x.a)}</p>`).join('\n')}
</section>
<section>
<h2>Sources</h2>
<ul>${sources.map((x) => `<li>${x}</li>`).join('')}</ul>
<p class="note">Found a wrong value? Use &ldquo;Report an error&rdquo; on the school&rsquo;s card in the <a href="/?school=${encodeURIComponent(s.id)}">tool</a>.</p>
</section>
</main>
${tail}`;
}

export function indexPage(schools: readonly AppSchool[]): string {
  const url = `${SITE_URL}/sat/`;
  const groups = Object.entries(CATEGORY).map(([cat, label]) => {
    const list = schools
      .filter((s) => s.category === cat)
      .sort((a, b) => (a.usNewsRank2027 ?? 9999) - (b.usNewsRank2027 ?? 9999) || a.name.localeCompare(b.name));
    if (!list.length) return '';
    return `<section><h2>${esc(label)} (${list.length})</h2><ul class="schools">${list
      .map((s) => {
        const r = rangeView(s.sat.total);
        const blind = policyFor(s, 2027, 'domestic').value === 'test-blind';
        const range = blind ? 'test-blind' : r ? `SAT ${r.p25}–${r.p75}` : 'no total range published';
        return `<li><a href="/sat/${s.id}/">${esc(s.name)}</a> <span>${esc(range)}</span></li>`;
      })
      .join('')}</ul></section>`;
  });
  return `${head(
    `SAT score ranges for ${schools.length} US colleges (fall 2027) | SAT Retake Advisor`,
    `Middle 50% SAT scores, test policies, superscore rules and deadlines for ${schools.length} US colleges, from each school's Common Data Set, with sources.`,
    url,
  )}
<body>
<header><p class="kicker"><a href="/">SAT Retake Advisor</a></p>
<h1>SAT score ranges for ${schools.length} US colleges</h1>
<p class="meta">Middle 50% total SAT of enrolled students who sent scores, from each school's latest Common Data Set. Pick a school for its test policy, superscore rules, deadlines and sources.</p>
<p><a class="button" href="/">Check my scores for my college list</a></p></header>
<main>
${groups.join('\n')}
</main>
${tail}`;
}

export function sitemap(schools: readonly AppSchool[], lastmod: string): string {
  const urls = [`${SITE_URL}/`, `${SITE_URL}/sat/`, ...schools.map((s) => schoolUrl(s.id))];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc><lastmod>${lastmod}</lastmod></url>`).join('\n')}
</urlset>
`;
}

export const robots = `User-agent: *
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`;

export function llms(schools: readonly AppSchool[]): string {
  return `# SAT Retake Advisor

> Free tool for students applying to US colleges. Enter your SAT scores and college list; for each school it says whether your score is a reach, target or safety by score, and whether a retake is worth it before that school's deadline. Data comes from each school's Common Data Set and admissions pages, with a source link for every number. No login; no personal data stored.

Rules used (score ranges only, not a chance of admission):
- Reach: below the school's median SAT, or the school admits under 15%.
- Target: from the median up to the 75th percentile.
- Safety: at or above the 75th percentile at a school that admits at least 30%.
- Test-optional schools: the ranges count only students who sent scores.

## Tool
- [SAT Retake Advisor](${SITE_URL}/): the interactive checker.
- [All schools](${SITE_URL}/sat/): SAT ranges for ${schools.length} US colleges.

## Schools
${schools.map((s) => {
  const r = rangeView(s.sat.total);
  return `- [${s.name}](${schoolUrl(s.id)})${r ? `: SAT ${r.p25}–${r.p75}` : ''}`;
}).join('\n')}

${DISCLAIMER}
`;
}

export const css = `:root{--paper:#f3ede1;--paper-light:#fdfcf9;--ink:#1a1611;--ink-soft:#3d362c;--muted:#6b6154;--red:#8c2f24;--rule:#c9bfae}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:18px/1.55 "Source Serif 4",Georgia,serif}
header,main,footer{max-width:52rem;margin:0 auto;padding:1.25rem 1rem}
header{border-bottom:4px double var(--ink)}
h1,h2{font-family:"Playfair Display",Georgia,serif;line-height:1.2}h1{font-size:2rem;margin:.4rem 0}h2{font-size:1.4rem;margin:1.6rem 0 .6rem}h3{font-size:1.05rem;margin:1rem 0 .2rem}
.kicker{font:700 .8rem/1.4 "Courier Prime","Courier New",monospace;letter-spacing:.2em;text-transform:uppercase;margin:0}
.meta,.note{color:var(--ink-soft)}.note{font-size:1rem;font-style:italic}
a{color:var(--red)}a:focus-visible{outline:3px solid var(--red);outline-offset:2px}
.button{display:inline-block;min-height:44px;padding:.6rem 1.1rem;background:var(--red);color:var(--paper-light);text-decoration:none;font:700 .9rem/1.6 "Courier Prime","Courier New",monospace;letter-spacing:.1em;text-transform:uppercase}
.button:hover{background:var(--ink)}
section{border-top:1px dashed var(--rule)}
dl{display:grid;grid-template-columns:minmax(0,12rem) minmax(0,1fr);gap:.4rem 1rem}dt{font:700 .8rem/1.6 "Courier Prime","Courier New",monospace;letter-spacing:.15em;text-transform:uppercase;color:var(--muted);padding-top:.2rem}dd{margin:0}
@media (max-width:600px){dl{grid-template-columns:1fr}dd{margin-bottom:.5rem}}
ul.schools{list-style:none;padding:0}ul.schools li{padding:.4rem 0;border-bottom:1px dashed var(--rule)}ul.schools span{color:var(--muted);font-size:.95rem}
li{margin:.25rem 0}
footer{border-top:4px double var(--ink);color:var(--ink-soft);font-size:1rem}
`;

function main() {
  const schools = JSON.parse(readFileSync('src/data/generated/schools.app.json', 'utf8')) as AppSchool[];
  const lastmod = new Date().toISOString().slice(0, 10);
  mkdirSync('dist/sat', { recursive: true });
  writeFileSync('dist/sat/sat.css', css);
  writeFileSync('dist/sat/index.html', indexPage(schools));
  for (const s of schools) {
    mkdirSync(`dist/sat/${s.id}`, { recursive: true });
    writeFileSync(`dist/sat/${s.id}/index.html`, schoolPage(s));
  }
  writeFileSync('dist/sitemap.xml', sitemap(schools, lastmod));
  writeFileSync('dist/robots.txt', robots);
  writeFileSync('dist/llms.txt', llms(schools));
  console.log(`SEO pages: ${schools.length} schools, index, sitemap.xml, robots.txt, llms.txt`);
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/build-seo.ts')) main();
