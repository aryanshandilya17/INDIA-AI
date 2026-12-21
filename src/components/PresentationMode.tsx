import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { ShowcaseProject } from '../types';
import { ResilientImage } from './ResilientImage';

interface PresentationModeProps {
  open: boolean;
  project: ShowcaseProject;
  onClose: () => void;
}

const TOTAL_SLIDES = 6;

export function PresentationMode({
  open,
  project,
  onClose,
}: PresentationModeProps) {
  const [slide, setSlide] = useState(0);

  useEffect(() => {
    if (!open) return;
    setSlide(0);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        setSlide((prev) => Math.min(TOTAL_SLIDES - 1, prev + 1));
      }
      if (e.key === 'ArrowLeft') {
        setSlide((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const sample = project.pipelineSamples[0];

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-between bg-slate-950 text-slate-100"
      role="dialog"
      aria-modal="true"
      aria-label="Judge presentation mode"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between px-6 py-5 sm:px-10">
        <span className="text-xs font-medium text-slate-400">
          {project.competitionName} by {project.organizer} · {project.projectName}
        </span>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-800 px-3.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-900"
        >
          <X className="h-4 w-4" />
          <span>Exit Deck</span>
        </button>
      </div>

      {/* Slide Viewport */}
      <div className="mx-auto flex w-full max-w-6xl flex-1 items-center px-6 py-6 sm:px-10">
        {slide === 0 && (
          <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-sm font-medium text-blue-400">
                {project.track} · {project.currentRound}
              </p>
              <h1 className="mt-4 font-display text-5xl font-semibold tracking-tight text-white text-balance sm:text-6xl">
                {project.projectName}
              </h1>
              <p className="mt-6 max-w-xl text-xl leading-relaxed text-slate-300">
                {project.tagline}
              </p>
              <p className="mt-8 text-sm text-slate-400">
                Presented by {project.teamMembers[0]?.name ?? project.teamName} ·{' '}
                {project.lastUpdated}
              </p>
            </div>
            <div className="lg:col-span-5">
              <div className="aspect-[4/3] overflow-hidden rounded-xl border border-slate-800">
                <ResilientImage
                  src={project.heroImageUrl}
                  alt={project.projectName}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        )}

        {slide === 1 && (
          <div className="w-full max-w-4xl space-y-8">
            <p className="text-sm font-medium text-blue-400">01. Problem & Impact</p>
            <h2 className="font-display text-4xl font-semibold tracking-tight text-white text-balance sm:text-5xl">
              Why rural intake workflows need offline AI
            </h2>
            <div className="grid grid-cols-1 gap-8 pt-4 md:grid-cols-2">
              <div className="border-t border-slate-800 pt-5">
                <h3 className="text-base font-semibold text-white">The Challenge</h3>
                <p className="mt-3 text-base leading-relaxed text-slate-300">
                  {project.problemSummary}
                </p>
              </div>
              <div className="border-t border-slate-800 pt-5">
                <h3 className="text-base font-semibold text-white">Our Solution</h3>
                <p className="mt-3 text-base leading-relaxed text-slate-300">
                  {project.solutionSummary}
                </p>
              </div>
            </div>
          </div>
        )}

        {slide === 2 && (
          <div className="w-full space-y-10">
            <div>
              <p className="text-sm font-medium text-blue-400">02. Key Results</p>
              <h2 className="mt-2 font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
                Headline evaluation metrics
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-8 border-t border-slate-800 pt-8 sm:grid-cols-2 lg:grid-cols-4">
              {project.kpis.map((kpi) => (
                <div key={kpi.id}>
                  <p className="text-sm text-slate-400">{kpi.label}</p>
                  <p className="mt-3 font-mono text-5xl font-semibold tabular text-white">
                    {kpi.value}
                    <span className="ml-1 text-lg text-blue-400">{kpi.unit}</span>
                  </p>
                  <p className="mt-2 text-sm text-slate-400">{kpi.context}</p>
                </div>
              ))}
            </div>
            <p className="max-w-3xl text-base text-slate-300">
              {project.impactSummary}
            </p>
          </div>
        )}

        {slide === 3 && (
          <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-6">
              <p className="text-sm font-medium text-blue-400">03. System Architecture</p>
              <h2 className="font-display text-4xl font-semibold tracking-tight text-white">
                Four-stage on-device pipeline
              </h2>
              <div className="divide-y divide-slate-800">
                {project.architectureLayers.map((l) => (
                  <div key={l.id} className="flex items-center justify-between py-3.5">
                    <div>
                      <p className="font-medium text-white">
                        0{l.step}. {l.name}
                      </p>
                      <p className="text-xs text-slate-400">{l.component}</p>
                    </div>
                    <p className="font-mono text-xs tabular text-slate-300">
                      {l.latencyBudgetMs} ms · {l.memoryMb} MB
                    </p>
                  </div>
                ))}
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="aspect-[4/3] overflow-hidden rounded-xl border border-slate-800">
                <ResilientImage
                  src={project.architectureImageUrl}
                  alt="Architecture visual"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        )}

        {slide === 4 && sample && (
          <div className="w-full space-y-8">
            <div>
              <p className="text-sm font-medium text-blue-400">
                04. Live Sample Transformation ({sample.language})
              </p>
              <h2 className="mt-2 font-display text-4xl font-semibold tracking-tight text-white">
                From natural speech to verified JSON
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
                <p className="text-xs font-medium text-slate-400">
                  Spoken Transcript · {sample.region}
                </p>
                <p className="mt-4 text-xl leading-relaxed text-white">
                  {sample.transcript}
                </p>
                <p className="mt-5 text-sm leading-relaxed text-slate-400">
                  {sample.englishTranslation}
                </p>
              </div>
              <pre className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900 p-6 font-mono text-sm leading-relaxed text-blue-200">
                {JSON.stringify(sample.extractedJson, null, 2)}
              </pre>
            </div>
          </div>
        )}

        {slide === 5 && (
          <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-6">
              <p className="text-sm font-medium text-blue-400">05. Thank You & Q&A</p>
              <h2 className="font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
                Built for {project.competitionName} by {project.organizer}
              </h2>
              <p className="text-base text-slate-300">
                {project.teamMembers[0]?.contribution}
              </p>
              <div className="border-t border-slate-800 pt-5 text-sm text-slate-300">
                <p className="font-semibold text-white">
                  {project.teamMembers[0]?.name}
                </p>
                <p className="mt-1 text-slate-400">
                  {project.teamMembers[0]?.role} · {project.teamMembers[0]?.email}
                </p>
              </div>
            </div>
            <div className="lg:col-span-6">
              {project.gallery[0] && (
                <div className="aspect-[4/3] overflow-hidden rounded-xl border border-slate-800">
                  <ResilientImage
                    src={project.gallery[0].imageUrl}
                    alt={project.gallery[0].title}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Slide Controls */}
      <div className="flex items-center justify-between border-t border-slate-800 px-6 py-4 sm:px-10">
        <span className="font-mono text-xs tabular text-slate-400">
          Slide {slide + 1} / {TOTAL_SLIDES}
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={slide === 0}
            onClick={() => setSlide((prev) => Math.max(0, prev - 1))}
            className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-slate-800 px-4 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-900 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Previous</span>
          </button>
          <button
            type="button"
            disabled={slide === TOTAL_SLIDES - 1}
            onClick={() => setSlide((prev) => Math.min(TOTAL_SLIDES - 1, prev + 1))}
            className="inline-flex min-h-10 items-center gap-1 rounded-lg bg-blue-600 px-4 text-xs font-medium text-white transition-colors hover:bg-blue-500 disabled:opacity-40"
          >
            <span>Next</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
