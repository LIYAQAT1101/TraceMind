import type {
  AdaptiveTone,
  DiagnosisPayload,
  FeynmanCheckResult,
  SolutionCheckResult,
  Subject,
  TransferProblem,
} from '../types';
import {
  diagnoseLocally,
  generateTransferLocally,
  verifyFeynmanLocally,
  verifySolutionLocally,
} from '../utils/localDiagnosticEngine';

export class ApiRequestError extends Error {
  readonly retryable: boolean;
  readonly status: number;

  constructor(message: string, status: number, retryable = true) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.retryable = retryable;
  }
}

export async function diagnoseGap(params: {
  subject: Subject;
  problem: string;
  attempt: string;
  tone?: AdaptiveTone;
  image?: { mimeType: string; base64: string } | null;
}): Promise<DiagnosisPayload> {
  return diagnoseLocally({
    subject: params.subject,
    problem: params.problem,
    attempt: params.attempt,
    hasImage: Boolean(params.image),
  });
}

export async function verifyFeynmanCheck(params: {
  tone: AdaptiveTone;
  problem: string;
  rootTitle: string;
  rootSummary: string;
  microConceptText: string;
  feynmanPrompt: string;
  tryThisAngleText?: string;
  stuckFollowUp?: string;
  explanation: string;
}): Promise<FeynmanCheckResult> {
  try {
    return verifyFeynmanLocally({
      tone: params.tone,
      problem: params.problem,
      rootTitle: params.rootTitle,
      microConceptText: params.microConceptText,
      stuckFollowUp: params.stuckFollowUp,
      explanation: params.explanation,
    });
  } catch (err) {
    throw new ApiRequestError(
      err instanceof Error ? err.message : 'Please write a short explanation in your own words.',
      400,
      false,
    );
  }
}

export async function verifyFinalSolution(params: {
  tone: AdaptiveTone;
  problem: string;
  originalAttempt: string;
  rootTitle: string;
  solution: string;
}): Promise<SolutionCheckResult> {
  try {
    return verifySolutionLocally({
      tone: params.tone,
      rootTitle: params.rootTitle,
      solution: params.solution,
    });
  } catch (err) {
    throw new ApiRequestError(
      err instanceof Error ? err.message : 'Please share your answer and reasoning.',
      400,
      false,
    );
  }
}

export async function generateTransferProblem(params: {
  subject: Subject;
  problem: string;
  rootTitle: string;
  rootSummary: string;
}): Promise<TransferProblem> {
  return generateTransferLocally({
    subject: params.subject,
    rootTitle: params.rootTitle,
  });
}
