import { useState } from 'react';
import { ContactMessageItem } from '../../utils/contactMessagesService';

type AdminMessagesTabProps = {
  messages: ContactMessageItem[];
  isLoading: boolean;
  error: string | null;
  deletingId: string | null;
  onRefresh: () => void;
  onDelete: (id: string) => void;
};

const formatTimestamp = (createdAtMs: number | null): string => {
  if (!createdAtMs) return 'Unknown date';
  return new Date(createdAtMs).toLocaleString();
};

const AdminMessagesTab = ({
  messages,
  isLoading,
  error,
  deletingId,
  onRefresh,
  onDelete,
}: AdminMessagesTabProps) => {
  const [searchQuery, setSearchQuery] = useState<string>('');

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredMessages = normalizedQuery
    ? messages.filter((item) =>
        [item.fullName, item.email, item.subject, item.message]
          .join(' ')
          .toLowerCase()
          .includes(normalizedQuery)
      )
    : messages;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Contact Messages</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Submissions from the portfolio contact form stored in{' '}
            <code>contactMessages</code>.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="search"
            value={searchQuery}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setSearchQuery(e.target.value)
            }
            placeholder="Search messages..."
            aria-label="Search contact messages"
            className="w-full sm:w-56 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <button
            type="button"
            disabled={isLoading}
            onClick={onRefresh}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs sm:text-sm font-medium hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800 transition"
          >
            {isLoading ? 'Loading...' : 'Refresh'}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs sm:text-sm text-rose-800 dark:border-rose-800/50 dark:bg-rose-950/40 dark:text-rose-300 space-y-1">
          <p className="font-medium">{error}</p>
          <p className="text-xs opacity-90">
            Ensure Firestore Security Rules allow your admin UID to read and
            delete documents in <code>contactMessages</code>.
          </p>
        </div>
      )}

      {isLoading && messages.length === 0 ? (
        <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
          Loading contact messages...
        </div>
      ) : filteredMessages.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
          {messages.length === 0
            ? 'No contact messages yet.'
            : 'No messages match your search.'}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredMessages.map((msg) => (
            <article
              key={msg.id}
              className="rounded-xl border border-slate-200 p-4 dark:border-slate-800 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-sm sm:text-base">
                      {msg.subject}
                    </h3>
                    {msg.source && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {msg.source}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                      {msg.fullName || 'Anonymous'}
                    </span>
                    {msg.email && (
                      <a
                        href={`mailto:${msg.email}`}
                        className="text-purple-600 hover:underline dark:text-purple-400"
                      >
                        {msg.email}
                      </a>
                    )}
                    <span>{formatTimestamp(msg.createdAtMs)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {msg.email && (
                    <a
                      href={`mailto:${msg.email}?subject=${encodeURIComponent(`Re: ${msg.subject}`)}`}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 transition"
                    >
                      Reply
                    </a>
                  )}
                  <button
                    type="button"
                    disabled={deletingId === msg.id}
                    onClick={() => onDelete(msg.id)}
                    aria-label={`Delete message from ${msg.fullName || msg.email || msg.id}`}
                    className="rounded-lg px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                  >
                    {deletingId === msg.id ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              </div>

              <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                {msg.message || '(Empty message)'}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminMessagesTab;
