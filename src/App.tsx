import { useCallback, useEffect, useRef, useState } from 'react';
import { HeartHandshake, Star } from 'lucide-react';
import { countCheck, saveSubmission } from './backend';
import { SAVING_ENABLED, site } from './config/site';
import { satDates, schoolById, schoolIds, schools } from './data/appData';
import {
  buildReport,
  findSchools,
  MAX_SCHOOLS,
  validateInput,
  type FinderResult,
  type Report as ReportData,
  type Round,
  type StudentInput,
} from './logic';
import { About, DISCLAIMER } from './ui/About';
import { CandidateForm } from './ui/form/CandidateForm';
import { emptyForm, type FormState } from './ui/form/formState';
import { clearSaved, loadSaved, saveInputs } from './ui/savedInputs';
import { decodeShare, inputToForm } from './ui/shareLink';
import { SchoolFinder } from './ui/finder/SchoolFinder';
import { Report } from './ui/report/Report';
import { ReportErrorDialog } from './ui/ReportErrorDialog';
import { SuggestSchoolDialog } from './ui/SuggestSchoolDialog';
import { ExternalLink } from './ui/parts/ExternalLink';
import { monoLabel, primaryButton, secondaryButton, textLink } from './ui/parts/styles';
import { SupportNudge } from './ui/SupportNudge';
import { UsageLine } from './ui/UsageLine';
import { todayLocal } from './ui/today';

/** "2026", or "2026–2028" in later years. `today` is "YYYY-MM-DD". */
export function copyrightYears(today: string, since = 2026): string {
  const year = Number(today.slice(0, 4));
  return year > since ? `${since}–${year}` : String(since);
}

interface Result {
  input: StudentInput;
  report: ReportData;
}

interface Start {
  form: FormState;
  schoolIds: string[];
  round: Round;
  from: 'device' | 'share' | null;
  /** A share link opens straight on its report. */
  input: StudentInput | null;
  badShareLink: boolean;
}

/** What the page opens with: a share link (#r=…), else what this device remembers, else empty. */
/** "?school=mit" from a school page: that school goes on the list (once, if it exists). */
function withLinkedSchool(start: Start, search: string): Start {
  const id = new URLSearchParams(search).get('school');
  if (!id || !schoolIds.has(id) || start.schoolIds.includes(id) || start.schoolIds.length >= MAX_SCHOOLS) return start;
  return { ...start, schoolIds: [...start.schoolIds, id] };
}

export function startState(hash: string, today: string, search = ''): Start {
  const start = startFromHashOrDevice(hash, today);
  return start.from === 'share' ? start : withLinkedSchool(start, search);
}

function startFromHashOrDevice(hash: string, today: string): Start {
  const empty: Start = { form: emptyForm, schoolIds: [], round: 'RD', from: null, input: null, badShareLink: false };
  if (hash.startsWith('#r=')) {
    const decoded = decodeShare(hash);
    const input = decoded && { ...decoded, schoolIds: decoded.schoolIds.filter((id) => schoolIds.has(id)) };
    if (!input || validateInput(input, schoolIds, today).length) return { ...empty, badShareLink: true };
    return { form: inputToForm(input), schoolIds: input.schoolIds, round: input.round, from: 'share', input, badShareLink: false };
  }
  const saved = loadSaved();
  if (!saved) return empty;
  return { ...saved, schoolIds: saved.schoolIds.filter((id) => schoolIds.has(id)), from: 'device', input: null, badShareLink: false };
}

const universityCount = schools.filter((s) => s.category !== 'liberal-arts-college').length;
/** "139 US schools · 114 universities · 25 liberal arts colleges", counted from the data. */
const schoolCountText = `${schools.length} US schools · ${universityCount} universities · ${schools.length - universityCount} liberal arts colleges`;

function scrollAndFocus(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView?.({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  el.focus({ preventScroll: true });
}

export default function App() {
  const today = useRef(todayLocal()).current;
  const [start, setStart] = useState(() => startState(window.location.hash, today, window.location.search));
  const evaluate = (input: StudentInput) => ({ input, report: buildReport(input, schools, satDates.dates, today) });
  // A share link opens on its report; nothing from it is saved or counted.
  const [result, setResult] = useState<Result | null>(() => (start.input ? evaluate(start.input) : null));
  const [errorSchool, setErrorSchool] = useState<string | null>(null);
  const [suggesting, setSuggesting] = useState(false);
  // Picked with the ED / EA / RD switch in the report; kept when the form is submitted again.
  const [round, setRound] = useState<Round>(start.round);
  // Kept here (not in the form) so the school finder can add to the list.
  const [chosenIds, setChosenIds] = useState<string[]>(start.schoolIds);
  const [finder, setFinder] = useState<FinderResult | null>(null);
  // "Remember on this device": on only if the student turned it on before.
  const [remember, setRemember] = useState(start.from === 'device');
  const [draft, setDraft] = useState<FormState>(start.form);
  // Bumped by "Forget my details" so the form starts empty again.
  const [formKey, setFormKey] = useState(0);

  useEffect(() => {
    // Drop the share data from the address bar once it has been read.
    // Same for "?school=" from a school page, once the school is on the list.
    const params = new URLSearchParams(window.location.search);
    const hadSchool = params.has('school');
    params.delete('school');
    if (window.location.hash.startsWith('#r=') || hadSchool) {
      const query = params.toString();
      window.history.replaceState(null, '', window.location.pathname + (query ? `?${query}` : ''));
    }
  }, []);

  useEffect(() => {
    if (remember) saveInputs({ form: draft, schoolIds: chosenIds, round });
  }, [remember, draft, chosenIds, round]);

  const onFormChange = useCallback((f: FormState) => setDraft(f), []);

  function onRememberChange(on: boolean) {
    setRemember(on);
    if (!on) clearSaved();
  }

  function onForget() {
    clearSaved();
    setRemember(false);
    setChosenIds([]);
    setRound('RD');
    setResult(null);
    setFinder(null);
    setStart({ ...start, form: emptyForm, schoolIds: [], round: 'RD', from: null, input: null });
    setFormKey((k) => k + 1);
    // The button is gone after the reset, so move focus to the first score field.
    requestAnimationFrame(() => document.querySelector<HTMLElement>('#candidate input')?.focus());
  }

  function onRoundChange(next: Round) {
    setRound(next);
    // Only the deadlines change, so the report is rebuilt without saving again.
    setResult((r) => (r ? evaluate({ ...r.input, round: next }) : r));
  }

  function onSubmit(input: StudentInput) {
    setResult(evaluate(input));
    requestAnimationFrame(() => scrollAndFocus('report-heading'));
    // One anonymous record per browser, in the background. Failures stay silent (PRD).
    if (SAVING_ENABLED) {
      saveSubmission(input).catch(() => {});
      countCheck().catch(() => {});
    }
  }

  function onFind(input: Parameters<typeof findSchools>[0]) {
    // Runs in the browser only: nothing is saved or counted.
    setFinder(findSchools(input, schools));
    requestAnimationFrame(() => scrollAndFocus('finder-heading'));
  }

  function addSchool(id: string) {
    setChosenIds((ids) => (ids.includes(id) || ids.length >= MAX_SCHOOLS ? ids : [...ids, id]));
  }

  return (
    <div className="min-h-screen">
      <a
        href="#candidate"
        className="print:hidden sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-paper-light focus:p-3"
      >
        Skip to the form
      </a>
      <header className="mx-auto max-w-[1200px] px-4 pb-4 pt-6 sm:pt-8 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className={`${monoLabel} text-ink-muted`}>Free SAT retake tool · Digital SAT Questions</p>
          {site.supportUrl && (
            <ExternalLink href={site.supportUrl} className={`${primaryButton} min-h-[44px] bg-seal-red py-2 hover:bg-ink`}>
              <HeartHandshake size={18} aria-hidden="true" /> Support this tool
              <span className="sr-only"> by donating on {site.supportPlatform}</span>
            </ExternalLink>
          )}
        </div>
        <div className="mt-1 flex items-center gap-3">
          <img src="/favicon.svg" alt="" width={48} height={48} className="h-10 w-10 shrink-0 sm:h-12 sm:w-12" />
          <h1 className="font-scoreDisplay text-3xl font-black text-ink sm:text-4xl">SAT Retake Advisor</h1>
        </div>
        <p className="mt-1 font-scoreSerif text-lg italic text-ink">
          Reach, target or safety, school by school, from each school&rsquo;s own published data
        </p>
        <p className="mt-2 max-w-2xl text-base text-ink-soft">
          Enter your SAT scores and your college list. For each school you see whether it&rsquo;s a reach, target or
          safety by score, and whether a retake is worth it before its deadline.
        </p>
        <p className={`mt-2 ${monoLabel} text-ink-muted`}>{schoolCountText}</p>
        <UsageLine />
      </header>

      <main className="mx-auto grid max-w-[1200px] gap-8 px-4 pb-10 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start print:block print:max-w-none print:p-0">
        <div className="lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto print:hidden">
          {start.badShareLink && (
            <p role="alert" className="mb-4 border-2 border-seal-red bg-paper-light p-3 text-base text-ink">
              This share link is not valid or is from an older version. Enter the scores below instead.
            </p>
          )}
          <CandidateForm
            key={formKey}
            initial={start.form}
            onFormChange={onFormChange}
            remember={remember}
            onRememberChange={onRememberChange}
            restoredFrom={start.from}
            onForget={onForget}
            schools={schools}
            knownIds={schoolIds}
            today={today}
            round={round}
            onSubmit={onSubmit}
            schoolIds={chosenIds}
            onSchoolIdsChange={setChosenIds}
            onFind={onFind}
          />
        </div>
        <div className="min-w-0 space-y-8">
          {finder && <SchoolFinder result={finder} selected={chosenIds} onAdd={addSchool} />}
          {result ? (
            <Report
              report={result.report}
              input={result.input}
              schools={schools}
              satDates={satDates}
              today={today}
              onRoundChange={onRoundChange}
              onEdit={() => scrollAndFocus('candidate-heading')}
              onReportError={setErrorSchool}
            />
          ) : (
            <div className="border-2 border-dashed border-rule p-6 text-base text-ink-soft">
              <p className={`${monoLabel} text-ink-muted`}>II. Score particulars</p>
              <p className="mt-2">
                Your report will appear here after you press &ldquo;Check my scores&rdquo;. It shows an overall verdict,
                one card per school, and the SAT dates you can still use.
              </p>
            </div>
          )}
          <div className="print:hidden">
            <About />
          </div>
          <div className="flex flex-wrap items-center gap-3 border-t border-dashed border-rule pt-6 print:hidden">
            <p className="text-base text-ink-soft">Missing a school?</p>
            <button type="button" className={secondaryButton} onClick={() => setSuggesting(true)}>
              Suggest a school to add
            </button>
          </div>
        </div>
      </main>

      <footer className="border-t-4 border-double border-ink bg-paper print:border-t print:bg-transparent">
        <div className="mx-auto max-w-[1200px] space-y-2 px-4 py-6 print:px-0 print:py-2">
          <p className="font-scoreSerif text-base text-ink print:text-sm">
            &copy; {copyrightYears(today)} {site.creatorName} · {site.groupName}
          </p>
          <p className="text-base text-ink-soft print:text-sm">{DISCLAIMER}</p>
          <p className="text-base print:hidden">
            <a href="/sat/" className={textLink}>
              SAT score ranges for all {schools.length} schools
            </a>
          </p>
          {site.repoUrl && (
            <p className="flex flex-wrap items-center gap-x-2 text-base text-ink-soft print:hidden">
              <Star size={18} aria-hidden="true" />
              <span>All the code and data are open.</span>
              <ExternalLink href={site.repoUrl}>View them on GitHub, and star the project if you like it</ExternalLink>
            </p>
          )}
        </div>
      </footer>

      <SuggestSchoolDialog open={suggesting} onClose={() => setSuggesting(false)} />
      <SupportNudge />
      <ReportErrorDialog
        school={errorSchool ? (schoolById.get(errorSchool) ?? null) : null}
        onClose={() => setErrorSchool(null)}
      />
    </div>
  );
}
