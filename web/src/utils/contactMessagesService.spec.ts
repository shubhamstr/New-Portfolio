import { normalizeContactMessage } from './contactMessagesService';

jest.mock('./firebase', () => ({
  firebaseReady: false,
  firestore: null,
}));

describe('contactMessagesService', () => {
  it('normalizes Firestore contact message documents', () => {
    const item = normalizeContactMessage('msg-1', {
      fullName: 'Ada Lovelace',
      email: 'ada@example.com',
      subject: 'Collaboration',
      message: 'Let us build something.',
      source: 'portfolio-contact-form',
      createdAt: { toMillis: () => 1700000000000 },
    });

    expect(item).toEqual({
      id: 'msg-1',
      fullName: 'Ada Lovelace',
      email: 'ada@example.com',
      subject: 'Collaboration',
      message: 'Let us build something.',
      source: 'portfolio-contact-form',
      createdAtMs: 1700000000000,
    });
  });

  it('provides safe defaults for partial message documents', () => {
    const item = normalizeContactMessage('msg-2', {
      createdAt: { seconds: 1700000000 },
    });

    expect(item).toEqual({
      id: 'msg-2',
      fullName: '',
      email: '',
      subject: 'Portfolio contact',
      message: '',
      source: '',
      createdAtMs: 1700000000000,
    });
  });
});
