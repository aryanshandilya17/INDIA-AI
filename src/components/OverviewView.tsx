import { useState } from 'react';
import { ArrowRight, ExternalLink, Presentation } from 'lucide-react';
import { ShowcaseProject, ViewId } from '../types';
import { ResilientImage } from './ResilientImage';

interface OverviewViewProps {
  project: ShowcaseProject;
  onNavigate: (view: ViewId) => void;
  onOpenPresentation: () => void;
  onOpenEdit: () => void;
}

const PIPELINE_STEPS = [
  '01. Speech Capture',
  '02. Transcript & Translation',
  '03. Structured JSON Output',
];

export function OverviewView({
  project,
  onNavigate,
  onOpenPresentation,
  onOpenEdit,
}: OverviewViewProps) {
  const [selectedSampleId, setSelectedSampleId] = useState(
    project.pipelineSamples[0]?.id ?? ''
  );
  const [pipelineTab, setPipelineTab] = useState(2);

  const activeSample =
    project.pipelineSamples.find((s) => s.id === selectedSampleId) ??
    project.pipelineSamples[0];

  const primaryDemoLink = project.links.find(
    (l) => l.label.toLowerCase().includes('demo') && l.url
  );

  return (
    <div className="space-y-12">
      {/* Split-Screen Hero */}
      <section className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
        <div className="flex flex-col justify-between lg:col-span-6">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {project.competitionName} by {project.organizer} · {project.track}
            </p>
            <h1 className="mt-4 font-display text-4xl font-semibold leading-[1.08] tracking-tight text-slate-900 text-balance sm:text-5xl dark:text-slate-50">
              {project.projectName}
            </h1>
            <p className="mt-5 max-w-[60ch] text-base leading-relaxed text-slate-600 dark:text-slate-300">
              {project.tagline}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span>{project.teamName}</span>
              <span aria-hidden="true">·</span>
              <span>{project.currentRound}</span>
              <span aria-hidden="true">·</span>
              <span>Updated {project.lastUpdated}</span>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenPresentation}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              <Presentation className="h-4 w-4 stroke-[1.75]" />
              <span>Start Pitch Deck</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('benchmarks')}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <span>Explore Benchmarks</span>
              <ArrowRight className="h-4 w-4 stroke-[1.75]" />
            </button>
            {primaryDemoLink && (
              <a
                href={primaryDemoLink.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:text-blue-700 whitespace-nowrap shrink-0 dark:text-slate-300 dark:hover:text-blue-400"
              >
                <span>Live Link</span>
                <ExternalLink className="h-3.5 w-3.5 stroke-[1.75]" />
              </a>
            )}
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="h-full min-h-[280px] overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
            <ResilientImage
              src={project.heroImageUrl}
              alt={`${project.projectName} engineering workspace and analytics monitor`}
              className="h-full w-full object-cover"
              fallbackTitle={`${project.projectName} Showcase`}
            />
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column KPI Strip */}
      <section
        aria-label="Key project metrics"
        className="grid grid-cols-1 divide-y divide-slate-200 border-y border-slate-200 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x dark:divide-slate-800 dark:border-slate-800"
      >
        {project.kpis.map((kpi) => (
          <div
            key={kpi.id}
            className="px-0 py-6 sm:px-5 sm:first:pl-0 lg:px-6 lg:first:pl-0 lg:last:pr-0"
          >
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {kpi.label}
            </p>
            <div className="mt-2 flex items-baseline gap-1 font-mono tabular text-slate-900 dark:text-slate-50">
              <span className="text-3xl font-semibold tracking-tight">
                {kpi.value}
              </span>
              <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                {kpi.unit}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              {kpi.context}
            </p>
          </div>
        ))}
      </section>

      {/* Editorial Problem / Solution / Impact */}
      <section className="grid grid-cols-1 gap-8 md:grid-cols-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
            01. Problem Statement
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {project.problemSummary}
          </p>
        </div>
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
            02. Proposed Architecture
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {project.solutionSummary}
          </p>
        </div>
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
            03. Measured Impact
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {project.impactSummary}
          </p>
        </div>
      </section>

      {/* Interactive Multilingual Pipeline Walkthrough */}
      {activeSample && (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 p-6 md:flex-row md:items-center dark:border-slate-800">
            <div>
              <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
                Interactive Pipeline Walkthrough
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Switch between recorded regional samples to inspect each inference stage.
              </p>
            </div>

            <div
              role="group"
              aria-label="Select sample language"
              className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
            >
              {project.pipelineSamples.map((sample) => {
                const isSelected = sample.id === activeSample.id;
                return (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => setSelectedSampleId(sample.id)}
                    className={`min-h-9 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-50'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-50'
                    }`}
                  >
                    {sample.language}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-b border-slate-200 px-6 pt-4 dark:border-slate-800">
            <div className="flex flex-wrap gap-6" role="tablist" aria-label="Pipeline stages">
              {PIPELINE_STEPS.map((step, index) => {
                const active = pipelineTab === index;
                return (
                  <button
                    key={step}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setPipelineTab(index)}
                    className={`border-b-2 pb-3 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'border-blue-700 text-blue-700 dark:border-blue-400 dark:text-blue-300'
                        : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    {step}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-6">
            <div className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 tabular">
              <span>{activeSample.region}</span>
              <span aria-hidden="true">·</span>
              <span>Duration: {activeSample.durationSec.toFixed(1)}s</span>
              <span aria-hidden="true">·</span>
              <span>Latency: {activeSample.latencyMs} ms</span>
              <span aria-hidden="true">·</span>
              <span>Confidence: {(activeSample.confidence * 100).toFixed(0)}%</span>
            </div>

            {pipelineTab === 0 && (
              <div className="space-y-4">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {activeSample.audioNote}
                </p>
                {/* Clean SVG acoustic envelope visualization */}
                <div className="overflow-hidden rounded-lg bg-slate-50 p-4 dark:bg-slate-950">
                  <svg
                    viewBox="0 0 600 90"
                    className="h-24 w-full text-blue-700 dark:text-blue-400"
                    role="img"
                    aria-label={`Acoustic waveform envelope for ${activeSample.language} sample`}
                  >
                    {Array.from({ length: 64 }).map((_, idx) => {
                      const seed =
                        activeSample.id.charCodeAt(activeSample.id.length - 1) * 17;
                      const height =
                        12 +
                        Math.abs(Math.sin((idx + seed) * 0.42)) * 42 +
                        Math.abs(Math.cos(idx * 0.19)) * 22;
                      const y = (90 - height) / 2;
                      return (
                        <rect
                          key={idx}
                          x={idx * 9.3 + 4}
                          y={y}
                          width={4.5}
                          height={height}
                          rx={2}
                          fill="currentColor"
                          opacity={idx > 5 && idx < 58 ? 0.85 : 0.25}
                        />
                      );
                    })}
                  </svg>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Silero VAD trims leading and trailing waiting-room silence before passing normalized frames to the quantized encoder.
                </p>
              </div>
            )}

            {pipelineTab === 1 && (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Raw {activeSample.language} Transcript
                  </p>
                  <p className="mt-2 text-base leading-relaxed text-slate-900 dark:text-slate-100">
                    {activeSample.transcript}
                  </p>
                </div>
                <div className="border-t border-slate-200 pt-5 md:border-l md:border-t-0 md:pl-6 md:pt-0 dark:border-slate-800">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Clinical English Reference
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {activeSample.englishTranslation}
                  </p>
                </div>
              </div>
            )}

            {pipelineTab === 2 && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="space-y-4 lg:col-span-6">
                  <dl className="divide-y divide-slate-200 text-sm dark:divide-slate-800">
                    <div className="flex justify-between gap-4 py-2.5">
                      <dt className="text-slate-500 dark:text-slate-400">Chief complaint</dt>
                      <dd className="text-right font-medium text-slate-900 dark:text-slate-100">
                        {activeSample.extractedJson.chief_complaint}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 py-2.5">
                      <dt className="text-slate-500 dark:text-slate-400">Duration</dt>
                      <dd className="font-mono tabular font-medium text-slate-900 dark:text-slate-100">
                        {activeSample.extractedJson.duration_days}{' '}
                        {activeSample.extractedJson.duration_days === 1 ? 'day' : 'days'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 py-2.5">
                      <dt className="text-slate-500 dark:text-slate-400">Severity classification</dt>
                      <dd
                        className={`font-semibold ${
                          activeSample.extractedJson.severity_flag === 'Urgent'
                            ? 'text-red-600 dark:text-red-400'
                            : activeSample.extractedJson.severity_flag === 'Priority'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {activeSample.extractedJson.severity_flag}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 py-2.5">
                      <dt className="text-slate-500 dark:text-slate-400">Routing desk</dt>
                      <dd className="text-right font-medium text-slate-900 dark:text-slate-100">
                        {activeSample.extractedJson.recommended_desk}
                      </dd>
                    </div>
                    <div className="py-2.5">
                      <dt className="text-slate-500 dark:text-slate-400">Recommended next step</dt>
                      <dd className="mt-1 text-slate-900 dark:text-slate-100">
                        {activeSample.extractedJson.follow_up_action}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="lg:col-span-6">
                  <pre className="h-full overflow-x-auto rounded-lg bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100 dark:bg-slate-950">
                    {JSON.stringify(activeSample.extractedJson, null, 2)}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Milestones Preview Table */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
              Competition Progress
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Key deliverables submitted across the {project.competitionName} rounds.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onOpenEdit}
              className="text-sm font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap dark:text-slate-400 dark:hover:text-slate-100"
            >
              Customize project details
            </button>
            <button
              type="button"
              onClick={() => onNavigate('milestones')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap dark:text-blue-400 dark:hover:text-blue-300"
            >
              <span>View all milestones</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="px-5 py-3">Round</th>
                <th className="px-5 py-3">Milestone</th>
                <th className="px-5 py-3">Deliverable</th>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {project.milestones.slice(0, 4).map((m) => (
                <tr
                  key={m.id}
                  className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <td className="px-5 py-3 text-xs text-slate-500 whitespace-nowrap dark:text-slate-400">
                    {m.round}
                  </td>
                  <td className="px-5 py-3 font-medium text-slate-900 dark:text-slate-100">
                    {m.title}
                  </td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-300">
                    {m.deliverable}
                  </td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-500 tabular whitespace-nowrap dark:text-slate-400">
                    {m.dueDate}
                  </td>
                  <td className="px-5 py-3 text-right text-xs font-medium whitespace-nowrap">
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
