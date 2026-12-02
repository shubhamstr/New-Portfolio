import { useState } from 'react';

type AdminUrlsTabProps = {
  urls: Record<string, string>;
  onChangeUrls: (nextUrls: Record<string, string>) => void;
};

const AdminUrlsTab = ({ urls, onChangeUrls }: AdminUrlsTabProps) => {
  const [newUrlKey, setNewUrlKey] = useState<string>('');
  const [newUrlValue, setNewUrlValue] = useState<string>('');

  const handleUpdateUrl = (key: string, value: string) => {
    onChangeUrls({ ...urls, [key]: value });
  };

  const handleDeleteUrl = (key: string) => {
    const nextUrls = { ...urls };
    delete nextUrls[key];
    onChangeUrls(nextUrls);
  };

  const handleAddUrl = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedKey = newUrlKey.trim();
    if (!trimmedKey) return;
    onChangeUrls({ ...urls, [trimmedKey]: newUrlValue.trim() });
    setNewUrlKey('');
    setNewUrlValue('');
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
      <form
        onSubmit={handleAddUrl}
        className="grid grid-cols-1 sm:grid-cols-12 gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60"
      >
        <input
          type="text"
          placeholder="Key (e.g. youtubeURL)"
          value={newUrlKey}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setNewUrlKey(e.target.value)
          }
          className="sm:col-span-4 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        />
        <input
          type="url"
          placeholder="https://..."
          value={newUrlValue}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setNewUrlValue(e.target.value)
          }
          className="sm:col-span-6 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        />
        <button
          type="submit"
          className="sm:col-span-2 rounded-lg bg-purple-600 px-3 py-2 text-sm font-medium text-white hover:bg-purple-700 transition"
        >
          Add URL
        </button>
      </form>

      <div className="space-y-2">
        {Object.entries(urls).map(([key, value]) => (
          <div
            key={key}
            className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
          >
            <span className="sm:col-span-3 text-xs sm:text-sm font-mono text-slate-600 dark:text-slate-300 truncate">
              {key}
            </span>
            <input
              type="url"
              value={value}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                handleUpdateUrl(key, e.target.value)
              }
              aria-label={key}
              className="sm:col-span-8 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
            <button
              type="button"
              onClick={() => handleDeleteUrl(key)}
              className="sm:col-span-1 justify-self-end rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
            >
              Delete
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminUrlsTab;
