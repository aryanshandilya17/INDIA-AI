import { useState } from 'react';
import { Copy, Play } from 'lucide-react';
import { api, getSessionToken } from '../../lib/api';

const PRESET_CALLS: Array<{
  label: string;
  body: Record<string, unknown>;
}> = [
  {
    label: 'tools/list',
    body: { jsonrpc: '2.0', id: 1, method: 'tools/list' },
  },
  {
    label: 'search_restaurants',
    body: {
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: {
        name: 'search_restaurants',
        arguments: { city: 'Bengaluru', budget: 300, spice_preference: 3 },
      },
    },
  },
  {
    label: 'get_menu (R001)',
    body: {
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: {
        name: 'get_menu',
        arguments: { restaurant_id: 'R001' },
      },
    },
  },
  {
    label: 'add_to_cart (D0001)',
    body: {
      jsonrpc: '2.0',
      id: 4,
      method: 'tools/call',
      params: {
        name: 'add_to_cart',
        arguments: { dish_id: 'D0001', quantity: 1 },
      },
    },
  },
  {
    label: 'view_cart',
    body: {
      jsonrpc: '2.0',
      id: 5,
      method: 'tools/call',
      params: { name: 'view_cart', arguments: {} },
    },
  },
  {
    label: 'preview_order',
    body: {
      jsonrpc: '2.0',
      id: 6,
      method: 'tools/call',
      params: { name: 'preview_order', arguments: {} },
    },
  },
];

export function McpInspectorView({
  onCartChanged,
}: {
  onCartChanged: () => void;
}) {
  const [payloadText, setPayloadText] = useState(
    JSON.stringify(PRESET_CALLS[0].body, null, 2)
  );
  const [responseText, setResponseText] = useState('');
  const [statusCode, setStatusCode] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [mintedToken, setMintedToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleRun = async () => {
    setRunning(true);
    try {
      const parsed = JSON.parse(payloadText) as Record<string, unknown>;
      const res = await api.mcpCall(parsed);
      setStatusCode(res.status);
      setResponseText(JSON.stringify(res.data, null, 2));
      onCartChanged();
    } catch (err) {
      setStatusCode(0);
      setResponseText(
        err instanceof Error ? err.message : 'Invalid JSON-RPC payload.'
      );
    } finally {
      setRunning(false);
    }
  };

  const handleMintToken = async () => {
    const res = await api.evalToken({
      diet: 'veg',
      allergens: ['peanuts'],
      city: 'Bangalore',
      budget: 500,
    });
    setMintedToken(res.token);
  };

  const activeToken = mintedToken ?? getSessionToken();

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-8">
      <div>
        <p className="text-xs font-medium text-[#14532D]">
          Streamable HTTP Transport · Endpoint POST /mcp
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-zinc-900">
          MCP Server Inspector
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Send real authenticated JSON-RPC 2.0 requests directly to <code className="font-mono">/mcp</code> using your session Bearer token. All 8 required Twiggy tools share the same backend logic and safety guardrails.
        </p>
      </div>

      {/* Eval Token Tester */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-stone-200 bg-white p-5 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-zinc-900">
            Competition Token Contract (<code className="font-mono">POST /api/eval/token</code>)
          </p>
          <p className="mt-1 truncate font-mono text-xs text-zinc-500">
            {activeToken ? `Bearer ${activeToken}` : 'No active bearer token yet'}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleMintToken}
            className="min-h-9 rounded-lg border border-stone-200 px-3.5 text-xs font-medium text-zinc-700 hover:bg-stone-50 whitespace-nowrap"
          >
            Mint Fresh Token
          </button>
          {activeToken && (
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(activeToken);
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1800);
              }}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#EEF5F0] px-3.5 text-xs font-medium text-[#14532D] hover:bg-emerald-100 whitespace-nowrap"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap gap-2">
        {PRESET_CALLS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => setPayloadText(JSON.stringify(preset.body, null, 2))}
            className="min-h-8 rounded-lg border border-stone-200 bg-white px-3 font-mono text-xs text-zinc-700 hover:border-[#14532D]/40 hover:bg-[#EEF5F0]/50 whitespace-nowrap"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Split Request / Response */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white">
          <div className="flex items-center justify-between border-b border-stone-200 px-4 py-2.5">
            <span className="font-mono text-xs font-medium text-zinc-600">
              JSON-RPC Request
            </span>
            <button
              type="button"
              disabled={running}
              onClick={handleRun}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-[#EA580C] px-3 text-xs font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
            >
              <Play className="h-3 w-3" />
              <span>{running ? 'Sending…' : 'Send to /mcp'}</span>
            </button>
          </div>
          <textarea
            value={payloadText}
            onChange={(e) => setPayloadText(e.target.value)}
            rows={15}
            spellCheck={false}
            className="flex-1 bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-100 focus:outline-none"
          />
        </div>

        <div className="flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white">
          <div className="flex items-center justify-between border-b border-stone-200 px-4 py-2.5">
            <span className="font-mono text-xs font-medium text-zinc-600">
              JSON-RPC Response
            </span>
            {statusCode !== null && (
              <span
                className={`font-mono text-xs font-semibold tabular ${
                  statusCode >= 200 && statusCode < 300
                    ? 'text-[#14532D]'
                    : 'text-red-700'
                }`}
              >
                HTTP {statusCode}
              </span>
            )}
          </div>
          <pre className="h-full min-h-[300px] overflow-auto bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-emerald-200">
            {responseText || '// Click "Send to /mcp" to invoke a live tool.'}
          </pre>
        </div>
      </div>
    </div>
  );
}
