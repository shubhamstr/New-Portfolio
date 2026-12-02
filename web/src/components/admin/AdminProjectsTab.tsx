import { useState } from 'react';
import { ProjectItem } from '../../store/skillsStore';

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

type AdminProjectsTabProps = {
  projects: ProjectItem[];
  onChangeProjects: (nextProjects: ProjectItem[]) => void;
};

const AdminProjectsTab = ({
  projects,
  onChangeProjects,
}: AdminProjectsTabProps) => {
  const [projectFilter, setProjectFilter] = useState<
    'all' | 'featured' | 'others' | 'tools'
  >('all');
  const [editingProjectIndex, setEditingProjectIndex] = useState<number | null>(
    null
  );

  const handleAddProject = () => {
    const nextProjects = [
      {
        ...EMPTY_PROJECT,
        title: `New Project ${projects.length + 1}`,
        type: projectFilter === 'all' ? 'featured' : projectFilter,
      },
      ...projects,
    ];
    onChangeProjects(nextProjects);
    setEditingProjectIndex(0);
  };

  const handleUpdateProject = (
    index: number,
    patch: Partial<ProjectItem>
  ) => {
    const nextProjects = [...projects];
    nextProjects[index] = { ...nextProjects[index], ...patch };
    onChangeProjects(nextProjects);
  };

  const handleMoveProject = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= projects.length) return;
    const nextProjects = [...projects];
    const [moved] = nextProjects.splice(index, 1);
    nextProjects.splice(targetIndex, 0, moved);
    onChangeProjects(nextProjects);
    if (editingProjectIndex === index) {
      setEditingProjectIndex(targetIndex);
    }
  };

  const handleDeleteProject = (index: number) => {
    const nextProjects = projects.filter((_, i) => i !== index);
    onChangeProjects(nextProjects);
    if (editingProjectIndex === index) {
      setEditingProjectIndex(null);
    } else if (editingProjectIndex !== null && editingProjectIndex > index) {
      setEditingProjectIndex(editingProjectIndex - 1);
    }
  };

  return (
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
        {projects.map((project, index) => {
          if (projectFilter !== 'all' && project.type !== projectFilter) {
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
                    disabled={index === projects.length - 1}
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
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        handleUpdateProject(index, { title: e.target.value })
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
                        onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                          handleUpdateProject(index, { type: e.target.value })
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
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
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
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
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
                      onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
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
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        handleUpdateProject(index, { image: e.target.value })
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
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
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
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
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
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        handleUpdateProject(index, {
                          githubLink: parseGithubLinkInput(e.target.value),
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
  );
};

export default AdminProjectsTab;
