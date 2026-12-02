type AdminRawJsonTabProps = {
  rawJson: string;
  jsonError: string | null;
  onChangeRawJson: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  onFormatRawJson: () => void;
};

const AdminRawJsonTab = ({
  rawJson,
  jsonError,
  onChangeRawJson,
  onFormatRawJson,
}: AdminRawJsonTabProps) => {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Edit raw portfolio JSON directly. Changes sync automatically with the
          other tabs when valid.
        </p>
        <button
          type="button"
          onClick={onFormatRawJson}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          Format JSON
        </button>
      </div>

      {jsonError && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-800/50 dark:bg-rose-950/40 dark:text-rose-300">
          {jsonError}
        </div>
      )}

      <textarea
        rows={22}
        value={rawJson}
        onChange={onChangeRawJson}
        spellCheck={false}
        aria-label="Raw portfolio JSON"
        className="w-full rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed dark:border-slate-700 dark:bg-slate-950"
      />
    </div>
  );
};

export default AdminRawJsonTab;
