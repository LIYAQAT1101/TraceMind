import { useState } from 'react';
import { ArrowRight, CheckCircle2, Trash2, Wrench } from 'lucide-react';
import type { DiagnosticSession } from '../types';
import { getActiveBranch } from '../utils/metrics';
import { classifyConfidence } from '../utils/calibration';

type StatusFilter = 'all' | 'needs_repair' | 'repaired' | 'mastered';

interface HistoryViewProps {
  sessions: DiagnosticSession[];
  onOpenSession: (sessionId: string) => void;
  onDeleteSession: (sessionId: string) => void;
  onClearAll: () => void;
  onStartNew: () => void;
}

export function HistoryView({
  sessions,
  onOpenSession,
  onDeleteSession,
  onClearAll,
  onStartNew,
}: HistoryViewProps) {
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [confirmReset, setConfirmReset] = useState(false);

  const filtered = sessions.filter((s) => {
    if (filter === 'all') return true;
    if (filter === 'mastered') return s.solvedIndependently;
    if (filter === 'repaired') return s.repaired && !s.solvedIndependently;
    return !s.repaired;
  });

  const filterTabs: { id: StatusFilter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'needs_repair', label: 'Needs Repair' },
    { id: 'repaired', label: 'Unlocked' },
    { id: 'mastered', label: 'Mastered' },
  ];

  return (
    <div className="mx-auto max-w-[1040px] space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-950">
            Session History
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Resume any saved knowledge graph or review past misconceptions stored locally.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="tablist"
            aria-label="Filter saved sessions"
            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1"
          >
            {filterTabs.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.id)}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-white text-slate-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {sessions.length > 0 && !confirmReset && (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[34px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Demo Data
            </button>
          )}
          {confirmReset && (
            <div className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1">
              <span className="text-xs font-medium text-red-900">Reset all?</span>
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  setConfirmReset(false);
                }}
                className="rounded bg-red-600 px-2 py-1 text-xs font-semibold text-white hover:bg-red-700"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
          <p className="font-display text-lg font-semibold text-slate-900">
            {sessions.length === 0
              ? 'Your diagnostic log is empty'
              : 'No sessions match this filter'}
          </p>
          <p className="mt-1 text-sm text-slate-600">
            {sessions.length === 0
              ? 'Run a diagnosis to save your prerequisite graphs right here.'
              : 'Try switching back to All to inspect every recorded session.'}
          </p>
          {sessions.length === 0 && (
            <button
              type="button"
              onClick={onStartNew}
              className="mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-indigo-800 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-900"
            >
              Start Diagnosing
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((session) => {
            const branch = getActiveBranch(session);
            return (
              <article
                key={session.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
                    <span className="font-medium text-slate-700">{session.subject}</span>
                    <span aria-hidden="true">·</span>
                    <span>{branch.errorType}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {branch.confidenceScore}% confidence
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {new Date(session.createdAt).toLocaleString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <h2 className="font-display mt-1.5 text-lg font-semibold text-slate-950">
                    {branch.rootCauseTitle}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-sm text-slate-600">{session.problem}</p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-3">
                  {session.repaired && (() => {
                    const cal = classifyConfidence(session.userConfidence);
                    return (
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          cal.isBlindspot
                            ? 'border-amber-300 bg-amber-50 text-amber-900'
                            : 'border-indigo-200 bg-indigo-50 text-indigo-800'
                        }`}
                      >
                        {cal.label}
                      </span>
                    );
                  })()}

                  {session.solvedIndependently ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {session.transferSolved
                        ? 'Mastered · Transfer Verified'
                        : 'Reasoning-Verified Mastery'}
                    </span>
                  ) : session.repaired ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Unlocked · Review 24h
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
                      <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                      Needs Repair
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenSession(session.id)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-900 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-900"
                  >
                    Open
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteSession(session.id)}
                    aria-label={`Delete session "${branch.rootCauseTitle}"`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-slate-400 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
