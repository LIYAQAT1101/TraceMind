import {
  AlertCircle,
  ArrowRight,
  Camera,
  Compass,
  RefreshCw,
  Search,
} from 'lucide-react';
import { DEMO_SCENARIOS, SUBJECTS } from '../data/demos';
import type { DemoScenario, Subject } from '../types';

interface DiagnosticInputPanelProps {
  subject: Subject;
  problem: string;
  attempt: string;
  loading: boolean;
  loadingStage: string;
  clarifyingPrompt: string | null;
  errorMessage: string | null;
  canRetry: boolean;
  cooldownSecondsLeft: number;
  limitReached: boolean;
  userConfidence: number;
  onUserConfidenceChange: (value: number) => void;
  onSubjectChange: (subject: Subject) => void;
  onProblemChange: (value: string) => void;
  onAttemptChange: (value: string) => void;
  onLoadDemo: (demo: DemoScenario) => void;
  onSubmit: () => void;
  onRetry: () => void;
}

export function DiagnosticInputPanel({
  subject,
  problem,
  attempt,
  loading,
  loadingStage,
  clarifyingPrompt,
  errorMessage,
  canRetry,
  cooldownSecondsLeft,
  limitReached,
  userConfidence,
  onUserConfidenceChange,
  onSubjectChange,
  onProblemChange,
  onAttemptChange,
  onLoadDemo,
  onSubmit,
  onRetry,
}: DiagnosticInputPanelProps) {
  const buttonDisabled = loading || cooldownSecondsLeft > 0 || limitReached;

  return (
    <div className="mx-auto grid max-w-[1220px] gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)] lg:items-start">
      {/* Left: Main Diagnostic Input Form */}
      <section
        aria-labelledby="diagnose-heading"
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7"
      >
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2
              id="diagnose-heading"
              className="font-display text-2xl font-semibold tracking-tight text-slate-950"
            >
              Trace what went wrong
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              Paste your question below or load an instant scenario. TraceMind finds the hidden
              broken prerequisite instead of handing you the final answer.
            </p>
          </div>
        </div>

        {/* Subject Selector */}
        <div className="mb-4">
          <span className="mb-1.5 block text-xs font-semibold text-slate-700">Subject</span>
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Problem subject">
            {SUBJECTS.map((subj) => {
              const selected = subject === subj;
              return (
                <button
                  key={subj}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onSubjectChange(subj)}
                  className={`whitespace-nowrap shrink-0 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-700 ${
                    selected
                      ? 'border-indigo-700 bg-indigo-50 text-indigo-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {subj}
                </button>
              );
            })}
          </div>
        </div>

        {/* Locked Photo Upload Row (Slim Compact Bar · Coming Soon in v2) */}
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2">
          <span className="text-xs font-medium text-slate-500">
            Photo OCR <span className="hidden text-slate-400 sm:inline">· v2</span>
          </span>
          <button
            type="button"
            disabled={true}
            aria-disabled="true"
            title="Handwritten OCR scanning is coming in v2. Paste your question or try an instant scenario."
            className="inline-flex cursor-not-allowed items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-400"
          >
            <Camera className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span>Upload Photo</span>
            <span className="inline-flex items-center rounded-full border border-indigo-200/80 bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
              Coming Soon
            </span>
          </button>
        </div>

        {/* Field 1: Problem */}
        <div className="mb-3.5">
          <label
            htmlFor="problem-input"
            className="mb-1.5 block text-sm font-medium text-slate-900"
          >
            The Problem or Question
          </label>
          <textarea
            id="problem-input"
            rows={3}
            value={problem}
            onChange={(e) => onProblemChange(e.target.value)}
            placeholder="e.g., A ball is thrown straight upward at 15 m/s. What is its acceleration at the very peak?"
            className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        {/* Field 2: Attempt */}
        <div className="mb-4">
          <label
            htmlFor="attempt-input"
            className="mb-1.5 block text-sm font-medium text-slate-900"
          >
            Your Attempt, Wrong Answer &amp; Reasoning
          </label>
          <textarea
            id="attempt-input"
            rows={3}
            value={attempt}
            onChange={(e) => onAttemptChange(e.target.value)}
            placeholder="Share what answer you got and why it seemed right at the time..."
            className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        {/* Graceful Edge-Case Clarifying Prompt */}
        {clarifyingPrompt && (
          <div
            role="status"
            className="mb-4 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
          >
            <Compass className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <div>
              <p className="font-medium text-amber-950">Quick starter question</p>
              <p className="mt-0.5 text-amber-900">{clarifyingPrompt}</p>
            </div>
          </div>
        )}

        {/* Server Error / Retry Banner */}
        {errorMessage && (
          <div
            role="alert"
            className="mb-4 flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-950 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
              <p>{errorMessage}</p>
            </div>
            {canRetry && !limitReached && (
              <button
                type="button"
                disabled={cooldownSecondsLeft > 0 || loading}
                onClick={onRetry}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-800 transition-colors hover:bg-red-100 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-red-600"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                {cooldownSecondsLeft > 0 ? `Retry (${cooldownSecondsLeft}s)` : 'Retry Request'}
              </button>
            )}
          </div>
        )}

        {/* Loading Skeleton Feedback */}
        {loading && (
          <div
            aria-live="polite"
            className="mb-4 rounded-lg border border-indigo-100 bg-indigo-50/60 p-4"
          >
            <div className="flex items-center gap-2.5 text-sm font-medium text-indigo-900">
              <Search className="h-4 w-4 shrink-0 text-indigo-700" aria-hidden="true" />
              <span>{loadingStage}</span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <div className="h-2 animate-pulse rounded bg-indigo-200/80" />
              <div className="h-2 animate-pulse rounded bg-indigo-200/60" />
              <div className="h-2 animate-pulse rounded bg-indigo-200/40" />
            </div>
          </div>
        )}

        {/* Confidence Calibration Slider */}
        <div className="mb-4 rounded-lg border border-slate-200/80 bg-slate-50/60 px-3.5 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <label
              htmlFor="confidence-calibration-slider"
              className="font-medium text-slate-800"
            >
              How confident were you in your answer?
            </label>
            <span
              className={`font-mono font-semibold tabular-nums ${
                userConfidence >= 70 ? 'text-amber-800' : 'text-indigo-800'
              }`}
            >
              {userConfidence}%{' '}
              <span className="font-sans font-medium text-slate-500">
                ({userConfidence >= 70 ? 'Certain' : userConfidence <= 30 ? 'Guessing' : 'Unsure'})
              </span>
            </span>
          </div>
          <div className="mt-1.5 flex items-center gap-2.5">
            <span className="whitespace-nowrap text-[10px] text-slate-500">10% Guessing</span>
            <input
              id="confidence-calibration-slider"
              type="range"
              min={10}
              max={100}
              step={5}
              value={userConfidence}
              onChange={(e) => onUserConfidenceChange(Number(e.target.value))}
              className="h-1.5 flex-1 cursor-pointer accent-indigo-700"
            />
            <span className="whitespace-nowrap text-[10px] text-slate-500">100% Certain</span>
          </div>
        </div>

        {/* Submit Action */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
          <p className="text-xs text-slate-500">
            Instant local diagnosis • Zero spoilers
          </p>
          <button
            type="button"
            disabled={buttonDisabled}
            onClick={onSubmit}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-indigo-800 px-6 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-indigo-900 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
          >
            {loading
              ? 'Diagnosing Gap...'
              : limitReached
                ? 'Session Limit Reached'
                : cooldownSecondsLeft > 0
                  ? `Wait ${cooldownSecondsLeft}s...`
                  : 'Diagnose My Gap'}
            {!loading && !limitReached && cooldownSecondsLeft === 0 && (
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </section>

      {/* Right: Mini Live Preview + 3 One-Click Demo Scenarios + How It Works */}
      <aside className="space-y-5">
        {/* Compact 3-Node Mini Diagnostic Preview */}
        <div
          aria-label="Live diagnostic graph preview"
          className="rounded-xl border border-indigo-200/80 bg-white p-4 sm:p-5"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-900">
              Preview · How a gap is traced
            </p>
            <span className="text-[11px] font-medium text-indigo-700">
              Zero spoilers
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-semibold text-slate-800">
              Kinematics
            </div>
            <svg className="h-3 w-5 shrink-0" viewBox="0 0 20 12" aria-hidden="true">
              <line x1="0" y1="6" x2="15" y2="6" stroke="#DC2626" strokeWidth="1.75" strokeDasharray="3 2" />
              <path d="M13,2.5 L18.5,6 L13,9.5" fill="none" stroke="#DC2626" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div className="rounded-lg border border-red-300 bg-red-50 px-2.5 py-1.5 font-semibold text-red-900">
              Broken: v=0 means a=0
            </div>
            <svg className="h-3 w-5 shrink-0" viewBox="0 0 20 12" aria-hidden="true">
              <line x1="0" y1="6" x2="15" y2="6" stroke="#059669" strokeWidth="1.75" />
              <path d="M13,2.5 L18.5,6 L13,9.5" fill="none" stroke="#059669" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 font-semibold text-emerald-900">
              Acceleration
            </div>
          </div>
          <p className="mt-2.5 text-[11px] leading-relaxed text-slate-500">
            TraceMind isolates the faulty rule before unlocking your original problem and a fresh transfer check.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="mb-3">
            <h3 className="font-display text-lg font-semibold text-slate-950">
              Try a sample scenario
            </h3>
            <p className="mt-0.5 text-xs text-slate-600">
              Click a card or press <kbd className="rounded border border-slate-300 bg-slate-100 px-1 py-0.5 font-mono text-[10px] text-slate-700">1</kbd>{' '}
              <kbd className="rounded border border-slate-300 bg-slate-100 px-1 py-0.5 font-mono text-[10px] text-slate-700">2</kbd>{' '}
              <kbd className="rounded border border-slate-300 bg-slate-100 px-1 py-0.5 font-mono text-[10px] text-slate-700">3</kbd> to launch instantly.
            </p>
          </div>

          {/* Sleek 1-line Confidence Slider for Scenario Quick-Launch */}
          <div className="mb-3 flex items-center gap-2 rounded-lg border border-slate-100 bg-slate-50/80 px-2.5 py-1.5 text-[11px]">
            <label
              htmlFor="scenario-confidence-slider"
              className="shrink-0 font-medium text-slate-600"
            >
              Confidence:
            </label>
            <input
              id="scenario-confidence-slider"
              type="range"
              min={10}
              max={100}
              step={5}
              value={userConfidence}
              onChange={(e) => onUserConfidenceChange(Number(e.target.value))}
              className="h-1 flex-1 cursor-pointer accent-indigo-700"
            />
            <span
              className={`w-9 shrink-0 text-right font-mono font-semibold tabular-nums ${
                userConfidence >= 70 ? 'text-amber-800' : 'text-indigo-800'
              }`}
            >
              {userConfidence}%
            </span>
          </div>

          <div className="space-y-2.5">
            {DEMO_SCENARIOS.map((demo, idx) => {
              const isFirst = idx === 0;
              return (
                <button
                  key={demo.id}
                  type="button"
                  onClick={() => onLoadDemo(demo)}
                  disabled={loading}
                  className={`group w-full rounded-lg border p-3.5 text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-indigo-700 disabled:opacity-60 ${
                    isFirst
                      ? 'border-indigo-300 bg-indigo-50/45 shadow-xs hover:border-indigo-400 hover:bg-indigo-50/80'
                      : 'border-slate-200 bg-slate-50/70 hover:border-indigo-300 hover:bg-indigo-50/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5">
                      <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                        {idx + 1}
                      </kbd>
                      <span className={isFirst ? 'font-medium text-indigo-800' : 'text-slate-500'}>
                        {demo.subject}
                      </span>
                    </span>
                    {isFirst ? (
                      <span className="inline-flex items-center rounded-full bg-indigo-800 px-2.5 py-0.5 text-[10.5px] font-semibold text-white">
                        Try in 1 click
                      </span>
                    ) : (
                      <span className="font-medium text-indigo-700 opacity-90 group-hover:opacity-100">
                        Open demo
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{demo.title}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{demo.subtitle}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <h3 className="font-display text-base font-semibold text-slate-950">
            How TraceMind rebuilds mastery
          </h3>
          <ol className="mt-3 space-y-2.5 text-sm text-slate-600">
            <li className="flex items-baseline gap-3">
              <span className="font-mono text-xs font-semibold text-red-700 tabular-nums">
                01
              </span>
              <span>
                <strong className="font-medium text-slate-900">Pinpoint the root.</strong> Map the
                broken prerequisite underneath your mistake without spoiling the answer.
              </span>
            </li>
            <li className="flex items-baseline gap-3">
              <span className="font-mono text-xs font-semibold text-amber-700 tabular-nums">
                02
              </span>
              <span>
                <strong className="font-medium text-slate-900">60-second micro-repair.</strong>{' '}
                Explain the idea back in your own words with anti-parroting coaching.
              </span>
            </li>
            <li className="flex items-baseline gap-3">
              <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                03
              </span>
              <span>
                <strong className="font-medium text-slate-900">Prove real mastery.</strong> Unlock
                the original problem, verify reasoning, and test transfer on a fresh question.
              </span>
            </li>
          </ol>
        </div>
      </aside>
    </div>
  );
}
