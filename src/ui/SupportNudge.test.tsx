import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { site } from '../config/site';
import { SupportNudge } from './SupportNudge';
import { suggestionMailto } from './SuggestSchoolDialog';

describe('SupportNudge', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('appears after 10 seconds without taking focus, and closes', async () => {
    render(<SupportNudge />);
    act(() => vi.advanceTimersByTime(9_000));
    expect(screen.queryByRole('complementary', { name: 'Support this tool' })).toBeNull();
    act(() => vi.advanceTimersByTime(1_000));
    const box = screen.getByRole('complementary', { name: 'Support this tool' });
    expect(box.contains(document.activeElement)).toBe(false);
    expect(screen.getByRole('link', { name: /Donate/ }).getAttribute('href')).toBe(site.supportUrl);
    vi.useRealTimers();
    const result = await axe.run(box, { rules: { 'color-contrast': { enabled: false } } });
    expect(result.violations.map((v) => v.id)).toEqual([]);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('complementary', { name: 'Support this tool' })).toBeNull();
  });

  it('stays away on this device for a while after it was closed', () => {
    window.localStorage.setItem('sra.supportNudge', String(Date.now()));
    render(<SupportNudge />);
    act(() => vi.advanceTimersByTime(20_000));
    expect(screen.queryByRole('complementary', { name: 'Support this tool' })).toBeNull();
  });

  it('closes with Escape', () => {
    render(<SupportNudge delayMs={0} />);
    act(() => vi.advanceTimersByTime(1));
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    });
    expect(screen.queryByRole('complementary', { name: 'Support this tool' })).toBeNull();
    expect(window.localStorage.getItem('sra.supportNudge')).not.toBeNull();
  });
});

describe('suggestionMailto', () => {
  it('fills the address, subject and a short body', () => {
    const url = suggestionMailto('a@b.com', '  George   Mason University ');
    expect(url.startsWith('mailto:a@b.com?subject=')).toBe(true);
    const q = new URLSearchParams(url.slice(url.indexOf('?') + 1));
    expect(q.get('subject')).toBe('School suggestion: George Mason University');
    expect(q.get('body')).toMatch(/Please add George Mason University/);
  });

  it('works with no school name', () => {
    const q = new URLSearchParams(suggestionMailto('a@b.com', '').split('?')[1]);
    expect(q.get('subject')).toBe('School suggestion for SAT Retake Advisor');
  });
});
