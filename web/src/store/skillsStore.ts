import { create } from 'zustand';

export type SkillItem = {
  name: string;
  level: number;
  visible: boolean;
};

export type SkillCategoryKey =
  | 'frontend'
  | 'backend'
  | 'database'
  | 'tools'
  | 'concepts'
  | 'cloud';

export type ProjectType = 'featured' | 'others' | 'tools';

export type ProjectItem = {
  title: string;
  description: string;
  image: string;
  techStacks: string[];
  demoLink: string;
  githubLink: string | string[];
  inProgress?: boolean;
  type: ProjectType | string;
  visible?: boolean;
};

export type PortfolioSkills = Record<SkillCategoryKey, SkillItem[]> & {
  others?: string[];
};

export type PortfolioData = {
  skills: PortfolioSkills;
  URLs: Record<string, string>;
  projects: ProjectItem[];
};

export type DataSourceOrigin =
  | 'firestore'
  | 'github-raw'
  | 'local-fallback';

type SkillState = {
  skillsData: PortfolioData | null;
  dataSource: DataSourceOrigin | null;
  setSkillsData: (
    data: PortfolioData | null,
    source?: DataSourceOrigin
  ) => void;
};

export const useSkillsStore = create<SkillState>((set) => ({
  skillsData: null,
  dataSource: null,
  setSkillsData: (data, source) =>
    set({
      skillsData: data,
      dataSource: source ?? null,
    }),
}));
