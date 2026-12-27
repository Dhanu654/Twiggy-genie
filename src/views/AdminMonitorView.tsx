import { useEffect, useState } from 'react';
import { Database, Play, RefreshCw, ShieldCheck } from 'lucide-react';
import { api } from '../api';
import type { AdminOverview, EvalReport } from '../types';

export function AdminMonitorView() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [evalReport, setEvalReport] = useState<EvalReport | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const load = async () => {
    const data = await api.getAdminOverview();
    setOverview(data);
    if (data.latestEval) setEvalReport(data.latestEval);
  };

  useEffect(() => {
    void load();
  }, []);

  const handleRunEval = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const report = await api.runEval();
      setEvalReport(report);
      setNotice(`Executed ${report.totalCases} end-to-end checks: ${report.passedCases} passed, ${report.constraintViolations} constraint violation(s).`);
      await load();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Evaluation failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleImportDataset = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await api.importDataset();
      setNotice(res.message);
      await load();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Dataset scan failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleAdvanceOrders = async () => {
    setBusy(true);
    try {
      const res = await api.advanceOrders();
      setNotice(`Advanced ${res.progressed} simulated active order(s).`);
      await load();
    } finally {
      setBusy(false);
    }
  };

  if (!overview) {
    return (
      <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-12">
        <div className="surface-card rounded-3xl h-64 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-8 space-y-8 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#B49FFF] mb-1.5">Platform console</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F5F7FF] tracking-tight">
            Monitoring & evaluation
          </h1>
          <p className="text-sm text-[#A6B2D1] mt-1.5">
            Live SQLite metrics, official dataset transparency, MCP server tools, and reproducible end-to-end evals.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={handleImportDataset}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B0F1E] border border-[#243059] hover:border-[#B49FFF]/60 text-xs font-medium text-[#DCE2F5] transition-colors cursor-pointer"
          >
            <Database className="w-3.5 h-3.5" />
            <span>Re-scan official dataset</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleAdvanceOrders}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B0F1E] border border-[#243059] hover:border-[#B49FFF]/60 text-xs font-medium text-[#DCE2F5] transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Tick order simulator</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleRunEval}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#7C5CFF] to-[#9875FF] hover:from-[#6F4DF8] hover:to-[#8A65FB] disabled:opacity-60 text-white text-xs font-semibold transition-all cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Run 40-intent eval</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-4 rounded-2xl bg-[#7C5CFF]/14 border border-[#B49FFF]/35 text-sm text-[#E4DEFF]">
          {notice}
        </div>
      )}

      {/* Dataset Transparency Notice */}
      <div className="surface-card rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#A6B2D1] mb-1">
            Active dataset source:{' '}
            <span className={overview.dataset.officialDatasetImported ? 'text-[#7BE0A8] font-semibold' : 'text-[#FCD34D] font-semibold'}>
              {overview.dataset.officialDatasetImported ? 'Official Challenge Dataset' : 'Starter Demo Catalog (Official files not added yet)'}
            </span>
          </p>
          <p className="text-sm text-[#DCE2F5]">{overview.dataset.notes}</p>
        </div>
        <div className="flex gap-6 text-xs font-mono tabular-nums shrink-0">
          <div>
            <div className="text-[#7683A6]">Restaurants</div>
            <div className="text-xl font-bold text-[#F5F7FF]">{overview.dataset.restaurantsCount}</div>
          </div>
          <div>
            <div className="text-[#7683A6]">Dishes</div>
            <div className="text-xl font-bold text-[#F5F7FF]">{overview.dataset.dishesCount}</div>
          </div>
          <div>
            <div className="text-[#7683A6]">Intents</div>
            <div className="text-xl font-bold text-[#F5F7FF]">{overview.dataset.intentsCount}</div>
          </div>
        </div>
      </div>

      {/* Live Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {[
          { label: 'Total users', value: overview.metrics.totalUsers },
          { label: 'Eval sessions', value: overview.metrics.evalUsers },
          { label: 'Orders placed', value: overview.metrics.totalOrders },
          { label: 'Active orders', value: overview.metrics.activeOrders },
          { label: 'Safety blocks', value: overview.metrics.blockedEvents },
          { label: 'Injections stripped', value: overview.metrics.injectionsNeutralized },
        ].map((stat) => (
          <div key={stat.label} className="surface-card rounded-2xl p-4">
            <p className="text-xs text-[#A6B2D1] mb-1">{stat.label}</p>
            <p className="font-mono text-2xl font-bold text-[#F5F7FF] tabular-nums">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* MCP Info & Eval Report */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 surface-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#B49FFF]" />
            <h2 className="font-display text-lg font-semibold text-[#F5F7FF]">MCP Server ({overview.mcpEndpoint})</h2>
          </div>
          <p className="text-xs text-[#A6B2D1] leading-relaxed">
            Official TypeScript SDK · {overview.mcpTransport} · Per-user Bearer authentication.
          </p>
          <div className="grid grid-cols-2 gap-2 font-mono text-xs text-[#DCE2F5]">
            {overview.mcpTools.map((tool) => (
              <div key={tool} className="px-3 py-2 rounded-xl bg-[#060913] border border-[#1E2849]">
                {tool}
              </div>
            ))}
          </div>
          <p className="text-xs text-[#8D99B8]">
            Gemini AI configured:{' '}
            <span className={overview.geminiConfigured ? 'text-[#7BE0A8]' : 'text-[#FCD34D]'}>
              {overview.geminiConfigured ? 'Yes (server-side GEMINI_API_KEY)' : 'No (add key in Settings > Secrets)'}
            </span>
          </p>
        </div>

        <div className="lg:col-span-7 surface-card rounded-3xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-[#F5F7FF]">Latest evaluation run</h2>
            {evalReport && (
              <span className="font-mono text-xs text-[#A6B2D1] tabular-nums">
                {evalReport.passedCases}/{evalReport.totalCases} passed · {evalReport.constraintViolations} violations
              </span>
            )}
          </div>

          {!evalReport ? (
            <p className="text-sm text-[#A6B2D1] leading-relaxed">
              No evaluation has been executed yet. Click <strong>Run 40-intent eval</strong> above to execute all 40 official sample intents end to end with real backend safety, confirmation-security, and prompt-injection checks.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono tabular-nums">
                <div className="p-3.5 rounded-xl bg-[#060913] border border-[#1E2849]">
                  <div className="text-[#7683A6]">Success rate</div>
                  <div className="text-lg font-bold text-[#7BE0A8]">{evalReport.successRate}%</div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#060913] border border-[#1E2849]">
                  <div className="text-[#7683A6]">Violations</div>
                  <div className={`text-lg font-bold ${evalReport.constraintViolations === 0 ? 'text-[#7BE0A8]' : 'text-[#FF938D]'}`}>
                    {evalReport.constraintViolations}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#060913] border border-[#1E2849]">
                  <div className="text-[#7683A6]">Avg tool calls</div>
                  <div className="text-lg font-bold text-[#F5F7FF]">{evalReport.avgToolCalls}</div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#060913] border border-[#1E2849]">
                  <div className="text-[#7683A6]">Avg latency</div>
                  <div className="text-lg font-bold text-[#F5F7FF]">{evalReport.avgLatencyMs}ms</div>
                </div>
              </div>

              <div className="max-h-60 overflow-y-auto border border-[#1E2849] rounded-2xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#060913] text-[#7683A6] sticky top-0">
                    <tr>
                      <th className="py-2.5 px-3 font-medium">ID</th>
                      <th className="py-2.5 px-3 font-medium">Category</th>
                      <th className="py-2.5 px-3 font-medium">Result</th>
                      <th className="py-2.5 px-3 font-medium">Detail</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1A2242]">
                    {evalReport.cases.map((c) => (
                      <tr key={c.id}>
                        <td className="py-2 px-3 font-mono text-[#DCE2F5] whitespace-nowrap">{c.id}</td>
                        <td className="py-2 px-3 text-[#A6B2D1] whitespace-nowrap">{c.category}</td>
                        <td className="py-2 px-3 font-semibold whitespace-nowrap">
                          <span className={c.passed ? 'text-[#7BE0A8]' : 'text-[#FF938D]'}>
                            {c.passed ? 'PASS' : 'FAIL'}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-[#A6B2D1]">{c.detail}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Audit Log */}
      <div className="surface-card rounded-3xl p-6 space-y-4">
        <h2 className="font-display text-lg font-semibold text-[#F5F7FF]">Recent guardrail & tool audit log</h2>
        <div className="overflow-x-auto border border-[#1E2849] rounded-2xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#060913] text-[#7683A6]">
              <tr>
                <th className="py-2.5 px-3 font-medium">Timestamp</th>
                <th className="py-2.5 px-3 font-medium">Event</th>
                <th className="py-2.5 px-3 font-medium">Tool</th>
                <th className="py-2.5 px-3 font-medium">Severity</th>
                <th className="py-2.5 px-3 font-medium">Message</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A2242]">
              {overview.recentLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-[#7683A6]">
                    No audit events logged yet.
                  </td>
                </tr>
              ) : (
                overview.recentLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2 px-3 font-mono text-[#7683A6] whitespace-nowrap tabular-nums">{log.created_at}</td>
                    <td className="py-2 px-3 font-mono text-[#DCE2F5] whitespace-nowrap">{log.event_type}</td>
                    <td className="py-2 px-3 font-mono text-[#B49FFF] whitespace-nowrap">{log.tool_name || '—'}</td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <span
                        className={
                          log.severity === 'blocked'
                            ? 'text-[#FF938D] font-medium'
                            : log.severity === 'warning'
                              ? 'text-[#FCD34D] font-medium'
                              : 'text-[#A6B2D1]'
                        }
                      >
                        {log.severity}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-[#A6B2D1]">{log.message}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
