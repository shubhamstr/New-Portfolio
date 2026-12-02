import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  PortfolioData,
  ProjectItem,
  SkillCategoryKey,
  SkillItem,
  useSkillsStore,
} from '../store/skillsStore';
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

type AdminProps = {
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
};

type AdminTab = 'skills' | 'projects' | 'urls' | 'json';

type StatusMessage = {
  type: 'success' | 'error' | 'info' | '';
  message: string;
};

const SKILL_CATEGORIES: { key: SkillCategoryKey; label: string }[] = [
  { key: 'frontend', label: 'Frontend' },
  { key: 'backend', label: 'Backend' },
  { key: 'database', label: 'Database' },
  { key: 'tools', label: 'Tools' },
  { key: 'concepts', label: 'Concepts' },
  { key: 'cloud', label: 'Cloud' },
];

const EMPTY_PROJECT: ProjectItem = {
  title: '',
  description: '',
  image: '',
  techStacks: [],
  demoLink: '',
  githubLink: '',
  type: 'featured',
  visible: true,
  inProgress: false,
};

const formatGithubLinkInput = (githubLink: string | string[]): string =>
  Array.isArray(githubLink) ? githubLink.join(', ') : githubLink;

const parseGithubLinkInput = (value: string): string | string[] => {
  const parts = value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  if (parts.length <= 1) {
    return parts[0] || '';
  }
  return parts;
};

const Admin = ({ isDarkMode, onToggleDarkMode }: AdminProps) => {
  const skillsData = useSkillsStore((state) => state.skillsData);
  const dataSource = useSkillsStore((state) => state.dataSource);
  const setSkillsData = useSkillsStore((state) => state.setSkillsData);

  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(firebaseReady);
  const [activeTab, setActiveTab] = useState<AdminTab>('skills');
  const [selectedCategory, setSelectedCategory] =
    useState<SkillCategoryKey>('frontend');
  const [projectFilter, setProjectFilter] = useState<
    'all' | 'featured' | 'others' | 'tools'
  >('all');
  const [editingProjectIndex, setEditingProjectIndex] = useState<number | null>(
    null
  );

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

  const [newSkill, setNewSkill] = useState<SkillItem>({
    name: '',
    level: 75,
    visible: true,
  });
  const [newUrlKey, setNewUrlKey] = useState<string>('');
  const [newUrlValue, setNewUrlValue] = useState<string>('');
  const [copiedUid, setCopiedUid] = useState<boolean>(false);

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
        message: 'Firebase is not configured. Add your web/.env credentials first.',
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

  const handleAddSkill = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedName = newSkill.name.trim();
    if (!trimmedName) return;

    const updatedSkills = {
      ...draftData.skills,
      [selectedCategory]: [
        ...draftData.skills[selectedCategory],
        {
          name: trimmedName,
          level: Math.max(0, Math.min(100, Number(newSkill.level) || 0)),
          visible: newSkill.visible,
        },
      ],
    };

    applyDraftUpdate({ ...draftData, skills: updatedSkills });
    setNewSkill({ name: '', level: 75, visible: true });
  };

  const handleUpdateSkill = (
    index: number,
    patch: Partial<SkillItem>
  ) => {
    const list = [...draftData.skills[selectedCategory]];
    list[index] = { ...list[index], ...patch };
    applyDraftUpdate({
      ...draftData,
      skills: { ...draftData.skills, [selectedCategory]: list },
    });
  };

  const handleDeleteSkill = (index: number) => {
    const list = draftData.skills[selectedCategory].filter((_, i) => i !== index);
    applyDraftUpdate({
      ...draftData,
      skills: { ...draftData.skills, [selectedCategory]: list },
    });
  };

  const handleAddProject = () => {
    const nextProjects = [
      {
        ...EMPTY_PROJECT,
        title: `New Project ${draftData.projects.length + 1}`,
        type: projectFilter === 'all' ? 'featured' : projectFilter,
      },
      ...draftData.projects,
    ];
    applyDraftUpdate({ ...draftData, projects: nextProjects });
    setEditingProjectIndex(0);
  };

  const handleUpdateProject = (
    index: number,
    patch: Partial<ProjectItem>
  ) => {
    const nextProjects = [...draftData.projects];
    nextProjects[index] = { ...nextProjects[index], ...patch };
    applyDraftUpdate({ ...draftData, projects: nextProjects });
  };

  const handleMoveProject = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= draftData.projects.length) return;
    const nextProjects = [...draftData.projects];
    const [moved] = nextProjects.splice(index, 1);
    nextProjects.splice(targetIndex, 0, moved);
    applyDraftUpdate({ ...draftData, projects: nextProjects });
    if (editingProjectIndex === index) {
      setEditingProjectIndex(targetIndex);
    }
  };

  const handleDeleteProject = (index: number) => {
    const nextProjects = draftData.projects.filter((_, i) => i !== index);
    applyDraftUpdate({ ...draftData, projects: nextProjects });
    if (editingProjectIndex === index) {
      setEditingProjectIndex(null);
    } else if (editingProjectIndex !== null && editingProjectIndex > index) {
      setEditingProjectIndex(editingProjectIndex - 1);
    }
  };

  const handleUpdateUrl = (key: string, value: string) => {
    applyDraftUpdate({
      ...draftData,
      URLs: { ...draftData.URLs, [key]: value },
    });
  };

  const handleDeleteUrl = (key: string) => {
    const nextUrls = { ...draftData.URLs };
    delete nextUrls[key];
    applyDraftUpdate({ ...draftData, URLs: nextUrls });
  };

  const handleAddUrl = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedKey = newUrlKey.trim();
    if (!trimmedKey) return;
    applyDraftUpdate({
      ...draftData,
      URLs: { ...draftData.URLs, [trimmedKey]: newUrlValue.trim() },
    });
    setNewUrlKey('');
    setNewUrlValue('');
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

  const authorized = isAuthorizedAdmin(user?.uid);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-300">
      {/* Top Bar */}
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
                Portfolio <span className="text-purple-600 dark:text-purple-400">Admin</span>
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
                  onClick={handleCopyUid}
                  title="Copy Firebase UID for Firestore rules"
                  className="text-slate-500 hover:text-purple-600 dark:text-slate-400 dark:hover:text-purple-400"
                >
                  {copiedUid ? 'Copied UID' : 'Copy UID'}
                </button>
              </div>
            )}

            <button
              type="button"
              aria-label={isDarkMode ? 'Switch to light theme' : 'Switch to dark theme'}
              onClick={onToggleDarkMode}
              className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-slate-100 p-2 text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition"
            >
              <i className={`fa-solid ${isDarkMode ? 'fa-sun' : 'fa-moon'} text-sm`} />
            </button>

            {user && (
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 transition"
              >
                Sign Out
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {!firebaseReady ? (
          <div className="max-w-xl mx-auto rounded-2xl border border-amber-200 bg-white p-6 shadow-sm dark:border-amber-800/50 dark:bg-slate-900">
            <h2 className="text-xl font-semibold text-amber-700 dark:text-amber-400 mb-2">
              Firebase Not Configured
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Add your Firebase project credentials in <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">web/.env</code> (see <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">web/.env.example</code>) and enable Google Sign-In + Firestore in the Firebase Console.
            </p>
          </div>
        ) : authLoading ? (
          <div className="max-w-md mx-auto text-center py-16 text-slate-500 dark:text-slate-400">
            Checking authentication...
          </div>
        ) : !user ? (
          <div className="max-w-md mx-auto rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400 flex items-center justify-center mx-auto mb-4">
              <i className="fa-brands fa-google text-2xl" />
            </div>
            <h2 className="text-2xl font-bold mb-2">Admin Sign In</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
              Sign in with Google via Firebase Auth to edit and publish portfolio data to Firestore.
            </p>
            <button
              type="button"
              onClick={handleGoogleLogin}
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
        ) : !authorized ? (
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
              Configured <code className="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800">FIREBASE_ADMIN_UID</code>: {firebaseAdminUid}
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Toolbar & Status */}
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
                    UID: <code className="select-all">{user.uid}</code>
                  </span>
                </div>
                {!firebaseAdminUid && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Tip: Lock Firestore write rules to your UID above and optionally set{' '}
                    <code>FIREBASE_ADMIN_UID</code> in <code>web/.env</code>.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleReloadFromFirestore}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs sm:text-sm font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800 transition"
                >
                  Reload Firestore
                </button>
                <button
                  type="button"
                  onClick={handleSeedFromLocal}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs sm:text-sm font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800 transition"
                >
                  Seed from db.json
                </button>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs sm:text-sm font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800 transition"
                >
                  Export db.json
                </button>
                <button
                  type="button"
                  disabled={isSaving || Boolean(jsonError)}
                  onClick={handleSaveToFirestore}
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

            {/* Tabs */}
            <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              {(
                [
                  { id: 'skills', label: 'Skills' },
                  {
                    id: 'projects',
                    label: `Projects (${draftData.projects.length})`,
                  },
                  {
                    id: 'urls',
                    label: `URLs (${Object.keys(draftData.URLs).length})`,
                  },
                  { id: 'json', label: 'Raw JSON' },
                ] as { id: AdminTab; label: string }[]
              ).map((tab) => (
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

            {/* Skills Tab */}
            {activeTab === 'skills' && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-5">
                <div className="flex flex-wrap gap-2">
                  {SKILL_CATEGORIES.map((category) => (
                    <button
                      key={category.key}
                      type="button"
                      onClick={() => setSelectedCategory(category.key)}
                      className={`rounded-lg px-3 py-1.5 text-xs sm:text-sm font-medium transition ${
                        selectedCategory === category.key
                          ? 'bg-slate-900 text-white dark:bg-purple-500'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                      }`}
                    >
                      {category.label} ({draftData.skills[category.key].length})
                    </button>
                  ))}
                </div>

                {/* Add Skill Form */}
                <form
                  onSubmit={handleAddSkill}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60"
                >
                  <input
                    type="text"
                    placeholder="Skill name (e.g. GraphQL)"
                    value={newSkill.name}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setNewSkill((prev) => ({ ...prev, name: e.target.value }))
                    }
                    className="sm:col-span-6 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={newSkill.level}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setNewSkill((prev) => ({
                        ...prev,
                        level: Number(e.target.value),
                      }))
                    }
                    aria-label="Skill proficiency level"
                    className="sm:col-span-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                  <label className="sm:col-span-2 flex items-center gap-2 text-sm px-2">
                    <input
                      type="checkbox"
                      checked={newSkill.visible}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setNewSkill((prev) => ({
                          ...prev,
                          visible: e.target.checked,
                        }))
                      }
                    />
                    Visible
                  </label>
                  <button
                    type="submit"
                    className="sm:col-span-2 rounded-lg bg-purple-600 px-3 py-2 text-sm font-medium text-white hover:bg-purple-700 transition"
                  >
                    Add Skill
                  </button>
                </form>

                {/* Skill Rows */}
                <div className="space-y-2">
                  {draftData.skills[selectedCategory].map((skill, index) => (
                    <div
                      key={`${selectedCategory}-${index}`}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                    >
                      <input
                        type="text"
                        value={skill.name}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          handleUpdateSkill(index, { name: e.target.value })
                        }
                        aria-label="Skill name"
                        className="sm:col-span-6 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                      />
                      <div className="sm:col-span-3 flex items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={skill.level}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            handleUpdateSkill(index, {
                              level: Math.max(
                                0,
                                Math.min(100, Number(e.target.value) || 0)
                              ),
                            })
                          }
                          aria-label="Skill level"
                          className="w-20 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                        />
                        <span className="text-xs text-slate-500">%</span>
                      </div>
                      <label className="sm:col-span-2 flex items-center gap-2 text-xs sm:text-sm">
                        <input
                          type="checkbox"
                          checked={skill.visible}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            handleUpdateSkill(index, {
                              visible: e.target.checked,
                            })
                          }
                        />
                        Visible
                      </label>
                      <button
                        type="button"
                        onClick={() => handleDeleteSkill(index)}
                        aria-label={`Delete ${skill.name}`}
                        className="sm:col-span-1 justify-self-end rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Projects Tab */}
            {activeTab === 'projects' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-2">
                    {(['all', 'featured', 'others', 'tools'] as const).map(
                      (filterKey) => (
                        <button
                          key={filterKey}
                          type="button"
                          onClick={() => setProjectFilter(filterKey)}
                          className={`rounded-lg px-3 py-1.5 text-xs sm:text-sm font-medium capitalize transition ${
                            projectFilter === filterKey
                              ? 'bg-slate-900 text-white dark:bg-purple-500'
                              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                          }`}
                        >
                          {filterKey}
                        </button>
                      )
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleAddProject}
                    className="rounded-lg bg-purple-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-purple-700 transition"
                  >
                    + Add Project
                  </button>
                </div>

                <div className="space-y-3">
                  {draftData.projects.map((project, index) => {
                    if (
                      projectFilter !== 'all' &&
                      project.type !== projectFilter
                    ) {
                      return null;
                    }
                    const isExpanded = editingProjectIndex === index;

                    return (
                      <div
                        key={`project-${index}`}
                        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-medium text-purple-700 dark:bg-purple-950/60 dark:text-purple-300">
                              {project.type}
                            </span>
                            <h3 className="font-semibold truncate">
                              {project.title || 'Untitled Project'}
                            </h3>
                            {project.visible === false && (
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500 dark:bg-slate-800">
                                Hidden
                              </span>
                            )}
                            {project.inProgress && (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                In Progress
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleMoveProject(index, -1)}
                              disabled={index === 0}
                              aria-label="Move project up"
                              className="rounded-lg border border-slate-200 px-2 py-1 text-xs disabled:opacity-40 dark:border-slate-700"
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveProject(index, 1)}
                              disabled={index === draftData.projects.length - 1}
                              aria-label="Move project down"
                              className="rounded-lg border border-slate-200 px-2 py-1 text-xs disabled:opacity-40 dark:border-slate-700"
                            >
                              ↓
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setEditingProjectIndex(isExpanded ? null : index)
                              }
                              className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                            >
                              {isExpanded ? 'Collapse' : 'Edit'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProject(index)}
                              className="rounded-lg px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                            >
                              Delete
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-xs font-medium text-slate-500 mb-1">
                                Title
                              </label>
                              <input
                                type="text"
                                value={project.title}
                                onChange={(
                                  e: React.ChangeEvent<HTMLInputElement>
                                ) =>
                                  handleUpdateProject(index, {
                                    title: e.target.value,
                                  })
                                }
                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                              />
                            </div>

                            <div className="grid grid-cols-3 gap-3 items-end">
                              <div>
                                <label className="block text-xs font-medium text-slate-500 mb-1">
                                  Type
                                </label>
                                <select
                                  value={project.type}
                                  onChange={(
                                    e: React.ChangeEvent<HTMLSelectElement>
                                  ) =>
                                    handleUpdateProject(index, {
                                      type: e.target.value,
                                    })
                                  }
                                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                                >
                                  <option value="featured">featured</option>
                                  <option value="others">others</option>
                                  <option value="tools">tools</option>
                                </select>
                              </div>
                              <label className="flex items-center gap-2 text-xs pb-2">
                                <input
                                  type="checkbox"
                                  checked={project.visible !== false}
                                  onChange={(
                                    e: React.ChangeEvent<HTMLInputElement>
                                  ) =>
                                    handleUpdateProject(index, {
                                      visible: e.target.checked,
                                    })
                                  }
                                />
                                Visible
                              </label>
                              <label className="flex items-center gap-2 text-xs pb-2">
                                <input
                                  type="checkbox"
                                  checked={Boolean(project.inProgress)}
                                  onChange={(
                                    e: React.ChangeEvent<HTMLInputElement>
                                  ) =>
                                    handleUpdateProject(index, {
                                      inProgress: e.target.checked,
                                    })
                                  }
                                />
                                In Progress
                              </label>
                            </div>

                            <div className="md:col-span-2">
                              <label className="block text-xs font-medium text-slate-500 mb-1">
                                Description
                              </label>
                              <textarea
                                rows={3}
                                value={project.description}
                                onChange={(
                                  e: React.ChangeEvent<HTMLTextAreaElement>
                                ) =>
                                  handleUpdateProject(index, {
                                    description: e.target.value,
                                  })
                                }
                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-medium text-slate-500 mb-1">
                                Image URL
                              </label>
                              <input
                                type="url"
                                value={project.image}
                                onChange={(
                                  e: React.ChangeEvent<HTMLInputElement>
                                ) =>
                                  handleUpdateProject(index, {
                                    image: e.target.value,
                                  })
                                }
                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-medium text-slate-500 mb-1">
                                Tech Stacks (comma-separated)
                              </label>
                              <input
                                type="text"
                                value={project.techStacks.join(', ')}
                                onChange={(
                                  e: React.ChangeEvent<HTMLInputElement>
                                ) =>
                                  handleUpdateProject(index, {
                                    techStacks: e.target.value
                                      .split(',')
                                      .map((item) => item.trim())
                                      .filter(Boolean),
                                  })
                                }
                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-medium text-slate-500 mb-1">
                                Demo Link
                              </label>
                              <input
                                type="url"
                                value={project.demoLink}
                                onChange={(
                                  e: React.ChangeEvent<HTMLInputElement>
                                ) =>
                                  handleUpdateProject(index, {
                                    demoLink: e.target.value,
                                  })
                                }
                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-medium text-slate-500 mb-1">
                                GitHub Link(s) (comma-separated for multiple)
                              </label>
                              <input
                                type="text"
                                value={formatGithubLinkInput(project.githubLink)}
                                onChange={(
                                  e: React.ChangeEvent<HTMLInputElement>
                                ) =>
                                  handleUpdateProject(index, {
                                    githubLink: parseGithubLinkInput(
                                      e.target.value
                                    ),
                                  })
                                }
                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* URLs Tab */}
            {activeTab === 'urls' && (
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
                  {Object.entries(draftData.URLs).map(([key, value]) => (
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
            )}

            {/* Raw JSON Tab */}
            {activeTab === 'json' && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Edit raw portfolio JSON directly. Changes sync automatically with the other tabs when valid.
                  </p>
                  <button
                    type="button"
                    onClick={handleFormatRawJson}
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
                  onChange={handleRawJsonChange}
                  spellCheck={false}
                  aria-label="Raw portfolio JSON"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default Admin;
