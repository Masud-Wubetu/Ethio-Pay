'use client';

import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Send, ShieldAlert, Zap } from 'lucide-react';

const SANDBOX_API = process.env.NEXT_PUBLIC_SANDBOX_URL || 'http://localhost:4040';

interface TxRecord {
  reference: string;
  provider: string;
  amount: number;
  currency: string;
  status: string;
}

interface LogRecord {
  id: string;
  reference: string;
  responseStatus?: number;
  executionTimeMs?: number;
  timestamp: string;
}

export default function WorkbenchPage() {
  const [transactions, setTransactions] = useState<TxRecord[]>([]);
  const [logs, setLogs] = useState<LogRecord[]>([]);
  const [smsPhone, setSmsPhone] = useState('0911234567');
  const [notice, setNotice] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [txRes, logRes] = await Promise.all([
        fetch(`${SANDBOX_API}/api/transactions`),
        fetch(`${SANDBOX_API}/api/logs`),
      ]);
      if (txRes.ok) {
        const txJson = (await txRes.json()) as { transactions?: TxRecord[] };
        setTransactions(txJson.transactions || []);
      }
      if (logRes.ok) {
        const logJson = (await logRes.json()) as { logs?: LogRecord[] };
        setLogs(logJson.logs || []);
      }
    } catch {
      setNotice('Sandbox server not reachable at http://localhost:4040. Start it with pnpm run demo.');
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function triggerSuccess(reference: string) {
    await fetch(`${SANDBOX_API}/api/trigger-action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reference, status: 'SUCCEEDED' }),
    });
    setNotice(`Dispatched signed SUCCEEDED webhook for ${reference}`);
    loadData();
  }

  async function replayLog(id: string) {
    const res = await fetch(`${SANDBOX_API}/api/logs/${id}/replay`, { method: 'POST' });
    const data = (await res.json()) as { log?: { responseStatus?: number } };
    setNotice(`Webhook replayed! Target responded HTTP ${data.log?.responseStatus ?? 200}`);
    loadData();
  }

  async function triggerAttack(tamperSignature: boolean, delayMs = 0) {
    const res = await fetch(`${SANDBOX_API}/api/trigger-action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reference: `ATTACK-${Date.now()}`,
        status: 'SUCCEEDED',
        tamperSignature,
        delayMs,
      }),
    });
    const data = (await res.json()) as { responseStatus?: number };
    setNotice(`Attack webhook dispatched! Target responded HTTP ${data.responseStatus ?? 400}`);
    loadData();
  }

  async function testSms() {
    const res = await fetch(`${SANDBOX_API}/api/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to: smsPhone, message: 'Your Ethio-Pay test OTP is 123456' }),
    });
    if (res.ok) {
      setNotice(`Simulated SMS OTP dispatched to ${smsPhone}`);
    }
  }

  const successRate =
    logs.length > 0
      ? Math.round((logs.filter((l) => l.responseStatus === 200).length / logs.length) * 100)
      : 100;

  return (
    <div className="min-h-screen bg-slate-50 py-12">
      <div className="mx-auto w-full max-w-[1440px] px-6 lg:px-12">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
              Developer Webhook Workbench
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Inspect active orders, replay signed webhooks, and run Security Attack Lab checks.
            </p>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:border-emerald-500 hover:text-emerald-700"
          >
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
        </div>

        {notice && (
          <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            {notice}
          </div>
        )}

        {/* Metrics */}
        <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Active Orders
            </div>
            <div className="mt-2 text-3xl font-extrabold text-slate-900">{transactions.length}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Webhooks Dispatched
            </div>
            <div className="mt-2 text-3xl font-extrabold text-slate-900">{logs.length}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Delivery Success
            </div>
            <div className="mt-2 text-3xl font-extrabold text-emerald-600">{successRate}%</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Simulated Rails
            </div>
            <div className="mt-2 text-3xl font-extrabold text-slate-900">6 + 3 SMS</div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.65fr_1fr]">
          <div className="space-y-6">
            {/* Active Orders */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="border-b border-slate-200 pb-3 text-base font-bold text-slate-900">
                Active Orders
              </h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
                      <th className="py-2.5">Reference</th>
                      <th className="py-2.5">Provider</th>
                      <th className="py-2.5">Amount</th>
                      <th className="py-2.5">Status</th>
                      <th className="py-2.5">Action</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono text-xs">
                    {transactions.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-400">
                          No orders yet. Trigger a checkout from Home or Storefront.
                        </td>
                      </tr>
                    ) : (
                      transactions.map((tx) => (
                        <tr key={tx.reference} className="border-b border-slate-100">
                          <td className="py-3 font-semibold text-slate-900">{tx.reference}</td>
                          <td className="py-3 uppercase text-slate-600">{tx.provider}</td>
                          <td className="py-3">
                            {tx.amount} {tx.currency}
                          </td>
                          <td className="py-3">
                            <span
                              className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                                tx.status === 'SUCCEEDED'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {tx.status}
                            </span>
                          </td>
                          <td className="py-3">
                            <button
                              type="button"
                              onClick={() => triggerSuccess(tx.reference)}
                              className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                              <Zap className="h-3 w-3" /> Send Success
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Webhook Logs */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="border-b border-slate-200 pb-3 text-base font-bold text-slate-900">
                Webhook Delivery Log
              </h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
                      <th className="py-2.5">Time</th>
                      <th className="py-2.5">Reference</th>
                      <th className="py-2.5">Response</th>
                      <th className="py-2.5">Replay</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono text-xs">
                    {logs.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-slate-400">
                          No webhooks dispatched yet.
                        </td>
                      </tr>
                    ) : (
                      logs.slice(0, 10).map((log) => (
                        <tr key={log.id} className="border-b border-slate-100">
                          <td className="py-3 text-slate-500">
                            {new Date(log.timestamp).toLocaleTimeString()}
                          </td>
                          <td className="py-3 text-slate-900">{log.reference}</td>
                          <td className="py-3">
                            <span
                              className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                                log.responseStatus === 200
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-rose-50 text-rose-700'
                              }`}
                            >
                              HTTP {log.responseStatus} ({log.executionTimeMs ?? 10}ms)
                            </span>
                          </td>
                          <td className="py-3">
                            <button
                              type="button"
                              onClick={() => replayLog(log.id)}
                              className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-emerald-500 hover:text-emerald-700"
                            >
                              Replay
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Column: Security Lab + SMS Simulator */}
          <div className="space-y-6">
            <div id="security" className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
                <ShieldAlert className="h-4 w-4 text-emerald-600" />
                <h2 className="text-base font-bold text-slate-900">Security Attack Lab</h2>
              </div>
              <div className="mt-4 space-y-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <h4 className="text-sm font-bold text-slate-900">1. Forged Signature Attack</h4>
                  <p className="mt-1 text-xs text-slate-600">
                    Sends a tampered HMAC/RSA signature to verify your backend rejects with HTTP
                    400.
                  </p>
                  <button
                    type="button"
                    onClick={() => triggerAttack(true)}
                    className="mt-3 w-full rounded-lg border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-800 hover:border-emerald-500 hover:text-emerald-700"
                  >
                    Test Tampered Signature
                  </button>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <h4 className="text-sm font-bold text-slate-900">2. Timeout Injection (3,000ms)</h4>
                  <p className="mt-1 text-xs text-slate-600">
                    Simulates slow bank network lag to test webhook timeout handling.
                  </p>
                  <button
                    type="button"
                    onClick={() => triggerAttack(false, 3000)}
                    className="mt-3 w-full rounded-lg border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-800 hover:border-emerald-500 hover:text-emerald-700"
                  >
                    Inject 3,000ms Latency
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
                <Send className="h-4 w-4 text-emerald-600" />
                <h2 className="text-base font-bold text-slate-900">SMS &amp; OTP Simulator</h2>
              </div>
              <p className="mt-3 text-xs text-slate-500">
                AfroMessage • GeeZ SMS • Ethio Telecom
              </p>
              <input
                type="text"
                value={smsPhone}
                onChange={(e) => setSmsPhone(e.target.value)}
                className="mt-3 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-emerald-500"
              />
              <button
                type="button"
                onClick={testSms}
                className="mt-3 w-full rounded-lg bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Dispatch Test SMS OTP
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

