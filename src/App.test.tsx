import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import App, { copyrightYears } from './App';
import { site } from './config/site';

type User = ReturnType<typeof userEvent.setup>;

function form() {
  return within(document.querySelector<HTMLElement>('#candidate form')!);
}

async function fillValid(user: User, schools: string[] = ['ucla', 'mit', 'georgia tech']) {
  const f = form();
  await user.type(f.getByLabelText('R&W'), '700');
  await user.type(f.getAllByLabelText('Math')[0]!, '750');
  await user.selectOptions(f.getByLabelText('Times you have taken the SAT'), '2');
  await user.selectOptions(f.getByLabelText('Start college in'), '2028');
  await user.selectOptions(f.getByLabelText('Applicant type'), 'international');
  await user.selectOptions(f.getByLabelText('Country'), 'NP');
  const search = f.getByRole('combobox', { name: /Schools/ });
  for (const q of schools) {
    await user.type(search, q);
    await user.keyboard('{Enter}');
  }
}

async function runAxe(container: Element) {
  const result = await axe.run(container, {
    // jsdom has no layout, so colour contrast is checked by src/design/contrast.test.ts instead.
    rules: { 'color-contrast': { enabled: false } },
  });
  return result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

describe('footer', () => {
  it('shows the copyright line with the creator and the disclaimer', () => {
    render(<App />);
    const footer = within(document.querySelector('footer')!);
    expect(footer.getByText(/^© 2026(–\d{4})? Bibek Subedi · Digital SAT Questions$/)).toBeTruthy();
    expect(footer.getByText(/Not affiliated with or endorsed by College Board/)).toBeTruthy();
  });

  it('extends the year range in later years', () => {
    expect(copyrightYears('2026-11-27')).toBe('2026');
    expect(copyrightYears('2028-01-02')).toBe('2026–2028');
  });
});

describe('App', () => {
  it('lists every error at the top, focuses the list, and each item jumps to its field', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Check my scores' }));
    await new Promise((r) => requestAnimationFrame(r));
    const list = screen.getByRole('alert');
    expect(list.textContent).toMatch(/Please fix these 6 things/);
    expect(document.activeElement).toBe(list);
    expect(within(list).getAllByRole('button').map((b) => b.textContent)).toEqual([
      'Best sitting, R&W: Enter your Reading and Writing score.',
      'Best sitting, Math: Enter your Math score.',
      'Times taken: Choose how many times you have taken the SAT.',
      'Start college: Choose when you will start college.',
      'Applicant type: Choose domestic or international.',
      'Schools: Choose at least one school.',
    ]);
    await user.click(within(list).getAllByRole('button')[1]!);
    expect(document.activeElement).toBe(form().getAllByLabelText('Math')[0]);
    expect(form().getAllByLabelText('Math')[0]!.getAttribute('aria-invalid')).toBe('true');
  });

  it('works the total out from the two sections and asks the country only of international applicants', async () => {
    const user = userEvent.setup();
    render(<App />);
    const f = form();
    expect(f.queryByLabelText('Total')).toBeNull();
    await user.type(f.getByLabelText('R&W'), '750');
    await user.type(f.getAllByLabelText('Math')[0]!, '760');
    expect(f.getByText('1510')).toBeTruthy();
    expect(f.queryByLabelText('Country')).toBeNull();
    await user.selectOptions(f.getByLabelText('Applicant type'), 'international');
    expect(f.getByLabelText('Country')).toBeTruthy();
    await user.selectOptions(f.getByLabelText('Applicant type'), 'domestic');
    expect(f.queryByLabelText('Country')).toBeNull();
  });

  it('renders the verdict and cards, most urgent first', async () => {
    const user = userEvent.setup();
    render(<App />);
    await fillValid(user);
    await user.click(screen.getByRole('button', { name: 'Check my scores' }));
    expect(document.getElementById('verdict-headline')?.textContent).toBe(
      'Retake: below the median at 2 of 2 schools',
    );
    const cards = within(document.getElementById('findings')!).getAllByRole('article');
    expect(cards.map((c) => within(c).getByRole('heading').textContent)).toEqual([
      'Massachusetts Institute of Technology',
      'Georgia Institute of Technology',
      'University of California, Los Angeles',
    ]);
    expect(within(cards[2]!).getByText('SAT not considered')).toBeTruthy();
    // CDS C7 rating: shown for MIT, hidden for test-blind UCLA.
    expect(within(cards[0]!).getByText(/^Important in admission decisions \(Common Data Set 2025-26, section C7\)$/)).toBeTruthy();
    expect(within(cards[2]!).queryByText(/in admission decisions/)).toBeNull();
    expect(screen.getAllByText(/not a chance of admission/).length).toBeGreaterThan(0);
    // Summary of results: balance counts and a table row per school, in card order, linking to each card.
    const summary = within(screen.getByRole('region', { name: 'Summary of results' }));
    expect(document.getElementById('summary-balance')?.textContent).toMatch(/Reach 2.*Target 0.*Safety 0/);
    expect(summary.getByText('Not labeled: 1 (SAT not considered)')).toBeTruthy();
    const rows = within(summary.getByRole('table')).getAllByRole('rowheader');
    expect(rows.map((r) => r.textContent)).toEqual([
      'Massachusetts Institute of Technology',
      'Georgia Institute of Technology',
      'University of California, Los Angeles',
    ]);
    expect(within(rows[0]!).getByRole('link').getAttribute('href')).toBe('#school-mit');
    expect(summary.getByText(/Next SAT you can use/)).toBeTruthy();
    // Fall 2028 entry reaches the 2027-28 dates, whose deadlines and score release are not published yet.
    expect(screen.getAllByText('TBD').length).toBeGreaterThan(0);
    expect(screen.queryByText(/not announced$/)).toBeNull();
    // "Should I send my score?": a summary column and a card row.
    expect(summary.getAllByText('Send score?').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Send your score?').length).toBeGreaterThan(0);
    // Donation buttons in the summary and at the end of the report.
    expect(summary.getByRole('link', { name: /Donate to support this tool/ }).getAttribute('href')).toBe(site.supportUrl);
    const reportEnd = screen.getAllByRole('link', { name: /Support this tool by donating on Buy Me a Momo/ });
    expect(reportEnd.map((a) => a.getAttribute('href'))).toContain('https://buymemomo.com/bibeksubedi');
  });

  it('shows one school card at a time and switches from the picker or the summary links', async () => {
    const user = userEvent.setup();
    render(<App />);
    await fillValid(user);
    await user.click(screen.getByRole('button', { name: 'Check my scores' }));
    const wrapper = (id: string) => document.querySelector(`[data-school-card="${id}"]`)!.parentElement!;
    const picker = screen.getByLabelText(/Show school \(1 of 3\)/) as HTMLSelectElement;
    expect(picker.value).toBe('mit');
    expect(wrapper('mit').className).toBe('');
    expect(wrapper('ucla').className).toContain('hidden');
    // Hidden cards still print.
    expect(wrapper('ucla').className).toContain('print:block');
    await user.selectOptions(picker, 'gatech');
    expect(wrapper('gatech').className).toBe('');
    expect(wrapper('mit').className).toContain('hidden');
    // A school name in the summary switches the picker too.
    const summary = within(screen.getByRole('region', { name: 'Summary of results' }));
    await user.click(within(summary.getByRole('table')).getByRole('link', { name: 'University of California, Los Angeles' }));
    expect((screen.getByLabelText(/Show school \(3 of 3\)/) as HTMLSelectElement).value).toBe('ucla');
    expect(wrapper('ucla').className).toBe('');
  });

  it('adds up to 5 other test dates, with month and year dropdowns, and removes them', async () => {
    const user = userEvent.setup();
    render(<App />);
    const add = () => user.click(screen.getByRole('button', { name: /Add another test date/ }));
    for (let i = 0; i < 5; i++) await add();
    expect(screen.queryByRole('button', { name: /Add another test date/ })).toBeNull();
    expect(screen.getAllByLabelText('Month (optional)')).toHaveLength(5);
    expect(screen.getAllByLabelText('Year (optional)')).toHaveLength(5);
    await user.click(screen.getByRole('button', { name: 'Remove test date 3' }));
    expect(screen.getAllByLabelText('Month (optional)')).toHaveLength(4);
    expect(screen.getByRole('button', { name: /Add another test date/ })).toBeTruthy();
  });

  it('switches the application round in the report without resubmitting', async () => {
    const user = userEvent.setup();
    render(<App />);
    await fillValid(user, ['mit']);
    await user.click(screen.getByRole('button', { name: 'Check my scores' }));
    const card = () => within(document.querySelector<HTMLElement>('[data-school-card="mit"]')!);
    expect((screen.getByRole('radio', { name: 'Regular Decision' }) as HTMLInputElement).checked).toBe(true);
    expect(card().getByText(/Regular Decision/)).toBeTruthy();
    await user.click(screen.getByRole('radio', { name: 'Early Action' }));
    expect((screen.getByRole('radio', { name: 'Early Action' }) as HTMLInputElement).checked).toBe(true);
    expect(card().getAllByText(/Early Action/).length).toBeGreaterThan(0);
  });

  it('school search works with the keyboard and stops at 15 schools', async () => {
    const user = userEvent.setup();
    render(<App />);
    const search = form().getByRole('combobox', { name: /Schools/ });
    await user.type(search, 'university of');
    await user.keyboard('{ArrowDown}');
    const active = search.getAttribute('aria-activedescendant');
    expect(active).toBeTruthy();
    expect(document.getElementById(active!)?.getAttribute('aria-selected')).toBe('true');
    await user.keyboard('{Escape}');
    expect(search.getAttribute('aria-expanded')).toBe('false');
    await user.clear(search);
    for (let i = 0; i < 15; i++) {
      await user.click(search);
      await user.keyboard('{Enter}');
    }
    expect(within(screen.getByRole('list', { name: 'Chosen schools' })).getAllByRole('listitem')).toHaveLength(15);
    expect(search).toHaveProperty('disabled', true);
    expect(screen.getByText(/15 of 15 chosen/)).toBeTruthy();
    await user.click(screen.getAllByRole('button', { name: /^Remove / })[0]!);
    expect(search).toHaveProperty('disabled', false);
  });

  it('"Edit inputs" keeps the values and focuses the form', async () => {
    const user = userEvent.setup();
    render(<App />);
    await fillValid(user);
    await user.click(screen.getByRole('button', { name: 'Check my scores' }));
    await user.click(screen.getByRole('button', { name: /Edit inputs/ }));
    expect(document.activeElement?.id).toBe('candidate-heading');
    expect((form().getByLabelText('R&W') as HTMLInputElement).value).toBe('700');
  });

  it('report-an-error dialog validates the source link and stores nothing', async () => {
    const user = userEvent.setup();
    render(<App />);
    await fillValid(user, ['mit']);
    await user.click(screen.getByRole('button', { name: 'Check my scores' }));
    await user.click(screen.getByRole('button', { name: /Report an error for Massachusetts/ }));
    const dialog = within(document.querySelector<HTMLElement>('dialog[aria-labelledby="report-error-title"]')!);
    expect(dialog.getByRole('heading', { name: 'Massachusetts Institute of Technology' })).toBeTruthy();
    await user.selectOptions(dialog.getByLabelText('Which value is wrong?'), 'Admit rate');
    await user.type(dialog.getByLabelText('Correct value'), '4.5%');
    await user.type(dialog.getByLabelText('Official source link'), 'http://example.edu/cds');
    await user.click(dialog.getByRole('button', { name: 'Send report' }));
    expect(dialog.getByText('Use an https:// link.')).toBeTruthy();
    await user.clear(dialog.getByLabelText('Official source link'));
    await user.type(dialog.getByLabelText('Official source link'), 'https://example.edu/cds');
    await user.click(dialog.getByRole('button', { name: 'Send report' }));
    expect(dialog.getByRole('status').textContent).toMatch(/Error reports open soon/);
  });

  it('puts the school from a school page link on the list and cleans the address', () => {
    window.history.replaceState(null, '', '/?school=florida-poly');
    render(<App />);
    expect(form().getByText('Florida Polytechnic University')).toBeTruthy();
    expect(window.location.search).toBe('');
    expect(screen.getByRole('link', { name: /SAT score ranges for all \d+ schools/ }).getAttribute('href')).toBe('/sat/');
  });

  it('suggest-a-school dialog checks the name and link, then thanks the user', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Suggest a school to add' }));
    const dialog = within(document.querySelector<HTMLElement>('dialog[aria-labelledby="suggest-school-title"]')!);
    await user.click(dialog.getByRole('button', { name: 'Send suggestion' }));
    expect(dialog.getByText('Enter the school’s name.')).toBeTruthy();
    await user.type(dialog.getByLabelText('School name'), 'Florida Polytechnic University');
    await user.selectOptions(dialog.getByLabelText('State (optional)'), 'FL');
    await user.type(dialog.getByLabelText('School website (optional)'), 'http://floridapoly.edu');
    await user.click(dialog.getByRole('button', { name: 'Send suggestion' }));
    expect(dialog.getByText('Use an https:// link.')).toBeTruthy();
    await user.clear(dialog.getByLabelText('School website (optional)'));
    await user.type(dialog.getByLabelText('School website (optional)'), 'https://floridapoly.edu');
    await user.click(dialog.getByRole('button', { name: 'Send suggestion' }));
    expect(dialog.getByRole('status').textContent).toMatch(/Suggestions open soon/);
  });

  it('links the set config values, including the donation page', () => {
    render(<App />);
    expect(site.supportUrl).toBe('https://buymemomo.com/bibeksubedi');
    const about = within(document.getElementById('about')!);
    const hrefs = about.getAllByRole('link').map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual([site.groupUrl, site.linkedinUrl, site.githubUrl, site.supportUrl]);
    expect(about.getByRole('link', { name: /Support this tool by donating/ }).getAttribute('rel')).toBe('noopener noreferrer');
    // No donate button in the header; the code link is in the footer.
    expect(within(document.querySelector('header')!).queryByRole('link', { name: /Support this tool/ })).toBeNull();
    const footer = within(document.querySelector('footer')!);
    expect(footer.getByRole('link', { name: /View them on GitHub/ }).getAttribute('href')).toBe(site.repoUrl);
    expect(about.queryByText('(link coming soon)')).toBeNull();
    expect(document.body.textContent).not.toMatch(/patreon/i);
    // The address is built on click, never printed in the page.
    expect(about.getByRole('button', { name: /Email Bibek Subedi/ })).toBeTruthy();
    expect(document.body.innerHTML).not.toContain(site.contactEmail!);
    expect(about.queryByText('Need tutoring help?')).toBeNull(); // no tutors yet
  });

  it('has no axe violations on the form or the report', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    expect(await runAxe(container)).toEqual([]);
    await fillValid(user, ['mit', 'harvard', 'ucla', 'princeton']);
    await user.click(screen.getByRole('button', { name: 'Check my scores' }));
    expect(await runAxe(container)).toEqual([]);
    // Two full axe runs plus typing: can pass 5 s when the machine is busy.
  }, 20_000);
});

describe('school finder', () => {
  it('asks only for scores, start year and applicant type', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Find schools for my score/ }));
    await new Promise((r) => requestAnimationFrame(r));
    expect(within(screen.getByRole('alert')).getAllByRole('button').map((b) => b.textContent)).toEqual([
      'Best sitting, R&W: Enter your Reading and Writing score.',
      'Best sitting, Math: Enter your Math score.',
      'Start college: Choose when you will start college.',
      'Applicant type: Choose domestic or international.',
    ]);
    expect(document.querySelector('#finder')).toBeNull();
  });

  it('lists schools by fit, filters them, and adds one to the list', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    const f = form();
    await user.type(f.getByLabelText('R&W'), '700');
    await user.type(f.getAllByLabelText('Math')[0]!, '750');
    await user.selectOptions(f.getByLabelText('Start college in'), '2028');
    await user.selectOptions(f.getByLabelText('Applicant type'), 'domestic');
    await user.click(f.getByRole('button', { name: /Find schools for my score/ }));

    const finder = within(document.querySelector<HTMLElement>('#finder')!);
    expect(finder.getByRole('heading', { name: /Schools that fit your score/ })).toBeTruthy();
    expect(finder.getByText(/not a chance of admission/)).toBeTruthy();
    expect(finder.getByRole('heading', { name: /Target and safety by score, best ranked first/ })).toBeTruthy();
    expect(finder.getByText(/Below the 25th percentile/)).toBeTruthy();
    // One list, best ranked first: ranks never go down the list.
    const ranks = [...document.querySelectorAll('#finder ul')][0]!.querySelectorAll('li p.text-sm');
    const nums = [...ranks].map((p) => /^#(\d+)/.exec(p.textContent ?? '')?.[1]).filter(Boolean).map(Number);
    expect(nums).toEqual([...nums].sort((a, b) => a - b));

    // Reach is hidden until the box is unticked; then only liberal arts colleges.
    expect(finder.queryByRole('heading', { name: /Reach by score/ })).toBeNull();
    await user.click(finder.getByLabelText('Hide Reach schools'));
    expect(finder.getByRole('heading', { name: /Reach by score/ })).toBeTruthy();
    await user.click(finder.getByLabelText('Liberal arts colleges'));
    expect(finder.queryByText('University of Maryland, Baltimore County (UMBC)')).toBeNull();

    // Add the first school shown; it appears in the form's list and the row says so.
    await user.click(finder.getByLabelText('All schools'));
    const add = finder.getAllByRole('button', { name: /Add to my list/ })[0]!;
    const schoolName = add.querySelector('.sr-only')!.textContent!.replace(/^ \(|\)$/g, '');
    await user.click(add);
    expect(f.getByText(schoolName)).toBeTruthy();
    expect(finder.getAllByText('On your list').length).toBeGreaterThan(0);

    expect(await runAxe(container)).toEqual([]);
  }, 20_000);
});

describe('no-login features', () => {
  it('filters the finder by region and state', async () => {
    const user = userEvent.setup();
    render(<App />);
    const f = form();
    await user.type(f.getByLabelText('R&W'), '650');
    await user.type(f.getAllByLabelText('Math')[0]!, '650');
    await user.selectOptions(f.getByLabelText('Start college in'), '2028');
    await user.selectOptions(f.getByLabelText('Applicant type'), 'domestic');
    await user.click(f.getByRole('button', { name: /Find schools for my score/ }));
    const finder = within(document.querySelector<HTMLElement>('#finder')!);
    expect(finder.getAllByText(/Baltimore, MD/).length).toBeGreaterThan(0);
    await user.selectOptions(finder.getByLabelText('Region (US Census)'), 'West');
    expect(finder.queryAllByText(/Baltimore, MD/)).toHaveLength(0);
    // The state list follows the region.
    const stateBox = finder.getByLabelText('State');
    expect(within(stateBox).queryByRole('option', { name: 'Maryland' })).toBeNull();
    await user.selectOptions(finder.getByLabelText('Region (US Census)'), 'South');
    await user.selectOptions(stateBox, 'MD');
    const metas = [...document.querySelectorAll('#finder li p.text-sm')].map((p) => p.textContent ?? '');
    expect(metas.filter((m) => m.includes(', ')).every((m) => /, MD ·/.test(m))).toBe(true);
  });

  it('remembers the form on this device only when asked, and forgets it', async () => {
    const user = userEvent.setup();
    const first = render(<App />);
    await user.type(form().getByLabelText('R&W'), '700');
    expect(localStorage.getItem('sra.saved.v1')).toBeNull();
    await user.click(form().getByLabelText('Remember my scores and schools on this device'));
    await user.type(form().getAllByLabelText('Math')[0]!, '750');
    expect(JSON.parse(localStorage.getItem('sra.saved.v1')!).form).toMatchObject({ rw: '700', math: '750' });
    first.unmount();

    render(<App />);
    expect((form().getByLabelText('R&W') as HTMLInputElement).value).toBe('700');
    expect(form().getByText(/restored from this device/)).toBeTruthy();
    await user.click(form().getByRole('button', { name: 'Forget my details' }));
    expect(localStorage.getItem('sra.saved.v1')).toBeNull();
    expect((form().getByLabelText('R&W') as HTMLInputElement).value).toBe('');
  });

  it('says so when a share link is broken', () => {
    window.history.replaceState(null, '', '/#r=broken');
    render(<App />);
    expect(screen.getByText(/This share link is not valid/)).toBeTruthy();
  });
});
