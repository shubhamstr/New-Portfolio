import { Link } from 'react-router-dom';
import { User } from 'firebase/auth';

type AdminHeaderProps = {
  user: User | null;
  copiedUid: boolean;
  isDarkMode: boolean;
  onCopyUid: () => void;
  onToggleDarkMode: () => void;
  onLogout: () => void;
};

const AdminHeader = ({
  user,
  copiedUid,
  isDarkMode,
  onCopyUid,
  onToggleDarkMode,
  onLogout,
}: AdminHeaderProps) => {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 transition"
          >
            <i className="fa-solid fa-arrow-left text-xs" />
            Portfolio
          </Link>
          <div>
            <h1 className="text-lg font-bold tracking-tight">
              Portfolio{' '}
              <span className="text-purple-600 dark:text-purple-400">
                Admin
              </span>
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {user && (
            <div className="hidden sm:flex items-center gap-2 rounded-full border border-slate-200 bg-slate-100/80 px-3 py-1 text-xs dark:border-slate-700 dark:bg-slate-800">
              {user.photoURL && (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'User avatar'}
                  className="w-5 h-5 rounded-full"
                />
              )}
              <span className="font-medium truncate max-w-[140px]">
                {user.displayName || user.email || 'Admin User'}
              </span>
              <button
                type="button"
                onClick={onCopyUid}
                title="Copy Firebase UID for Firestore rules"
                className="text-slate-500 hover:text-purple-600 dark:text-slate-400 dark:hover:text-purple-400"
              >
                {copiedUid ? 'Copied UID' : 'Copy UID'}
              </button>
            </div>
          )}

          <button
            type="button"
            aria-label={
              isDarkMode ? 'Switch to light theme' : 'Switch to dark theme'
            }
            onClick={onToggleDarkMode}
            className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-slate-100 p-2 text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition"
          >
            <i
              className={`fa-solid ${isDarkMode ? 'fa-sun' : 'fa-moon'} text-sm`}
            />
          </button>

          {user && (
            <button
              type="button"
              onClick={onLogout}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 transition"
            >
              Sign Out
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

export default AdminHeader;
