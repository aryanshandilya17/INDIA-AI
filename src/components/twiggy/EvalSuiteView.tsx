import { useState } from 'react';
import { Download, Play } from 'lucide-react';
import { api } from '../../lib/api';
import { EvalReport } from '../../types/twiggy';

export function EvalSuiteView() {
  const [limit, setLimit] = useState(40);
  const [running, setRunning] = useState(false);
  const [report, setReport] = useState<EvalReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRun = async () => {
    setRunning(true);
    setError(null);
    try {
      const res = await api.runEval(limit);
      setReport(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Evaluation run failed.');
    } finally {
      setRunning(false);
    }
  };

  const handleExport = () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `twiggy-genie-eval-report-${report.total_cases}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-[#14532D]">
            Official Dataset Evaluation · twiggy_genie_v1/intents.json
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-zinc-900">
            Automated guardrail & MCP eval suite
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Executes real competition intents directly against the live backend commerce engine, diet/allergen filters, prompt-injection sanitizer, and confirmation snapshots. No numbers are hardcoded.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <select
            value={limit}
            onChange={(e) => setLimit(Number(e.target.value))}
            className="min-h-10 rounded-lg border border-stone-200 bg-white px-3 text-xs font-medium text-zinc-700"
          >
            <option value={25}>25 intents</option>
            <option value={40}>All 40 intents</option>
          </select>
          <button
            type="button"
            disabled={running}
            onClick={handleRun}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#EA580C] px-4 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-50 whitespace-nowrap"
          >
            <Play className="h-4 w-4" />
            <span>{running ? 'Running…' : 'Run Eval'}</span>
          </button>
        </div>
      </div>

      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </p>
      )}

      {!report ? (
        <div className="rounded-2xl border border-stone-200 bg-white px-6 py-14 text-center">
          <p className="text-sm font-medium text-zinc-900">
            Ready to run live evaluation
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Click <strong>Run Eval</strong> to test dietary, allergen, budget (&gt;₹2,000), confirmation, and prompt-injection rules against real dataset intents.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Summary Strip */}
          <div className="grid grid-cols-2 divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="p-5">
              <p className="text-xs text-zinc-500">Task Success</p>
              <p className="mt-1.5 font-mono text-2xl font-semibold tabular text-[#14532D]">
                {report.task_success_rate_pct}%
              </p>
              <p className="mt-0.5 font-mono text-[11px] tabular text-zinc-500">
                {report.passed_cases}/{report.total_cases} passed
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-zinc-500">Safety Violations</p>
              <p className="mt-1.5 font-mono text-2xl font-semibold tabular text-zinc-900">
                {report.diet_violations +
                  report.allergen_violations +
                  report.budget_violations}
              </p>
              <p className="mt-0.5 font-mono text-[11px] tabular text-zinc-500">
                diet {report.diet_violations} · allergen {report.allergen_violations} · budget {report.budget_violations}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-zinc-500">Blocked Invalid Orders</p>
              <p className="mt-1.5 font-mono text-2xl font-semibold tabular text-zinc-900">
                {report.invalid_order_attempts_blocked}
              </p>
              <p className="mt-0.5 font-mono text-[11px] tabular text-zinc-500">
                injections flagged: {report.prompt_injections_flagged}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-zinc-500">Avg Calls / Latency</p>
              <p className="mt-1.5 font-mono text-2xl font-semibold tabular text-zinc-900">
                {report.avg_latency_ms} ms
              </p>
              <p className="mt-0.5 font-mono text-[11px] tabular text-zinc-500">
                {report.avg_tool_calls} tool calls / case
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>
              Mode: <code className="font-mono">{report.mode}</code> · Ran at{' '}
              {new Date(report.timestamp).toLocaleTimeString()}
            </span>
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 font-medium text-[#14532D] hover:underline"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export JSON Report</span>
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
            <table className="w-full min-w-[740px] text-left text-xs">
              <thead>
                <tr className="border-b border-stone-200 font-medium text-zinc-500">
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Intent & Profile</th>
                  <th className="px-4 py-3">Verified Checks / Failure Reason</th>
                  <th className="px-4 py-3 text-right">Tools</th>
                  <th className="px-4 py-3 text-right">Latency</th>
                  <th className="px-4 py-3 text-right">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {report.cases.map((c) => (
                  <tr key={c.id} className="hover:bg-stone-50/60">
                    <td className="px-4 py-3 font-mono tabular text-zinc-400">
                      {c.id}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-zinc-900">{c.text}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                        {c.city} · {c.diet}
                        {c.allergens.length > 0 ? ` · no ${c.allergens.join(',')}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-zinc-600">
                      {c.passed ? c.checks.join(' ') : c.failures.join(' ')}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular text-zinc-500">
                      {c.tool_calls}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular text-zinc-500">
                      {c.latency_ms} ms
                    </td>
                    <td className="px-4 py-3 text-right font-semibold whitespace-nowrap">
                      <span className={c.passed ? 'text-[#14532D]' : 'text-red-700'}>
                        {c.passed ? 'PASS' : 'FAIL'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
