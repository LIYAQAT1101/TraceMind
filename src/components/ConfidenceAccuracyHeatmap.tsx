import { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, Compass, HelpCircle } from 'lucide-react';
import type { DiagnosticSession } from '../types';
import { computeConfidenceAccuracyMatrix } from '../utils/heatmap';

interface ConfidenceAccuracyHeatmapProps {
  sessions: DiagnosticSession[];
}

export function ConfidenceAccuracyHeatmap({ sessions }: ConfidenceAccuracyHeatmapProps) {
  const matrix = useMemo(() => computeConfidenceAccuracyMatrix(sessions), [sessions]);

  const pct = (count: number) =>
    matrix.total === 0 ? 0 : Math.round((count / matrix.total) * 100);

  const quadrants = [
    {
      id: 'critical-blindspots',
      title: 'Critical Blindspots',
      rule: 'High Confidence >= 70% + Wrong',
      count: matrix.criticalBlindspots.length,
      icon: AlertTriangle,
      cardClass: 'border-amber-300 bg-amber-50/75 text-amber-950',
      badgeClass: 'text-amber-900',
      barClass: 'bg-amber-500',
    },
    {
      id: 'verified-mastery',
      title: 'Verified Mastery',
      rule: 'High Confidence >= 70% + Correct Transfer',
      count: matrix.verifiedMastery.length,
      icon: CheckCircle2,
      cardClass: 'border-emerald-300 bg-emerald-50/75 text-emerald-950',
      badgeClass: 'text-emerald-800',
      barClass: 'bg-emerald-600',
    },
    {
      id: 'concept-gaps',
      title: 'Concept Gaps',
      rule: 'Low Confidence < 70% + Wrong',
      count: matrix.conceptGaps.length,
      icon: Compass,
      cardClass: 'border-indigo-200 bg-indigo-50/65 text-indigo-950',
      badgeClass: 'text-indigo-800',
      barClass: 'bg-indigo-600',
    },
    {
      id: 'lucky-guesses',
      title: 'Lucky Guesses',
      rule: 'Low Confidence < 70% + Correct Transfer',
      count: matrix.luckyGuesses.length,
      icon: HelpCircle,
      cardClass: 'border-sky-200 bg-sky-50/75 text-sky-950',
      badgeClass: 'text-sky-800',
      barClass: 'bg-sky-500',
    },
  ];

  return (
    <section
      id="confidence-accuracy-heatmap"
      aria-labelledby="heatmap-heading"
      className="scroll-mt-24 rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="heatmap-heading"
            className="font-display text-lg font-semibold text-slate-950"
          >
            Confidence vs. Accuracy Heatmap
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            Plots every diagnosed session by starting confidence and transfer check verification.
          </p>
        </div>
        <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-800">
          Seeded from your local session
        </span>
      </div>

      {/* Column headers (X-axis) */}
      <div className="mt-4 grid gap-2 md:grid-cols-[84px_minmax(0,1fr)_minmax(0,1fr)] md:items-center">
        <div className="hidden md:block" aria-hidden="true" />
        <p className="text-center text-[11px] font-semibold uppercase tracking-wide text-slate-500">
          Wrong / Transfer Pending
        </p>
        <p className="hidden text-center text-[11px] font-semibold uppercase tracking-wide text-slate-500 md:block">
          Correct Transfer
        </p>
      </div>

      <div className="mt-1.5 grid gap-3 md:grid-cols-[84px_minmax(0,1fr)]">
        {/* Y-axis row labels on desktop */}
        <div className="hidden flex-col justify-around py-4 text-right text-[11px] font-semibold text-slate-500 md:flex">
          <span>
            High Conf.
            <br />
            <span className="font-mono text-[10px] font-medium text-slate-400">&gt;= 70%</span>
          </span>
          <span>
            Low Conf.
            <br />
            <span className="font-mono text-[10px] font-medium text-slate-400">&lt; 70%</span>
          </span>
        </div>

        {/* 2x2 Quadrant Matrix */}
        <div className="grid gap-3 sm:grid-cols-2">
          {quadrants.map((q) => {
            const Icon = q.icon;
            const share = pct(q.count);
            return (
              <div
                key={q.id}
                data-testid={`heatmap-${q.id}`}
                className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${q.cardClass}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="inline-flex items-center gap-1.5 text-sm font-semibold">
                      <Icon className={`h-4 w-4 shrink-0 ${q.badgeClass}`} aria-hidden="true" />
                      <span>{q.title}</span>
                    </p>
                    <p className="mt-0.5 text-[11px] opacity-80">{q.rule}</p>
                  </div>
                  <span
                    className={`font-mono text-2xl font-bold leading-none tabular-nums ${q.badgeClass}`}
                  >
                    {q.count}
                  </span>
                </div>

                <div className="mt-3">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/80">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${q.barClass}`}
                      style={{ width: `${share}%` }}
                    />
                  </div>
                  <p className="mt-1 font-mono text-[10px] opacity-75 tabular-nums">
                    {share}% of {matrix.total} {matrix.total === 1 ? 'session' : 'sessions'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
