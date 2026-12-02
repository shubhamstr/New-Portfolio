import { DataSourceOrigin } from '../../store/skillsStore';
import { StatusMessage } from './adminTypes';

type AdminToolbarProps = {
  dataSource: DataSourceOrigin | null;
  hasUnsavedChanges: boolean;
  userUid: string;
  firebaseAdminUid: string;
  isSaving: boolean;
  hasJsonError: boolean;
  status: StatusMessage;
  onReloadFirestore: () => void;
  onSeedFromLocal: () => void;
  onExportJson: () => void;
  onSaveToFirestore: () => void;
};

const AdminToolbar = ({
  dataSource,
  hasUnsavedChanges,
  userUid,
  firebaseAdminUid,
  isSaving,
  hasJsonError,
  status,
  onReloadFirestore,
  onSeedFromLocal,
  onExportJson,
  onSaveToFirestore,
}: AdminToolbarProps) => {
  return (
    <>
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              Active source: <strong>{dataSource || 'local'}</strong>
            </span>
            {hasUnsavedChanges && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                Unsaved changes
              </span>
            )}
            <span className="text-slate-500 dark:text-slate-400">
              UID: <code className="select-all">{userUid}</code>
            </span>
          </div>
          {!firebaseAdminUid && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tip: Lock Firestore write rules to your UID above and optionally
              set <code>FIREBASE_ADMIN_UID</code> in <code>web/.env</code>.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onReloadFirestore}
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs sm:text-sm font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800 transition"
          >
            Reload Firestore
          </button>
          <button
            type="button"
            onClick={onSeedFromLocal}
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs sm:text-sm font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800 transition"
          >
            Seed from db.json
          </button>
          <button
            type="button"
            onClick={onExportJson}
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs sm:text-sm font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800 transition"
          >
            Export db.json
          </button>
          <button
            type="button"
            disabled={isSaving || hasJsonError}
            onClick={onSaveToFirestore}
            className="rounded-lg bg-purple-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            {isSaving ? 'Saving...' : 'Save to Firestore'}
          </button>
        </div>
      </div>

      {status.message && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            status.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-300'
              : status.type === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800/50 dark:bg-rose-950/40 dark:text-rose-300'
                : 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-800/50 dark:bg-sky-950/40 dark:text-sky-300'
          }`}
        >
          {status.message}
        </div>
      )}
    </>
  );
};

export default AdminToolbar;
