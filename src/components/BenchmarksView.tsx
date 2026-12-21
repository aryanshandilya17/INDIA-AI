import { useMemo, useState } from 'react';
import { ArrowUpDown, Plus, Search, Trash2, X } from 'lucide-react';
import {
  BenchmarkCategory,
  BenchmarkEntry,
  ShowcaseProject,
} from '../types';

interface BenchmarksViewProps {
  project: ShowcaseProject;
  onAddBenchmark: (entry: Omit<BenchmarkEntry, 'id'>) => void;
  onDeleteBenchmark: (id: string) => void;
}

const CATEGORIES: ('All' | BenchmarkCategory)[] = [
  'All',
  'Accuracy',
  'Latency',
  'Fairness',
];

export function BenchmarksView({
  project,
  onAddBenchmark,
  onDeleteBenchmark,
}: BenchmarksViewProps) {
  const [category, setCategory] = useState<'All' | BenchmarkCategory>('All');
  const [query, setQuery] = useState('');
  const [sortAsc, setSortAsc] = useState(false);
  const [hoveredLang, setHoveredLang] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Add run form state
  const [runName, setRunName] = useState('');
  const [newCategory, setNewCategory] = useState<BenchmarkCategory>('Accuracy');
  const [metric, setMetric] = useState('F1 Score');
  const [value, setValue] = useState('');
  const [baselineValue, setBaselineValue] = useState('');
  const [unit, setUnit] = useState('%');
  const [datasetSplit, setDatasetSplit] = useState('Holdout Test');
  const [notes, setNotes] = useState('');

  const filteredRuns = useMemo(() => {
    const q = query.trim().toLowerCase();
    return project.benchmarks
      .filter((b) => (category === 'All' ? true : b.category === category))
      .filter(
        (b) =>
          !q ||
          b.runName.toLowerCase().includes(q) ||
          b.metric.toLowerCase().includes(q) ||
          b.datasetSplit.toLowerCase().includes(q) ||
          b.notes.toLowerCase().includes(q)
      )
      .sort((a, b) =>
        sortAsc
          ? a.evaluatedDate.localeCompare(b.evaluatedDate)
          : b.evaluatedDate.localeCompare(a.evaluatedDate)
      );
  }, [project.benchmarks, category, query, sortAsc]);

  const hoveredData = project.languageComparisons.find(
    (d) => d.language === hoveredLang
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedVal = Number(value);
    const parsedBase = Number(baselineValue);
    if (!runName.trim() || Number.isNaN(parsedVal) || Number.isNaN(parsedBase)) {
      return;
    }
    onAddBenchmark({
      runName: runName.trim(),
      category: newCategory,
      metric: metric.trim() || 'Score',
      value: parsedVal,
      unit: unit.trim() || '%',
      baselineValue: parsedBase,
      datasetSplit: datasetSplit.trim() || 'Holdout Test',
      evaluatedDate: new Date().toISOString().slice(0, 10),
      notes: notes.trim() || 'Custom evaluation entry.',
    });
    setRunName('');
    setValue('');
    setBaselineValue('');
    setNotes('');
    setShowAddModal(false);
  };

  return (
    <div className="space-y-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Evaluation & Benchmarks · Holdout Validation
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl dark:text-slate-50">
            Quantitative results across languages
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
        >
          <Plus className="h-4 w-4 stroke-[2]" />
          <span>Add Benchmark Run</span>
        </button>
      </div>

      {/* Grouped SVG Bar Chart */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
              Macro F1 by Indic Language (%)
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Hover or focus a language column to inspect exact comparison scores against zero-shot and cloud baselines.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-xs bg-blue-700 dark:bg-blue-500" />
              {project.projectName} (Offline)
            </span>
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-xs bg-slate-400 dark:bg-slate-500" />
              Cloud API Reference
            </span>
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-xs bg-slate-200 dark:bg-slate-700" />
              Zero-Shot Baseline
            </span>
          </div>
        </div>

        <div className="mt-4 min-h-7 text-xs font-mono tabular text-slate-600 dark:text-slate-300">
          {hoveredData ? (
            <span>
              {hoveredData.language} — {project.projectName}:{' '}
              <strong className="text-blue-700 dark:text-blue-400">
                {hoveredData.ours.toFixed(1)}%
              </strong>{' '}
              · Cloud API: {hoveredData.cloudApi.toFixed(1)}% · Zero-Shot:{' '}
              {hoveredData.baseline.toFixed(1)}% (gain +
              {(hoveredData.ours - hoveredData.baseline).toFixed(1)} pts)
            </span>
          ) : (
            <span className="text-slate-400 dark:text-slate-500">
              Select or hover any language group below to inspect exact figures.
            </span>
          )}
        </div>

        <div className="mt-4 overflow-x-auto">
          <svg
            viewBox="0 0 720 260"
            className="h-64 w-full min-w-[540px]"
            role="img"
            aria-label="Grouped bar chart comparing macro F1 across six Indian languages"
          >
            {/* Horizontal grid lines */}
            {[60, 70, 80, 90, 100].map((tick) => {
              const y = 215 - ((tick - 60) / 40) * 185;
              return (
                <g key={tick}>
                  <line
                    x1={44}
                    x2={704}
                    y1={y}
                    y2={y}
                    stroke="currentColor"
                    className="text-slate-200 dark:text-slate-800"
                    strokeDasharray={tick === 60 ? undefined : '3 4'}
                  />
                  <text
                    x={36}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-slate-400 font-mono text-[10px] dark:fill-slate-500"
                  >
                    {tick}%
                  </text>
                </g>
              );
            })}

            {project.languageComparisons.map((item, idx) => {
              const groupX = 68 + idx * 106;
              const isHovered = hoveredLang === item.language;
              const hOurs = Math.max(4, ((item.ours - 60) / 40) * 185);
              const hCloud = Math.max(4, ((item.cloudApi - 60) / 40) * 185);
              const hBase = Math.max(4, ((item.baseline - 60) / 40) * 185);

              return (
                <g
                  key={item.language}
                  tabIndex={0}
                  role="button"
                  aria-label={`${item.language}: ${item.ours}% vs ${item.cloudApi}% cloud vs ${item.baseline}% baseline`}
                  onMouseEnter={() => setHoveredLang(item.language)}
                  onMouseLeave={() => setHoveredLang(null)}
                  onFocus={() => setHoveredLang(item.language)}
                  onBlur={() => setHoveredLang(null)}
                  className="cursor-pointer outline-none"
                >
                  <rect
                    x={groupX - 10}
                    y={24}
                    width={82}
                    height={212}
                    rx={6}
                    className={
                      isHovered
                        ? 'fill-slate-100/80 dark:fill-slate-800/60'
                        : 'fill-transparent'
                    }
                  />
                  {/* Ours */}
                  <rect
                    x={groupX}
                    y={215 - hOurs}
                    width={18}
                    height={hOurs}
                    rx={3}
                    className="fill-blue-700 transition-opacity dark:fill-blue-500"
                    opacity={hoveredLang && !isHovered ? 0.5 : 1}
                  />
                  {/* Cloud */}
                  <rect
                    x={groupX + 22}
                    y={215 - hCloud}
                    width={18}
                    height={hCloud}
                    rx={3}
                    className="fill-slate-400 transition-opacity dark:fill-slate-500"
                    opacity={hoveredLang && !isHovered ? 0.5 : 1}
                  />
                  {/* Baseline */}
                  <rect
                    x={groupX + 44}
                    y={215 - hBase}
                    width={18}
                    height={hBase}
                    rx={3}
                    className="fill-slate-200 transition-opacity dark:fill-slate-700"
                    opacity={hoveredLang && !isHovered ? 0.5 : 1}
                  />
                  <text
                    x={groupX + 31}
                    y={236}
                    textAnchor="middle"
                    className="fill-slate-600 text-[12px] font-medium dark:fill-slate-300"
                  >
                    {item.language}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      {/* Evaluation Runs Ledger */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div
            role="group"
            aria-label="Filter benchmark runs by category"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
          >
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`min-h-9 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-50'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-50'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <label className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search runs or splits..."
                className="min-h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none sm:w-64 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-500"
              />
            </label>
            <button
              type="button"
              onClick={() => setSortAsc((prev) => !prev)}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              <span>Date</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="px-5 py-3">Evaluation Run</th>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3 text-right">Result</th>
                <th className="px-5 py-3 text-right">Baseline</th>
                <th className="px-5 py-3">Split</th>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredRuns.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400"
                  >
                    No benchmark runs match your current search or filter.
                  </td>
                </tr>
              ) : (
                filteredRuns.map((run) => (
                  <tr
                    key={run.id}
                    className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-900 dark:text-slate-100">
                        {run.runName}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {run.notes}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap dark:text-slate-400">
                      {run.category} · {run.metric}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-sm font-semibold tabular text-blue-700 whitespace-nowrap dark:text-blue-400">
                      {run.value} {run.unit}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs tabular text-slate-500 whitespace-nowrap dark:text-slate-400">
                      {run.baselineValue} {run.unit}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600 whitespace-nowrap dark:text-slate-300">
                      {run.datasetSplit}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs tabular text-slate-500 whitespace-nowrap dark:text-slate-400">
                      {run.evaluatedDate}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteBenchmark(run.id)}
                        aria-label={`Delete ${run.runName}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-red-600 dark:hover:bg-slate-800 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Error Analysis Section */}
      <section>
        <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
          Qualitative Error Analysis
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Breakdown of observed failure modes from the holdout test set and corresponding fixes.
        </p>

        <div className="mt-4 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {project.errorAnalysis.map((err) => (
            <div
              key={err.id}
              className="grid grid-cols-1 gap-3 px-6 py-4 md:grid-cols-12 md:items-center"
            >
              <div className="md:col-span-5">
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {err.issue}
                </p>
              </div>
              <div className="md:col-span-5">
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {err.mitigation}
                </p>
              </div>
              <div className="flex items-center justify-between gap-4 md:col-span-2 md:justify-end">
                <span className="font-mono text-xs tabular text-slate-500 dark:text-slate-400">
                  {err.sharePct}% of errors
                </span>
                <span
                  className={`text-xs font-medium whitespace-nowrap ${
                    err.status === 'Mitigated'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : err.status === 'Active'
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {err.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Add Benchmark Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Add benchmark run"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
                Add Benchmark Run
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
                  Run Name
                </label>
                <input
                  required
                  value={runName}
                  onChange={(e) => setRunName(e.target.value)}
                  placeholder="e.g., Kannada Zero-Network F1"
                  className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Category
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) =>
                      setNewCategory(e.target.value as BenchmarkCategory)
                    }
                    className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="Accuracy">Accuracy</option>
                    <option value="Latency">Latency</option>
                    <option value="Fairness">Fairness</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Metric Label
                  </label>
                  <input
                    value={metric}
                    onChange={(e) => setMetric(e.target.value)}
                    placeholder="F1 Score"
                    className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Result Value
                  </label>
                  <input
                    required
                    type="number"
                    step="any"
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    placeholder="94.8"
                    className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Baseline
                  </label>
                  <input
                    required
                    type="number"
                    step="any"
                    value={baselineValue}
                    onChange={(e) => setBaselineValue(e.target.value)}
                    placeholder="76.2"
                    className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Unit
                  </label>
                  <input
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="%"
                    className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Dataset Split
                </label>
                <input
                  value={datasetSplit}
                  onChange={(e) => setDatasetSplit(e.target.value)}
                  className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional details about model checkpoint or test environment"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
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
                  Save Run
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
