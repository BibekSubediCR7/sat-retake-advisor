import { useRef, useState } from 'react';
import { countCheck, saveSubmission } from './backend';
import { SAVING_ENABLED, site } from './config/site';
import { satDates, schoolById, schoolIds, schools } from './data/appData';
import {
  buildReport,
  findSchools,
  MAX_SCHOOLS,
  type FinderResult,
  type Report as ReportData,
  type Round,
  type StudentInput,
} from './logic';
import { About, DISCLAIMER } from './ui/About';
import { CandidateForm } from './ui/form/CandidateForm';
import { SchoolFinder } from './ui/finder/SchoolFinder';
import { monoLabel } from './ui/parts/styles';
import { Report } from './ui/report/Report';
import { ReportErrorDialog } from './ui/ReportErrorDialog';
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

function scrollAndFocus(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView?.({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  el.focus({ preventScroll: true });
}

export default function App() {
  const [result, setResult] = useState<Result | null>(null);
  const [errorSchool, setErrorSchool] = useState<string | null>(null);
  // Picked with the ED / EA / RD switch in the report; kept when the form is submitted again.
  const [round, setRound] = useState<Round>('RD');
  // Kept here (not in the form) so the school finder can add to the list.
  const [chosenIds, setChosenIds] = useState<string[]>([]);
  const [finder, setFinder] = useState<FinderResult | null>(null);
  const today = useRef(todayLocal()).current;

  const evaluate = (input: StudentInput) => ({ input, report: buildReport(input, schools, satDates.dates, today) });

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
        <p className={`${monoLabel} text-ink-muted`}>Free tool · Digital SAT Questions</p>
        <h1 className="mt-1 font-scoreDisplay text-3xl font-black text-ink sm:text-4xl">SAT Retake Advisor</h1>
        <p className="mt-1 font-scoreSerif text-lg italic text-ink">
          Reach, target or safety, school by school, from each school&rsquo;s own published data
        </p>
        <p className="mt-2 max-w-2xl text-base text-ink-soft">
          Enter your SAT scores and the US universities on your list. For each school you see where your score falls
          among its admitted students, whether it&rsquo;s a reach, target or safety by score, how much the school says
          it weighs test scores, and whether a retake is worth it before that school&rsquo;s deadline. Every number comes from the school&rsquo;s latest Common Data Set
          or its admissions website, with the link beside it.
        </p>
        <UsageLine />
      </header>

      <main className="mx-auto grid max-w-[1200px] gap-8 px-4 pb-10 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start print:block print:max-w-none print:p-0">
        <div className="lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto print:hidden">
          <CandidateForm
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
        </div>
      </main>

      <footer className="border-t-4 border-double border-ink bg-paper print:border-t print:bg-transparent">
        <div className="mx-auto max-w-[1200px] space-y-2 px-4 py-6 print:px-0 print:py-2">
          <p className="font-scoreSerif text-base text-ink print:text-sm">
            &copy; {copyrightYears(today)} {site.creatorName} · {site.groupName}
          </p>
          <p className="text-base text-ink-soft print:text-sm">{DISCLAIMER}</p>
        </div>
      </footer>

      <ReportErrorDialog
        school={errorSchool ? (schoolById.get(errorSchool) ?? null) : null}
        onClose={() => setErrorSchool(null)}
      />
    </div>
  );
}
