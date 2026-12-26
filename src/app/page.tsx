'use client';

import React, { useMemo, useState } from 'react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import {
  Activity,
  AlertTriangle,
  Bell,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Home as HomeIcon,
  LayoutDashboard,
  Radio,
  ShieldAlert,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Upload,
} from 'lucide-react';
import {
  analyzeTimeSeries,
  DataPoint,
  DetectionMethod,
  SAMPLE_DATASETS,
} from '@/lib/anomaly-engine';
import { AnomalyChart } from '@/components/AnomalyChart';
import { LandingView } from '@/components/LandingView';
import { AnomalyCenterView } from '@/components/AnomalyCenterView';

type AppView = 'landing' | 'dashboard' | 'center';

export default function Home() {
  const [activeView, setActiveView] = useState<AppView>('landing');
  const [selectedSampleId, setSelectedSampleId] = useState<string>(
    SAMPLE_DATASETS[0].id
  );
  const [rawRows, setRawRows] = useState<Record<string, string | number>[]>(
    SAMPLE_DATASETS[0].data
  );
  const [columns, setColumns] = useState<string[]>([
    'date',
    ...SAMPLE_DATASETS[0].metricColumns,
  ]);
  const [dateCol, setDateCol] = useState<string>('date');
  const [metricCol, setMetricCol] = useState<string>('revenue');
  const [datasetLabel, setDatasetLabel] = useState<string>(
    SAMPLE_DATASETS[0].name
  );

  const [method, setMethod] = useState<DetectionMethod>('zscore');
  const [threshold, setThreshold] = useState<number>(2.0);

  const [webhookUrl, setWebhookUrl] = useState<string>('');
  const [recipientEmail, setRecipientEmail] = useState<string>(
    'ops-team@company.com'
  );
  const [alertStatus, setAlertStatus] = useState<{
    loading: boolean;
    message: string | null;
    previewText: string | null;
  }>({ loading: false, message: null, previewText: null });

  const handleSampleChange = (id: string) => {
    const sample = SAMPLE_DATASETS.find((s) => s.id === id);
    if (!sample) return;
    setSelectedSampleId(id);
    setRawRows(sample.data);
    setColumns([sample.dateColumn, ...sample.metricColumns]);
    setDateCol(sample.dateColumn);
    setMetricCol(sample.metricColumns[0]);
    setDatasetLabel(sample.name);
    setAlertStatus({ loading: false, message: null, previewText: null });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext === 'csv') {
      Papa.parse<Record<string, string | number>>(file, {
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true,
        complete: (results) => {
          loadParsedRows(results.data, file.name);
        },
      });
    } else if (ext === 'xlsx' || ext === 'xls') {
      const reader = new FileReader();
      reader.onload = (evt) => {
        const data = evt.target?.result;
        if (!data) return;
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json<Record<string, string | number>>(
          sheet
        );
        loadParsedRows(json, file.name);
      };
      reader.readAsArrayBuffer(file);
    }
  };

  const loadParsedRows = (
    rows: Record<string, string | number>[],
    fileName: string
  ) => {
    if (!rows || rows.length === 0) return;
    const cols = Object.keys(rows[0]);
    const guessedDate =
      cols.find((c) => /date|day|time|month|week/i.test(c)) || cols[0];
    const numericCols = cols.filter(
      (c) => c !== guessedDate && typeof rows[0][c] === 'number'
    );
    const guessedMetric = numericCols[0] || cols[1] || cols[0];

    setSelectedSampleId('custom');
    setRawRows(rows);
    setColumns(cols);
    setDateCol(guessedDate);
    setMetricCol(guessedMetric);
    setDatasetLabel(fileName);
    setAlertStatus({ loading: false, message: null, previewText: null });
  };

  const timeSeriesData: DataPoint[] = useMemo(() => {
    return rawRows.map((row) => ({
      date: String(row[dateCol] ?? ''),
      value: Number(row[metricCol]),
    }));
  }, [rawRows, dateCol, metricCol]);

  const summary = useMemo(() => {
    return analyzeTimeSeries(timeSeriesData, metricCol, method, threshold);
  }, [timeSeriesData, metricCol, method, threshold]);

  const anomalies = useMemo(
    () => summary.points.filter((p) => p.isAnomaly),
    [summary]
  );

  const handleSendAlert = async () => {
    setAlertStatus({ loading: true, message: null, previewText: null });
    try {
      const res = await fetch('/api/alert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          webhookUrl: webhookUrl.trim() || undefined,
          recipientEmail: recipientEmail.trim() || undefined,
          summary,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send alert');
      setAlertStatus({
        loading: false,
        message: data.deliveryNote,
        previewText: data.preview?.text ?? null,
      });
    } catch (err) {
      setAlertStatus({
        loading: false,
        message: err instanceof Error ? err.message : 'Alert failed',
        previewText: null,
      });
    }
  };

  const handleExportReport = () => {
    const md = [
      `# AI Anomaly Agent Report — ${summary.metricName}`,
      `**Dataset:** ${datasetLabel}`,
      `**Detection Method:** ${summary.method.toUpperCase()} (Threshold: ${summary.threshold})`,
      `**Health Score:** ${summary.healthScore}/100`,
      '',
      '## Executive Summary',
      summary.executiveSummary,
      '',
      '## Recommended Actions',
      ...summary.actionItems.map((a) => `- ${a}`),
      '',
      '## Flagged Anomalies',
      '| Date | Value | Baseline | Deviation | Severity | Direction |',
      '| --- | ---: | ---: | ---: | --- | --- |',
      ...anomalies.map(
        (a) =>
          `| ${a.date} | ${a.value} | ${a.baseline} | ${a.deviationPct}% | ${a.severity} | ${a.direction} |`
      ),
    ].join('\n');

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `anomaly-report-${summary.metricName}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (activeView === 'landing') {
    return (
      <LandingView
        onNavigate={(v) => setActiveView(v)}
      />
    );
  }

  return (
    <div className="flex min-h-screen bg-[#0b0e14] text-slate-100">
      {/* Left Sidebar (Nexora AI style) */}
      <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-slate-800/80 bg-[#0d1118] p-4 lg:flex">
        <div className="space-y-6">
          <div
            onClick={() => setActiveView('landing')}
            className="flex cursor-pointer items-center gap-2.5 px-2 transition hover:opacity-80"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600">
              <Activity className="h-4 w-4 text-white" />
            </div>
            <span className="text-base font-bold tracking-tight text-white">
              PulseGuard <span className="text-indigo-400">AI</span>
            </span>
          </div>

          <div className="space-y-1">
            <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Workspace
            </p>
            <button
              onClick={() => setActiveView('landing')}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-400 transition hover:bg-slate-800/60 hover:text-white"
            >
              <HomeIcon className="h-4 w-4" />
              Landing Page
            </button>
            <button
              onClick={() => setActiveView('dashboard')}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition ${
                activeView === 'dashboard'
                  ? 'bg-indigo-500/15 text-indigo-300 ring-1 ring-indigo-500/30'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-white'
              }`}
            >
              <LayoutDashboard className="h-4 w-4" />
              Analytics Dashboard
            </button>
            <button
              onClick={() => setActiveView('center')}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition ${
                activeView === 'center'
                  ? 'bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-500/30'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-white'
              }`}
            >
              <Radio className="h-4 w-4" />
              AI Anomaly Center
            </button>
          </div>

          <div className="space-y-2 border-t border-slate-800/80 pt-4">
            <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Data Source
            </p>
            {SAMPLE_DATASETS.map((s) => (
              <button
                key={s.id}
                onClick={() => handleSampleChange(s.id)}
                className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs transition ${
                  selectedSampleId === s.id
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                }`}
              >
                <FileSpreadsheet className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
                <span className="truncate">{s.name}</span>
              </button>
            ))}
            <label className="flex w-full cursor-pointer items-center gap-2 rounded-lg border border-dashed border-indigo-500/40 bg-indigo-500/10 px-3 py-2 text-xs font-medium text-indigo-300 transition hover:bg-indigo-500/20">
              <Upload className="h-3.5 w-3.5 shrink-0" />
              Upload CSV / Excel
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <button
          onClick={handleExportReport}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-indigo-500/50 hover:bg-slate-800"
        >
          <Download className="h-3.5 w-3.5 text-indigo-400" />
          Export Report (.md)
        </button>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 overflow-x-hidden">
        {/* Top Bar (Mobile + Desktop) */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 bg-[#0d1118]/90 px-6 py-3.5 backdrop-blur">
          <div className="flex items-center gap-2 lg:hidden">
            <button
              onClick={() => setActiveView('landing')}
              className="rounded-lg px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
            >
              Home
            </button>
            <button
              onClick={() => setActiveView('dashboard')}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                activeView === 'dashboard'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              Dashboard
            </button>
            <button
              onClick={() => setActiveView('center')}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                activeView === 'center'
                  ? 'bg-cyan-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              Anomaly Center
            </button>
          </div>

          <div className="hidden items-center gap-2 text-xs text-slate-400 lg:flex">
            <span className="rounded-md bg-slate-800 px-2 py-1 text-slate-200">
              {datasetLabel}
            </span>
            <span>•</span>
            <span>{rawRows.length} records loaded</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={dateCol}
              onChange={(e) => setDateCol(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
            >
              {columns.map((c) => (
                <option key={c} value={c}>
                  Date: {c}
                </option>
              ))}
            </select>
            <select
              value={metricCol}
              onChange={(e) => setMetricCol(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
            >
              {columns
                .filter((c) => c !== dateCol)
                .map((c) => (
                  <option key={c} value={c}>
                    Metric: {c}
                  </option>
                ))}
            </select>
          </div>
        </header>

        <main className="mx-auto max-w-7xl space-y-6 p-6">
          {activeView === 'center' ? (
            <AnomalyCenterView
              summary={summary}
              metricCol={metricCol}
              method={method}
              threshold={threshold}
              setMethod={setMethod}
              setThreshold={setThreshold}
              webhookUrl={webhookUrl}
              setWebhookUrl={setWebhookUrl}
              recipientEmail={recipientEmail}
              setRecipientEmail={setRecipientEmail}
              alertStatus={alertStatus}
              onSendAlert={handleSendAlert}
            />
          ) : (
            /* B. Main Analytics Dashboard (Nexora AI style) */
            <>
              {/* 5 KPI Sparkline Cards */}
              <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                {[
                  {
                    label: 'Health Score',
                    value: `${summary.healthScore}/100`,
                    sub: `${summary.totalPoints} records`,
                    icon: CheckCircle2,
                    color: 'text-emerald-400',
                  },
                  {
                    label: 'Anomalies Flagged',
                    value: `${summary.anomalyCount}`,
                    sub: `${summary.criticalCount} critical`,
                    icon: ShieldAlert,
                    color: 'text-rose-400',
                  },
                  {
                    label: 'Baseline Average',
                    value: summary.mean.toLocaleString(),
                    sub: `±${summary.stdDev.toLocaleString()} σ`,
                    icon: Activity,
                    color: 'text-indigo-400',
                  },
                  {
                    label: 'Peak Value',
                    value: summary.max.toLocaleString(),
                    sub: '30d high',
                    icon: TrendingUp,
                    color: 'text-amber-400',
                  },
                  {
                    label: 'Largest Deviation',
                    value: summary.largestDeviation
                      ? `${summary.largestDeviation.deviationPct >= 0 ? '+' : ''}${summary.largestDeviation.deviationPct}%`
                      : '0%',
                    sub: summary.largestDeviation?.date ?? 'Normal',
                    icon: TrendingDown,
                    color: 'text-cyan-400',
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="group rounded-2xl border border-slate-800/90 bg-[#111622] p-4 transition duration-200 hover:-translate-y-1 hover:border-indigo-500/40 hover:shadow-lg hover:shadow-indigo-500/10"
                  >
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>{kpi.label}</span>
                      <kpi.icon className={`h-4 w-4 ${kpi.color}`} />
                    </div>
                    <div className="mt-2 text-2xl font-bold text-white">
                      {kpi.value}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-400">
                      {kpi.sub}
                    </div>
                  </div>
                ))}
              </section>

              {/* Main Chart + AI Insight Panel */}
              <section className="grid gap-6 lg:grid-cols-12">
                <div className="rounded-2xl border border-slate-800/90 bg-[#111622] p-5 transition hover:border-slate-700 lg:col-span-8">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-semibold text-white">
                        {metricCol} Over Time
                      </h2>
                      <p className="text-xs text-slate-400">
                        Actual values vs. statistical confidence band
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={method}
                        onChange={(e) =>
                          setMethod(e.target.value as DetectionMethod)
                        }
                        className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-200"
                      >
                        <option value="zscore">Z-Score</option>
                        <option value="iqr">IQR</option>
                        <option value="moving_avg">Moving Avg</option>
                      </select>
                      <button
                        onClick={() => setActiveView('center')}
                        className="rounded-lg bg-indigo-600/20 px-2.5 py-1 text-xs font-medium text-indigo-300 transition hover:bg-indigo-600/30"
                      >
                        Open Center →
                      </button>
                    </div>
                  </div>
                  <AnomalyChart points={summary.points} metricName={metricCol} />
                </div>

                {/* AI Insight Panel */}
                <div className="flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-[#111622] p-5 transition hover:border-indigo-500/40 lg:col-span-4">
                  <div>
                    <div className="mb-3 flex items-center justify-between">
                      <span className="flex items-center gap-2 text-sm font-semibold text-white">
                        <Sparkles className="h-4 w-4 text-amber-400" />
                        AI Insight
                      </span>
                      <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
                        {summary.anomalyCount > 0 ? 'High Impact' : 'Stable'}
                      </span>
                    </div>
                    <p className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 text-xs leading-relaxed text-slate-200">
                      {summary.executiveSummary}
                    </p>

                    <h3 className="mt-4 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Recommended Actions
                    </h3>
                    <ul className="space-y-2">
                      {summary.actionItems.map((item, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2 text-xs text-slate-300"
                        >
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    onClick={handleSendAlert}
                    disabled={alertStatus.loading}
                    className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-4 py-2.5 text-xs font-semibold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-indigo-500/30 disabled:opacity-50"
                  >
                    <Bell className="h-3.5 w-3.5" />
                    {alertStatus.loading
                      ? 'Sending Alert...'
                      : 'Send Stakeholder Alert'}
                  </button>
                  {alertStatus.message && (
                    <p className="mt-2 text-center text-[11px] text-emerald-400">
                      {alertStatus.message}
                    </p>
                  )}
                </div>
              </section>

              {/* Recent Anomalies Table */}
              <section className="rounded-2xl border border-slate-800/90 bg-[#111622] p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                    <AlertTriangle className="h-4 w-4 text-rose-400" />
                    Recent Anomalies ({anomalies.length})
                  </h2>
                </div>
                {anomalies.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-400">
                    No anomalies detected at {threshold.toFixed(1)}σ.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-800 text-slate-400">
                        <tr>
                          <th className="py-2 pr-4">Date</th>
                          <th className="py-2 pr-4">Actual</th>
                          <th className="py-2 pr-4">Baseline</th>
                          <th className="py-2 pr-4">Deviation</th>
                          <th className="py-2 pr-4">Severity</th>
                          <th className="py-2">AI Explanation</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {anomalies.map((a, idx) => (
                          <tr
                            key={a.date + idx}
                            className="transition hover:bg-slate-800/40"
                          >
                            <td className="py-2.5 pr-4 font-medium text-white">
                              {a.date}
                            </td>
                            <td className="py-2.5 pr-4 text-slate-200">
                              {a.value.toLocaleString()}
                            </td>
                            <td className="py-2.5 pr-4 text-slate-400">
                              {a.baseline.toLocaleString()}
                            </td>
                            <td
                              className={`py-2.5 pr-4 font-semibold ${
                                a.direction === 'spike'
                                  ? 'text-amber-400'
                                  : 'text-rose-400'
                              }`}
                            >
                              {a.deviationPct >= 0 ? '+' : ''}
                              {a.deviationPct}%
                            </td>
                            <td className="py-2.5 pr-4">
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
                            <td className="py-2.5 text-slate-300">
                              {a.explanation}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
