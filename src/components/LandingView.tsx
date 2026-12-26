'use client';

import React from 'react';
import {
  Activity,
  ArrowRight,
  Bell,
  FileSpreadsheet,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react';

interface LandingViewProps {
  onNavigate: (view: 'dashboard' | 'center') => void;
}

export function LandingView({ onNavigate }: LandingViewProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0b061d] via-[#170c38] to-[#080514] text-white selection:bg-indigo-500/30">
      {/* Ambient glowing orbs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-32 h-96 w-96 rounded-full bg-purple-600/20 blur-[120px]" />
        <div className="absolute top-1/3 right-0 h-96 w-96 rounded-full bg-indigo-600/20 blur-[130px]" />
      </div>

      {/* Top Navigation */}
      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg shadow-indigo-500/30">
            <Activity className="h-5 w-5 text-white" />
          </div>
          <span className="text-lg font-bold tracking-tight">
            PulseGuard <span className="text-indigo-400">AI</span>
          </span>
        </div>

        <nav className="hidden items-center gap-8 text-sm text-slate-300 md:flex">
          <button
            onClick={() => onNavigate('dashboard')}
            className="transition hover:text-white"
          >
            Analytics Dashboard
          </button>
          <button
            onClick={() => onNavigate('center')}
            className="transition hover:text-white"
          >
            Anomaly Center
          </button>
          <a href="#features" className="transition hover:text-white">
            Capabilities
          </a>
        </nav>

        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigate('dashboard')}
            className="rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-white backdrop-blur transition hover:border-indigo-400/50 hover:bg-white/10"
          >
            Open Dashboard
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 mx-auto max-w-7xl px-6 pt-10 pb-16">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          {/* Left Copy */}
          <div className="space-y-6 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-purple-400/30 bg-purple-500/10 px-3.5 py-1.5 text-xs font-medium text-purple-200">
              <Sparkles className="h-3.5 w-3.5 text-purple-300" />
              AI-POWERED DATA ANOMALY WATCHER
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl leading-[1.08]">
              Detect. <br />
              Summarize. <br />
              <span className="bg-gradient-to-r from-indigo-400 via-purple-300 to-pink-300 bg-clip-text text-transparent">
                Alert.
              </span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-300">
              Stop manually scanning spreadsheets. PulseGuard AI ingests your
              business metrics, detects statistical spikes & drops in real time,
              explains root causes in plain English, and alerts stakeholders
              before revenue is impacted.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={() => onNavigate('dashboard')}
                className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/30 transition duration-200 hover:-translate-y-0.5 hover:shadow-indigo-500/50"
              >
                Launch Analytics Dashboard
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>

              <button
                onClick={() => onNavigate('center')}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-6 py-3 text-sm font-semibold text-slate-200 backdrop-blur transition duration-200 hover:-translate-y-0.5 hover:border-purple-400/50 hover:bg-white/10"
              >
                AI Anomaly Center
              </button>
            </div>

            <p className="text-xs text-slate-400">
              Built for Data Analysts • Supports CSV, Excel (.xlsx), Z-Score,
              IQR &amp; Moving Average
            </p>
          </div>

          {/* Right Mini Dashboard Preview */}
          <div className="lg:col-span-6">
            <div className="group relative rounded-2xl border border-white/10 bg-[#120b2e]/90 p-5 shadow-2xl shadow-purple-950/60 backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-indigo-400/40">
              <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-2 text-xs font-medium text-slate-300">
                    Live Anomaly Watcher
                  </span>
                </div>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                  98.6% Uptime
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-white/10 bg-white/5 p-3 transition hover:bg-white/10">
                  <p className="text-[11px] text-slate-400">Metrics Watched</p>
                  <p className="mt-1 text-xl font-bold text-white">128</p>
                  <p className="text-[11px] text-emerald-400">+18% this wk</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-3 transition hover:bg-white/10">
                  <p className="text-[11px] text-slate-400">Anomalies Caught</p>
                  <p className="mt-1 text-xl font-bold text-rose-400">14</p>
                  <p className="text-[11px] text-slate-400">Auto-flagged</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-3 transition hover:bg-white/10">
                  <p className="text-[11px] text-slate-400">Time Saved</p>
                  <p className="mt-1 text-xl font-bold text-indigo-300">
                    82 hrs
                  </p>
                  <p className="text-[11px] text-emerald-400">Zero manual QA</p>
                </div>
              </div>

              {/* Stylized mini SVG wave */}
              <div className="mt-4 rounded-xl border border-white/10 bg-[#0b061d]/80 p-4">
                <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
                  <span>Revenue Stream (30d)</span>
                  <span className="text-rose-400">2 Critical Alerts</span>
                </div>
                <svg viewBox="0 0 400 90" className="w-full h-20">
                  <defs>
                    <linearGradient id="heroGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#a855f7" stopOpacity="0.45" />
                      <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M0,65 Q40,60 70,55 T140,45 T180,15 T220,58 T270,75 T330,40 T400,30 L400,90 L0,90 Z"
                    fill="url(#heroGrad)"
                  />
                  <path
                    d="M0,65 Q40,60 70,55 T140,45 T180,15 T220,58 T270,75 T330,40 T400,30"
                    fill="none"
                    stroke="#c084fc"
                    strokeWidth="2.5"
                  />
                  <circle cx="180" cy="15" r="5" fill="#f43f5e" />
                  <circle cx="270" cy="75" r="5" fill="#fbbf24" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom 4 Feature Cards */}
        <section id="features" className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: FileSpreadsheet,
              title: 'Zero-Code Ingestion',
              desc: 'Upload any CSV or Excel sheet with automatic date & metric detection.',
            },
            {
              icon: Zap,
              title: '3 Statistical Engines',
              desc: 'Switch between Z-Score, IQR, and Rolling Moving Average in one click.',
            },
            {
              icon: Bell,
              title: 'Automated Alerts',
              desc: 'Trigger Slack, Discord, or Email digests before managers notice.',
            },
            {
              icon: ShieldCheck,
              title: 'Executive Reports',
              desc: 'Plain-English AI summaries and exportable Markdown stakeholder briefs.',
            },
          ].map((feat) => (
            <div
              key={feat.title}
              onClick={() => onNavigate('dashboard')}
              className="group cursor-pointer rounded-2xl border border-white/10 bg-white/[0.03] p-5 backdrop-blur transition duration-200 hover:-translate-y-1 hover:border-indigo-400/50 hover:bg-white/[0.07] hover:shadow-lg hover:shadow-indigo-500/10"
            >
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300 transition group-hover:scale-110 group-hover:bg-indigo-500/25">
                <feat.icon className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-semibold text-white">{feat.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                {feat.desc}
              </p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
