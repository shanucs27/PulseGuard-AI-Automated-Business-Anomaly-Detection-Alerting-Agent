'use client';

import React from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Cpu,
  Radio,
  Send,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { AnalysisSummary, DetectionMethod } from '@/lib/anomaly-engine';
import { AnomalyChart } from './AnomalyChart';

interface AnomalyCenterViewProps {
  summary: AnalysisSummary;
  metricCol: string;
  method: DetectionMethod;
  threshold: number;
  setMethod: (m: DetectionMethod) => void;
  setThreshold: (t: number) => void;
  webhookUrl: string;
  setWebhookUrl: (u: string) => void;
  recipientEmail: string;
  setRecipientEmail: (e: string) => void;
  alertStatus: {
    loading: boolean;
    message: string | null;
    previewText: string | null;
  };
  onSendAlert: () => void;
}

export function AnomalyCenterView({
  summary,
  metricCol,
  method,
  threshold,
  setMethod,
  setThreshold,
  webhookUrl,
  setWebhookUrl,
  recipientEmail,
  setRecipientEmail,
  alertStatus,
  onSendAlert,
}: AnomalyCenterViewProps) {
  const anomalies = summary.points.filter((p) => p.isAnomaly);
  const spikes = anomalies.filter((a) => a.direction === 'spike').length;
  const drops = anomalies.filter((a) => a.direction === 'drop').length;

  const typeBars = [
    { label: 'Spikes', count: spikes, color: 'bg-cyan-400' },
    { label: 'Drops', count: drops, color: 'bg-rose-500' },
    { label: 'Critical', count: summary.criticalCount, color: 'bg-amber-400' },
    { label: 'Warning', count: summary.warningCount, color: 'bg-indigo-400' },
  ];
  const maxBar = Math.max(1, ...typeBars.map((b) => b.count));

  return (
    <div className="space-y-5 text-slate-100">
      {/* Top Command Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-cyan-500/20 bg-[#080d1a] px-5 py-4 shadow-lg shadow-cyan-950/20">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400 ring-1 ring-rose-500/30">
            <Radio className="h-5 w-5 animate-pulse" />
          </div>
          <div>
            <h2 className="text-base font-bold tracking-tight text-white">
              AI Anomaly Detection Center
            </h2>
            <p className="text-xs text-slate-400">
              Live Stream: <span className="text-cyan-300">{metricCol}</span> •{' '}
              Engine: <span className="text-indigo-300">{method.toUpperCase()}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as DetectionMethod)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 focus:border-cyan-400 focus:outline-none"
          >
            <option value="zscore">Z-Score (Std Dev)</option>
            <option value="iqr">IQR (Interquartile)</option>
            <option value="moving_avg">Rolling Moving Avg</option>
          </select>

          <div className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs">
            <span className="text-slate-400">Sensitivity:</span>
            <input
              type="range"
              min={1.2}
              max={3.5}
              step={0.1}
              value={threshold}
              onChange={(e) => setThreshold(parseFloat(e.target.value))}
              className="w-24 accent-cyan-400"
            />
            <span className="font-mono text-cyan-300">{threshold.toFixed(1)}σ</span>
          </div>
        </div>
      </div>

      {/* 3-Column Command Center Grid */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left Column: Breakdown & Score */}
        <div className="space-y-5 lg:col-span-3">
          <div className="rounded-2xl border border-slate-800 bg-[#090f1d] p-4 transition hover:border-cyan-500/40">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Anomaly Count by Type
            </h3>
            <div className="space-y-3">
              {typeBars.map((b) => (
                <div key={b.label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300">{b.label}</span>
                    <span className="font-mono font-semibold text-white">
                      {b.count}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full ${b.color} transition-all duration-500`}
                      style={{ width: `${(b.count / maxBar) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#090f1d] p-4 transition hover:border-rose-500/40">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              System Health Score
            </h3>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-white">
                {summary.healthScore}%
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  summary.healthScore >= 80
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-rose-500/20 text-rose-300'
                }`}
              >
                {summary.healthScore >= 80 ? 'Healthy' : 'Attention'}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              {summary.anomalyCount} anomalies flagged across{' '}
              {summary.totalPoints} data points.
            </p>
          </div>
        </div>

        {/* Center Column: Glowing Stream + Flagged Table */}
        <div className="space-y-5 lg:col-span-6">
          <div className="rounded-2xl border border-slate-800 bg-[#090f1d] p-5 transition hover:border-indigo-500/40">
            <div className="mb-3 flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-semibold text-white">
                <Cpu className="h-4 w-4 text-cyan-400" />
                Anomaly Detection Stream
              </span>
              <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-medium text-rose-300">
                {anomalies.length} Flagged
              </span>
            </div>
            <AnomalyChart points={summary.points} metricName={metricCol} />
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#090f1d] p-5">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
              <ShieldAlert className="h-4 w-4 text-amber-400" />
              Detected Anomalies &amp; Deviation Log
            </h3>
            {anomalies.length === 0 ? (
              <div className="flex items-center justify-center gap-2 py-6 text-xs text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                All data points are within normal statistical bounds.
              </div>
            ) : (
              <div className="max-h-56 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-800 text-slate-400">
                    <tr>
                      <th className="py-2 pr-3">Date</th>
                      <th className="py-2 pr-3">Value</th>
                      <th className="py-2 pr-3">Deviation</th>
                      <th className="py-2">Severity</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {anomalies.map((a, idx) => (
                      <tr
                        key={a.date + idx}
                        className="transition hover:bg-slate-800/40"
                      >
                        <td className="py-2.5 pr-3 font-medium text-white">
                          {a.date}
                        </td>
                        <td className="py-2.5 pr-3 text-slate-300">
                          {a.value.toLocaleString()}
                        </td>
                        <td
                          className={`py-2.5 pr-3 font-semibold ${
                            a.direction === 'spike'
                              ? 'text-cyan-400'
                              : 'text-rose-400'
                          }`}
                        >
                          {a.deviationPct >= 0 ? '+' : ''}
                          {a.deviationPct}%
                        </td>
                        <td className="py-2.5">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              a.severity === 'critical'
                                ? 'bg-rose-500/20 text-rose-300'
                                : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {a.severity.toUpperCase()}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Real-time Alerts & Root Cause */}
        <div className="space-y-5 lg:col-span-3">
          <div className="rounded-2xl border border-slate-800 bg-[#090f1d] p-4 transition hover:border-amber-500/40">
            <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
              <Bell className="h-4 w-4 text-amber-400" />
              Real-Time Alerts
            </h3>
            <div className="space-y-2.5">
              <input
                type="email"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                placeholder="ops-team@company.com"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-200 focus:border-cyan-400 focus:outline-none"
              />
              <input
                type="url"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="Slack/Discord Webhook URL"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-200 focus:border-cyan-400 focus:outline-none"
              />
              <button
                onClick={onSendAlert}
                disabled={alertStatus.loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-cyan-600 to-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-cyan-500/25 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {alertStatus.loading ? 'Dispatching...' : 'Dispatch Alert'}
              </button>
              {alertStatus.message && (
                <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2 text-[11px] text-emerald-300">
                  {alertStatus.message}
                </p>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#090f1d] p-4">
            <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
              <AlertTriangle className="h-4 w-4 text-rose-400" />
              Root Cause Analysis
            </h3>
            <ul className="space-y-2.5">
              {summary.actionItems.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 rounded-lg border border-slate-800/80 bg-slate-950/60 p-2.5 text-xs text-slate-300 transition hover:border-slate-700"
                >
                  {idx === 0 ? (
                    <TrendingDown className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                  ) : (
                    <TrendingUp className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400" />
                  )}
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
