import { afterEach, beforeEach, describe, expect, setSystemTime, test } from 'bun:test';
import { formatDateTime, formatRelativeTime, formatTime, isToday } from '../lib/utils';

describe('yard time formatting', () => {
  test('legacy strings without an offset are read as UTC', () => {
    expect(formatTime('2026-03-30 22:45')).toMatch(/^4:45\sPM$/);
    expect(formatTime('2026-03-30 22:45')).toBe(formatTime('2026-03-30T22:45:00Z'));
  });

  test('a date without a time keeps its calendar day', () => {
    expect(formatDateTime('2026-03-30')).toContain('Mar 30, 2026');
  });

  test('missing or invalid input shows a dash', () => {
    for (const value of [undefined, '', '   ', 'not a date']) {
      expect(formatDateTime(value)).toBe('—');
      expect(formatTime(value)).toBe('—');
    }
  });
});

describe('relative time', () => {
  beforeEach(() => setSystemTime(new Date('2026-03-31T05:30:00Z'))); // 11:30 PM Mar 30 in Denver
  afterEach(() => setSystemTime());

  test('minutes and hours', () => {
    expect(formatRelativeTime('2026-03-31T05:29:30Z')).toBe('just now');
    expect(formatRelativeTime('2026-03-31T05:16:00Z')).toBe('14m ago');
    expect(formatRelativeTime('2026-03-31T02:30:00Z')).toBe('3h ago');
    expect(formatRelativeTime(undefined)).toBe('time not recorded');
  });

  test('older and future values show the full date', () => {
    expect(formatRelativeTime('2026-03-28T18:00:00Z')).toStartWith('on Mar 28, 2026');
    expect(formatRelativeTime('2026-04-02T18:00:00Z')).toStartWith('Apr 2, 2026');
  });

  test('today follows the Denver day, not the UTC day', () => {
    expect(isToday('2026-03-30T18:00:00Z')).toBe(true);
    expect(isToday('2026-03-31T06:30:00Z')).toBe(false);
    expect(isToday(undefined)).toBe(false);
  });
});
