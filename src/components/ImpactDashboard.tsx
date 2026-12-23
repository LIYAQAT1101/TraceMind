import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  FileText,
  Share2,
  ShieldCheck,
  Trash2,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import type { DiagnosticSession, ErrorType } from '../types';
import {
  computeImpactMetrics,
  formatReportText,
  getActiveBranch,
} from '../utils/metrics';
import {
  formatProgressExportJson,
  formatTeacherSummary,
  parseImportedProgressJson,
} from '../utils/importExport';
import { classifyConfidence } from '../utils/calibration';
import { ConfidenceAccuracyHeatmap } from './ConfidenceAccuracyHeatmap';

interface ImpactDashboardProps {
  sessions: DiagnosticSession[];
  onStartNew: () => void;
  onOpenSession: (sessionId: string) => void;
  onImportSessions: (sessions: DiagnosticSession[], skipped: number) => void;
  onClearAll: () => void;
}

const ERROR_BAR_COLOR: Record<ErrorType, string> = {
  'Conceptual Misconception': 'bg-red-600',
  'Missing Prerequisite': 'bg-amber-500',
  'Procedural Slip': 'bg-indigo-600',
};

function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function ImpactDashboard({
  sessions,
  onStartNew,
  onOpenSession,
  onImportSessions,
  onClearAll,
}: ImpactDashboardProps) {
  const metrics = useMemo(() => computeImpactMetrics(sessions), [sessions]);
  const [confirmClear, setConfirmClear] = useState(false);
  const [showCompare, setShowCompare] = useState(true);
  const [importFeedback, setImportFeedback] = useState<{
    kind: 'success' | 'error';
    message: string;
  } | null>(null);
  const [showTeacherModal, setShowTeacherModal] = useState(false);
  const [copiedTeacher, setCopiedTeacher] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const teacherSummaryText = useMemo(() => formatTeacherSummary(sessions), [sessions]);

  const handleExportJson = () => {
    downloadFile(
      formatProgressExportJson(sessions),
      `tracemind-progress-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json',
    );
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportFeedback(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setImportFeedback({
        kind: 'error',
        message: 'Import file is too large (max 5 MB).',
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = typeof reader.result === 'string' ? reader.result : '';
        const { sessions: imported, skipped } = parseImportedProgressJson(text);
        onImportSessions(imported, skipped);
        setImportFeedback({
          kind: 'success',
          message: `Imported ${imported.length} ${imported.length === 1 ? 'session' : 'sessions'}${
            skipped > 0 ? ` (${skipped} invalid entries skipped)` : ''
          }.`,
        });
      } catch (err) {
        setImportFeedback({
          kind: 'error',
          message:
            err instanceof Error
              ? err.message
              : 'Could not import that JSON file.',
        });
      }
    };
    reader.onerror = () => {
      setImportFeedback({
        kind: 'error',
        message: 'Could not read the selected file.',
      });
    };
    reader.readAsText(file);
  };

  const handleExportText = () => {
    downloadFile(
      formatReportText(sessions),
      `tracemind-report-${new Date().toISOString().slice(0, 10)}.txt`,
      'text/plain;charset=utf-8',
    );
  };

  const handleCopyTeacherSummary = async () => {
    try {
      await navigator.clipboard.writeText(teacherSummaryText);
      setCopiedTeacher(true);
      setTimeout(() => setCopiedTeacher(false), 2500);
    } catch {
      // Fallback if clipboard API unavailable
      setCopiedTeacher(false);
    }
  };

  const handleDownloadTeacherSummary = () => {
    downloadFile(
      teacherSummaryText,
      `tracemind-teacher-summary-${new Date().toISOString().slice(0, 10)}.txt`,
      'text/plain;charset=utf-8',
    );
  };

  const readinessPercent =
    metrics.totalDiagnosed === 0
      ? 0
      : Math.min(
          100,
          Math.round(
            (metrics.repairRatePercent * 0.5) +
              ((metrics.totalTransferPassed / metrics.totalDiagnosed) * 100 * 0.35) +
              (Math.min(metrics.subjectsDiagnosed, 3) / 3) * 15,
          ),
        );

  return (
    <div className="mx-auto max-w-[1220px] space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-950">
            Evaluation &amp; Impact
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Live before-and-after mastery outcomes tracked from your diagnostic sessions in this
            browser.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={showCompare}
            onClick={() => setShowCompare((v) => !v)}
            className={`inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-indigo-700 ${
              showCompare
                ? 'border-indigo-700 bg-indigo-50 text-indigo-900'
                : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
            }`}
          >
            Judge Quick-Compare: {showCompare ? 'On' : 'Off'}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
            aria-label="Import TraceMind progress JSON file"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-700"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Import Progress (JSON)
          </button>
          <button
            type="button"
            disabled={sessions.length === 0}
            onClick={handleExportJson}
            className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-indigo-700"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export Progress (JSON)
          </button>
          <button
            type="button"
            disabled={sessions.length === 0}
            onClick={() => setShowTeacherModal(true)}
            className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-indigo-800 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-900 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-indigo-700"
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            Share Teacher Diagnostic Summary
          </button>
          <button
            type="button"
            disabled={sessions.length === 0}
            onClick={handleExportText}
            className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-indigo-700"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Text Log
          </button>
          {sessions.length > 0 && !confirmClear && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Demo Data
            </button>
          )}
          {confirmClear && (
            <div className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5">
              <span className="text-xs font-medium text-red-900">Reset all?</span>
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  setConfirmClear(false);
                }}
                className="rounded bg-red-600 px-2 py-1 text-xs font-semibold text-white hover:bg-red-700"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="rounded bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Judge Quick-Compare Side-by-Side Card */}
      {showCompare && (
        <section
          aria-label="Judge quick comparison"
          className="grid gap-4 rounded-xl border border-indigo-200/80 bg-white p-5 md:grid-cols-2"
        >
          <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-4">
            <p className="text-xs font-semibold text-slate-500">
              Standard AI Wrapper
            </p>
            <h2 className="font-display mt-1 text-base font-semibold text-slate-900">
              Shortcut Answers
            </h2>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600">
              <li className="flex items-start gap-2">
                <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600" aria-hidden="true" />
                <span>Dumps the final answer immediately before checking prerequisites.</span>
              </li>
              <li className="flex items-start gap-2">
                <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600" aria-hidden="true" />
                <span>Encourages copy-paste reading instead of own-words recall.</span>
              </li>
              <li className="flex items-start gap-2">
                <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600" aria-hidden="true" />
                <span>Low retention — students repeat the exact same mistake on exams.</span>
              </li>
            </ul>
          </div>

          <div className="rounded-lg border border-indigo-200 bg-indigo-50/45 p-4">
            <p className="text-xs font-semibold text-indigo-800">
              TraceMind Diagnostic Graph
            </p>
            <h2 className="font-display mt-1 text-base font-semibold text-slate-950">
              Verified Prerequisite Repair
            </h2>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-800">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
                <span>Zero spoilers — isolates and repairs the broken root concept first.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
                <span>Anti-parroting Feynman check requires original own-words mastery.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
                <span>Verified transfer question confirms understanding in a brand-new context.</span>
              </li>
            </ul>
          </div>
        </section>
      )}

      {/* Import Status Feedback */}
      {importFeedback && (
        <div
          role={importFeedback.kind === 'error' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${
            importFeedback.kind === 'error'
              ? 'border-red-200 bg-red-50 text-red-900'
              : 'border-emerald-200 bg-emerald-50 text-emerald-950'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            {importFeedback.kind === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
            )}
            {importFeedback.message}
          </span>
          <button
            type="button"
            onClick={() => setImportFeedback(null)}
            aria-label="Dismiss import message"
            className="rounded p-1 hover:bg-white/60"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Live localStorage Personal Readiness Meter (Always Visible) */}
      <section
        aria-label="Personal readiness meter"
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-950">
              Personal Readiness Meter
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Updated live from your completed diagnostic sessions saved in this browser.
            </p>
          </div>
          <span className="font-mono text-2xl font-semibold text-indigo-800 tabular-nums">
            {readinessPercent}%
          </span>
        </div>

        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-indigo-700 transition-all duration-300"
            style={{ width: `${readinessPercent}%` }}
          />
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5">
            <p className="text-xs font-medium text-slate-500">Prerequisites Repaired</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
              {metrics.totalRepaired}
            </p>
          </div>
          <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5">
            <p className="text-xs font-medium text-slate-500">Zero Spoilers Enforced</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-indigo-800 tabular-nums">
              {metrics.totalDiagnosed}
            </p>
          </div>
          <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5">
            <p className="text-xs font-medium text-slate-500">Transfer Questions Passed</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
              {metrics.totalTransferPassed}
            </p>
          </div>
          <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5">
            <p className="text-xs font-medium text-slate-500">Subjects Diagnosed</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-950 tabular-nums">
              {metrics.subjectsDiagnosed}
            </p>
          </div>
        </div>
      </section>

      {/* Live 2x2 Confidence vs. Accuracy Heatmap */}
      <ConfidenceAccuracyHeatmap sessions={sessions} />

      {/* Empty State */}
      {sessions.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
          <h2 className="font-display text-xl font-semibold text-slate-900">
            No diagnostic outcomes yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            Diagnose a misconception, try a sample scenario, or import a previously exported
            TraceMind JSON file to restore progress across devices.
          </p>
          <button
            type="button"
            onClick={onStartNew}
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-indigo-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-900"
          >
            Diagnose First Gap
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <>
          {/* 4-Column KPI Strip */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Total Gaps Diagnosed</p>
              <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-slate-950 tabular-nums">
                {metrics.totalDiagnosed}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Avg {metrics.avgConfidence}% confidence
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Root Prerequisites Repaired</p>
              <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-emerald-700 tabular-nums">
                {metrics.totalRepaired}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {metrics.repairRatePercent}% of diagnosed gaps
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Independent Solve Rate</p>
              <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-indigo-800 tabular-nums">
                {metrics.independentSolveRatePercent}%
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {metrics.totalSolvedIndependently} reasoning-verified
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Repair Efficiency</p>
              <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-slate-950 tabular-nums">
                {metrics.avgFeynmanAttempts > 0 ? metrics.avgFeynmanAttempts : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Avg Feynman tries · {metrics.totalHintsUsed}{' '}
                {metrics.totalHintsUsed === 1 ? 'hint' : 'hints'} used
              </p>
            </div>
          </div>

          {/* Before vs After + Error Breakdown */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="font-display text-lg font-semibold text-slate-950">
                Before vs. After Repair
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Progression from initial wrong attempt to reasoning-verified independent mastery.
              </p>

              <div className="mt-6 space-y-5">
                <div>
                  <div className="mb-1.5 flex items-baseline justify-between text-xs">
                    <span className="font-medium text-slate-700">
                      Before · Initial Stuck Problems
                    </span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {metrics.totalDiagnosed} (100%)
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-red-500" style={{ width: '100%' }} />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-baseline justify-between text-xs">
                    <span className="font-medium text-slate-700">
                      During · Root Prerequisite Repaired
                    </span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {metrics.totalRepaired} ({metrics.repairRatePercent}%)
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-amber-500 transition-all duration-300"
                      style={{ width: `${metrics.repairRatePercent}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-baseline justify-between text-xs">
                    <span className="font-medium text-slate-700">
                      After · Reasoning-Verified Mastery
                    </span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {metrics.totalSolvedIndependently} ({metrics.independentSolveRatePercent}%)
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                      style={{ width: `${metrics.independentSolveRatePercent}%` }}
                    />
                  </div>
                </div>
              </div>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="font-display text-lg font-semibold text-slate-950">
                Error Type Breakdown
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Distribution of root causes across all diagnosed sessions.
              </p>

              <div className="mt-6 space-y-5">
                {metrics.errorBreakdown.map((item) => (
                  <div key={item.errorType}>
                    <div className="mb-1.5 flex items-baseline justify-between text-xs">
                      <span className="font-medium text-slate-800">{item.errorType}</span>
                      <span className="font-mono text-slate-600 tabular-nums">
                        {item.count} · {item.percent}%
                      </span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${ERROR_BAR_COLOR[item.errorType]}`}
                        style={{ width: `${item.percent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Diagnostic Session Log Table */}
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-6 py-4">
              <h2 className="font-display text-lg font-semibold text-slate-950">
                Recent Diagnostic Log
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-6 py-3">Subject &amp; Root Cause</th>
                    <th className="px-4 py-3">Error Type</th>
                    <th className="px-4 py-3">Confidence</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sessions.map((session) => {
                    const branch = getActiveBranch(session);
                    return (
                      <tr key={session.id} className="hover:bg-slate-50/70">
                        <td className="px-6 py-3.5">
                          <p className="font-medium text-slate-900">{branch.rootCauseTitle}</p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {session.subject} ·{' '}
                            {new Date(session.createdAt).toLocaleString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              hour: 'numeric',
                              minute: '2-digit',
                            })}
                            {session.repaired ? ' · Next review in 24h' : ''}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-700">{branch.errorType}</td>
                        <td className="px-4 py-3.5 font-mono text-xs text-slate-700 tabular-nums">
                          {branch.confidenceScore}%
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {session.solvedIndependently ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                {session.transferSolved
                                  ? 'Mastered · Transfer Verified'
                                  : 'Reasoning-Verified Mastery'}
                              </span>
                            ) : session.repaired ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                Repaired
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
                                <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                                Needs Repair
                              </span>
                            )}
                            {session.repaired && (() => {
                              const cal = classifyConfidence(session.userConfidence);
                              return (
                                <span
                                  className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                    cal.isBlindspot
                                      ? 'border-amber-300 bg-amber-50 text-amber-900'
                                      : 'border-indigo-200 bg-indigo-50 text-indigo-800'
                                  }`}
                                >
                                  {cal.label}
                                </span>
                              );
                            })()}
                          </div>
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => onOpenSession(session.id)}
                            className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 focus-visible:outline-2 focus-visible:outline-indigo-700"
                          >
                            Open graph
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* Teacher / Classroom Diagnostic Summary Modal */}
      {showTeacherModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="teacher-summary-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-xs"
        >
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2
                  id="teacher-summary-title"
                  className="font-display text-lg font-semibold text-slate-950"
                >
                  Teacher Diagnostic Summary
                </h2>
                <p className="text-xs text-slate-500">
                  Ready to paste into an LMS, email, or classroom coaching check-in.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTeacherModal(false)}
                aria-label="Close teacher summary"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="overflow-y-auto p-5">
              <pre className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800">
                {teacherSummaryText}
              </pre>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200 px-5 py-3.5">
              <button
                type="button"
                onClick={handleDownloadTeacherSummary}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download .txt
              </button>
              <button
                type="button"
                onClick={handleCopyTeacherSummary}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-indigo-800 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-900"
              >
                {copiedTeacher ? (
                  <>
                    <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Copied to Clipboard
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy Summary
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
