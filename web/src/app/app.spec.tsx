import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import dbData from '../data/db.json';
import App from './app';
import * as portfolioService from '../utils/portfolioService';

jest.mock('firebase/auth', () => ({
  onAuthStateChanged: jest.fn(() => jest.fn()),
  signInWithPopup: jest.fn(),
  signOut: jest.fn(),
  GoogleAuthProvider: jest.fn(),
  getAuth: jest.fn(),
}));

jest.mock('../utils/firebase', () => ({
  firebaseReady: false,
  firebaseApp: null,
  firestore: null,
  firebaseAuth: null,
  firebaseAdminUid: '',
  googleProvider: {},
  isAuthorizedAdmin: () => false,
}));

describe('App', () => {
  beforeEach(() => {
    jest
      .spyOn(portfolioService, 'loadPortfolioData')
      .mockResolvedValue({
        data: portfolioService.normalizePortfolioData(dbData),
        source: 'local-fallback',
      });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should render portfolio successfully', () => {
    const { getAllByText } = render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );
    expect(getAllByText(/Shubham Sutar/i).length).toBeGreaterThan(0);
  });

  it('should render admin route at /admin', () => {
    const { getByText } = render(
      <MemoryRouter initialEntries={['/admin']}>
        <App />
      </MemoryRouter>
    );
    expect(getByText(/Firebase Not Configured/i)).toBeTruthy();
  });
});
