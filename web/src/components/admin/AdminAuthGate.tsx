import { User } from 'firebase/auth';
import { StatusMessage } from './adminTypes';

type AdminAuthGateProps = {
  firebaseReady: boolean;
  authLoading: boolean;
  user: User | null;
  authorized: boolean;
  firebaseAdminUid: string;
  status: StatusMessage;
  onGoogleLogin: () => void;
};

const AdminAuthGate = ({
  firebaseReady,
  authLoading,
  user,
  authorized,
  firebaseAdminUid,
  status,
  onGoogleLogin,
}: AdminAuthGateProps) => {
  if (!firebaseReady) {
    return (
      <div className="max-w-xl mx-auto rounded-2xl border border-amber-200 bg-white p-6 shadow-sm dark:border-amber-800/50 dark:bg-slate-900">
        <h2 className="text-xl font-semibold text-amber-700 dark:text-amber-400 mb-2">
          Firebase Not Configured
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Add your Firebase project credentials in{' '}
          <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
            web/.env
          </code>{' '}
          (see{' '}
          <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
            web/.env.example
          </code>
          ) and enable Google Sign-In + Firestore in the Firebase Console.
        </p>
      </div>
    );
  }

  if (authLoading) {
    return (
      <div className="max-w-md mx-auto text-center py-16 text-slate-500 dark:text-slate-400">
        Checking authentication...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400 flex items-center justify-center mx-auto mb-4">
          <i className="fa-brands fa-google text-2xl" />
        </div>
        <h2 className="text-2xl font-bold mb-2">Admin Sign In</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
          Sign in with Google via Firebase Auth to edit and publish portfolio
          data to Firestore.
        </p>
        <button
          type="button"
          onClick={onGoogleLogin}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-purple-600 dark:hover:bg-purple-700 transition"
        >
          <i className="fa-brands fa-google text-base" />
          Sign in with Google
        </button>
        {status.message && (
          <p className="mt-4 text-xs text-rose-600 dark:text-rose-400">
            {status.message}
          </p>
        )}
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="max-w-lg mx-auto rounded-2xl border border-rose-200 bg-white p-6 shadow-sm dark:border-rose-900/50 dark:bg-slate-900">
        <h2 className="text-xl font-bold text-rose-600 dark:text-rose-400 mb-2">
          Access Denied
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
          This account is not authorized to edit portfolio data. Signed-in UID:
        </p>
        <code className="block rounded-lg bg-slate-100 dark:bg-slate-800 px-3 py-2 text-xs break-all mb-4">
          {user.uid}
        </code>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Configured{' '}
          <code className="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
            FIREBASE_ADMIN_UID
          </code>
          : {firebaseAdminUid}
        </p>
      </div>
    );
  }

  return null;
};

export default AdminAuthGate;
