import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import type {
  AdaptiveTone,
  DemoScenario,
  DiagnosticSession,
  FeynmanCheckResult,
  SolutionCheckResult,
  Subject,
  TransferProblem,
} from './types';
import { DEMO_SCAFFOLDING, DEMO_SCENARIOS, findInstantDemoDiagnosis } from './data/demos';
import { TopNav, type AppView } from './components/TopNav';
import { ToneSelector } from './components/ToneSelector';
import { DiagnosticInputPanel } from './components/DiagnosticInputPanel';
import { KnowledgeGraph } from './components/KnowledgeGraph';
import { RepairDrawer } from './components/RepairDrawer';
import { ImpactDashboard } from './components/ImpactDashboard';
import { HistoryView } from './components/HistoryView';
import { SpeakButton } from './components/SpeakButton';
import { Toast } from './components/Toast';
import { useAiGuard } from './hooks/useAiGuard';
import {
  ApiRequestError,
  diagnoseGap,
  generateTransferProblem,
  verifyFeynmanCheck,
  verifyFinalSolution,
} from './services/api';
import { validateDiagnosticInput } from './utils/validation';
import { getActiveBranch } from './utils/metrics';
import { loadSessionsSafely, mergeSessions } from './utils/importExport';
import {
  DEFAULT_USER_CONFIDENCE,
  classifyConfidence,
  resolveTriggeredRuleId,
} from './utils/calibration';
import { DiagnosticTraceDrawer } from './components/DiagnosticTraceDrawer';
import { JudgeWalkthroughStrip } from './components/JudgeWalkthroughStrip';

const STORAGE_SESSIONS_KEY = 'tracemind_sessions_v1';
const STORAGE_TONE_KEY = 'tracemind_tone_v1';

function loadSessions(): DiagnosticSession[] {
  try {
    return loadSessionsSafely(localStorage.getItem(STORAGE_SESSIONS_KEY));
  } catch {
    return [];
  }
}

function loadTone(): AdaptiveTone {
  try {
    const raw = localStorage.getItem(STORAGE_TONE_KEY);
    if (raw === 'mentor' || raw === 'visual' || raw === 'coach') return raw;
  } catch {
    // ignore storage read errors
  }
  return 'mentor';
}

function createSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tm-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

const LOADING_STAGES = [
  'Reading your question and reasoning...',
  'Tracing prerequisite chain...',
  'Mapping interactive knowledge graph...',
];

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('workspace');
  const [sessions, setSessions] = useState<DiagnosticSession[]>(loadSessions);
  const [tone, setTone] = useState<AdaptiveTone>(loadTone);

  const aiGuard = useAiGuard();

  // Active diagnostic session
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('');

  // 60s Judge Walkthrough state
  const [walkthroughActive, setWalkthroughActive] = useState(false);
  const [walkthroughStep, setWalkthroughStep] = useState<1 | 2 | 3 | 4>(2);
  const [expandPrereqSignal, setExpandPrereqSignal] = useState(0);
  const [traceOpenSignal, setTraceOpenSignal] = useState(0);

  // Form inputs
  const [subject, setSubject] = useState<Subject>('Physics');
  const [problem, setProblem] = useState('');
  const [attempt, setAttempt] = useState('');
  const [userConfidence, setUserConfidence] = useState<number>(DEFAULT_USER_CONFIDENCE);

  // Loading & feedback states
  const [loading, setLoading] = useState(false);
  const [loadingStageIdx, setLoadingStageIdx] = useState(0);
  const [clarifyingPrompt, setClarifyingPrompt] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [canRetry, setCanRetry] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const diagnosisRunRef = useRef(0);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SESSIONS_KEY, JSON.stringify(sessions));
    } catch {
      // ignore storage quota errors gracefully
    }
  }, [sessions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_TONE_KEY, tone);
    } catch {
      // ignore storage errors
    }
  }, [tone]);

  useEffect(() => {
    if (!loading) {
      setLoadingStageIdx(0);
      return;
    }
    const timer = setInterval(() => {
      setLoadingStageIdx((i) => Math.min(LOADING_STAGES.length - 1, i + 1));
    }, 1800);
    return () => clearInterval(timer);
  }, [loading]);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) ?? null,
    [sessions, activeSessionId],
  );

  const activeBranch = useMemo(
    () => (activeSession ? getActiveBranch(activeSession) : null),
    [activeSession],
  );

  const selectedNode = useMemo(() => {
    if (!activeBranch) return null;
    return (
      activeBranch.nodes.find((n) => n.id === selectedNodeId) ??
      activeBranch.nodes.find((n) => n.role === 'root') ??
      activeBranch.nodes[0]
    );
  }, [activeBranch, selectedNodeId]);

  const updateSession = useCallback(
    (id: string, updater: (s: DiagnosticSession) => DiagnosticSession) => {
      setSessions((prev) => prev.map((s) => (s.id === id ? updater(s) : s)));
    },
    [],
  );

  const handleLoadDemo = useCallback(
    (demo: DemoScenario, confidenceOverride?: number) => {
      const effectiveConfidence =
        typeof confidenceOverride === 'number' ? confidenceOverride : userConfidence;
      setSubject(demo.subject);
      setProblem(demo.problem);
      setAttempt(demo.attempt);
      if (typeof confidenceOverride === 'number') {
        setUserConfidence(confidenceOverride);
      }
      setClarifyingPrompt(null);
      setErrorMessage(null);
      setCanRetry(false);
      setActiveView('workspace');

      const instantDemo = findInstantDemoDiagnosis({
        subject: demo.subject,
        problem: demo.problem,
        attempt: demo.attempt,
        hasImage: false,
      });
      if (instantDemo) {
        const now = new Date().toISOString();
        const demoSession: DiagnosticSession = {
          id: createSessionId(),
          createdAt: now,
          updatedAt: now,
          subject: demo.subject,
          problem: demo.problem.trim(),
          attempt: demo.attempt.trim(),
          hasImageAttachment: false,
          parsedLocally: true,
          userConfidence: effectiveConfidence,
          triggeredRuleId: resolveTriggeredRuleId({
            subject: demo.subject,
            problem: demo.problem,
            attempt: demo.attempt,
            rootCauseTitle: instantDemo.primary.rootCauseTitle,
          }),
          activeBranch: 'primary',
          diagnosis: instantDemo,
          repaired: false,
          solvedIndependently: false,
          reasoningVerified: false,
          feynmanAttempts: 0,
          hintsUsed: 0,
        };
        const rootNode =
          instantDemo.primary.nodes.find((n) => n.role === 'root') ??
          instantDemo.primary.nodes[0];
        setSessions((prev) => [demoSession, ...prev]);
        setActiveSessionId(demoSession.id);
        setSelectedNodeId(rootNode?.id ?? '');
        return rootNode?.id ?? '';
      }

      setActiveSessionId(null);
      return '';
    },
    [userConfidence],
  );

  const scrollToElement = (id: string, focusId?: string) => {
    window.setTimeout(() => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      if (focusId) {
        const focusEl = document.getElementById(focusId);
        if (focusEl && typeof (focusEl as HTMLElement).focus === 'function') {
          (focusEl as HTMLElement).focus({ preventScroll: true });
        }
      }
    }, 120);
  };

  const handleLaunchWalkthrough = () => {
    const flagship = DEMO_SCENARIOS[0];
    if (!flagship) return;
    handleLoadDemo(flagship, 90);
    setWalkthroughActive(true);
    setWalkthroughStep(2);
    setExpandPrereqSignal((n) => n + 1);
    scrollToElement('what-if-slider-section');
  };

  const handleSelectWalkthroughStep = (step: 1 | 2 | 3 | 4) => {
    setWalkthroughStep(step);
    setActiveView('workspace');
    if (activeBranch) {
      const rootNode = activeBranch.nodes.find((n) => n.role === 'root') ?? activeBranch.nodes[0];
      if (rootNode && selectedNodeId !== rootNode.id) {
        setSelectedNodeId(rootNode.id);
      }
    }
    if (step === 1) {
      setExpandPrereqSignal((n) => n + 1);
      scrollToElement('prerequisite-graph-section');
    } else if (step === 2) {
      scrollToElement('what-if-slider-section');
    } else if (step === 3) {
      scrollToElement('feynman-check-section', 'feynman-input');
    } else if (step === 4) {
      setTraceOpenSignal((n) => n + 1);
      scrollToElement('diagnostic-trace-section');
    }
  };

  const handleOpenHeatmap = () => {
    setActiveView('impact');
    scrollToElement('confidence-accuracy-heatmap');
  };

  // Global keyboard-first "Speed Run" shortcuts: [1], [2], [3] launch sample scenarios when not typing
  const loadDemoRef = useRef(handleLoadDemo);
  useEffect(() => {
    loadDemoRef.current = handleLoadDemo;
  }, [handleLoadDemo]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          target.isContentEditable
        ) {
          return;
        }
      }
      const idx = e.key === '1' ? 0 : e.key === '2' ? 1 : e.key === '3' ? 2 : -1;
      if (idx >= 0 && DEMO_SCENARIOS[idx]) {
        e.preventDefault();
        loadDemoRef.current(DEMO_SCENARIOS[idx]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const focusProblemInput = useCallback(() => {
    window.setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      const input = document.getElementById('problem-input') as HTMLTextAreaElement | null;
      if (input) {
        input.focus({ preventScroll: true });
      }
    }, 60);
  }, []);

  const handleEditProblem = () => {
    diagnosisRunRef.current += 1;
    setLoading(false);
    setActiveSessionId(null);
    setSelectedNodeId('');
    setWalkthroughActive(false);
    setWalkthroughStep(2);
    setExpandPrereqSignal(0);
    setTraceOpenSignal(0);
    setClarifyingPrompt(null);
    setErrorMessage(null);
    setCanRetry(false);
    setActiveView('workspace');
    focusProblemInput();
  };

  const handleNewDiagnosis = () => {
    diagnosisRunRef.current += 1;
    setLoading(false);
    setActiveView('workspace');
    setActiveSessionId(null);
    setSelectedNodeId('');
    setProblem('');
    setAttempt('');
    setUserConfidence(DEFAULT_USER_CONFIDENCE);
    setWalkthroughActive(false);
    setWalkthroughStep(2);
    setExpandPrereqSignal(0);
    setTraceOpenSignal(0);
    setClarifyingPrompt(null);
    setErrorMessage(null);
    setCanRetry(false);
    focusProblemInput();
  };

  const handleDiagnoseSubmit = async () => {
    setClarifyingPrompt(null);
    setErrorMessage(null);
    setCanRetry(false);

    const validation = validateDiagnosticInput(problem, attempt, false);
    if (!validation.valid) {
      setClarifyingPrompt(
        validation.clarifyingPrompt ??
          'What question got you stuck, and what did you try first?',
      );
      return;
    }

    // Serve verified pre-built diagnostic graphs immediately for unmodified Demo Scenarios.
    const instantDemo = findInstantDemoDiagnosis({
      subject,
      problem,
      attempt,
      hasImage: false,
    });
    if (instantDemo) {
      const now = new Date().toISOString();
      const demoSession: DiagnosticSession = {
        id: createSessionId(),
        createdAt: now,
        updatedAt: now,
        subject,
        problem: problem.trim(),
        attempt: attempt.trim(),
        hasImageAttachment: false,
        parsedLocally: true,
        userConfidence,
        triggeredRuleId: resolveTriggeredRuleId({
          subject,
          problem,
          attempt,
          rootCauseTitle: instantDemo.primary.rootCauseTitle,
        }),
        activeBranch: 'primary',
        diagnosis: instantDemo,
        repaired: false,
        solvedIndependently: false,
        reasoningVerified: false,
        feynmanAttempts: 0,
        hintsUsed: 0,
      };
      const rootNode =
        instantDemo.primary.nodes.find((n) => n.role === 'root') ??
        instantDemo.primary.nodes[0];
      setSessions((prev) => [demoSession, ...prev]);
      setActiveSessionId(demoSession.id);
      setSelectedNodeId(rootNode?.id ?? '');
      return;
    }

    const blockReason = aiGuard.getBlockReason();
    if (blockReason) {
      setErrorMessage(blockReason);
      setCanRetry(false);
      return;
    }

    const runId = ++diagnosisRunRef.current;
    setLoading(true);
    aiGuard.startCooldown();
    try {
      const result = await diagnoseGap({
        subject,
        problem: problem.trim(),
        attempt: attempt.trim(),
        tone,
        image: null,
      });

      if (diagnosisRunRef.current !== runId) return;

      aiGuard.consumeCall();

      if (!result.isValidProblem) {
        setClarifyingPrompt(
          result.clarifyingPrompt ??
            'Could you share the specific problem and your reasoning so I can trace the missing prerequisite?',
        );
        return;
      }

      const matchedDemo = DEMO_SCENARIOS.find(
        (d) => d.problem.trim() === problem.trim(),
      );
      if (matchedDemo) {
        const preset = DEMO_SCAFFOLDING[matchedDemo.id];
        if (preset) {
          const fillBranch = (
            branch: typeof result.primary,
            scaffold: typeof preset.primary,
          ) => {
            const r = branch.nodes.find((n) => n.role === 'root');
            if (!r) return;
            if (!r.tryThisAngle) r.tryThisAngle = scaffold.tryThisAngle;
            if (!r.sentenceStarter) r.sentenceStarter = scaffold.sentenceStarter;
            if (!r.quickHint) r.quickHint = scaffold.quickHint;
            if (!r.stuckFollowUp) r.stuckFollowUp = scaffold.stuckFollowUp;
          };
          fillBranch(result.primary, preset.primary);
          fillBranch(result.alternative, preset.alternative);
        }
      }

      const now = new Date().toISOString();
      const newSession: DiagnosticSession = {
        id: createSessionId(),
        createdAt: now,
        updatedAt: now,
        subject,
        problem: problem.trim(),
        attempt: attempt.trim(),
        hasImageAttachment: false,
        parsedLocally: true,
        userConfidence,
        triggeredRuleId: resolveTriggeredRuleId({
          subject,
          problem,
          attempt,
          rootCauseTitle: result.primary.rootCauseTitle,
        }),
        activeBranch: 'primary',
        diagnosis: result,
        repaired: false,
        solvedIndependently: false,
        reasoningVerified: false,
        feynmanAttempts: 0,
        hintsUsed: 0,
      };

      const rootNode =
        result.primary.nodes.find((n) => n.role === 'root') ??
        result.primary.nodes[0];

      setSessions((prev) => [newSession, ...prev]);
      setActiveSessionId(newSession.id);
      setSelectedNodeId(rootNode?.id ?? '');
    } catch (err) {
      if (diagnosisRunRef.current !== runId) return;
      if (err instanceof ApiRequestError) {
        setErrorMessage(err.message);
        setCanRetry(err.retryable);
      } else {
        setErrorMessage('Could not complete the diagnosis. Please retry your request.');
        setCanRetry(true);
      }
    } finally {
      if (diagnosisRunRef.current === runId) {
        setLoading(false);
      }
    }
  };

  const handleSwitchBranch = () => {
    if (!activeSession) return;
    const nextBranchKey =
      activeSession.activeBranch === 'primary' ? 'alternative' : 'primary';
    const nextBranch =
      nextBranchKey === 'alternative'
        ? activeSession.diagnosis.alternative
        : activeSession.diagnosis.primary;
    const nextRoot =
      nextBranch.nodes.find((n) => n.role === 'root') ?? nextBranch.nodes[0];

    updateSession(activeSession.id, (s) => ({
      ...s,
      activeBranch: nextBranchKey,
      repaired: false,
      repairedAt: undefined,
      nextReviewAt: undefined,
      solvedIndependently: false,
      reasoningVerified: false,
      lastFeynmanFeedback: undefined,
      lastSolutionFeedback: undefined,
      transferProblem: undefined,
      transferSolved: false,
      lastTransferText: undefined,
      lastTransferFeedback: undefined,
      updatedAt: new Date().toISOString(),
    }));
    setSelectedNodeId(nextRoot?.id ?? '');
    setToastMessage(
      nextBranchKey === 'alternative'
        ? 'Switched graph to the alternative root cause hypothesis.'
        : 'Switched back to the primary root cause hypothesis.',
    );
  };

  const handleUseHint = () => {
    if (!activeSession) return;
    updateSession(activeSession.id, (s) => ({
      ...s,
      hintsUsed: s.hintsUsed + 1,
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleVerifyFeynman = async (
    explanation: string,
    microConceptText: string,
    tryThisAngleText?: string,
    stuckFollowUp?: string,
  ): Promise<FeynmanCheckResult> => {
    if (!activeSession || !activeBranch) {
      throw new Error('No active diagnostic session.');
    }
    const blockReason = aiGuard.getBlockReason();
    if (blockReason) {
      throw new Error(blockReason);
    }

    const rootNode =
      activeBranch.nodes.find((n) => n.role === 'root') ?? activeBranch.nodes[0];

    aiGuard.startCooldown();
    const result = await verifyFeynmanCheck({
      tone,
      problem: activeSession.problem,
      rootTitle: rootNode.title,
      rootSummary: rootNode.summary,
      microConceptText,
      feynmanPrompt: rootNode.feynmanPrompt ?? '',
      tryThisAngleText,
      stuckFollowUp,
      explanation,
    });
    aiGuard.consumeCall();

    const now = new Date().toISOString();
    const review24h = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    updateSession(activeSession.id, (s) => ({
      ...s,
      feynmanAttempts: s.feynmanAttempts + 1,
      lastFeynmanText: explanation,
      lastFeynmanFeedback: result,
      repaired: s.repaired || result.understood,
      repairedAt: result.understood && !s.repairedAt ? now : s.repairedAt,
      nextReviewAt: result.understood ? review24h : s.nextReviewAt,
      updatedAt: now,
    }));

    if (result.understood) {
      setToastMessage('Prerequisite repaired! Target problem is now unlocked.');
    }

    return result;
  };

  const handleVerifySolution = async (
    solution: string,
  ): Promise<SolutionCheckResult> => {
    if (!activeSession || !activeBranch) {
      throw new Error('No active diagnostic session.');
    }
    const blockReason = aiGuard.getBlockReason();
    if (blockReason) {
      throw new Error(blockReason);
    }

    const rootNode =
      activeBranch.nodes.find((n) => n.role === 'root') ?? activeBranch.nodes[0];

    aiGuard.startCooldown();
    const result = await verifyFinalSolution({
      tone,
      problem: activeSession.problem,
      originalAttempt: activeSession.attempt,
      rootTitle: rootNode.title,
      solution,
    });
    aiGuard.consumeCall();

    const now = new Date().toISOString();
    const review24h = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    updateSession(activeSession.id, (s) => ({
      ...s,
      lastSolutionText: solution,
      lastSolutionFeedback: result,
      solvedIndependently: s.solvedIndependently || result.mastered,
      reasoningVerified: s.reasoningVerified || (result.mastered && result.reasoningValid),
      solvedAt: result.mastered && !s.solvedAt ? now : s.solvedAt,
      nextReviewAt: result.mastered ? review24h : s.nextReviewAt,
      updatedAt: now,
    }));

    if (result.mastered) {
      setToastMessage('Reasoning-Verified Mastery recorded! Review scheduled in 24h.');
    }

    return result;
  };

  const handleGenerateTransfer = async (): Promise<TransferProblem> => {
    if (!activeSession || !activeBranch) {
      throw new Error('No active diagnostic session.');
    }

    const rootNode =
      activeBranch.nodes.find((n) => n.role === 'root') ?? activeBranch.nodes[0];

    const transfer = await generateTransferProblem({
      subject: activeSession.subject,
      problem: activeSession.problem,
      rootTitle: rootNode.title,
      rootSummary: rootNode.summary,
    });

    updateSession(activeSession.id, (s) => ({
      ...s,
      transferProblem: transfer,
      transferSolved: false,
      lastTransferText: '',
      lastTransferFeedback: undefined,
      updatedAt: new Date().toISOString(),
    }));

    return transfer;
  };

  const handleVerifyTransfer = async (
    solution: string,
  ): Promise<SolutionCheckResult> => {
    if (!activeSession || !activeBranch || !activeSession.transferProblem) {
      throw new Error('No active transfer problem.');
    }
    const blockReason = aiGuard.getBlockReason();
    if (blockReason) {
      throw new Error(blockReason);
    }

    const rootNode =
      activeBranch.nodes.find((n) => n.role === 'root') ?? activeBranch.nodes[0];

    aiGuard.startCooldown();
    const result = await verifyFinalSolution({
      tone,
      problem: activeSession.transferProblem.question,
      originalAttempt: 'Transfer mastery check after prerequisite repair.',
      rootTitle: rootNode.title,
      solution,
    });
    aiGuard.consumeCall();

    updateSession(activeSession.id, (s) => ({
      ...s,
      lastTransferText: solution,
      lastTransferFeedback: result,
      transferSolved: s.transferSolved || result.mastered,
      updatedAt: new Date().toISOString(),
    }));

    if (result.mastered) {
      setToastMessage('Transfer problem solved! True mastery confirmed.');
    }

    return result;
  };

  const handleImportSessions = (incoming: DiagnosticSession[]) => {
    setSessions((prev) => mergeSessions(prev, incoming).merged);
    setToastMessage(`Progress synced (${incoming.length} sessions imported).`);
  };

  const handleOpenSession = (sessionId: string) => {
    const target = sessions.find((s) => s.id === sessionId);
    if (!target) return;
    const branch = getActiveBranch(target);
    const defaultNode = target.repaired
      ? branch.nodes.find((n) => n.role === 'target') ?? branch.nodes[0]
      : branch.nodes.find((n) => n.role === 'root') ?? branch.nodes[0];
    setActiveSessionId(target.id);
    setSelectedNodeId(defaultNode?.id ?? '');
    setActiveView('workspace');
  };

  const handleDeleteSession = (sessionId: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    if (activeSessionId === sessionId) {
      setActiveSessionId(null);
      setSelectedNodeId('');
    }
  };

  const handlePassTransferMcq = (optionId: string) => {
    if (!activeSession) return;
    updateSession(activeSession.id, (s) => ({
      ...s,
      transferSolved: true,
      transferMcqSelectedId: optionId,
      updatedAt: new Date().toISOString(),
    }));
    setToastMessage('Transfer challenge passed! Mastery verified in a new context.');
  };

  const handleClearAll = () => {
    setSessions([]);
    setActiveSessionId(null);
    setSelectedNodeId('');
    setWalkthroughActive(false);
    try {
      localStorage.removeItem(STORAGE_SESSIONS_KEY);
    } catch {
      // ignore storage errors
    }
    setToastMessage('Demo data reset — stats cleared cleanly.');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]">
      <TopNav
        activeView={activeView}
        onNavigate={setActiveView}
        onNewDiagnosis={handleNewDiagnosis}
        onLaunchWalkthrough={handleLaunchWalkthrough}
        sessionCount={sessions.length}
      />

      <main
        className={`mx-auto w-full max-w-[1440px] flex-1 px-4 py-4 sm:px-6 sm:py-5 lg:px-8 ${
          walkthroughActive && activeView === 'workspace' && activeSession ? 'pb-36' : ''
        }`}
      >
        {/* Workspace Sub-Toolbar: Tagline + Adaptive Tone Selector */}
        {activeView === 'workspace' && (
          <div className="mb-5 flex flex-col justify-between gap-3 border-b border-slate-200/80 pb-4 md:flex-row md:items-center">
            <div className="min-w-0">
              <p className="font-display text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
                Stop fixing the answer. Fix the broken prerequisite.
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Diagnostic Knowledge Graph · 60-Second Adaptive Socratic Repair
              </p>
            </div>

            <div className="flex flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:gap-3">
              <span className="whitespace-nowrap text-xs font-medium text-slate-600">
                Coaching tone
              </span>
              <ToneSelector tone={tone} onChange={setTone} compact />
            </div>
          </div>
        )}

        {/* VIEW 1: WORKSPACE */}
        {activeView === 'workspace' && !activeSession && (
          <DiagnosticInputPanel
            subject={subject}
            problem={problem}
            attempt={attempt}
            loading={loading}
            loadingStage={LOADING_STAGES[loadingStageIdx]}
            clarifyingPrompt={clarifyingPrompt}
            errorMessage={errorMessage}
            canRetry={canRetry}
            cooldownSecondsLeft={aiGuard.cooldownSecondsLeft}
            limitReached={aiGuard.quota.limitReached}
            userConfidence={userConfidence}
            onUserConfidenceChange={setUserConfidence}
            onSubjectChange={setSubject}
            onProblemChange={(val) => {
              setProblem(val);
              if (clarifyingPrompt) setClarifyingPrompt(null);
            }}
            onAttemptChange={(val) => {
              setAttempt(val);
              if (clarifyingPrompt) setClarifyingPrompt(null);
            }}
            onLoadDemo={handleLoadDemo}
            onSubmit={handleDiagnoseSubmit}
            onRetry={handleDiagnoseSubmit}
          />
        )}

        {activeView === 'workspace' && activeSession && activeBranch && selectedNode && (
          <div className="space-y-5">
            {/* Diagnosis Summary Header Strip + TTS Listen Button */}
            <section
              aria-label="Diagnostic summary"
              className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
            >
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                    <button
                      type="button"
                      onClick={handleEditProblem}
                      className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 transition-colors hover:border-indigo-300 hover:bg-indigo-100 hover:text-indigo-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                    >
                      <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      Back / Edit Problem
                    </button>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="font-medium text-slate-700">
                      {activeSession.subject}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-indigo-800">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      {activeBranch.confidenceScore}% Diagnostic Confidence
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-medium ${
                        activeSession.repaired ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {activeSession.repaired ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          {activeSession.solvedIndependently
                            ? 'Reasoning-Verified Mastery'
                            : 'Target Unlocked'}
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                          {activeBranch.errorType}
                        </>
                      )}
                    </span>
                    <span className="inline-flex items-center rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-800">
                      Parsed Locally • Zero-Spoiler Engine
                    </span>
                    {activeSession.repaired && (() => {
                      const cal = classifyConfidence(activeSession.userConfidence);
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
                  </div>

                  <p className="mt-2 max-w-[78ch] text-sm leading-relaxed text-slate-800">
                    {activeBranch.diagnosisSummary}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <SpeakButton text={activeBranch.diagnosisSummary} label="Listen" />
                  <button
                    type="button"
                    onClick={handleSwitchBranch}
                    className="inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-900 focus-visible:outline-2 focus-visible:outline-indigo-700"
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                    {activeSession.activeBranch === 'primary'
                      ? 'Not my issue? Switch to alternative root'
                      : 'Switch back to primary root'}
                  </button>
                </div>
              </div>

              <DiagnosticTraceDrawer
                session={activeSession}
                branch={activeBranch}
                tone={tone}
                openSignal={traceOpenSignal}
              />
            </section>

            {/* Split-Screen: Graph on Left, Repair Drawer on Right */}
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(340px,1fr)] lg:items-start">
              <KnowledgeGraph
                branch={activeBranch}
                repaired={activeSession.repaired}
                solvedIndependently={activeSession.solvedIndependently}
                selectedNodeId={selectedNode.id}
                onSelectNode={setSelectedNodeId}
                expandPrereqSignal={expandPrereqSignal}
                highlightSection={walkthroughActive && walkthroughStep === 1}
              />

              <RepairDrawer
                session={activeSession}
                branch={activeBranch}
                selectedNode={selectedNode}
                tone={tone}
                cooldownSecondsLeft={aiGuard.cooldownSecondsLeft}
                limitReached={aiGuard.quota.limitReached}
                onSelectNode={setSelectedNodeId}
                onUseHint={handleUseHint}
                onVerifyFeynman={handleVerifyFeynman}
                onVerifySolution={handleVerifySolution}
                onGenerateTransfer={handleGenerateTransfer}
                onVerifyTransfer={handleVerifyTransfer}
                onPassTransferMcq={handlePassTransferMcq}
                onNotify={setToastMessage}
                walkthroughHighlight={
                  walkthroughActive
                    ? walkthroughStep === 2
                      ? 'slider'
                      : walkthroughStep === 3
                        ? 'feynman'
                        : null
                    : null
                }
              />
            </div>
          </div>
        )}

        {/* VIEW 2: IMPACT DASHBOARD */}
        {activeView === 'impact' && (
          <ImpactDashboard
            sessions={sessions}
            onStartNew={handleNewDiagnosis}
            onOpenSession={handleOpenSession}
            onImportSessions={handleImportSessions}
            onClearAll={handleClearAll}
          />
        )}

        {/* VIEW 3: HISTORY */}
        {activeView === 'history' && (
          <HistoryView
            sessions={sessions}
            onOpenSession={handleOpenSession}
            onDeleteSession={handleDeleteSession}
            onClearAll={handleClearAll}
            onStartNew={handleNewDiagnosis}
          />
        )}
      </main>

      <footer className="mt-auto border-t border-slate-200/80 bg-white py-4">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:px-6 lg:px-8">
          <span>TraceMind · Misconception &amp; Prerequisite Diagnostic Engine</span>
          <span>SLAY HACKS 2026 · Instant local diagnosis • Zero spoilers</span>
        </div>
      </footer>

      {walkthroughActive && activeView === 'workspace' && activeSession && (
        <JudgeWalkthroughStrip
          activeStep={walkthroughStep}
          repaired={activeSession.repaired}
          onSelectStep={handleSelectWalkthroughStep}
          onOpenHeatmap={handleOpenHeatmap}
          onDismiss={() => setWalkthroughActive(false)}
        />
      )}

      <Toast message={toastMessage} onDismiss={() => setToastMessage(null)} />
    </div>
  );
}
