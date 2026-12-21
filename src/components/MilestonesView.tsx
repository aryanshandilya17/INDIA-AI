import { useEffect, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  MilestoneItem,
  MilestoneStatus,
  RoundPhase,
  ShowcaseProject,
} from '../types';
import { ResilientImage } from './ResilientImage';

interface MilestonesViewProps {
  project: ShowcaseProject;
  onToggleMilestone: (id: string) => void;
  onAddMilestone: (item: Omit<MilestoneItem, 'id'>) => void;
  onDeleteMilestone: (id: string) => void;
}

const ROUNDS: RoundPhase[] = [
  'Round 1: Ideation',
  'Round 2: Prototype',
  'Round 3: Semi-Finals',
  'Grand Finale',
];

const STATUS_FILTERS: ('All' | MilestoneStatus)[] = [
  'All',
  'Completed',
  'In Progress',
  'Planned',
];

export function MilestonesView({
  project,
  onToggleMilestone,
  onAddMilestone,
  onDeleteMilestone,
}: MilestonesViewProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | MilestoneStatus>('All');
  const [showAddModal, setShowAddModal] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const [title, setTitle] = useState('');
  const [round, setRound] = useState<RoundPhase>(project.currentRound);
  const [deliverable, setDeliverable] = useState('');
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<MilestoneStatus>('Planned');
  const [owner, setOwner] = useState(
    project.teamMembers[0]?.name ?? project.teamName
  );

  const currentRoundIdx = Math.max(0, ROUNDS.indexOf(project.currentRound));

  const visibleMilestones = project.milestones.filter((m) =>
    statusFilter === 'All' ? true : m.status === statusFilter
  );

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % project.gallery.length
        );
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + project.gallery.length) % project.gallery.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, project.gallery.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddMilestone({
      title: title.trim(),
      round,
      deliverable: deliverable.trim() || 'Competition deliverable',
      dueDate,
      status,
      owner: owner.trim() || project.teamName,
    });
    setTitle('');
    setDeliverable('');
    setShowAddModal(false);
  };

  const activePhoto =
    lightboxIndex !== null ? project.gallery[lightboxIndex] : null;

  return (
    <div className="space-y-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Competition Journey · {project.competitionName} by {project.organizer}
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl dark:text-slate-50">
            Milestones & evaluation evidence
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
        >
          <Plus className="h-4 w-4 stroke-[2]" />
          <span>Add Milestone</span>
        </button>
      </div>

      {/* Round Progress Tracker */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {ROUNDS.map((r, idx) => {
            const count = project.milestones.filter((m) => m.round === r).length;
            const done = project.milestones.filter(
              (m) => m.round === r && m.status === 'Completed'
            ).length;
            const reached = idx <= currentRoundIdx;
            const isCurrent = idx === currentRoundIdx;

            return (
              <div key={r} className="space-y-2">
                <div
                  className={`h-1.5 w-full rounded-full ${
                    reached
                      ? 'bg-blue-700 dark:bg-blue-500'
                      : 'bg-slate-200 dark:bg-slate-800'
                  }`}
                />
                <p
                  className={`text-sm font-semibold ${
                    isCurrent
                      ? 'text-blue-700 dark:text-blue-400'
                      : reached
                        ? 'text-slate-900 dark:text-slate-100'
                        : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {r}
                </p>
                <p className="font-mono text-xs tabular text-slate-500 dark:text-slate-400">
                  {done}/{count} deliverables complete
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Filterable Milestone Ledger */}
      <section className="space-y-4">
        <div
          role="group"
          aria-label="Filter milestones by status"
          className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit dark:bg-slate-800"
        >
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`min-h-9 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === s
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-50'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-50'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full min-w-[740px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="w-12 px-5 py-3">Done</th>
                <th className="px-5 py-3">Milestone & Deliverable</th>
                <th className="px-5 py-3">Round</th>
                <th className="px-5 py-3">Owner</th>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3 text-right">Status</th>
                <th className="w-14 px-5 py-3 text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {visibleMilestones.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400"
                  >
                    No milestones match this status filter.
                  </td>
                </tr>
              ) : (
                visibleMilestones.map((m) => {
                  const isDone = m.status === 'Completed';
                  return (
                    <tr
                      key={m.id}
                      className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      <td className="px-5 py-3.5">
                        <button
                          type="button"
                          onClick={() => onToggleMilestone(m.id)}
                          aria-label={`Mark ${m.title} as ${
                            isDone ? 'in progress' : 'completed'
                          }`}
                          className={`flex h-6 w-6 items-center justify-center rounded-md border transition-colors ${
                            isDone
                              ? 'border-blue-700 bg-blue-700 text-white dark:border-blue-500 dark:bg-blue-500'
                              : 'border-slate-300 bg-white text-transparent hover:border-blue-600 dark:border-slate-600 dark:bg-slate-950'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                        </button>
                      </td>
                      <td className="px-5 py-3.5">
                        <p
                          className={`font-medium ${
                            isDone
                              ? 'text-slate-500 line-through dark:text-slate-400'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {m.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {m.deliverable}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap dark:text-slate-400">
                        {m.round}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600 whitespace-nowrap dark:text-slate-300">
                        {m.owner}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs tabular text-slate-500 whitespace-nowrap dark:text-slate-400">
                        {m.dueDate}
                      </td>
                      <td className="px-5 py-3.5 text-right text-xs font-medium whitespace-nowrap">
                        <span
                          className={
                            m.status === 'Completed'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : m.status === 'In Progress'
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-slate-500 dark:text-slate-400'
                          }
                        >
                          {m.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteMilestone(m.id)}
                          aria-label={`Delete ${m.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-red-600 dark:hover:bg-slate-800 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Evidence Gallery */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
            Field Demo & Lab Gallery
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Click any photograph to open a full-resolution viewer for judges.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {project.gallery.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLightboxIndex(idx)}
              className="group overflow-hidden rounded-xl border border-slate-200 bg-white text-left transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                <ResilientImage
                  src={item.imageUrl}
                  alt={item.title}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  fallbackTitle={item.title}
                />
              </div>
              <div className="p-5">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {item.location} · {item.date}
                </p>
                <h3 className="mt-1.5 font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {item.caption}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Lightbox Viewer */}
      {activePhoto && lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/92 p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title}
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            aria-label="Close image viewer"
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>

          {project.gallery.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex(
                    (lightboxIndex - 1 + project.gallery.length) %
                      project.gallery.length
                  )
                }
                aria-label="Previous image"
                className="absolute left-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex((lightboxIndex + 1) % project.gallery.length)
                }
                aria-label="Next image"
                className="absolute right-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          <div className="w-full max-w-4xl">
            <div className="overflow-hidden rounded-xl bg-slate-900">
              <ResilientImage
                src={activePhoto.imageUrl}
                alt={activePhoto.title}
                className="max-h-[72vh] w-full object-contain"
                fallbackTitle={activePhoto.title}
              />
            </div>
            <div className="mt-4 flex flex-col justify-between gap-2 text-white sm:flex-row sm:items-end">
              <div>
                <h3 className="font-display text-xl font-semibold">
                  {activePhoto.title}
                </h3>
                <p className="mt-1 text-sm text-slate-300">
                  {activePhoto.caption}
                </p>
              </div>
              <p className="text-xs text-slate-400 whitespace-nowrap">
                {activePhoto.location} · {activePhoto.date}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Add Milestone Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Add milestone"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
                Add Competition Milestone
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Close modal"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Milestone Title
                </label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Publish evaluation dataset script"
                  className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Competition Round
                  </label>
                  <select
                    value={round}
                    onChange={(e) => setRound(e.target.value as RoundPhase)}
                    className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    {ROUNDS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as MilestoneStatus)}
                    className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="Planned">Planned</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Deliverable
                </label>
                <input
                  value={deliverable}
                  onChange={(e) => setDeliverable(e.target.value)}
                  placeholder="e.g., Reproducible benchmark notebook"
                  className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Target Date
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Owner
                  </label>
                  <input
                    value={owner}
                    onChange={(e) => setOwner(e.target.value)}
                    className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="min-h-10 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-10 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  Save Milestone
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
