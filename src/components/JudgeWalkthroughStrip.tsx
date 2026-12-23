import { ArrowRight, CheckCircle2, Sparkles, X } from 'lucide-react';

export interface WalkthroughStepDef {
  step: 1 | 2 | 3 | 4;
  shortLabel: string;
  description: string;
}

export const WALKTHROUGH_STEPS: WalkthroughStepDef[] = [
  {
    step: 1,
    shortLabel: 'Broken Prerequisite',
    description: 'Inspect the Broken Prerequisite (Velocity != Acceleration)',
  },
  {
    step: 2,
    shortLabel: 'Time (t) Slider',
    description: 'Drag the Time (t) slider to watch velocity cross zero',
  },
  {
    step: 3,
    shortLabel: 'Feynman Check',
    description: 'Pass the Anti-Parroting Feynman Check',
  },
  {
    step: 4,
    shortLabel: 'Trace & Heatmap',
    description: 'Open Diagnostic Trace & Impact Heatmap',
  },
];

interface JudgeWalkthroughStripProps {
  activeStep: 1 | 2 | 3 | 4;
  repaired: boolean;
  onSelectStep: (step: 1 | 2 | 3 | 4) => void;
  onOpenHeatmap: () => void;
  onDismiss: () => void;
}

export function JudgeWalkthroughStrip({
  activeStep,
  repaired,
  onSelectStep,
  onOpenHeatmap,
  onDismiss,
}: JudgeWalkthroughStripProps) {
  return (
    <div
      role="region"
      aria-label="60-second judge walkthrough guide"
      className="no-print fixed inset-x-3 bottom-3 z-40 mx-auto max-w-[1160px] rounded-xl border border-indigo-300 bg-white/95 p-3 shadow-lg backdrop-blur-sm sm:inset-x-6 sm:bottom-4 sm:p-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-indigo-950">
          <Sparkles className="h-3.5 w-3.5 text-indigo-700" aria-hidden="true" />
          <span>60s Judge Walkthrough · Flagship Blindspot (90% Confidence)</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenHeatmap}
            className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-800 transition-colors hover:bg-indigo-100 focus-visible:outline-2 focus-visible:outline-indigo-700"
          >
            Open Impact Heatmap
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss judge walkthrough"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-indigo-700"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-4">
        {WALKTHROUGH_STEPS.map((item) => {
          const isCurrent = activeStep === item.step;
          const isDone = item.step === 3 && repaired;
          return (
            <button
              key={item.step}
              type="button"
              onClick={() => onSelectStep(item.step)}
              aria-current={isCurrent ? 'step' : undefined}
              className={`flex items-start gap-2 rounded-lg border px-2.5 py-2 text-left text-[11px] leading-snug transition-colors focus-visible:outline-2 focus-visible:outline-indigo-700 ${
                isDone
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                  : isCurrent
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-950 ring-1 ring-indigo-500/30'
                    : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/40'
              }`}
            >
              <span
                className={`mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-bold ${
                  isDone
                    ? 'bg-emerald-600 text-white'
                    : isCurrent
                      ? 'bg-indigo-800 text-white'
                      : 'bg-slate-200 text-slate-700'
                }`}
              >
                {isDone ? <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> : item.step}
              </span>
              <span className="min-w-0 font-medium">{item.description}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
