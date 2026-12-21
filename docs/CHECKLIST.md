# schools.json — verification checklist

Generated 2026-11-25. Scores come only from official Common Data Sets; policies only from official admissions sites. Nothing is marked `verified` yet.

## 1. Scores not yet read from the official CDS (1)

- **University of Texas at Austin** — https://utexas.box.com/s/z5p8zzbr6yk4eluam3v3dt2wyaha3cja — the 2025-26 CDS leaves the C9 SAT table blank; no official range found elsewhere. Applied/admitted and deadlines are filled in.

The other 21 were read on 2026-11-26 (values and notes in docs/CDS-FILL-IN.md).

## 2. Values printed oddly by the school (keep as printed, or confirm)

- Columbia: Reading & Writing 75th printed as 777
- University of Washington: total 75th printed as 1502
- Carnegie Mellon: SAT table labeled Fall 2024 enrollees inside the 2025-26 CDS
- UChicago: no printed applicant total; applied/admitted are sums of the printed rows
- Boston College: Reading & Writing 50th printed as 735
- UIUC: total 50th printed as 1442
- Georgetown: total 25th printed as 1405
- Pomona: Reading & Writing 50th printed as 755; SAT table heading says Fall 2024 inside the 2025-26 CDS
- Caltech, NYU, Tufts, Ohio State, Rutgers, Amherst, Pomona: applicant/admit totals are sums of printed rows (totals not printed)
- Caltech, Penn, Rutgers: no SAT Composite printed (shown as "Not published")
- Vanderbilt: ED dates show #VALUE! in the Excel CDS; ED I 11/1 and ED II 1/1 taken from admissions.vanderbilt.edu/apply
- Wisconsin Early Action: non-binding (admissions.wisc.edu/deadlines) and non-restrictive (confirmed by Bibek).
- Notre Dame: its CDS prints only the number of enrolled students who sent SAT scores (726), not the percentage, so % submitting stays empty (a computed percentage would be a derived value).
- UVA: % submitting SAT not available; stays empty.
- Deadlines added from official admissions pages (2026-27 cycle) where the CDS had none: Vanderbilt ED, UChicago ED/EA/RD, Rutgers RD, UT Austin EA; Wisconsin, UIUC, Maryland list no ED
- 2026-11-26: deadlines of 54 schools checked against their 2026-27 admissions pages (22 changed; each school's meta notes list the page and the change). Stanford, UNC, NYU and Wellesley were checked by Bibek on their official pages (dates unchanged). UC Irvine: single UC filing period, no ED or EA (as at every UC campus). UCLA's page says both Nov 30 and Dec 1; Nov 30 kept. CMU's dates come from admission-pantheon.cmu.edu, where cmu.edu/admission/apply redirects.
- UCLA, Yale, Swarthmore, Washington and Lee: applicant/admit totals are sums of printed columns (totals not printed)
- Johns Hopkins: total 75th printed as 1565 (2025-26 CDS)
- Brown: 2025-26 CDS is a Tableau dashboard (oir.brown.edu/institutional-data/common-data-set); C1 and C9 copied from screenshots; applicant/admit totals are sums of printed rows

## 3. Policy conflicts to check on the official site

- Resolved 2026-11-26 on the official pages (details in each school's meta notes): Amherst (testing page now says optional; Score Choice allowed), Johns Hopkins (only the stale search snippet says optional), Vanderbilt (FAQ confirms internationals optional for fall 2027 and 2028), Claremont McKenna and Harvey Mudd ('Fall 2028 cycle' = fall 2028 entry), Dartmouth (international options unchanged; dead page replaced).

- UVA: FAQ out of date; policy taken from its CDS
- Georgetown: all-scores rule appears dropped in 2026 (no official announcement found)
- UC Berkeley CDS says 'considered if submitted' but UC system is test-blind (UC site used)
- WashU: early action yes/no unclear in CDS
- Wisconsin: the Regents' suspension runs through the 2027-28 academic year (to spring 2028), so fall 2028 entry is stored as 'not-announced'. Re-check after the vote on making test-optional permanent.
- Cornell: CDS link is http:// (kept as recorded). Check whether an https:// link exists.

## 4. Not collected yet

- Admits-by-program flag (CMU known: CS requires tests)
- CDS C7 "Standardized test scores" rating (`testImportance`): all 61 schools filled on 2026-11-26 (54 read from the files; Stanford, Brown, UVA, Pomona, Williams, Amherst and Villanova read by Bibek from their official 2025-26 CDS). UC Berkeley's CDS rates scores "Considered" although UC is test-blind; the card hides the line for test-blind schools.
- sat-dates.json: added Dec 5, 2026 (registration closed Nov 24, 2026) and spring 2027 score release dates from College Board's official 2026-27 flyer. October 2027 date confirmed as Oct 9 on College Board's dates page (2026-11-26, still anticipated). Still to add: 2027-28 deadlines and score release dates when published (shown as TBD until then).

## 5. Schools added 2026-12-04 (75): what still needs a check

**From the shared compiled spreadsheet (23, `status.scores: "compiled-sheet"`, used with permission):** Purdue, Tulane, William & Mary, Virginia Tech, Richmond, Penn State, Pitt, Stony Brook, Binghamton, Syracuse, Colgate, Bucknell, Lafayette, UMBC, St. Mary's College of Maryland, Loyola Maryland, Fordham, Clemson, Delaware, American, Drexel, NJIT, South Carolina.
- Accepted as correct by Bibek. Re-read admit rate, SAT 25/50/75 and C7 against each school's official CDS when there is time; her links are kept in `sources.cds`, `sources.policy` and `sources.other`.
- Not in her sheet, so empty or "not stated": applied/admitted counts, % submitting SAT, score sending, self-reporting, EA type.
- NJIT: Reading & Writing 25th is 598 in her sheet (allowlisted; confirm against NJIT's CDS).

**From Common Data Sets (52):** values come from Quadfile's reproduction of each school's CDS (CC BY 4.0, link in `sources.other`), with the school's own file in `sources.cds` where it has a stable URL. Policies and deadlines were read on each school's admissions pages.
- No usable CDS found: Florida State (newest in the archive is 2018-19), Minnesota (2025-26 extract garbled), Rutgers–Newark, Rutgers–Camden, Yeshiva, Auburn, Saint Louis University, Colby, Holy Cross, Smith. Scores and admissions now come from BigFuture (§6).
- Applied/admitted not read cleanly from the CDS: Indiana, UC Merced, Missouri, Wesleyan, Grinnell, Barnard. Now from BigFuture (§6).
- % submitting SAT came out as a fraction (Elon 0.2, Barnard 0.38), left empty.
- No SAT composite in the CDS: WPI, Buffalo, Missouri, UC Riverside, UC Merced, San Diego. Buffalo and Missouri totals now from BigFuture (§6). WPI: BigFuture lists no SAT range either, still "Not published". UC Riverside, UC Merced and San Diego are test-blind, so no range is needed.
- Admit rate looks high, re-check C1: Creighton 92% (6,389 applied, 5,888 admitted), UC Riverside 86%.
- Odd printed values (allowlisted): Mines total 1115/1425 and R&W 575/725, Gonzaga total 75th 1383, Chapman total 25th 1255, Davidson R&W 75th 755 and Math 25th 695.
- Data year 2024-25 (newest in the archive): Indiana, UC Merced, Missouri, Wesleyan, Grinnell.
- C7 rating missing: Gonzaga, Elon, plus every school without a CDS.
- FIU: recorded as test-required; its page makes the SAT/ACT/CLT step 1 but never says "required".
- Texas A&M: optional for fall 2027; a return to required tests for 2028 is proposed but not approved, so 2028 is stored as `not-announced`.
- Minnesota: optional through fall 2029 entry, so 2030 is stored as `not-announced`.
- Saint Louis University: no fixed Regular Decision deadline; March 16 (complete by this date for an April 15 decision) is stored as RD.

## 6. Values from BigFuture (College Board), read 2026-12-04

Location (city and state) for all 136 schools also comes from each school's BigFuture page (`sources.location`), matched by name. Regions are worked out from the state in code.

Bibek's decision (2026-12-04): where a school's own site and Common Data Set have no value we could find, use a widely used, trustworthy site and say so on the card. BigFuture was used: its figures are supplied by the colleges (College Board's annual survey), but it doesn't say which year they describe and lists no median (the app estimates it and says so). College Navigator (NCES) was down when checked.

Each record has `sources.thirdParty` (name, link, date read, and exactly which values came from it); `status.scores: "third-party"` when SAT ranges did. Replace these with the school's own figures when its CDS or class profile becomes available, then remove `thirdParty`.

- **SAT ranges (total, R&W, Math) and admissions:** Florida State, Minnesota, Yeshiva, Auburn, Saint Louis University, Colby, Holy Cross, Smith, Rutgers–Newark (test-blind, ranges shown for reference only), Rutgers–Camden.
- **SAT ranges only:** UT Austin (its CDS leaves the SAT table blank; admissions stay from the CDS).
- **Total range only:** Buffalo, Missouri (sections stay from the CDS). Missouri also gets applicants/admitted.
- **Applicants/admitted only:** Indiana, UC Merced, Wesleyan, Grinnell, Barnard.
- **Odd values as listed** (allowlisted): Smith total 25th 1408 and R&W 25th 718, Rutgers–Camden total 75th 1255 and R&W 75th 625.
- Still missing everywhere: C7 test weight for these schools, % submitting SAT for Elon and Barnard, WPI's SAT range.

## 7. Gaps filled 2026-12-04 (second pass)

- **Official CDS found, BigFuture values replaced:** Auburn (2025-26 CDS web tables, ir.auburn.edu) and Florida State (2025-26 CDS web tables, ir.fsu.edu): applicants, SAT ranges, % submitting SAT and C7.
- **Section ranges from the school's own 2025-26 CDS:** Gonzaga (R&W, Math), Pepperdine (R&W, printed as 'SAT EBRW'), Delaware (R&W 623 allowlisted, Math).
- **C7 test weight:** Gonzaga, Elon (2025-26), Minnesota (Twin Cities 2024-25; Quadfile's 2025-26 file is the Rochester campus), Smith (2024-25). Still null: Rutgers–Newark, Rutgers–Camden, Yeshiva, Saint Louis University, Colby, Holy Cross (no CDS newer than 2023-24 found).
- **% submitting SAT (C9, 2025-26):** 21 schools filled. Left empty: UVA, NJIT, Clemson, South Carolina (only a 2024-25 value), the UC campuses, UT Austin, Notre Dame, Richmond, Fordham, Syracuse, San Diego, Missouri and the schools without a recent CDS.
- **SAT total from BigFuture** (school's CDS prints sections only): Harvard, Penn, Rutgers–New Brunswick, Virginia Tech, Pitt. Caltech and WPI: no total anywhere, still "Not published".
- **Deadlines from official admissions pages:** EA marked not offered at Dartmouth, BU, Rochester, Claremont McKenna, Swarthmore, Harvey Mudd, Washington and Lee, Bucknell, Lafayette, Colgate, UC Merced, UC Riverside, Pitt. ED marked not offered at UMBC, Delaware, Virginia Tech, NJIT, Penn State, Pitt, Binghamton, Stony Brook, Clemson, Purdue, South Carolina, Texas A&M. Penn State RD = Dec 1 (recommended; rolling). Still unknown: William & Mary EA, Texas A&M EA (CDS and admissions page disagree), Pitt RD (rolling, no deadline), Creighton RD (only EA listed).
- **Superscore** (2026-12-05): 12 of the 28 "not stated" schools now say yes on their own admissions pages (Duke, Indiana, Georgia, Stevens, UConn, Missouri, Florida State, RPI, Wesleyan, Barnard, Baylor, Miami; quote in meta.superscoreQuote, page in sources.policy). 16 stay "not stated" because their own pages say nothing about the SAT: Pomona, Wellesley, St. Mary's (MD), UMBC, American, Virginia Tech, Brandeis, Minnesota, Howard, Buffalo, Yeshiva, Elon, FIU, Carleton, Middlebury, Smith. Pomona, Minnesota, Howard and American describe only ACT superscoring; FIU superscores for scholarships only. BigFuture was checked for these 16 (2026-12-05) and has no superscore field at all (its college data only gives satOrAct, e.g. "Consider if Submitted"). College Board's "SAT Score-Use Practices by Participating Institution" PDF is dated 2015 (old SAT), so it is not used. Next step: ask each admissions office.

## 8. Third pass (2026-12-05)

- **Shared compiled sheet re-checked against official CDS files:** 20 of the 21 schools are now `official-cds-read`. SAT ranges, C7 and admit rates matched the official 2025-26 CDS at St. Mary's (MD), UMBC, Loyola Maryland, American, William & Mary, Delaware, Richmond, Bucknell, Drexel, Colgate, Penn State, Binghamton, Stony Brook, Syracuse, Clemson (scanned file, read from page images), Purdue, Tulane and South Carolina. Applicant/admit counts were added from C1, and aggregator links from the sheet were removed. **NJIT:** the sheet's numbers were not in any official file; replaced with NJIT's newest official CDS (2024-25). **Lafayette:** updated to its new official 2026-27 CDS (fall 2026 class). **Fordham** is still `compiled-sheet` (its 2024-25 CDS is a SharePoint viewer that cannot be downloaded). C7 at Richmond, Syracuse and South Carolina was kept as it was: their PDF tick marks do not render here.
- **% submitting SAT added:** Richmond 18.6, Syracuse 23, South Carolina 32, Clemson 38, Penn State 28.6, NJIT 40 (2024-25), Lafayette 31 (2026-27).
- **Score sending:** 4 of the 86 "not stated" schools now have the school's own wording: Harvard (Score Choice), Caltech (all scores required), Barnard and Missouri (all scores recommended). The other 82 pages describe superscoring or say nothing about which sittings to send, so they stay "not stated". Yale's current page no longer asks for all scores (older search results said it did).
- **Deadlines:** William & Mary EA marked not offered (ED I, ED II and RD only). Creighton RD stored as Dec 1 (priority deadline; rolling after). Still unknown: Texas A&M EA (CDS and admissions page disagree) and Pitt RD (rolling, no date).
- **C7 test weight** still null at Rutgers–Newark, Rutgers–Camden, Yeshiva, SLU, Colby and Holy Cross: no CDS newer than 2023-24 was found for them.

## 9. Florida Polytechnic University (added 2026-12-12)

- Added at an admissions counselor's request. Scores, C1, C7 and C9 are from the official 2025-26 CDS; policy, superscore and deadlines are from the admissions pages (fall 2027 dates: EA I Nov 15, EA II Jan 15, RD Mar 1, rolling May 1).
- New category `regional-college`: US News 2027 #3 in Regional Colleges South. The rank was read through the school's press release and the usnews.com list in search results, because the usnews.com profile page returned an error. Re-check it on usnews.com.
- Score sending: not stated.

## 10. Suggestions and search pages (2026-12-12)

- "Suggest a school to add" saves `schoolSuggestions` documents (name, optional state code, optional https link; create-only). Read them in the Firebase console. Deploy the rules first (`npm run deploy:rules`).
- `npm run build` now also writes `/sat/<id>/` pages, `/sat/`, `sitemap.xml`, `robots.txt` and `llms.txt` (scripts/build-seo.ts). After deploying, submit `https://app.satretake.workers.dev/sitemap.xml` in Google Search Console and Bing Webmaster Tools.

## 11. Superscore and score-sending search (2026-12-12)

- Read every policy page on file for the 16 "superscore not stated" and 83 "score sending not stated" schools (150 pages, plus site-limited searches on each school's own domain). No school's current page states an SAT superscore policy for the 16. Pomona, Howard, FIU, American and Minnesota state an ACT policy only (noted in `meta.notes`).
- Score sending: no school's current page states one. Most accept self-reported scores and simply superscore what they receive.
- BigFuture shows neither field. College Board shows each college's "score-use practices" only inside a signed-in College Board account when sending scores. PrepScholar, Clastify and similar sites list "Highest Section" for most schools by default; not used (not a school or College Board source).
- Next step: email the admissions offices (one question each), or read the score-use practices in a College Board account.

## 12. George Mason and VCU (added 2026-12-21, suggested by students)

- [ ] George Mason: official 2025-26 CDS read from Quadfile's archived copy of the oiep.gmu.edu file (the school's site shows a bot check). Open the official link in a normal browser and confirm C1, C7 and C9.
- [ ] VCU: SAT R&W median 595 is printed that way in the official 2025-26 CDS (allowlisted).
- [ ] US News 2027 ranks: George Mason #121 (gmu.edu/rankings), VCU #156 (Virginia Business report). Confirm both on usnews.com.
- [ ] Neither school states SAT superscoring or score sending on the pages read; VCU doesn't state self-reporting.
