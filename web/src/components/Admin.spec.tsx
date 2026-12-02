import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Admin from './Admin';
import * as firebaseUtils from '../utils/firebase';

const mockOnAuthStateChanged = jest.fn();
const mockSignInWithPopup = jest.fn();
const mockSignOut = jest.fn();

jest.mock('firebase/auth', () => ({
  onAuthStateChanged: (...args: unknown[]) => mockOnAuthStateChanged(...args),
  signInWithPopup: (...args: unknown[]) => mockSignInWithPopup(...args),
  signOut: (...args: unknown[]) => mockSignOut(...args),
  GoogleAuthProvider: jest.fn(),
  getAuth: jest.fn(),
}));

jest.mock('../utils/firebase', () => ({
  firebaseReady: true,
  firebaseApp: {},
  firestore: {},
  firebaseAuth: {},
  firebaseAdminUid: '',
  googleProvider: {},
  isAuthorizedAdmin: jest.fn((uid?: string | null) => Boolean(uid)),
}));

describe('Admin', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (firebaseUtils.isAuthorizedAdmin as jest.Mock).mockImplementation(
      (uid?: string | null) => Boolean(uid)
    );
  });

  it('shows Google sign-in button when user is not signed in', () => {
    mockOnAuthStateChanged.mockImplementation((_auth, callback) => {
      callback(null);
      return jest.fn();
    });

    render(
      <MemoryRouter>
        <Admin isDarkMode={false} onToggleDarkMode={jest.fn()} />
      </MemoryRouter>
    );

    expect(screen.getByText(/Admin Sign In/i)).toBeTruthy();
    const button = screen.getByRole('button', { name: /Sign in with Google/i });
    fireEvent.click(button);
    expect(mockSignInWithPopup).toHaveBeenCalledTimes(1);
  });

  it('renders editor tabs when authenticated as authorized user', () => {
    mockOnAuthStateChanged.mockImplementation((_auth, callback) => {
      callback({
        uid: 'admin-uid-1',
        displayName: 'Shubham',
        email: 'shubham@example.com',
      });
      return jest.fn();
    });

    render(
      <MemoryRouter>
        <Admin isDarkMode={false} onToggleDarkMode={jest.fn()} />
      </MemoryRouter>
    );

    expect(screen.getByRole('button', { name: 'Save to Firestore' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Skills' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Projects/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^URLs/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Raw JSON' })).toBeTruthy();
  });

  it('shows access denied when user is not authorized', () => {
    (firebaseUtils.isAuthorizedAdmin as jest.Mock).mockReturnValue(false);
    mockOnAuthStateChanged.mockImplementation((_auth, callback) => {
      callback({
        uid: 'other-uid',
        displayName: 'Other User',
      });
      return jest.fn();
    });

    render(
      <MemoryRouter>
        <Admin isDarkMode={false} onToggleDarkMode={jest.fn()} />
      </MemoryRouter>
    );

    expect(screen.getByText(/Access Denied/i)).toBeTruthy();
    expect(screen.getByText('other-uid')).toBeTruthy();
  });
});
