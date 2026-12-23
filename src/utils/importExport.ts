import type { DiagnosticSession, Subject } from '../types';
import { computeImpactMetrics, getActiveBranch } from './metrics';
import { parseDiagnosisPayload } from './schema';

const VALID_SUBJECTS = new Set<Subject>([
  'Math',
  'Physics',
  'Computer Science',
  'Biology',
  'Economics',
  'Other',
]);

const MAX_IMPORT_SESSIONS = 200;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asIso(value: unknown, fallback: string): string {
  if (typeof value === 'string' && !Number.isNaN(Date.parse(value))) {
    return value;
  }
  return fallback;
}

/**
 * Safely migrates & normalizes an older or imported session object
 * so missing newer fields (spaced repetition, reasoning verification, transfer)
 * never break rendering.
 */
export function normalizeLoadedSession(raw: unknown): DiagnosticSession | null {
  if (!isRecord(raw)) return null;
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim().slice(0, 120) : null;
  const problem = typeof raw.problem === 'string' ? raw.problem.trim().slice(0, 2500) : '';
  const attempt = typeof raw.attempt === 'string' ? raw.attempt.trim().slice(0, 2500) : '';
  if (!id || (!problem && !attempt)) return null;

  let diagnosis;
  try {
    diagnosis = parseDiagnosisPayload(raw.diagnosis);
  } catch {
    return null;
  }
  if (!diagnosis.isValidProblem) return null;

  const subjectRaw = typeof raw.subject === 'string' ? (raw.subject as Subject) : 'Other';
  const subject: Subject = VALID_SUBJECTS.has(subjectRaw) ? subjectRaw : 'Other';
  const now = new Date().toISOString();
  const createdAt = asIso(raw.createdAt, now);
  const updatedAt = asIso(raw.updatedAt, createdAt);
  const repaired = Boolean(raw.repaired);
  const solvedIndependently = Boolean(raw.solvedIndependently);
  const repairedAt = raw.repairedAt ? asIso(raw.repairedAt, updatedAt) : undefined;
  const solvedAt = raw.solvedAt ? asIso(raw.solvedAt, updatedAt) : undefined;

  let nextReviewAt = raw.nextReviewAt ? asIso(raw.nextReviewAt, updatedAt) : undefined;
  if (!nextReviewAt && repaired) {
    const baseTime = Date.parse(solvedAt || repairedAt || updatedAt);
    nextReviewAt = new Date(baseTime + 24 * 60 * 60 * 1000).toISOString();
  }

  return {
    id,
    createdAt,
    updatedAt,
    subject,
    problem,
    attempt,
    hasImageAttachment: Boolean(raw.hasImageAttachment),
    activeBranch: raw.activeBranch === 'alternative' ? 'alternative' : 'primary',
    diagnosis,
    repaired,
    repairedAt,
    nextReviewAt,
    solvedIndependently,
    reasoningVerified:
      typeof raw.reasoningVerified === 'boolean' ? raw.reasoningVerified : solvedIndependently,
    solvedAt,
    feynmanAttempts:
      typeof raw.feynmanAttempts === 'number' && Number.isFinite(raw.feynmanAttempts)
        ? Math.max(0, Math.floor(raw.feynmanAttempts))
        : 0,
    hintsUsed:
      typeof raw.hintsUsed === 'number' && Number.isFinite(raw.hintsUsed)
        ? Math.max(0, Math.floor(raw.hintsUsed))
        : 0,
    lastFeynmanText: typeof raw.lastFeynmanText === 'string' ? raw.lastFeynmanText : undefined,
    lastFeynmanFeedback: isRecord(raw.lastFeynmanFeedback)
      ? (raw.lastFeynmanFeedback as unknown as DiagnosticSession['lastFeynmanFeedback'])
      : undefined,
    lastSolutionText: typeof raw.lastSolutionText === 'string' ? raw.lastSolutionText : undefined,
    lastSolutionFeedback: isRecord(raw.lastSolutionFeedback)
      ? (raw.lastSolutionFeedback as unknown as DiagnosticSession['lastSolutionFeedback'])
      : undefined,
    transferProblem: isRecord(raw.transferProblem)
      ? (raw.transferProblem as unknown as DiagnosticSession['transferProblem'])
      : undefined,
    transferSolved: Boolean(raw.transferSolved),
    transferMcqSelectedId:
      typeof raw.transferMcqSelectedId === 'string' ? raw.transferMcqSelectedId : undefined,
    parsedLocally: typeof raw.parsedLocally === 'boolean' ? raw.parsedLocally : undefined,
    userConfidence:
      typeof raw.userConfidence === 'number' && Number.isFinite(raw.userConfidence)
        ? Math.max(10, Math.min(100, Math.round(raw.userConfidence)))
        : undefined,
    triggeredRuleId:
      typeof raw.triggeredRuleId === 'string' ? raw.triggeredRuleId.slice(0, 80) : undefined,
    lastTransferText: typeof raw.lastTransferText === 'string' ? raw.lastTransferText : undefined,
    lastTransferFeedback: isRecord(raw.lastTransferFeedback)
      ? (raw.lastTransferFeedback as unknown as DiagnosticSession['lastTransferFeedback'])
      : undefined,
  };
}

export function loadSessionsSafely(rawJson: string | null): DiagnosticSession[] {
  if (!rawJson) return [];
  try {
    const parsed = JSON.parse(rawJson);
    if (!Array.isArray(parsed)) return [];
    const results: DiagnosticSession[] = [];
    for (const item of parsed.slice(0, MAX_IMPORT_SESSIONS)) {
      const normalized = normalizeLoadedSession(item);
      if (normalized) results.push(normalized);
    }
    return results;
  } catch {
    return [];
  }
}

export function formatProgressExportJson(sessions: DiagnosticSession[]): string {
  const metrics = computeImpactMetrics(sessions);
  return JSON.stringify(
    {
      schemaVersion: 2,
      exportedAt: new Date().toISOString(),
      product: 'TraceMind',
      metrics,
      sessions,
    },
    null,
    2,
  );
}

export function parseImportedProgressJson(rawJson: string): {
  sessions: DiagnosticSession[];
  skipped: number;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('This file is not valid JSON. Please select a TraceMind progress export.');
  }

  let candidateList: unknown[];
  if (Array.isArray(parsed)) {
    candidateList = parsed;
  } else if (isRecord(parsed) && Array.isArray(parsed.sessions)) {
    candidateList = parsed.sessions;
  } else {
    throw new Error('Missing "sessions" list. Please import a file exported from TraceMind.');
  }

  const sessions: DiagnosticSession[] = [];
  let skipped = 0;
  for (const item of candidateList.slice(0, MAX_IMPORT_SESSIONS)) {
    const normalized = normalizeLoadedSession(item);
    if (normalized) {
      sessions.push(normalized);
    } else {
      skipped += 1;
    }
  }

  if (sessions.length === 0 && candidateList.length > 0) {
    throw new Error(
      'No compatible TraceMind sessions were found in this file. Note: summary-only exports from older builds cannot restore full graphs.',
    );
  }

  return { sessions, skipped };
}

export function mergeSessions(
  existing: DiagnosticSession[],
  incoming: DiagnosticSession[],
): { merged: DiagnosticSession[]; added: number; updated: number } {
  const map = new Map<string, DiagnosticSession>();
  for (const s of existing) {
    map.set(s.id, s);
  }

  let added = 0;
  let updated = 0;
  for (const s of incoming) {
    const prev = map.get(s.id);
    if (!prev) {
      map.set(s.id, s);
      added += 1;
    } else if (Date.parse(s.updatedAt) >= Date.parse(prev.updatedAt)) {
      map.set(s.id, s);
      updated += 1;
    }
  }

  const merged = Array.from(map.values()).sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  );
  return { merged, added, updated };
}

export function formatTeacherSummary(sessions: DiagnosticSession[]): string {
  const metrics = computeImpactMetrics(sessions);
  const rootCounts = new Map<string, number>();
  for (const s of sessions) {
    const title = getActiveBranch(s).rootCauseTitle;
    rootCounts.set(title, (rootCounts.get(title) ?? 0) + 1);
  }
  const topRoots = Array.from(rootCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const reasoningVerifiedCount = sessions.filter(
    (s) => s.solvedIndependently && (s.reasoningVerified ?? true),
  ).length;
  const transferVerifiedCount = sessions.filter((s) => s.transferSolved).length;

  const lines: string[] = [
    'TRACEMIND — TEACHER & CLASSROOM DIAGNOSTIC SUMMARY',
    `Generated: ${new Date().toLocaleString()}`,
    '====================================================',
    '',
    '1. KEY OUTCOMES',
    `   - Total Gaps Diagnosed: ${metrics.totalDiagnosed}`,
    `   - Root Prerequisites Repaired: ${metrics.totalRepaired} (${metrics.repairRatePercent}%)`,
    `   - Independent Solve Rate (after Micro-Repair): ${metrics.independentSolveRatePercent}% (${metrics.totalSolvedIndependently}/${metrics.totalDiagnosed})`,
    `   - Reasoning-Verified Masteries: ${reasoningVerifiedCount}`,
    `   - Transfer Problems Passed: ${transferVerifiedCount}`,
    '',
    '2. MOST FREQUENT ROOT CAUSES (TOP RED NODES)',
  ];

  if (topRoots.length === 0) {
    lines.push('   - None recorded yet.');
  } else {
    topRoots.forEach(([title, count], i) => {
      lines.push(`   ${i + 1}. ${title} (${count} ${count === 1 ? 'session' : 'sessions'})`);
    });
  }

  lines.push(
    '',
    '3. ERROR TYPE BREAKDOWN',
    ...metrics.errorBreakdown.map(
      (e) => `   - ${e.errorType}: ${e.count} (${e.percent}%)`,
    ),
    '',
    '4. SUBJECT SNAPSHOT',
  );

  if (metrics.subjectBreakdown.length === 0) {
    lines.push('   - None recorded yet.');
  } else {
    metrics.subjectBreakdown.forEach((sb) => {
      lines.push(
        `   - ${sb.subject}: ${sb.diagnosed} diagnosed · ${sb.repaired} repaired · ${sb.solved} solved`,
      );
    });
  }

  return lines.join('\n');
}
