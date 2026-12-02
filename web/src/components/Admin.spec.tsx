import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Admin from './Admin';
import * as contactMessagesService from '../utils/contactMessagesService';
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

jest.mock('../utils/contactMessagesService', () => ({
  CONTACT_MESSAGES_COLLECTION: 'contactMessages',
  fetchContactMessagesFromFirestore: jest.fn(),
  deleteContactMessageFromFirestore: jest.fn(),
}));

describe('Admin', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (firebaseUtils.isAuthorizedAdmin as jest.Mock).mockImplementation(
      (uid?: string | null) => Boolean(uid)
    );
    (
      contactMessagesService.fetchContactMessagesFromFirestore as jest.Mock
    ).mockResolvedValue([]);
    (
      contactMessagesService.deleteContactMessageFromFirestore as jest.Mock
    ).mockResolvedValue(undefined);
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

  it('renders editor tabs when authenticated as authorized user', async () => {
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
    expect(
      await screen.findByRole('button', { name: /^Messages \(0\)/i })
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Raw JSON' })).toBeTruthy();
  });

  it('displays and deletes contact messages in the Messages tab', async () => {
    (
      contactMessagesService.fetchContactMessagesFromFirestore as jest.Mock
    ).mockResolvedValue([
      {
        id: 'msg-1',
        fullName: 'Jane Doe',
        email: 'jane@example.com',
        subject: 'Project Inquiry',
        message: 'Interested in collaborating on a React app.',
        source: 'portfolio-contact-form',
        createdAtMs: 1700000000000,
      },
    ]);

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

    const messagesTab = await screen.findByRole('button', {
      name: /Messages \(1\)/i,
    });
    fireEvent.click(messagesTab);

    expect(screen.getByText('Project Inquiry')).toBeTruthy();
    expect(screen.getByText('Jane Doe')).toBeTruthy();
    expect(screen.getByText('jane@example.com')).toBeTruthy();
    expect(
      screen.getByText('Interested in collaborating on a React app.')
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole('button', { name: /Delete message from Jane Doe/i })
    );

    await waitFor(() => {
      expect(
        contactMessagesService.deleteContactMessageFromFirestore
      ).toHaveBeenCalledWith('msg-1');
    });
    expect(screen.getByText('No contact messages yet.')).toBeTruthy();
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
