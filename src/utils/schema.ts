import type {
  DiagnosisPayload,
  DiagnosticBranch,
  DiagnosticEdgeData,
  DiagnosticNodeData,
  ErrorType,
  FeynmanCheckResult,
  NodeRole,
  SolutionCheckResult,
  ToneCopy,
} from '../types';

const VALID_ERROR_TYPES = new Set<ErrorType>([
  'Conceptual Misconception',
  'Missing Prerequisite',
  'Procedural Slip',
]);

const VALID_ROLES = new Set<NodeRole>(['root', 'bridge', 'support', 'target']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value.trim() : fallback;
}

function asClampedScore(value: unknown, fallback = 75): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function normalizeErrorType(value: unknown): ErrorType {
  if (typeof value === 'string' && VALID_ERROR_TYPES.has(value as ErrorType)) {
    return value as ErrorType;
  }
  return 'Conceptual Misconception';
}

function normalizeToneField(raw: unknown): ToneCopy | undefined {
  if (typeof raw === 'string') {
    const text = raw.trim();
    return text ? { mentor: text, visual: text, coach: text } : undefined;
  }
  if (isRecord(raw)) {
    const mentor = asString(raw.mentor);
    const visual = asString(raw.visual);
    const coach = asString(raw.coach);
    if (mentor || visual || coach) {
      return {
        mentor: mentor || visual || coach,
        visual: visual || mentor || coach,
        coach: coach || mentor || visual,
      };
    }
  }
  return undefined;
}

function normalizeNode(raw: unknown, idx: number): DiagnosticNodeData | null {
  if (!isRecord(raw)) return null;
  const id = asString(raw.id, `node-${idx}`);
  const title = asString(raw.title);
  if (!title) return null;

  const roleRaw = asString(raw.role, idx === 0 ? 'root' : 'bridge');
  const role: NodeRole = VALID_ROLES.has(roleRaw as NodeRole)
    ? (roleRaw as NodeRole)
    : 'bridge';

  const levelNum = typeof raw.level === 'number' ? raw.level : role === 'root' ? 0 : role === 'target' ? 2 : 1;
  const level = Math.max(0, Math.min(2, Math.round(levelNum)));

  const microConcept = normalizeToneField(raw.microConcept);
  const tryThisAngle = normalizeToneField(raw.tryThisAngle);
  const sentenceStarter = normalizeToneField(raw.sentenceStarter);
  const quickHint = normalizeToneField(raw.quickHint);

  let hints: [string, string] | undefined;
  if (Array.isArray(raw.hints) && raw.hints.length > 0) {
    const h1 = asString(raw.hints[0]);
    const h2 = asString(raw.hints[1], h1);
    if (h1) hints = [h1, h2 || h1];
  }

  return {
    id,
    title,
    shortLabel: asString(raw.shortLabel, title.slice(0, 28)),
    role,
    level,
    summary: asString(raw.summary, 'Key concept in this reasoning chain.'),
    whyItMatters: asString(raw.whyItMatters, 'Connects directly to solving the target problem.'),
    microConcept,
    feynmanPrompt: asString(raw.feynmanPrompt) || undefined,
    tryThisAngle,
    sentenceStarter,
    quickHint,
    stuckFollowUp: asString(raw.stuckFollowUp) || undefined,
    hints,
  };
}

function normalizeBranch(raw: unknown, fallbackLabel: string): DiagnosticBranch | null {
  if (!isRecord(raw)) return null;
  const rawNodes = Array.isArray(raw.nodes) ? raw.nodes : [];
  const nodes: DiagnosticNodeData[] = [];
  const seenIds = new Set<string>();

  rawNodes.forEach((n, idx) => {
    const parsed = normalizeNode(n, idx);
    if (parsed && !seenIds.has(parsed.id)) {
      seenIds.add(parsed.id);
      nodes.push(parsed);
    }
  });

  if (nodes.length < 3) return null;

  // Guarantee exactly one root and one target node.
  if (!nodes.some((n) => n.role === 'root')) {
    nodes[0].role = 'root';
    nodes[0].level = 0;
  }
  if (!nodes.some((n) => n.role === 'target')) {
    nodes[nodes.length - 1].role = 'target';
    nodes[nodes.length - 1].level = 2;
  }
  if (!nodes.some((n) => n.role === 'bridge')) {
    const mid = nodes.find((n) => n.role !== 'root' && n.role !== 'target');
    if (mid) {
      mid.role = 'bridge';
      mid.level = 1;
    }
  }

  const rootNode = nodes.find((n) => n.role === 'root')!;
  const bridgeNode = nodes.find((n) => n.role === 'bridge')!;
  const targetNode = nodes.find((n) => n.role === 'target')!;

  if (!rootNode.microConcept) {
    rootNode.microConcept = {
      mentor: rootNode.summary,
      visual: rootNode.summary,
      coach: rootNode.summary,
    };
  }
  if (!rootNode.feynmanPrompt) {
    rootNode.feynmanPrompt = `In your own words, explain how "${rootNode.title}" works and how it applies here without jumping to the final answer.`;
  }
  if (!rootNode.hints) {
    rootNode.hints = [
      `Focus on the core rule behind ${rootNode.title} before checking the final problem.`,
      `Try contrasting what stays constant versus what changes in ${rootNode.title}.`,
    ];
  }

  const rawEdges = Array.isArray(raw.edges) ? raw.edges : [];
  const edges: DiagnosticEdgeData[] = [];
  const edgeKeys = new Set<string>();

  for (const e of rawEdges) {
    if (!isRecord(e)) continue;
    const from = asString(e.from);
    const to = asString(e.to);
    if (!from || !to || from === to || !seenIds.has(from) || !seenIds.has(to)) continue;
    const key = `${from}->${to}`;
    if (edgeKeys.has(key)) continue;
    edgeKeys.add(key);
    edges.push({ from, to, label: asString(e.label) || undefined });
  }

  // Ensure connectivity fallback from root -> bridge -> target if edges are missing/broken.
  if (edges.length < 2) {
    edges.length = 0;
    edges.push(
      { from: rootNode.id, to: bridgeNode.id, label: 'supports' },
      { from: bridgeNode.id, to: targetNode.id, label: 'unlocks' },
    );
  }

  const diagnosisSummary = asString(raw.diagnosisSummary);
  if (!diagnosisSummary) return null;

  return {
    label: asString(raw.label, fallbackLabel),
    errorType: normalizeErrorType(raw.errorType),
    confidenceScore: asClampedScore(raw.confidenceScore, 84),
    diagnosisSummary,
    rootCauseTitle: asString(raw.rootCauseTitle, rootNode.title),
    nodes,
    edges,
  };
}

export function extractJsonString(rawText: string): string {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return candidate.slice(firstBrace, lastBrace + 1);
  }
  return candidate;
}

export function parseDiagnosisPayload(raw: unknown): DiagnosisPayload {
  if (!isRecord(raw)) {
    throw new Error('Diagnostic response was not a valid JSON object.');
  }

  if (raw.isValidProblem === false) {
    const clarifyingPrompt =
      asString(raw.clarifyingPrompt) ||
      'Could you share the specific question you are solving and the reasoning you tried so far?';
    return {
      isValidProblem: false,
      clarifyingPrompt,
      primary: {
        label: 'Primary',
        errorType: 'Conceptual Misconception',
        confidenceScore: 0,
        diagnosisSummary: '',
        rootCauseTitle: '',
        nodes: [],
        edges: [],
      },
      alternative: {
        label: 'Alternative',
        errorType: 'Missing Prerequisite',
        confidenceScore: 0,
        diagnosisSummary: '',
        rootCauseTitle: '',
        nodes: [],
        edges: [],
      },
    };
  }

  const primary = normalizeBranch(raw.primary, 'Primary Diagnosis');
  if (!primary) {
    throw new Error('Primary diagnostic graph was incomplete.');
  }

  const alternative = normalizeBranch(raw.alternative, 'Alternative Root Cause') ?? {
    ...primary,
    label: 'Alternative Root Cause',
    confidenceScore: Math.max(40, primary.confidenceScore - 18),
  };

  return {
    isValidProblem: true,
    primary,
    alternative,
  };
}

export function parseFeynmanResult(raw: unknown): FeynmanCheckResult {
  if (!isRecord(raw)) {
    throw new Error('Verification response was not a valid JSON object.');
  }
  const feedback = asString(raw.feedback);
  if (!feedback) {
    throw new Error('Verification feedback was empty.');
  }
  const parroted = Boolean(raw.parroted);
  const isStuck = !parroted && Boolean(raw.isStuck);
  const overlapNum =
    typeof raw.overlapPercent === 'number' && Number.isFinite(raw.overlapPercent)
      ? Math.max(0, Math.min(100, Math.round(raw.overlapPercent)))
      : undefined;
  return {
    understood: parroted || isStuck ? false : Boolean(raw.understood),
    parroted,
    isStuck,
    overlapPercent: overlapNum,
    score: isStuck
      ? 0
      : parroted
        ? Math.min(40, asClampedScore(raw.score, 25))
        : asClampedScore(raw.score, raw.understood ? 88 : 52),
    feedback,
    nextNudge: asString(raw.nextNudge) || undefined,
  };
}

export function parseSolutionResult(raw: unknown): SolutionCheckResult {
  if (!isRecord(raw)) {
    throw new Error('Solution verification response was not a valid JSON object.');
  }
  const feedback = asString(raw.feedback);
  if (!feedback) {
    throw new Error('Solution feedback was empty.');
  }
  const reasoningValid =
    typeof raw.reasoningValid === 'boolean' ? raw.reasoningValid : Boolean(raw.mastered);
  // Enforce reasoning-verified mastery: never award mastery without valid reasoning.
  const mastered = Boolean(raw.mastered) && reasoningValid;
  return {
    mastered,
    reasoningValid,
    score: asClampedScore(raw.score, mastered ? 94 : 58),
    feedback,
    keyTakeaway:
      asString(raw.keyTakeaway) ||
      'Strengthening the foundational rule makes the target problem much clearer to solve independently.',
    nextNudge: asString(raw.nextNudge) || undefined,
  };
}

export function parseTransferProblem(raw: unknown): {
  title: string;
  question: string;
  conceptFocus: string;
  hint: string;
} {
  if (!isRecord(raw)) {
    throw new Error('Transfer problem response was not a valid JSON object.');
  }
  const question = asString(raw.question);
  if (!question) {
    throw new Error('Generated transfer problem was empty.');
  }
  return {
    title: asString(raw.title, 'Transfer Check'),
    question,
    conceptFocus: asString(raw.conceptFocus, 'Same foundational concept in a new context.'),
    hint: asString(raw.hint, 'Apply the exact same rule you just repaired before computing values.'),
  };
}
