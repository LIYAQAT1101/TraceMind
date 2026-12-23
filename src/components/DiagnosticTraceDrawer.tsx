import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Terminal } from 'lucide-react';
import type { AdaptiveTone, DiagnosticBranch, DiagnosticSession } from '../types';
import { TONE_OPTIONS } from '../data/demos';
import {
  classifyConfidence,
  formatAntiParrotStatus,
  resolveTriggeredRuleId,
} from '../utils/calibration';

interface DiagnosticTraceDrawerProps {
  session: DiagnosticSession;
  branch: DiagnosticBranch;
  tone: AdaptiveTone;
  openSignal?: number;
}

export function DiagnosticTraceDrawer({
  session,
  branch,
  tone,
  openSignal = 0,
}: DiagnosticTraceDrawerProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (openSignal > 0) setOpen(true);
  }, [openSignal]);

  const rootNode = branch.nodes.find((n) => n.role === 'root') ?? branch.nodes[0];
  const ruleId =
    session.triggeredRuleId ||
    resolveTriggeredRuleId({
      subject: session.subject,
      problem: session.problem,
      attempt: session.attempt,
      rootCauseTitle: branch.rootCauseTitle,
    });
  const calibration = classifyConfidence(session.userConfidence);
  const toneLabel = TONE_OPTIONS.find((t) => t.id === tone)?.label ?? 'Encouraging Mentor';
  const antiParrotStatus = formatAntiParrotStatus(session.lastFeynmanFeedback);

  const rows: { key: string; value: string; accent?: string }[] = [
    { key: 'subject_detected', value: session.subject },
    { key: 'triggered_rule_id', value: ruleId, accent: 'text-indigo-300' },
    {
      key: 'confidence_calibration',
      value: `${calibration.value}% · ${calibration.shortKind}`,
      accent: calibration.isBlindspot ? 'text-amber-300' : 'text-sky-300',
    },
    { key: 'broken_prerequisite_node', value: rootNode?.title ?? branch.rootCauseTitle },
    { key: 'coaching_tone_applied', value: toneLabel },
    {
      key: 'anti_parroting_status',
      value: antiParrotStatus,
      accent: session.lastFeynmanFeedback?.understood
        ? 'text-emerald-300'
        : session.lastFeynmanFeedback?.parroted || session.lastFeynmanFeedback?.isStuck
          ? 'text-amber-300'
          : 'text-slate-300',
    },
  ];

  return (
    <div id="diagnostic-trace-section" className="mt-3 scroll-mt-24 border-t border-slate-100 pt-3">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-900 focus-visible:outline-2 focus-visible:outline-indigo-700"
      >
        <Terminal className="h-3.5 w-3.5 text-indigo-700" aria-hidden="true" />
        <span>View Diagnostic Trace</span>
        {open ? (
          <ChevronUp className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
        )}
      </button>

      {open && (
        <div
          role="region"
          aria-label="Client-side diagnostic trace"
          className="mt-2.5 overflow-x-auto rounded-lg border border-slate-800 bg-slate-950 p-3.5 font-mono text-[11px] leading-relaxed text-slate-200"
        >
          <div className="mb-2 flex items-center justify-between gap-2 border-b border-slate-800 pb-2 text-[10px] text-slate-400">
            <span>tracemind.local.engine :: deterministic_trace</span>
            <span className="text-emerald-400">0 network requests</span>
          </div>
          <dl className="grid gap-1.5 sm:grid-cols-[200px_1fr]">
            {rows.map((row) => (
              <div key={row.key} className="contents">
                <dt className="text-slate-400">{row.key}:</dt>
                <dd className={row.accent ?? 'text-slate-100'}>{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}
