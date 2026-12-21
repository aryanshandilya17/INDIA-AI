import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { ShowcaseProject } from '../types';
import { ResilientImage } from './ResilientImage';

interface ArchitectureViewProps {
  project: ShowcaseProject;
}

export function ArchitectureView({ project }: ArchitectureViewProps) {
  const [selectedLayerId, setSelectedLayerId] = useState(
    project.architectureLayers[1]?.id ?? project.architectureLayers[0]?.id ?? ''
  );

  const selectedLayer =
    project.architectureLayers.find((l) => l.id === selectedLayerId) ??
    project.architectureLayers[0];

  const totalLatency = project.architectureLayers.reduce(
    (sum, l) => sum + l.latencyBudgetMs,
    0
  );
  const totalMemory = project.architectureLayers.reduce(
    (sum, l) => sum + l.memoryMb,
    0
  );

  return (
    <div className="space-y-10">
      <section className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
        <div className="flex flex-col justify-between lg:col-span-6">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              System Architecture · Offline-First Design
            </p>
            <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-slate-900 text-balance sm:text-4xl dark:text-slate-50">
              Layered pipeline built for constrained edge hardware
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Every inference stage executes strictly inside a fixed latency and memory envelope so the entire intake workflow operates reliably on standard 6 GB RAM tablets without cloud connectivity.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-2 divide-x divide-slate-200 border-t border-slate-200 pt-5 dark:divide-slate-800 dark:border-slate-800">
            <div className="pr-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Total Latency Budget
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular text-slate-900 dark:text-slate-50">
                {totalLatency} <span className="text-sm font-normal text-slate-500">ms</span>
              </p>
            </div>
            <div className="pl-6">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Peak Runtime Memory
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular text-slate-900 dark:text-slate-50">
                {totalMemory} <span className="text-sm font-normal text-slate-500">MB</span>
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="h-full min-h-[260px] overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
            <ResilientImage
              src={project.architectureImageUrl}
              alt="Isometric layered glass diagram representing the four-stage AI pipeline"
              className="h-full w-full object-cover"
              fallbackTitle="Layered System Architecture"
            />
          </div>
        </div>
      </section>

      {/* Interactive Stage Flow & Inspector */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
            Interactive Pipeline Inspector
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Select any layer below to review its runtime budget, rationale, and engineering tradeoff.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          {project.architectureLayers.map((layer, index) => {
            const active = layer.id === selectedLayer?.id;
            return (
              <div key={layer.id} className="relative flex items-stretch">
                <button
                  type="button"
                  onClick={() => setSelectedLayerId(layer.id)}
                  className={`flex w-full flex-col justify-between rounded-xl border p-5 text-left transition-colors ${
                    active
                      ? 'border-blue-700 bg-blue-50/60 dark:border-blue-500 dark:bg-blue-950/30'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div>
                    <p className="font-mono text-xs tabular text-slate-500 dark:text-slate-400">
                      0{layer.step}.
                    </p>
                    <h3 className="mt-2 font-display text-base font-semibold text-slate-900 dark:text-slate-50">
                      {layer.name}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                      {layer.component}
                    </p>
                  </div>
                  <div className="mt-5 flex items-center justify-between font-mono text-xs tabular text-slate-500 dark:text-slate-400">
                    <span>{layer.latencyBudgetMs} ms</span>
                    <span>{layer.memoryMb} MB</span>
                  </div>
                </button>
                {index < project.architectureLayers.length - 1 && (
                  <ArrowRight
                    aria-hidden="true"
                    className="absolute -right-2.5 top-1/2 z-10 hidden h-4 w-4 -translate-y-1/2 text-slate-400 md:block dark:text-slate-500"
                  />
                )}
              </div>
            );
          })}
        </div>

        {selectedLayer && (
          <div className="grid grid-cols-1 gap-8 rounded-xl border border-slate-200 bg-white p-6 md:grid-cols-12 dark:border-slate-800 dark:bg-slate-900">
            <div className="md:col-span-5">
              <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
                Stage 0{selectedLayer.step} Details
              </p>
              <h3 className="mt-2 font-display text-2xl font-semibold text-slate-900 dark:text-slate-50">
                {selectedLayer.name}
              </h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {selectedLayer.component} · {selectedLayer.technology}
              </p>
              <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {selectedLayer.role}
              </p>
            </div>
            <div className="space-y-5 border-t border-slate-200 pt-5 md:col-span-7 md:border-l md:border-t-0 md:pl-8 md:pt-0 dark:border-slate-800">
              <div>
                <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Design Rationale
                </h4>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {selectedLayer.designRationale}
                </p>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Key Engineering Tradeoff
                </h4>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {selectedLayer.keyTradeoff}
                </p>
              </div>
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular">
                  <span>Share of total latency budget</span>
                  <span>
                    {Math.round(
                      (selectedLayer.latencyBudgetMs / Math.max(totalLatency, 1)) * 100
                    )}
                    % ({selectedLayer.latencyBudgetMs} of {totalLatency} ms)
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-blue-700 dark:bg-blue-500"
                    style={{
                      width: `${Math.round(
                        (selectedLayer.latencyBudgetMs / Math.max(totalLatency, 1)) * 100
                      )}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Complete Stack & Budget Ledger */}
      <section>
        <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
          Component Stack & Resource Allocation
        </h2>
        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="px-5 py-3">Layer</th>
                <th className="px-5 py-3">Component</th>
                <th className="px-5 py-3">Runtime / Stack</th>
                <th className="px-5 py-3 text-right">Latency</th>
                <th className="px-5 py-3 text-right">Memory</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {project.architectureLayers.map((layer) => (
                <tr
                  key={layer.id}
                  onClick={() => setSelectedLayerId(layer.id)}
                  className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <td className="px-5 py-3 font-medium text-slate-900 whitespace-nowrap dark:text-slate-100">
                    0{layer.step}. {layer.name}
                  </td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-300">
                    {layer.component}
                  </td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-500 whitespace-nowrap dark:text-slate-400">
                    {layer.technology}
                  </td>
                  <td className="px-5 py-3 text-right font-mono text-xs tabular text-slate-900 whitespace-nowrap dark:text-slate-100">
                    {layer.latencyBudgetMs} ms
                  </td>
                  <td className="px-5 py-3 text-right font-mono text-xs tabular text-slate-900 whitespace-nowrap dark:text-slate-100">
                    {layer.memoryMb} MB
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
