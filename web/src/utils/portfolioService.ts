import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import dbData from '../data/db.json';
import {
  DataSourceOrigin,
  PortfolioData,
  PortfolioSkills,
  ProjectItem,
  SkillCategoryKey,
  SkillItem,
} from '../store/skillsStore';
import { DB_URL } from './constants';
import { firebaseReady, firestore } from './firebase';

export const PORTFOLIO_COLLECTION = 'portfolio';
export const PORTFOLIO_DOC_ID = 'data';

const SKILL_CATEGORY_KEYS: SkillCategoryKey[] = [
  'frontend',
  'backend',
  'database',
  'tools',
  'concepts',
  'cloud',
];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const normalizeSkillItem = (item: unknown): SkillItem | null => {
  if (!isRecord(item) || typeof item.name !== 'string') {
    return null;
  }

  const numericLevel = Number(item.level);
  const clampedLevel = Number.isFinite(numericLevel)
    ? Math.max(0, Math.min(100, Math.round(numericLevel)))
    : 0;

  return {
    name: item.name,
    level: clampedLevel,
    visible: typeof item.visible === 'boolean' ? item.visible : true,
  };
};

const normalizeProjectItem = (item: unknown): ProjectItem | null => {
  if (!isRecord(item) || typeof item.title !== 'string') {
    return null;
  }

  const techStacks = Array.isArray(item.techStacks)
    ? item.techStacks.filter((t): t is string => typeof t === 'string')
    : [];

  let githubLink: string | string[] = '';
  if (typeof item.githubLink === 'string') {
    githubLink = item.githubLink;
  } else if (Array.isArray(item.githubLink)) {
    githubLink = item.githubLink.filter(
      (link): link is string => typeof link === 'string'
    );
  }

  const normalized: ProjectItem = {
    title: item.title,
    description: typeof item.description === 'string' ? item.description : '',
    image: typeof item.image === 'string' ? item.image : '',
    techStacks,
    demoLink: typeof item.demoLink === 'string' ? item.demoLink : '',
    githubLink,
    type: typeof item.type === 'string' ? item.type : 'others',
    visible: typeof item.visible === 'boolean' ? item.visible : true,
  };

  if (typeof item.inProgress === 'boolean') {
    normalized.inProgress = item.inProgress;
  }

  return normalized;
};

export const normalizePortfolioData = (raw: unknown): PortfolioData => {
  const root = isRecord(raw) ? raw : {};
  const rawSkills = isRecord(root.skills) ? root.skills : {};

  const skills = SKILL_CATEGORY_KEYS.reduce((acc, key) => {
    const list = Array.isArray(rawSkills[key]) ? rawSkills[key] : [];
    acc[key] = list
      .map(normalizeSkillItem)
      .filter((item): item is SkillItem => item !== null);
    return acc;
  }, {} as PortfolioSkills);

  if (Array.isArray(rawSkills.others)) {
    skills.others = rawSkills.others.filter(
      (item): item is string => typeof item === 'string'
    );
  }

  const rawUrls = isRecord(root.URLs) ? root.URLs : {};
  const URLs: Record<string, string> = {};
  Object.entries(rawUrls).forEach(([key, value]) => {
    if (typeof value === 'string') {
      URLs[key] = value;
    }
  });

  const rawProjects = Array.isArray(root.projects) ? root.projects : [];
  const projects = rawProjects
    .map(normalizeProjectItem)
    .filter((item): item is ProjectItem => item !== null);

  return {
    skills,
    URLs,
    projects,
  };
};

export const validatePortfolioData = (raw: unknown): string | null => {
  if (!isRecord(raw)) {
    return 'Root JSON must be an object.';
  }
  if (!isRecord(raw.skills)) {
    return 'Missing or invalid "skills" object.';
  }
  for (const key of SKILL_CATEGORY_KEYS) {
    if (!Array.isArray(raw.skills[key])) {
      return `Missing or invalid "skills.${key}" array.`;
    }
  }
  if (!isRecord(raw.URLs)) {
    return 'Missing or invalid "URLs" object.';
  }
  if (!Array.isArray(raw.projects)) {
    return 'Missing or invalid "projects" array.';
  }
  return null;
};

export const getLocalPortfolioData = (): PortfolioData =>
  normalizePortfolioData(dbData);

export const fetchPortfolioFromFirestore =
  async (): Promise<PortfolioData | null> => {
    if (!firebaseReady || !firestore) {
      return null;
    }

    const docRef = doc(firestore, PORTFOLIO_COLLECTION, PORTFOLIO_DOC_ID);
    const snapshot = await getDoc(docRef);
    if (!snapshot.exists()) {
      return null;
    }

    return normalizePortfolioData(snapshot.data());
  };

export const savePortfolioToFirestore = async (
  data: PortfolioData,
  updatedBy?: string | null
): Promise<void> => {
  if (!firebaseReady || !firestore) {
    throw new Error(
      'Firebase is not configured. Check your environment variables.'
    );
  }

  const validationError = validatePortfolioData(data);
  if (validationError) {
    throw new Error(validationError);
  }

  const cleanData = normalizePortfolioData(data);
  const docRef = doc(firestore, PORTFOLIO_COLLECTION, PORTFOLIO_DOC_ID);

  await setDoc(docRef, {
    skills: cleanData.skills,
    URLs: cleanData.URLs,
    projects: cleanData.projects,
    updatedAt: serverTimestamp(),
    updatedBy: updatedBy || null,
  });
};

export const loadPortfolioData = async (): Promise<{
  data: PortfolioData;
  source: DataSourceOrigin;
}> => {
  try {
    const firestoreData = await fetchPortfolioFromFirestore();
    if (firestoreData) {
      return {
        data: firestoreData,
        source: 'firestore',
      };
    }
  } catch (error) {
    console.error('Failed to fetch portfolio data from Firestore:', error);
  }

  try {
    const res = await fetch(DB_URL);
    if (res.ok) {
      const json = await res.json();
      return {
        data: normalizePortfolioData(json),
        source: 'github-raw',
      };
    }
  } catch (error) {
    console.error('Failed to fetch portfolio data from GitHub:', error);
  }

  return {
    data: getLocalPortfolioData(),
    source: 'local-fallback',
  };
};
