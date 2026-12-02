import { useCallback, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { PortfolioData, useSkillsStore } from '../store/skillsStore';
import {
  ContactMessageItem,
  deleteContactMessageFromFirestore,
  fetchContactMessagesFromFirestore,
} from '../utils/contactMessagesService';
import {
  firebaseAdminUid,
  firebaseAuth,
  firebaseReady,
  googleProvider,
  isAuthorizedAdmin,
} from '../utils/firebase';
import {
  fetchPortfolioFromFirestore,
  getLocalPortfolioData,
  normalizePortfolioData,
  savePortfolioToFirestore,
  validatePortfolioData,
} from '../utils/portfolioService';
import AdminAuthGate from './admin/AdminAuthGate';
import AdminHeader from './admin/AdminHeader';
import AdminMessagesTab from './admin/AdminMessagesTab';
import AdminProjectsTab from './admin/AdminProjectsTab';
import AdminRawJsonTab from './admin/AdminRawJsonTab';
import AdminSkillsTab from './admin/AdminSkillsTab';
import AdminToolbar from './admin/AdminToolbar';
import AdminUrlsTab from './admin/AdminUrlsTab';
import { AdminTab, StatusMessage } from './admin/adminTypes';

type AdminProps = {
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
};

const Admin = ({ isDarkMode, onToggleDarkMode }: AdminProps) => {
  const skillsData = useSkillsStore((state) => state.skillsData);
  const dataSource = useSkillsStore((state) => state.dataSource);
  const setSkillsData = useSkillsStore((state) => state.setSkillsData);

  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(firebaseReady);
  const [activeTab, setActiveTab] = useState<AdminTab>('skills');

  const [draftData, setDraftData] = useState<PortfolioData>(() =>
    skillsData ? normalizePortfolioData(skillsData) : getLocalPortfolioData()
  );
  const [rawJson, setRawJson] = useState<string>(() =>
    JSON.stringify(
      skillsData ? normalizePortfolioData(skillsData) : getLocalPortfolioData(),
      null,
      2
    )
  );
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [status, setStatus] = useState<StatusMessage>({
    type: '',
    message: '',
  });
  const [copiedUid, setCopiedUid] = useState<boolean>(false);

  const [messages, setMessages] = useState<ContactMessageItem[]>([]);
  const [messagesLoading, setMessagesLoading] = useState<boolean>(false);
  const [messagesError, setMessagesError] = useState<string | null>(null);
  const [deletingMessageId, setDeletingMessageId] = useState<string | null>(
    null
  );

  const authorized = isAuthorizedAdmin(user?.uid);

  const loadContactMessages = useCallback(async () => {
    if (!firebaseReady || !user || !authorized) return;

    setMessagesLoading(true);
    setMessagesError(null);
    try {
      const loaded = await fetchContactMessagesFromFirestore();
      setMessages(loaded);
    } catch (error) {
      setMessagesError(
        error instanceof Error
          ? error.message
          : 'Failed to load contact messages from Firestore.'
      );
    } finally {
      setMessagesLoading(false);
    }
  }, [user, authorized]);

  useEffect(() => {
    if (!firebaseReady || !firebaseAuth) {
      setAuthLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(firebaseAuth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (skillsData && !hasUnsavedChanges) {
      const normalized = normalizePortfolioData(skillsData);
      setDraftData(normalized);
      setRawJson(JSON.stringify(normalized, null, 2));
      setJsonError(null);
    }
  }, [skillsData, hasUnsavedChanges]);

  useEffect(() => {
    if (firebaseReady && user && authorized) {
      void loadContactMessages();
    } else {
      setMessages([]);
      setMessagesError(null);
    }
  }, [user, authorized, loadContactMessages]);

  const applyDraftUpdate = (nextData: PortfolioData) => {
    setDraftData(nextData);
    setRawJson(JSON.stringify(nextData, null, 2));
    setJsonError(null);
    setHasUnsavedChanges(true);
  };

  const handleGoogleLogin = async () => {
    if (!firebaseReady || !firebaseAuth) {
      setStatus({
        type: 'error',
        message:
          'Firebase is not configured. Add your web/.env credentials first.',
      });
      return;
    }

    setStatus({ type: '', message: '' });
    try {
      await signInWithPopup(firebaseAuth, googleProvider);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Google sign-in failed. Please try again.';
      setStatus({ type: 'error', message });
    }
  };

  const handleLogout = async () => {
    if (!firebaseAuth) return;
    try {
      await signOut(firebaseAuth);
      setStatus({ type: 'info', message: 'Signed out successfully.' });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to sign out.';
      setStatus({ type: 'error', message });
    }
  };

  const handleCopyUid = async () => {
    if (!user?.uid || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(user.uid);
      setCopiedUid(true);
      setTimeout(() => setCopiedUid(false), 2000);
    } catch {
      setCopiedUid(false);
    }
  };

  const handleReloadFromFirestore = async () => {
    setStatus({ type: '', message: '' });
    try {
      const firestoreData = await fetchPortfolioFromFirestore();
      if (!firestoreData) {
        setStatus({
          type: 'info',
          message:
            'No document found in Firestore yet (portfolio/data). Click "Seed from db.json" and "Save to Firestore" to initialize it.',
        });
        return;
      }
      setDraftData(firestoreData);
      setRawJson(JSON.stringify(firestoreData, null, 2));
      setJsonError(null);
      setHasUnsavedChanges(false);
      setSkillsData(firestoreData, 'firestore');
      setStatus({
        type: 'success',
        message: 'Loaded latest portfolio data from Firestore.',
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to load data from Firestore.';
      setStatus({ type: 'error', message });
    }
  };

  const handleSeedFromLocal = () => {
    const localData = getLocalPortfolioData();
    applyDraftUpdate(localData);
    setStatus({
      type: 'info',
      message:
        'Loaded local web/src/data/db.json into the editor. Click "Save to Firestore" to publish.',
    });
  };

  const handleExportJson = () => {
    const formatted = JSON.stringify(draftData, null, 2);
    const blob = new Blob([formatted + '\n'], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'db.json';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveToFirestore = async () => {
    if (jsonError) {
      setStatus({
        type: 'error',
        message: 'Fix JSON validation errors before saving.',
      });
      return;
    }

    setIsSaving(true);
    setStatus({ type: '', message: '' });
    try {
      await savePortfolioToFirestore(
        draftData,
        user?.email || user?.displayName || user?.uid || null
      );
      setSkillsData(draftData, 'firestore');
      setHasUnsavedChanges(false);
      setStatus({
        type: 'success',
        message: 'Saved portfolio data to Firestore! Changes are live now.',
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to save to Firestore. Check Firestore Security Rules.';
      setStatus({ type: 'error', message });
    } finally {
      setIsSaving(false);
    }
  };

  const handleRawJsonChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setRawJson(value);
    try {
      const parsed: unknown = JSON.parse(value);
      const schemaError = validatePortfolioData(parsed);
      if (schemaError) {
        setJsonError(schemaError);
        return;
      }
      const normalized = normalizePortfolioData(parsed);
      setDraftData(normalized);
      setJsonError(null);
      setHasUnsavedChanges(true);
    } catch (error) {
      setJsonError(
        error instanceof Error ? error.message : 'Invalid JSON syntax.'
      );
    }
  };

  const handleFormatRawJson = () => {
    try {
      const parsed: unknown = JSON.parse(rawJson);
      const schemaError = validatePortfolioData(parsed);
      if (schemaError) {
        setJsonError(schemaError);
        return;
      }
      const normalized = normalizePortfolioData(parsed);
      setDraftData(normalized);
      setRawJson(JSON.stringify(normalized, null, 2));
      setJsonError(null);
    } catch (error) {
      setJsonError(
        error instanceof Error ? error.message : 'Invalid JSON syntax.'
      );
    }
  };

  const handleDeleteMessage = async (id: string) => {
    setDeletingMessageId(id);
    setMessagesError(null);
    try {
      await deleteContactMessageFromFirestore(id);
      setMessages((prev) => prev.filter((item) => item.id !== id));
    } catch (error) {
      setMessagesError(
        error instanceof Error
          ? error.message
          : 'Failed to delete message from Firestore.'
      );
    } finally {
      setDeletingMessageId(null);
    }
  };

  const showEditor = firebaseReady && !authLoading && Boolean(user) && authorized;

  const tabs: { id: AdminTab; label: string }[] = [
    { id: 'skills', label: 'Skills' },
    { id: 'projects', label: `Projects (${draftData.projects.length})` },
    { id: 'urls', label: `URLs (${Object.keys(draftData.URLs).length})` },
    { id: 'messages', label: `Messages (${messages.length})` },
    { id: 'json', label: 'Raw JSON' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-300">
      <AdminHeader
        user={user}
        copiedUid={copiedUid}
        isDarkMode={isDarkMode}
        onCopyUid={handleCopyUid}
        onToggleDarkMode={onToggleDarkMode}
        onLogout={handleLogout}
      />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {!showEditor || !user ? (
          <AdminAuthGate
            firebaseReady={firebaseReady}
            authLoading={authLoading}
            user={user}
            authorized={authorized}
            firebaseAdminUid={firebaseAdminUid}
            status={status}
            onGoogleLogin={handleGoogleLogin}
          />
        ) : (
          <div className="space-y-6">
            <AdminToolbar
              dataSource={dataSource}
              hasUnsavedChanges={hasUnsavedChanges}
              userUid={user.uid}
              firebaseAdminUid={firebaseAdminUid}
              isSaving={isSaving}
              hasJsonError={Boolean(jsonError)}
              status={status}
              onReloadFirestore={handleReloadFromFirestore}
              onSeedFromLocal={handleSeedFromLocal}
              onExportJson={handleExportJson}
              onSaveToFirestore={handleSaveToFirestore}
            />

            <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                    activeTab === tab.id
                      ? 'bg-purple-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {activeTab === 'skills' && (
              <AdminSkillsTab
                skills={draftData.skills}
                onChangeSkills={(skills) =>
                  applyDraftUpdate({ ...draftData, skills })
                }
              />
            )}

            {activeTab === 'projects' && (
              <AdminProjectsTab
                projects={draftData.projects}
                onChangeProjects={(projects) =>
                  applyDraftUpdate({ ...draftData, projects })
                }
              />
            )}

            {activeTab === 'urls' && (
              <AdminUrlsTab
                urls={draftData.URLs}
                onChangeUrls={(URLs) =>
                  applyDraftUpdate({ ...draftData, URLs })
                }
              />
            )}

            {activeTab === 'messages' && (
              <AdminMessagesTab
                messages={messages}
                isLoading={messagesLoading}
                error={messagesError}
                deletingId={deletingMessageId}
                onRefresh={() => {
                  void loadContactMessages();
                }}
                onDelete={(id) => {
                  void handleDeleteMessage(id);
                }}
              />
            )}

            {activeTab === 'json' && (
              <AdminRawJsonTab
                rawJson={rawJson}
                jsonError={jsonError}
                onChangeRawJson={handleRawJsonChange}
                onFormatRawJson={handleFormatRawJson}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default Admin;
