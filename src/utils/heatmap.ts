import type { AdaptiveTone, DiagnosticBranch, DiagnosticSession } from '../types';
import { TONE_OPTIONS } from '../data/demos';
import {
  clampConfidence,
  classifyConfidence,
  resolveTriggeredRuleId,
} from './calibration';

export interface ConfidenceAccuracyMatrix {
  total: number;
  criticalBlindspots: DiagnosticSession[];
  conceptGaps: DiagnosticSession[];
  verifiedMastery: DiagnosticSession[];
  luckyGuesses: DiagnosticSession[];
}

export function computeConfidenceAccuracyMatrix(
  sessions: DiagnosticSession[],
): ConfidenceAccuracyMatrix {
  const criticalBlindspots: DiagnosticSession[] = [];
  const conceptGaps: DiagnosticSession[] = [];
  const verifiedMastery: DiagnosticSession[] = [];
  const luckyGuesses: DiagnosticSession[] = [];

  for (const session of sessions) {
    const highConfidence = classifyConfidence(session.userConfidence).isBlindspot;
    const correctTransfer = Boolean(session.transferSolved);

    if (highConfidence && !correctTransfer) {
      criticalBlindspots.push(session);
    } else if (!highConfidence && !correctTransfer) {
      conceptGaps.push(session);
    } else if (highConfidence && correctTransfer) {
      verifiedMastery.push(session);
    } else {
      luckyGuesses.push(session);
    }
  }

  return {
    total: sessions.length,
    criticalBlindspots,
    conceptGaps,
    verifiedMastery,
    luckyGuesses,
  };
}

export interface DiagnosticReportPayload {
  timestamp: string;
  subject: string;
  ruleId: string;
  confidenceScore: number;
  classification: 'Critical Blindspot' | 'Concept Gap';
  brokenPrerequisite: string;
  feynmanExplanation: string;
  transferPassed: boolean;
  coachingTone: string;
}

export function buildDiagnosticReportPayload(
  session: DiagnosticSession,
  branch: DiagnosticBranch,
  tone: AdaptiveTone,
): DiagnosticReportPayload {
  const rootNode = branch.nodes.find((n) => n.role === 'root') ?? branch.nodes[0];
  const confidenceScore = clampConfidence(session.userConfidence);
  const cal = classifyConfidence(confidenceScore);
  const ruleId =
    session.triggeredRuleId ||
    resolveTriggeredRuleId({
      subject: session.subject,
      problem: session.problem,
      attempt: session.attempt,
      rootCauseTitle: branch.rootCauseTitle,
    });
  const coachingTone = TONE_OPTIONS.find((t) => t.id === tone)?.label ?? 'Encouraging Mentor';

  return {
    timestamp: session.updatedAt || session.createdAt || new Date().toISOString(),
    subject: session.subject,
    ruleId,
    confidenceScore,
    classification: cal.isBlindspot ? 'Critical Blindspot' : 'Concept Gap',
    brokenPrerequisite: rootNode?.title ?? branch.rootCauseTitle,
    feynmanExplanation: session.lastFeynmanText?.trim() ?? '',
    transferPassed: Boolean(session.transferSolved),
    coachingTone,
  };
}

export function formatDiagnosticReportFilename(subject: string, ruleId: string): string {
  const cleanSubject = subject.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'session';
  const cleanRule = ruleId.toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-|-$/g, '') || 'rule';
  return `tracemind-report-${cleanSubject}-${cleanRule}.json`;
}
