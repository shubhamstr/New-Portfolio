import dbData from '../data/db.json';
import {
  normalizePortfolioData,
  validatePortfolioData,
} from './portfolioService';

jest.mock('./firebase', () => ({
  firebaseReady: false,
  firestore: null,
}));

describe('portfolioService', () => {
  it('validates local db.json without errors', () => {
    expect(validatePortfolioData(dbData)).toBeNull();
  });

  it('returns an error when top-level keys are missing', () => {
    expect(validatePortfolioData({})).toBe('Missing or invalid "skills" object.');
    expect(validatePortfolioData('invalid')).toBe(
      'Root JSON must be an object.'
    );
  });

  it('normalizes portfolio data and strips extra metadata', () => {
    const normalized = normalizePortfolioData({
      ...dbData,
      updatedAt: '2026-01-01',
      updatedBy: 'uid-123',
    });

    expect(normalized.skills.frontend.length).toBeGreaterThan(0);
    expect(normalized.projects.length).toBeGreaterThan(0);
    expect(Object.keys(normalized).sort()).toEqual([
      'URLs',
      'projects',
      'skills',
    ]);
  });
});
