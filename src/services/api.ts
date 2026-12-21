import type {
  AdaptiveTone,
  DiagnosisPayload,
  FeynmanCheckResult,
  SolutionCheckResult,
  Subject,
  TransferProblem,
} from '../types';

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

async function postJson<T>(
  url: string,
  body: Record<string, unknown>,
  timeoutMs = 40000,
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const msg =
        data && typeof data.error === 'string'
          ? data.error
          : `Request failed (${response.status}). Please try again.`;
      const retryable =
        data && typeof data.retryable === 'boolean' ? data.retryable : response.status >= 500;
      throw new ApiRequestError(msg, response.status, retryable);
    }

    if (!data) {
      throw new ApiRequestError('Received an empty response from the server.', 502, true);
    }
    return data as T;
  } catch (err) {
    if (err instanceof ApiRequestError) throw err;
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiRequestError(
        'The diagnosis took too long to respond. Click Retry Request to try again.',
        504,
        true,
      );
    }
    throw new ApiRequestError(
      'Unable to reach the TraceMind server. Check your connection and retry.',
      0,
      true,
    );
  } finally {
    clearTimeout(timeout);
  }
}

export async function diagnoseGap(params: {
  subject: Subject;
  problem: string;
  attempt: string;
  tone?: AdaptiveTone;
  image?: { mimeType: string; base64: string } | null;
}): Promise<DiagnosisPayload> {
  return postJson<DiagnosisPayload>('/api/diagnose', params, 40000);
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
  return postJson<FeynmanCheckResult>('/api/verify-feynman', params, 25000);
}

export async function verifyFinalSolution(params: {
  tone: AdaptiveTone;
  problem: string;
  originalAttempt: string;
  rootTitle: string;
  solution: string;
}): Promise<SolutionCheckResult> {
  return postJson<SolutionCheckResult>('/api/verify-solution', params, 25000);
}

export async function generateTransferProblem(params: {
  subject: Subject;
  problem: string;
  rootTitle: string;
  rootSummary: string;
}): Promise<TransferProblem> {
  return postJson<TransferProblem>('/api/transfer-problem', params, 30000);
}
