import { describe, it, expect } from 'vitest';
import { normalizeResumeData, normalizeSection } from './schema';

describe('normalizeSection', () => {
  it('wraps a single work-history object into an array', () => {
    const out = normalizeSection('workHistory', {
      company: 'Acme',
      title: 'Manager',
      dates: '2020-2022',
      bullets: ['Led a team'],
    });
    expect(out).toEqual([{ company: 'Acme', title: 'Manager', dates: '2020-2022', bullets: ['Led a team'] }]);
  });

  it('maps role/startDate/endDate/achievements onto the app schema', () => {
    const out = normalizeSection('workHistory', [
      {
        company: 'Acme',
        role: 'Senior Manager',
        startDate: '2020',
        endDate: '2022',
        achievements: [{ description: 'Increased sales by 20%' }],
      },
    ]);
    expect(out).toEqual([
      { company: 'Acme', title: 'Senior Manager', dates: '2020 – 2022', bullets: ['Increased sales by 20%'] },
    ]);
  });

  it('coerces a single string into a string array for skills', () => {
    expect(normalizeSection('skills', 'React')).toEqual(['React']);
  });

  it('returns an empty array for missing bullets', () => {
    const out = normalizeSection('workHistory', [{ company: 'Acme', title: 'Manager' }]);
    expect(out).toEqual([{ company: 'Acme', title: 'Manager', dates: '', bullets: [] }]);
  });
});

describe('normalizeResumeData', () => {
  it('normalizes a full LLM updatedData payload', () => {
    const out = normalizeResumeData({
      personalInfo: { name: 'Akshat', email: 'a@b.com', phone: '123', location: 'Dubai' },
      workHistory: [{ company: 'Acme', role: 'Manager', achievements: ['Led a team of 5'] }],
      skills: 'React',
      summary: 'Experienced PM',
    });
    expect(out.personalInfo).toEqual({
      fullName: 'Akshat',
      email: 'a@b.com',
      phone: '123',
      location: 'Dubai',
      linkedin: undefined,
      portfolio: undefined,
    });
    expect(out.workHistory).toEqual([
      { company: 'Acme', title: 'Manager', dates: '', bullets: ['Led a team of 5'] },
    ]);
    expect(out.skills).toEqual(['React']);
    expect(out.summary).toBe('Experienced PM');
  });

  it('returns an empty object for null/undefined input', () => {
    expect(normalizeResumeData(null)).toEqual({});
    expect(normalizeResumeData(undefined)).toEqual({});
  });
});
