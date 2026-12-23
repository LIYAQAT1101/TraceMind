import { useState } from 'react';
import { Check, ClipboardCheck, Copy, Download, Printer } from 'lucide-react';
import type { AdaptiveTone, DiagnosticBranch, DiagnosticSession } from '../types';
import { buildRepairCardData, formatRepairCardMarkdown } from '../utils/exportRepairCard';
import {
  buildDiagnosticReportPayload,
  formatDiagnosticReportFilename,
} from '../utils/heatmap';

interface StudyRepairCardProps {
  session: DiagnosticSession;
  branch: DiagnosticBranch;
  tone: AdaptiveTone;
  onNotify?: (message: string) => void;
}

export function StudyRepairCard({ session, branch, tone, onNotify }: StudyRepairCardProps) {
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const card = buildRepairCardData(session, branch);
  const markdown = formatRepairCardMarkdown(card);

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(markdown);
      } else {
        throw new Error('Clipboard API unavailable');
      }
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = markdown;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
      } catch {
        // ignore fallback failure
      }
      document.body.removeChild(textarea);
    }
    setCopied(true);
    onNotify?.('Copied revision note!');
    setTimeout(() => setCopied(false), 2200);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadJson = () => {
    const payload = buildDiagnosticReportPayload(session, branch, tone);
    const filename = formatDiagnosticReportFilename(payload.subject, payload.ruleId);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setDownloaded(true);
    onNotify?.(`Downloaded ${filename}!`);
    setTimeout(() => setDownloaded(false), 2200);
  };

  return (
    <div className="rounded-xl border border-indigo-200 bg-indigo-50/45 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-indigo-950">
            Study Repair Card
          </p>
          <p className="text-[11px] text-slate-600">
            Save your broken prerequisite, 1-sentence rule, and transfer question.
          </p>
        </div>
      </div>

      <div className="mt-3 space-y-2 rounded-lg border border-white/80 bg-white p-3 text-xs leading-relaxed text-slate-800">
        <p>
          <strong className="font-semibold text-slate-950">Rule:</strong>{' '}
          {card.oneSentenceRule}
        </p>
        <p className="text-slate-600">
          <strong className="font-semibold text-slate-800">Transfer ({card.transferContext}):</strong>{' '}
          {card.transferQuestion}
        </p>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-indigo-800 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-900 focus-visible:outline-2 focus-visible:outline-indigo-700"
        >
          {copied ? (
            <>
              <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Copied!
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy Revision Note
            </>
          )}
        </button>
        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex min-h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-700"
        >
          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
          Print / Save Repair Card
        </button>
        <button
          type="button"
          onClick={handleDownloadJson}
          className={`inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-indigo-700 ${
            downloaded
              ? 'border-emerald-400 bg-emerald-50 text-emerald-900'
              : 'border-indigo-300 bg-white text-indigo-900 hover:bg-indigo-50'
          }`}
        >
          {downloaded ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              Downloaded!
            </>
          ) : (
            <>
              <Download className="h-3.5 w-3.5 text-indigo-700" aria-hidden="true" />
              Download Diagnostic Report (.json)
            </>
          )}
        </button>
      </div>

      {/* Dedicated clean printable flashcard view shown only during window.print() */}
      <div className="print-only-card" aria-hidden="true">
        <div style={{ borderBottom: '1px solid #cbd5e1', paddingBottom: '12px', marginBottom: '16px' }}>
          <p style={{ fontSize: '12px', color: '#4338ca', fontWeight: 600, margin: 0 }}>
            TraceMind Study Repair Card · {card.subject}
          </p>
          <h1 style={{ fontSize: '24px', fontWeight: 700, margin: '4px 0 0', color: '#0f172a' }}>
            {card.title}
          </h1>
          <p style={{ fontSize: '12px', color: '#64748b', margin: '4px 0 0' }}>
            Confidence: {card.confidenceScore}% · Verified: {card.repairedAtLabel}
          </p>
        </div>

        <div style={{ marginBottom: '16px' }}>
          <p style={{ fontSize: '12px', fontWeight: 700, color: '#991b1b', margin: '0 0 4px' }}>
            The Broken Prerequisite
          </p>
          <p style={{ fontSize: '14px', lineHeight: 1.5, margin: 0 }}>{card.brokenPrerequisite}</p>
        </div>

        <div style={{ marginBottom: '16px', padding: '12px', background: '#ecfdf5', borderRadius: '8px', border: '1px solid #a7f3d0' }}>
          <p style={{ fontSize: '12px', fontWeight: 700, color: '#065f46', margin: '0 0 4px' }}>
            The 1-Sentence Rule
          </p>
          <p style={{ fontSize: '15px', fontWeight: 600, lineHeight: 1.5, margin: 0, color: '#064e3b' }}>
            {card.oneSentenceRule}
          </p>
        </div>

        {card.studentRule && (
          <div style={{ marginBottom: '16px' }}>
            <p style={{ fontSize: '12px', fontWeight: 700, color: '#334155', margin: '0 0 4px' }}>
              My Own-Words Explanation
            </p>
            <p style={{ fontSize: '14px', fontStyle: 'italic', lineHeight: 1.5, margin: 0 }}>
              “{card.studentRule}”
            </p>
          </div>
        )}

        <div style={{ padding: '12px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
          <p style={{ fontSize: '12px', fontWeight: 700, color: '#312e81', margin: '0 0 4px' }}>
            The Transfer Question ({card.transferContext})
          </p>
          <p style={{ fontSize: '14px', lineHeight: 1.5, margin: 0 }}>{card.transferQuestion}</p>
        </div>
      </div>
    </div>
  );
}
