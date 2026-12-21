import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { RoundPhase, ShowcaseProject } from '../types';

interface EditProjectDrawerProps {
  open: boolean;
  project: ShowcaseProject;
  onClose: () => void;
  onSave: (updated: ShowcaseProject) => void;
}

const ROUNDS: RoundPhase[] = [
  'Round 1: Ideation',
  'Round 2: Prototype',
  'Round 3: Semi-Finals',
  'Grand Finale',
];

export function EditProjectDrawer({
  open,
  project,
  onClose,
  onSave,
}: EditProjectDrawerProps) {
  const [draft, setDraft] = useState<ShowcaseProject>(project);

  useEffect(() => {
    if (open) {
      setDraft(project);
    }
  }, [open, project]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const updateKpi = (
    idx: number,
    field: 'label' | 'value' | 'unit' | 'context',
    val: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      kpis: prev.kpis.map((k, i) => (i === idx ? { ...k, [field]: val } : k)),
    }));
  };

  const updateLink = (idx: number, field: 'label' | 'url', val: string) => {
    setDraft((prev) => ({
      ...prev,
      links: prev.links.map((l, i) =>
        i === idx
          ? {
              ...l,
              [field]: val,
              ready: field === 'url' ? Boolean(val.trim()) : l.ready,
            }
          : l
      ),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...draft,
      showSampleBanner: false,
      lastUpdated: new Date().toLocaleDateString('en-IN', {
        month: 'long',
        year: 'numeric',
      }),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Edit project details"
    >
      <button
        type="button"
        aria-label="Close edit drawer backdrop"
        onClick={onClose}
        className="flex-1"
      />
      <div className="flex h-full w-full max-w-xl flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
              Edit Project Showcase
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Replace sample content with your real {project.competitionName} entry.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit drawer"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
          {/* Core Identity */}
          <fieldset className="space-y-4">
            <legend className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Project Identity
            </legend>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Project Name
                </label>
                <input
                  required
                  value={draft.projectName}
                  onChange={(e) =>
                    setDraft({ ...draft, projectName: e.target.value })
                  }
                  className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Team Name
                </label>
                <input
                  value={draft.teamName}
                  onChange={(e) =>
                    setDraft({ ...draft, teamName: e.target.value })
                  }
                  className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Tagline
              </label>
              <textarea
                rows={2}
                value={draft.tagline}
                onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Track
                </label>
                <input
                  value={draft.track}
                  onChange={(e) => setDraft({ ...draft, track: e.target.value })}
                  className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Current Round
                </label>
                <select
                  value={draft.currentRound}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      currentRound: e.target.value as RoundPhase,
                    })
                  }
                  className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {ROUNDS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </fieldset>

          {/* Narrative */}
          <fieldset className="space-y-4 border-t border-slate-200 pt-6 dark:border-slate-800">
            <legend className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Narrative Summary
            </legend>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Problem Statement
              </label>
              <textarea
                rows={3}
                value={draft.problemSummary}
                onChange={(e) =>
                  setDraft({ ...draft, problemSummary: e.target.value })
                }
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Proposed Architecture / Solution
              </label>
              <textarea
                rows={3}
                value={draft.solutionSummary}
                onChange={(e) =>
                  setDraft({ ...draft, solutionSummary: e.target.value })
                }
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Measured Impact
              </label>
              <textarea
                rows={3}
                value={draft.impactSummary}
                onChange={(e) =>
                  setDraft({ ...draft, impactSummary: e.target.value })
                }
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </fieldset>

          {/* Hero KPIs */}
          <fieldset className="space-y-4 border-t border-slate-200 pt-6 dark:border-slate-800">
            <legend className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Headline Metrics
            </legend>
            <div className="space-y-4">
              {draft.kpis.map((kpi, idx) => (
                <div
                  key={kpi.id}
                  className="grid grid-cols-12 gap-2.5 border-b border-slate-100 pb-4 last:border-b-0 last:pb-0 dark:border-slate-800"
                >
                  <div className="col-span-6">
                    <label className="block text-xs text-slate-500 dark:text-slate-400">
                      Label
                    </label>
                    <input
                      value={kpi.label}
                      onChange={(e) => updateKpi(idx, 'label', e.target.value)}
                      className="mt-1 min-h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                  <div className="col-span-4">
                    <label className="block text-xs text-slate-500 dark:text-slate-400">
                      Value
                    </label>
                    <input
                      value={kpi.value}
                      onChange={(e) => updateKpi(idx, 'value', e.target.value)}
                      className="mt-1 min-h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-xs text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs text-slate-500 dark:text-slate-400">
                      Unit
                    </label>
                    <input
                      value={kpi.unit}
                      onChange={(e) => updateKpi(idx, 'unit', e.target.value)}
                      className="mt-1 min-h-9 w-full rounded-lg border border-slate-200 bg-white px-2 font-mono text-xs text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                  <div className="col-span-12">
                    <input
                      value={kpi.context}
                      onChange={(e) => updateKpi(idx, 'context', e.target.value)}
                      placeholder="Short context note"
                      className="min-h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-600 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
                    />
                  </div>
                </div>
              ))}
            </div>
          </fieldset>

          {/* Resource Links */}
          <fieldset className="space-y-4 border-t border-slate-200 pt-6 dark:border-slate-800">
            <legend className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Submission URLs
            </legend>
            <div className="space-y-3">
              {draft.links.map((link, idx) => (
                <div key={link.id} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <input
                    value={link.label}
                    onChange={(e) => updateLink(idx, 'label', e.target.value)}
                    className="min-h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-900 sm:col-span-4 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                  <input
                    value={link.url}
                    onChange={(e) => updateLink(idx, 'url', e.target.value)}
                    placeholder="https://..."
                    className="min-h-9 rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-xs text-slate-700 sm:col-span-8 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                  />
                </div>
              ))}
            </div>
          </fieldset>

          <div className="sticky bottom-0 flex justify-end gap-3 border-t border-slate-200 bg-white py-4 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={onClose}
              className="min-h-10 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-10 rounded-lg bg-blue-700 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
