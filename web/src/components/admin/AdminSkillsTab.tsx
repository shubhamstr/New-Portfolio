import { useState } from 'react';
import {
  PortfolioSkills,
  SkillCategoryKey,
  SkillItem,
} from '../../store/skillsStore';

const SKILL_CATEGORIES: { key: SkillCategoryKey; label: string }[] = [
  { key: 'frontend', label: 'Frontend' },
  { key: 'backend', label: 'Backend' },
  { key: 'database', label: 'Database' },
  { key: 'tools', label: 'Tools' },
  { key: 'concepts', label: 'Concepts' },
  { key: 'cloud', label: 'Cloud' },
];

type AdminSkillsTabProps = {
  skills: PortfolioSkills;
  onChangeSkills: (nextSkills: PortfolioSkills) => void;
};

const AdminSkillsTab = ({ skills, onChangeSkills }: AdminSkillsTabProps) => {
  const [selectedCategory, setSelectedCategory] =
    useState<SkillCategoryKey>('frontend');
  const [newSkill, setNewSkill] = useState<SkillItem>({
    name: '',
    level: 75,
    visible: true,
  });

  const handleAddSkill = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedName = newSkill.name.trim();
    if (!trimmedName) return;

    const updatedSkills: PortfolioSkills = {
      ...skills,
      [selectedCategory]: [
        ...skills[selectedCategory],
        {
          name: trimmedName,
          level: Math.max(0, Math.min(100, Number(newSkill.level) || 0)),
          visible: newSkill.visible,
        },
      ],
    };

    onChangeSkills(updatedSkills);
    setNewSkill({ name: '', level: 75, visible: true });
  };

  const handleUpdateSkill = (index: number, patch: Partial<SkillItem>) => {
    const list = [...skills[selectedCategory]];
    list[index] = { ...list[index], ...patch };
    onChangeSkills({ ...skills, [selectedCategory]: list });
  };

  const handleDeleteSkill = (index: number) => {
    const list = skills[selectedCategory].filter((_, i) => i !== index);
    onChangeSkills({ ...skills, [selectedCategory]: list });
  };

  return (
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
            {category.label} ({skills[category.key].length})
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
        {skills[selectedCategory].map((skill, index) => (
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
                  handleUpdateSkill(index, { visible: e.target.checked })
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
  );
};

export default AdminSkillsTab;
