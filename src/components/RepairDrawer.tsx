import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Compass,
  HelpCircle,
  Lightbulb,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Unlock,
  Wrench,
} from 'lucide-react';
import type {
  AdaptiveTone,
  DiagnosticBranch,
  DiagnosticNodeData,
  DiagnosticSession,
  FeynmanCheckResult,
  SolutionCheckResult,
  TransferProblem,
} from '../types';
import { TONE_OPTIONS } from '../data/demos';
import { validateStudentResponse } from '../utils/validation';
import {
  detectParroting,
  detectStuckIntent,
  PARROT_ALERT_MESSAGE,
  STUCK_CARD_TITLE,
} from '../utils/parroting';
import { getSocraticRepairFlow, getTonePrompt } from '../data/socraticCheckpoints';
import { getTransferMcq } from '../data/transferMcq';
import { SpeakButton } from './SpeakButton';
import { StudyRepairCard } from './StudyRepairCard';
import { KinematicsWhatIfSlider } from './KinematicsWhatIfSlider';

interface RepairDrawerProps {
  session: DiagnosticSession;
  branch: DiagnosticBranch;
  selectedNode: DiagnosticNodeData;
  tone: AdaptiveTone;
  cooldownSecondsLeft: number;
  limitReached: boolean;
  onSelectNode: (nodeId: string) => void;
  onUseHint: () => void;
  onVerifyFeynman: (
    explanation: string,
    microConceptText: string,
    tryThisAngleText?: string,
    stuckFollowUp?: string,
  ) => Promise<FeynmanCheckResult>;
  onVerifySolution: (solution: string) => Promise<SolutionCheckResult>;
  onGenerateTransfer: () => Promise<TransferProblem>;
  onVerifyTransfer: (solution: string) => Promise<SolutionCheckResult>;
  onPassTransferMcq: (optionId: string) => void;
  onNotify?: (message: string) => void;
  walkthroughHighlight?: 'slider' | 'feynman' | null;
}

export function RepairDrawer({
  session,
  branch,
  selectedNode,
  tone,
  cooldownSecondsLeft,
  limitReached,
  onSelectNode,
  onUseHint,
  onVerifyFeynman,
  onVerifySolution,
  onGenerateTransfer,
  onVerifyTransfer,
  onPassTransferMcq,
  onNotify,
  walkthroughHighlight = null,
}: RepairDrawerProps) {
  const rootNode = branch.nodes.find((n) => n.role === 'root') ?? branch.nodes[0];
  const targetNode =
    branch.nodes.find((n) => n.role === 'target') ?? branch.nodes[branch.nodes.length - 1];

  const feynmanInputRef = useRef<HTMLTextAreaElement>(null);

  const [feynmanText, setFeynmanText] = useState(session.lastFeynmanText ?? '');
  const [solutionText, setSolutionText] = useState(session.lastSolutionText ?? '');
  const [transferText, setTransferText] = useState(session.lastTransferText ?? '');
  const [showQuickHint, setShowQuickHint] = useState(false);
  const [confirmReplaceStarter, setConfirmReplaceStarter] = useState(false);
  const [showTransferHint, setShowTransferHint] = useState(false);
  const [parrotAlert, setParrotAlert] = useState<{ message: string; overlapPercent?: number } | null>(null);
  const [stuckCoaching, setStuckCoaching] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [generatingTransfer, setGeneratingTransfer] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [lastAction, setLastAction] = useState<
    'feynman' | 'solution' | 'transfer-gen' | 'transfer-check' | null
  >(null);
  const [activeCheckpointIdx, setActiveCheckpointIdx] = useState(0);
  const [completedCheckpointIds, setCompletedCheckpointIds] = useState<string[]>([]);
  const [checkpointFeedback, setCheckpointFeedback] = useState<{
    optionId: string;
    isCorrect: boolean;
    message: string;
  } | null>(null);
  const [ruleChoiceFeedback, setRuleChoiceFeedback] = useState<{
    choiceId: string;
    isCorrect: boolean;
    message: string;
  } | null>(null);
  const [mcqFeedback, setMcqFeedback] = useState<{
    optionId: string;
    isCorrect: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    setFeynmanText(session.lastFeynmanText ?? '');
    setSolutionText(session.lastSolutionText ?? '');
    setTransferText(session.lastTransferText ?? '');
    setShowQuickHint(false);
    setConfirmReplaceStarter(false);
    setShowTransferHint(false);
    setParrotAlert(null);
    setStuckCoaching(null);
    setLocalError(null);
    setApiError(null);
    setActiveCheckpointIdx(0);
    setCompletedCheckpointIds([]);
    setCheckpointFeedback(null);
    setRuleChoiceFeedback(null);
    setMcqFeedback(null);
  }, [session.id, session.activeBranch]);

  useEffect(() => {
    setShowQuickHint(false);
    setConfirmReplaceStarter(false);
    setParrotAlert(null);
    setStuckCoaching(null);
    setLocalError(null);
    setApiError(null);
    setRuleChoiceFeedback(null);
  }, [selectedNode.id]);

  const toneLabel = TONE_OPTIONS.find((t) => t.id === tone)?.label ?? 'Encouraging Mentor';
  const aiActionDisabled = submitting || generatingTransfer || cooldownSecondsLeft > 0 || limitReached;

  const getStuckFollowUpText = (node: DiagnosticNodeData): string => {
    if (node.stuckFollowUp) return node.stuckFollowUp;
    const hintStep = node.hints?.[1] || node.hints?.[0];
    if (hintStep) {
      return `Let's take one tiny step first: ${hintStep} Try putting just that first piece into one plain sentence.`;
    }
    return `Start with just one small piece of "${node.title}": what happens first, before you even worry about the final problem?`;
  };

  const handleToggleQuickHint = () => {
    setShowQuickHint((prev) => {
      const next = !prev;
      if (next) onUseHint();
      else setConfirmReplaceStarter(false);
      return next;
    });
  };

  const applySentenceStarter = (starter: string, force = false) => {
    if (!starter) return;
    if (!force && feynmanText.trim().length > 0 && feynmanText.trim() !== starter.trim()) {
      setConfirmReplaceStarter(true);
      return;
    }
    setFeynmanText(starter.endsWith(' ') ? starter : `${starter} `);
    setConfirmReplaceStarter(false);
    setParrotAlert(null);
    setStuckCoaching(null);
    setLocalError(null);
    requestAnimationFrame(() => {
      const el = feynmanInputRef.current;
      if (el) {
        el.focus();
        const len = el.value.length;
        el.setSelectionRange(len, len);
      }
    });
  };

  const handleSubmitFeynman = async () => {
    setLocalError(null);
    setApiError(null);
    setParrotAlert(null);
    setStuckCoaching(null);

    // 1. Stuck-intent check FIRST (handles "i can't understand", "idk", "help", <4 words)
    if (feynmanText.trim() && detectStuckIntent(feynmanText).isStuck) {
      setStuckCoaching(getStuckFollowUpText(selectedNode));
      return;
    }

    const check = validateStudentResponse(feynmanText, 'feynman');
    if (!check.valid) {
      setLocalError(check.clarifyingPrompt ?? 'Share a short explanation in your own words.');
      return;
    }

    const microConceptText = selectedNode.microConcept?.[tone] ?? selectedNode.summary;
    const tryThisAngleText = selectedNode.tryThisAngle?.[tone];

    // 2. Client-side anti-parroting check anchored to Step 1 Micro-Concept and Original Question
    const questionCopy = detectParroting(feynmanText, session.problem, 0.72);
    if (questionCopy.isParroting && session.problem.trim().length > 15) {
      setParrotAlert({
        message:
          tone === 'coach'
            ? 'Copied from the question prompt. Rephrase the underlying rule in your own words.'
            : tone === 'visual'
              ? 'That echoes the question itself — step back and picture the hidden rule in a brand-new sentence.'
              : 'Looks like that was copied from the original question! Try explaining the core rule in your own everyday words.',
        overlapPercent: Math.round(questionCopy.overlapRatio * 100),
      });
      return;
    }

    const parrotCheck = detectParroting(feynmanText, microConceptText);
    if (parrotCheck.isParroting) {
      setParrotAlert({
        message: PARROT_ALERT_MESSAGE,
        overlapPercent: Math.round(parrotCheck.overlapRatio * 100),
      });
      return;
    }

    setLastAction('feynman');
    setSubmitting(true);
    try {
      const result = await onVerifyFeynman(
        feynmanText,
        microConceptText,
        tryThisAngleText,
        selectedNode.stuckFollowUp,
      );
      if (result.isStuck) {
        setStuckCoaching(result.nextNudge || result.feedback || getStuckFollowUpText(selectedNode));
      } else if (result.parroted) {
        setParrotAlert({
          message: PARROT_ALERT_MESSAGE,
          overlapPercent: result.overlapPercent,
        });
      }
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : 'Could not verify your explanation. Please retry.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitSolution = async () => {
    setLocalError(null);
    setApiError(null);
    const check = validateStudentResponse(solutionText, 'solution');
    if (!check.valid) {
      setLocalError(check.clarifyingPrompt ?? 'Write your new solution and brief reasoning.');
      return;
    }

    setLastAction('solution');
    setSubmitting(true);
    try {
      await onVerifySolution(solutionText);
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : 'Could not verify your solution. Please retry.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartTransfer = async () => {
    setLocalError(null);
    setApiError(null);
    setShowTransferHint(false);
    setTransferText('');
    setLastAction('transfer-gen');
    setGeneratingTransfer(true);
    try {
      await onGenerateTransfer();
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : 'Could not generate a similar problem right now. Please retry.',
      );
    } finally {
      setGeneratingTransfer(false);
    }
  };

  const handleSubmitTransfer = async () => {
    setLocalError(null);
    setApiError(null);
    const check = validateStudentResponse(transferText, 'solution');
    if (!check.valid) {
      setLocalError(
        check.clarifyingPrompt ?? 'Include both your answer and why it works.',
      );
      return;
    }

    setLastAction('transfer-check');
    setSubmitting(true);
    try {
      await onVerifyTransfer(transferText);
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : 'Could not check your transfer solution. Please retry.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const retryLastAction = () => {
    if (lastAction === 'feynman') handleSubmitFeynman();
    else if (lastAction === 'solution') handleSubmitSolution();
    else if (lastAction === 'transfer-gen') handleStartTransfer();
    else if (lastAction === 'transfer-check') handleSubmitTransfer();
  };

  // --- Root Node: 60-Second Adaptive Socratic Repair + Feynman Check ---
  if (selectedNode.role === 'root') {
    const microConceptText =
      selectedNode.microConcept?.[tone] ?? selectedNode.summary;
    const tryThisAngleText = selectedNode.tryThisAngle?.[tone];
    const quickHintText =
      selectedNode.quickHint?.[tone] ?? selectedNode.hints?.[0];
    const sentenceStarterText = selectedNode.sentenceStarter?.[tone];
    const hasQuickHintPanel = Boolean(quickHintText || sentenceStarterText);
    const latestFeedback = session.lastFeynmanFeedback;
    const socraticFlow = getSocraticRepairFlow(session.subject, selectedNode.title);
    const currentCheckpoint = socraticFlow.checkpoints[activeCheckpointIdx];
    const allCheckpointsDone = socraticFlow.checkpoints.every((cp) =>
      completedCheckpointIds.includes(cp.id),
    );

    const handlePickCheckpointOption = (optionId: string, isCorrect: boolean, feedback: string) => {
      setCheckpointFeedback({ optionId, isCorrect, message: feedback });
      if (isCorrect && currentCheckpoint) {
        setCompletedCheckpointIds((prev) =>
          prev.includes(currentCheckpoint.id) ? prev : [...prev, currentCheckpoint.id],
        );
      }
    };

    const handleNextCheckpoint = () => {
      setCheckpointFeedback(null);
      if (activeCheckpointIdx < socraticFlow.checkpoints.length - 1) {
        setActiveCheckpointIdx((i) => i + 1);
      }
    };

    const handlePickRuleChoice = async (
      choiceId: string,
      label: string,
      isCorrect: boolean,
      feedback: string,
    ) => {
      setLocalError(null);
      setApiError(null);
      setParrotAlert(null);
      setStuckCoaching(null);
      setRuleChoiceFeedback({ choiceId, isCorrect, message: feedback });
      if (!isCorrect) return;

      setFeynmanText(label);
      setSubmitting(true);
      try {
        await onVerifyFeynman(
          label,
          microConceptText,
          tryThisAngleText,
          selectedNode.stuckFollowUp,
        );
      } catch (err) {
        setApiError(
          err instanceof Error ? err.message : 'Could not verify your rule selection. Please retry.',
        );
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <aside
        aria-label="Repair drawer"
        className="flex flex-col rounded-xl border border-slate-200 bg-white"
      >
        <div className="border-b border-slate-200 px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 font-semibold ${
                session.repaired ? 'text-emerald-700' : 'text-red-700'
              }`}
            >
              {session.repaired ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Prerequisite Repaired
                </>
              ) : (
                <>
                  <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                  Broken Prerequisite · 60-Sec Repair
                </>
              )}
            </span>
            <span className="text-slate-500">{toneLabel}</span>
          </div>
          <h3 className="font-display mt-1.5 text-xl font-semibold leading-snug text-slate-950">
            {selectedNode.title}
          </h3>
          {session.repaired ? (
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-900">
              <CalendarClock className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              Next Review: In 24h (Spaced Repetition)
            </p>
          ) : (
            <p className="mt-2 rounded-md border border-amber-200/80 bg-amber-50/70 px-2.5 py-1.5 text-xs leading-snug text-amber-950">
              <strong className="font-semibold">Common trap:</strong> {socraticFlow.commonTrap}
            </p>
          )}
        </div>

        <div className="space-y-5 p-5">
          {/* Step 1: Micro-Concept + Read Aloud TTS */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-500">
                Step 1 · Micro-Concept
              </p>
              <SpeakButton text={microConceptText} label="Listen" />
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-800">
              {microConceptText}
            </p>
          </div>

          {session.subject === 'Physics' &&
            (/velocity.*acceleration|gravity/i.test(selectedNode.title) ||
              /ball.*peak|15\s*m\/s/i.test(session.problem)) && (
              <KinematicsWhatIfSlider highlighted={walkthroughHighlight === 'slider'} />
            )}

          <hr className="border-slate-100" />

          {/* Step 2: Tone-Adaptive Clickable Socratic Checkpoints */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-500">
                Step 2 · Socratic Checkpoints
              </p>
              <span className="font-mono text-[11px] font-medium text-slate-500 tabular-nums">
                {allCheckpointsDone || session.repaired
                  ? `${socraticFlow.checkpoints.length}/${socraticFlow.checkpoints.length} cleared`
                  : `${activeCheckpointIdx + 1}/${socraticFlow.checkpoints.length}`}
              </span>
            </div>

            {allCheckpointsDone || session.repaired ? (
              <div className="mt-2 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs font-medium text-emerald-900">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                <span>
                  All Socratic checkpoints cleared! Lock it in below with your own-words Feynman
                  Check.
                </span>
              </div>
            ) : currentCheckpoint ? (
              <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="mb-2 flex items-center gap-1.5">
                  {socraticFlow.checkpoints.map((cp, idx) => {
                    const done = completedCheckpointIds.includes(cp.id);
                    const active = idx === activeCheckpointIdx;
                    return (
                      <button
                        key={cp.id}
                        type="button"
                        onClick={() => {
                          setActiveCheckpointIdx(idx);
                          setCheckpointFeedback(null);
                        }}
                        className={`h-1.5 flex-1 rounded-full transition-colors ${
                          done
                            ? 'bg-emerald-500'
                            : active
                              ? 'bg-indigo-600'
                              : 'bg-slate-200'
                        }`}
                        aria-label={`Socratic checkpoint ${idx + 1}${done ? ' completed' : ''}`}
                      />
                    );
                  })}
                </div>
                <p className="text-xs font-medium leading-relaxed text-slate-900 sm:text-[13px]">
                  {getTonePrompt(currentCheckpoint.prompt, tone)}
                </p>
                <div className="mt-2.5 space-y-1.5">
                  {currentCheckpoint.options.map((opt) => {
                    const picked = checkpointFeedback?.optionId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          handlePickCheckpointOption(opt.id, opt.isCorrect, opt.feedback)
                        }
                        className={`w-full rounded-lg border px-3 py-2 text-left text-xs leading-snug transition-colors focus-visible:outline-2 focus-visible:outline-indigo-700 ${
                          picked
                            ? opt.isCorrect
                              ? 'border-emerald-500 bg-emerald-50 font-semibold text-emerald-950'
                              : 'border-amber-400 bg-amber-50 text-amber-950'
                            : 'border-slate-200 bg-white text-slate-800 hover:border-indigo-300 hover:bg-indigo-50/40'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                {checkpointFeedback && (
                  <div
                    role="status"
                    className={`mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-xs leading-relaxed ${
                      checkpointFeedback.isCorrect
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                        : 'border-amber-200 bg-amber-50 text-amber-950'
                    }`}
                  >
                    <span className="min-w-0 flex-1">{checkpointFeedback.message}</span>
                    {checkpointFeedback.isCorrect &&
                      activeCheckpointIdx < socraticFlow.checkpoints.length - 1 && (
                        <button
                          type="button"
                          onClick={handleNextCheckpoint}
                          className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800"
                        >
                          Next
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </button>
                      )}
                  </div>
                )}
              </div>
            ) : null}
          </div>

          <hr className="border-slate-100" />

          {/* Step 3: Feynman Check + Upfront Try This Angle + Pick or Type Rule */}
          <div
            id="feynman-check-section"
            className={`scroll-mt-24 rounded-lg transition-all duration-300 ${
              walkthroughHighlight === 'feynman'
                ? 'p-2.5 ring-2 ring-indigo-500/40 bg-indigo-50/25'
                : ''
            }`}
          >
            {/* 1. Header Row */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-500">
                Step 3 · Feynman Check
              </p>
              {!session.repaired && hasQuickHintPanel && (
                <button
                  type="button"
                  onClick={handleToggleQuickHint}
                  aria-expanded={showQuickHint}
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 transition-colors hover:text-indigo-900 focus-visible:outline-2 focus-visible:outline-indigo-700"
                >
                  <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  {showQuickHint ? 'Hide Hint' : 'Need a Quick Hint?'}
                </button>
              )}
            </div>

            {/* 2. Guiding Question */}
            {selectedNode.feynmanPrompt && (
              <p className="mt-1.5 text-sm font-medium leading-relaxed text-slate-900">
                {selectedNode.feynmanPrompt}
              </p>
            )}

            {/* 3. Upfront "Try this angle" Callout Card (Visible Before Typing) */}
            {tryThisAngleText && (
              <div
                aria-label="Try this angle analogy"
                className="mt-2.5 rounded-r-lg rounded-l-sm border border-amber-200/90 border-l-4 border-l-amber-500 bg-amber-50/55 px-3.5 py-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-950">
                    <Lightbulb className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                    Try this angle
                  </span>
                  <SpeakButton text={tryThisAngleText} label="Listen to analogy" compact />
                </div>
                <p className="mt-1 text-xs leading-relaxed text-amber-950/90 sm:text-[13px]">
                  {tryThisAngleText}
                </p>
              </div>
            )}

            {/* Toggleable Progressive Quick Hint Panel (Zero API Calls) */}
            {showQuickHint && hasQuickHintPanel && (
              <div className="mt-2.5 space-y-2 rounded-lg border border-indigo-100 bg-indigo-50/60 p-3 text-xs leading-relaxed text-indigo-950">
                {quickHintText && (
                  <p>
                    <strong className="font-semibold">Quick nudge:</strong> {quickHintText}
                  </p>
                )}
                {sentenceStarterText && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-indigo-100 pt-2">
                    <p className="min-w-0 flex-1 italic text-indigo-900/90">
                      “{sentenceStarterText}”
                    </p>
                    <button
                      type="button"
                      onClick={() => applySentenceStarter(sentenceStarterText)}
                      className="inline-flex shrink-0 items-center whitespace-nowrap rounded-md border border-indigo-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-800 transition-colors hover:bg-indigo-100 focus-visible:outline-2 focus-visible:outline-indigo-700"
                    >
                      Use starter
                    </button>
                  </div>
                )}
                {confirmReplaceStarter && sentenceStarterText && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-950">
                    <span>Replace your current draft with this starter?</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => applySentenceStarter(sentenceStarterText, true)}
                        className="rounded border border-amber-400 bg-white px-2 py-0.5 font-semibold text-amber-900 hover:bg-amber-100"
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReplaceStarter(false)}
                        className="rounded px-2 py-0.5 font-medium text-slate-600 hover:bg-amber-100/70"
                      >
                        Keep draft
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 3b. Quick Pick: Plain-Word Core Rule Choices (Instant Unlock or Type Below) */}
            {!session.repaired && (
              <div className="mt-3 space-y-1.5">
                <p className="text-[11px] font-semibold text-slate-600">
                  Pick the core rule in plain words — or type your own below:
                </p>
                {socraticFlow.ruleChoices.map((choice) => {
                  const picked = ruleChoiceFeedback?.choiceId === choice.id;
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      disabled={submitting}
                      onClick={() =>
                        handlePickRuleChoice(
                          choice.id,
                          choice.label,
                          choice.isCorrect,
                          choice.feedback,
                        )
                      }
                      className={`w-full rounded-lg border px-3 py-2 text-left text-xs leading-snug transition-colors focus-visible:outline-2 focus-visible:outline-indigo-700 disabled:opacity-60 ${
                        picked
                          ? choice.isCorrect
                            ? 'border-emerald-500 bg-emerald-50 font-semibold text-emerald-950'
                            : 'border-amber-400 bg-amber-50 text-amber-950'
                          : 'border-slate-200 bg-white text-slate-800 hover:border-emerald-300 hover:bg-emerald-50/40'
                      }`}
                    >
                      {choice.label}
                    </button>
                  );
                })}
                {ruleChoiceFeedback && !ruleChoiceFeedback.isCorrect && (
                  <p role="status" className="text-xs font-medium text-amber-800">
                    {ruleChoiceFeedback.message}
                  </p>
                )}
              </div>
            )}

            {/* 4. Input Textarea */}
            <label htmlFor="feynman-input" className="sr-only">
              Explain the concept in your own words
            </label>
            <textarea
              ref={feynmanInputRef}
              id="feynman-input"
              rows={3}
              value={feynmanText}
              onChange={(e) => {
                setFeynmanText(e.target.value);
                if (parrotAlert) setParrotAlert(null);
                if (stuckCoaching) setStuckCoaching(null);
                if (confirmReplaceStarter) setConfirmReplaceStarter(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  if (!aiActionDisabled) {
                    void handleSubmitFeynman();
                  }
                }
              }}
              disabled={submitting}
              placeholder="Explain this idea in 1–2 plain sentences of your own words (press Enter to submit)..."
              className="mt-2.5 w-full resize-y rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-50"
            />

            {/* Stuck-Intent Warm Coaching Card (Zero API Calls, No Unlabeled %) */}
            {stuckCoaching && (
              <div
                role="status"
                className="mt-3 flex items-start gap-2.5 rounded-lg border border-slate-200 border-l-4 border-l-indigo-500 bg-slate-50 p-3 text-xs leading-relaxed text-slate-900"
              >
                <Compass className="mt-0.5 h-4 w-4 shrink-0 text-indigo-700" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="font-semibold text-slate-950">{STUCK_CARD_TITLE}</p>
                  <p className="mt-1 text-slate-700">{stuckCoaching}</p>
                </div>
              </div>
            )}

            {/* Anti-Parroting Alert (Labeled Text Overlap Badge) */}
            {parrotAlert && (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs leading-relaxed text-amber-950"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-amber-950">Anti-Parroting Check</p>
                    {typeof parrotAlert.overlapPercent === 'number' && (
                      <span className="font-mono text-[11px] font-medium text-amber-900 tabular-nums">
                        Text overlap: {parrotAlert.overlapPercent}%
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5">{parrotAlert.message}</p>
                </div>
              </div>
            )}

            {localError && (
              <p role="status" className="mt-2 text-xs font-medium text-amber-800">
                {localError}
              </p>
            )}

            {apiError && (
              <div
                role="alert"
                className="mt-3 flex flex-col gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-700" aria-hidden="true" />
                  <span>{apiError}</span>
                </div>
                {!limitReached && (
                  <button
                    type="button"
                    disabled={cooldownSecondsLeft > 0 || submitting}
                    onClick={retryLastAction}
                    className="self-start rounded border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-800 hover:bg-red-100 disabled:opacity-60"
                  >
                    {cooldownSecondsLeft > 0 ? `Retry (${cooldownSecondsLeft}s)` : 'Retry Request'}
                  </button>
                )}
              </div>
            )}

            {/* Latest Feynman Feedback */}
            {!parrotAlert && !stuckCoaching && latestFeedback && (
              <div
                role="status"
                className={`mt-3 rounded-lg border p-3.5 text-sm ${
                  latestFeedback.isStuck
                    ? 'border-slate-200 border-l-4 border-l-indigo-500 bg-slate-50 text-slate-900'
                    : latestFeedback.understood
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                      : 'border-amber-200 bg-amber-50 text-amber-950'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                  <span>
                    {latestFeedback.isStuck
                      ? STUCK_CARD_TITLE
                      : latestFeedback.understood
                        ? 'Concept clicked · Target unlocked'
                        : 'Almost there · Refine your wording'}
                  </span>
                  {!latestFeedback.isStuck && (
                    <span className="font-mono tabular-nums">
                      {latestFeedback.parroted
                        ? `Text overlap: ${latestFeedback.score}%`
                        : `${latestFeedback.score}%`}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 leading-relaxed">
                  {latestFeedback.feedback}
                </p>
                {latestFeedback.nextNudge && (
                  <p
                    className={`mt-2 text-xs font-medium ${
                      latestFeedback.isStuck ? 'text-indigo-900' : 'text-amber-900'
                    }`}
                  >
                    {latestFeedback.isStuck ? 'Next small step: ' : 'Follow-up: '}
                    {latestFeedback.nextNudge}
                  </p>
                )}
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={aiActionDisabled}
                onClick={handleSubmitFeynman}
                className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-indigo-800 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-900 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
              >
                {submitting ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    Checking...
                  </>
                ) : limitReached ? (
                  'Session Limit Reached'
                ) : cooldownSecondsLeft > 0 ? (
                  `Wait ${cooldownSecondsLeft}s...`
                ) : session.repaired ? (
                  'Re-check Explanation'
                ) : (
                  'Verify Understanding'
                )}
              </button>

              {session.repaired && (
                <button
                  type="button"
                  onClick={() => onSelectNode(targetNode.id)}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-emerald-600 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-900 transition-colors hover:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-emerald-700"
                >
                  Solve Original
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Fresh Multiple-Choice Transfer Challenge + Exportable Study Repair Card (Immediate After Repair) */}
            {session.repaired && (() => {
              const mcq = getTransferMcq(session.subject, rootNode.title, session.problem);
              return (
                <div className="mt-5 space-y-4 border-t border-slate-200 pt-5">
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/35 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-indigo-950">
                        Step 4 · Quick Transfer Challenge
                      </p>
                      <span className="text-[11px] font-medium text-indigo-700">
                        {session.transferSolved ? 'Transfer Passed' : mcq.contextLabel}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-medium leading-relaxed text-slate-900 sm:text-[13px]">
                      {mcq.question}
                    </p>
                    <div className="mt-2.5 space-y-1.5">
                      {mcq.options.map((opt) => {
                        const isPicked =
                          mcqFeedback?.optionId === opt.id ||
                          session.transferMcqSelectedId === opt.id;
                        const isCorrectHighlight =
                          isPicked && opt.isCorrect;
                        const isWrongHighlight =
                          isPicked && !opt.isCorrect;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setMcqFeedback({
                                optionId: opt.id,
                                isCorrect: opt.isCorrect,
                                message: opt.feedback,
                              });
                              if (opt.isCorrect) {
                                onPassTransferMcq(opt.id);
                              }
                            }}
                            className={`w-full rounded-lg border px-3 py-2 text-left text-xs leading-snug transition-colors focus-visible:outline-2 focus-visible:outline-indigo-700 ${
                              isCorrectHighlight
                                ? 'border-emerald-500 bg-emerald-50 font-semibold text-emerald-950'
                                : isWrongHighlight
                                  ? 'border-amber-400 bg-amber-50 text-amber-950'
                                  : 'border-slate-200 bg-white text-slate-800 hover:border-indigo-300 hover:bg-indigo-50/40'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                    {(mcqFeedback || session.transferSolved) && (
                      <p
                        role="status"
                        className={`mt-2.5 rounded-md border px-2.5 py-2 text-xs leading-relaxed ${
                          mcqFeedback?.isCorrect || session.transferSolved
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                            : 'border-amber-200 bg-amber-50 text-amber-950'
                        }`}
                      >
                        {mcqFeedback?.message ||
                          'Transfer verified! You proved you can apply this rule in a brand-new context.'}
                      </p>
                    )}
                  </div>

                  <StudyRepairCard
                    session={session}
                    branch={branch}
                    tone={tone}
                    onNotify={onNotify}
                  />
                </div>
              );
            })()}
          </div>
        </div>
      </aside>
    );
  }

  // --- Target Problem Node (Locked vs. Unlocked / Reasoning-Verified Mastery + Transfer Check) ---
  if (selectedNode.role === 'target') {
    if (!session.repaired) {
      return (
        <aside
          aria-label="Target problem locked"
          className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            Target Problem Locked
          </div>
          <h3 className="font-display mt-2 text-xl font-semibold text-slate-950">
            {selectedNode.title}
          </h3>
          <p className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-700">
            {session.problem}
          </p>
          <p className="mt-4 text-sm leading-relaxed text-slate-600">
            To build lasting mastery instead of guessing, repair the broken prerequisite{' '}
            <strong className="font-semibold text-slate-900">{rootNode.title}</strong> first.
            Once your own-words Feynman check passes, this problem unlocks for your
            reasoning-verified solution.
          </p>
          <button
            type="button"
            onClick={() => onSelectNode(rootNode.id)}
            className="mt-5 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
          >
            <Wrench className="h-4 w-4" aria-hidden="true" />
            Repair Root Prerequisite
          </button>
        </aside>
      );
    }

    return (
      <aside
        aria-label="Independent solution check"
        className="rounded-xl border border-slate-200 bg-white"
      >
        <div className="border-b border-slate-200 px-5 py-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-emerald-700">
            {session.solvedIndependently ? (
              <>
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Reasoning-Verified Mastery
              </>
            ) : (
              <>
                <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                Unlocked · Your Turn to Solve
              </>
            )}
          </div>
          <h3 className="font-display mt-1.5 text-xl font-semibold text-slate-950">
            {selectedNode.title}
          </h3>
          {session.solvedIndependently && (
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-900">
              <CalendarClock className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              Next Review: In 24h (Spaced Repetition)
            </p>
          )}
        </div>

        <div className="space-y-4 p-5">
          <div>
            <p className="text-xs font-semibold text-slate-500">Original Problem</p>
            <p className="mt-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-800">
              {session.problem}
            </p>
          </div>

          <div>
            <label
              htmlFor="solution-input"
              className="block text-xs font-semibold text-slate-700"
            >
              Your Independent Solution &amp; Step-by-Step Reasoning
            </label>
            <textarea
              id="solution-input"
              rows={4}
              value={solutionText}
              onChange={(e) => setSolutionText(e.target.value)}
              disabled={submitting}
              placeholder="Include BOTH your final answer and a clear explanation of why it works..."
              className="mt-1.5 w-full resize-y rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          {localError && (
            <p role="status" className="text-xs font-medium text-amber-800">
              {localError}
            </p>
          )}

          {apiError && (
            <div
              role="alert"
              className="flex flex-col gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-700" aria-hidden="true" />
                <span>{apiError}</span>
              </div>
              {!limitReached && (
                <button
                  type="button"
                  disabled={cooldownSecondsLeft > 0 || submitting || generatingTransfer}
                  onClick={retryLastAction}
                  className="self-start rounded border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-800 hover:bg-red-100 disabled:opacity-60"
                >
                  {cooldownSecondsLeft > 0 ? `Retry (${cooldownSecondsLeft}s)` : 'Retry Request'}
                </button>
              )}
            </div>
          )}

          {session.lastSolutionFeedback && (
            <div
              role="status"
              className={`rounded-lg border p-3.5 text-sm ${
                session.lastSolutionFeedback.mastered
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                  : 'border-amber-200 bg-amber-50 text-amber-950'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                <span>
                  {session.lastSolutionFeedback.mastered
                    ? 'Reasoning-Verified Mastery'
                    : session.lastSolutionFeedback.reasoningValid === false
                      ? 'Add Your Reasoning (No Lucky Guesses)'
                      : 'Keep Going · One More Pass'}
                </span>
                <span className="font-mono tabular-nums">
                  {session.lastSolutionFeedback.score}%
                </span>
              </div>
              <p className="mt-1.5 leading-relaxed">
                {session.lastSolutionFeedback.feedback}
              </p>
              {session.lastSolutionFeedback.mastered && (
                <p className="mt-2.5 border-t border-emerald-200/80 pt-2 text-xs font-medium text-emerald-900">
                  Key takeaway: {session.lastSolutionFeedback.keyTakeaway}
                </p>
              )}
              {!session.lastSolutionFeedback.mastered &&
                session.lastSolutionFeedback.nextNudge && (
                  <p className="mt-2 text-xs font-medium text-amber-900">
                    Hint: {session.lastSolutionFeedback.nextNudge}
                  </p>
                )}
            </div>
          )}

          <button
            type="button"
            disabled={aiActionDisabled}
            onClick={handleSubmitSolution}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            {submitting && lastAction === 'solution' ? (
              <>
                <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Verifying Solution &amp; Reasoning...
              </>
            ) : limitReached ? (
              'Session Limit Reached'
            ) : cooldownSecondsLeft > 0 ? (
              `Wait ${cooldownSecondsLeft}s...`
            ) : session.solvedIndependently ? (
              'Re-verify Updated Solution'
            ) : (
              'Check My Independent Solution'
            )}
          </button>

          {/* True Mastery Proof: Transfer Problem ("Try a Similar Problem") */}
          {session.solvedIndependently && (
            <div className="border-t border-slate-200 pt-4">
              {!session.transferProblem ? (
                <button
                  type="button"
                  disabled={generatingTransfer}
                  onClick={handleStartTransfer}
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-indigo-700 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-900 transition-colors hover:bg-indigo-100 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-indigo-700"
                >
                  {generatingTransfer ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      Generating Similar Problem...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 text-indigo-700" aria-hidden="true" />
                      Prove Mastery: Try a Similar Problem
                    </>
                  )}
                </button>
              ) : (
                <div className="space-y-3 rounded-lg border border-indigo-200 bg-indigo-50/40 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-indigo-900">
                      Transfer Check · {session.transferProblem.title}
                    </p>
                    {session.transferSolved ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Transfer Verified
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowTransferHint((v) => !v)}
                        className="text-xs font-medium text-indigo-700 hover:text-indigo-900"
                      >
                        {showTransferHint ? 'Hide hint' : 'Quick hint'}
                      </button>
                    )}
                  </div>
                  <p className="text-sm leading-relaxed text-slate-900">
                    {session.transferProblem.question}
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Tests: {session.transferProblem.conceptFocus}
                  </p>
                  {showTransferHint && (
                    <p className="rounded border border-indigo-200 bg-white px-3 py-2 text-xs text-indigo-950">
                      <strong>Hint:</strong> {session.transferProblem.hint}
                    </p>
                  )}

                  <textarea
                    rows={3}
                    value={transferText}
                    onChange={(e) => setTransferText(e.target.value)}
                    disabled={submitting}
                    placeholder="Solve this new problem and briefly explain why your answer holds..."
                    aria-label="Solution for similar transfer problem"
                    className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />

                  {session.lastTransferFeedback && (
                    <div
                      role="status"
                      className={`rounded-lg border p-3 text-xs leading-relaxed ${
                        session.lastTransferFeedback.mastered
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                          : 'border-amber-200 bg-amber-50 text-amber-950'
                      }`}
                    >
                      <p className="font-semibold">
                        {session.lastTransferFeedback.mastered
                          ? `Transfer Mastery Confirmed (${session.lastTransferFeedback.score}%)`
                          : `Almost there (${session.lastTransferFeedback.score}%)`}
                      </p>
                      <p className="mt-1">{session.lastTransferFeedback.feedback}</p>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={aiActionDisabled}
                      onClick={handleSubmitTransfer}
                      className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-indigo-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-900 disabled:opacity-60"
                    >
                      {submitting && lastAction === 'transfer-check'
                        ? 'Checking...'
                        : cooldownSecondsLeft > 0
                          ? `Wait ${cooldownSecondsLeft}s...`
                          : 'Check Transfer Answer'}
                    </button>
                    <button
                      type="button"
                      disabled={aiActionDisabled}
                      onClick={handleStartTransfer}
                      className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                    >
                      New Question
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {session.repaired && (
            <div className="border-t border-slate-200 pt-4">
              <StudyRepairCard
                session={session}
                branch={branch}
                tone={tone}
                onNotify={onNotify}
              />
            </div>
          )}
        </div>
      </aside>
    );
  }

  // --- Intermediate Bridge or Supporting Node ---
  const isBridge = selectedNode.role === 'bridge';
  return (
    <aside
      aria-label="Concept node details"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
    >
      <div
        className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
          session.repaired
            ? 'text-emerald-700'
            : isBridge
              ? 'text-amber-800'
              : 'text-slate-600'
        }`}
      >
        {session.repaired ? (
          <>
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Strengthened
          </>
        ) : isBridge ? (
          <>
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            Shaky Bridge Concept
          </>
        ) : (
          <>
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Supporting Prior Knowledge
          </>
        )}
      </div>

      <h3 className="font-display mt-2 text-xl font-semibold text-slate-950">
        {selectedNode.title}
      </h3>
      <p className="mt-2.5 text-sm leading-relaxed text-slate-700">
        {selectedNode.summary}
      </p>

      <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
        <p className="text-xs font-semibold text-slate-600">Why it sits here</p>
        <p className="mt-1 text-sm leading-relaxed text-slate-700">
          {selectedNode.whyItMatters}
        </p>
      </div>

      <div className="mt-5 flex flex-wrap gap-2.5">
        {!session.repaired ? (
          <button
            type="button"
            onClick={() => onSelectNode(rootNode.id)}
            className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg bg-indigo-800 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-900 focus-visible:outline-2 focus-visible:outline-indigo-700"
          >
            <Wrench className="h-4 w-4" aria-hidden="true" />
            Go to Root Prerequisite
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onSelectNode(targetNode.id)}
            className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-emerald-700"
          >
            Solve Target Problem
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </aside>
  );
}
