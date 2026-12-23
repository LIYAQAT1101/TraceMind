export type Subject =
  | 'Math'
  | 'Physics'
  | 'Computer Science'
  | 'Biology'
  | 'Economics'
  | 'Other';

export type AdaptiveTone = 'mentor' | 'visual' | 'coach';

export type ErrorType =
  | 'Conceptual Misconception'
  | 'Missing Prerequisite'
  | 'Procedural Slip';

export type NodeRole = 'root' | 'bridge' | 'support' | 'target';

export type NodeStatus =
  | 'broken'
  | 'shaky'
  | 'stable'
  | 'locked'
  | 'unlocked'
  | 'repaired'
  | 'mastered';

export interface ToneCopy {
  mentor: string;
  visual: string;
  coach: string;
}

export interface DiagnosticNodeData {
  id: string;
  title: string;
  shortLabel: string;
  role: NodeRole;
  level: number; // 0 = foundational root, 1 = intermediate bridge, 2 = target problem
  summary: string;
  whyItMatters: string;
  microConcept?: ToneCopy;
  feynmanPrompt?: string;
  tryThisAngle?: ToneCopy;
  sentenceStarter?: ToneCopy;
  quickHint?: ToneCopy;
  stuckFollowUp?: string;
  hints?: [string, string];
}

export interface DiagnosticEdgeData {
  from: string;
  to: string;
  label?: string;
}

export interface DiagnosticBranch {
  label: string;
  errorType: ErrorType;
  confidenceScore: number;
  diagnosisSummary: string;
  rootCauseTitle: string;
  nodes: DiagnosticNodeData[];
  edges: DiagnosticEdgeData[];
}

export interface DiagnosisPayload {
  isValidProblem: boolean;
  clarifyingPrompt?: string;
  primary: DiagnosticBranch;
  alternative: DiagnosticBranch;
}

export interface UploadedImage {
  dataUrl: string;
  base64: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  name: string;
  sizeBytes: number;
}

export interface TransferProblem {
  title: string;
  question: string;
  conceptFocus: string;
  hint: string;
}

export interface FeynmanCheckResult {
  understood: boolean;
  parroted?: boolean;
  isStuck?: boolean;
  overlapPercent?: number;
  score: number;
  feedback: string;
  nextNudge?: string;
}

export interface SolutionCheckResult {
  mastered: boolean;
  reasoningValid: boolean;
  score: number;
  feedback: string;
  keyTakeaway: string;
  nextNudge?: string;
}

export interface DiagnosticSession {
  id: string;
  createdAt: string;
  updatedAt: string;
  subject: Subject;
  problem: string;
  attempt: string;
  hasImageAttachment?: boolean;
  activeBranch: 'primary' | 'alternative';
  diagnosis: DiagnosisPayload;
  repaired: boolean;
  repairedAt?: string;
  nextReviewAt?: string;
  solvedIndependently: boolean;
  reasoningVerified?: boolean;
  solvedAt?: string;
  feynmanAttempts: number;
  hintsUsed: number;
  lastFeynmanText?: string;
  lastFeynmanFeedback?: FeynmanCheckResult;
  lastSolutionText?: string;
  lastSolutionFeedback?: SolutionCheckResult;
  transferProblem?: TransferProblem;
  transferSolved?: boolean;
  transferMcqSelectedId?: string;
  parsedLocally?: boolean;
  userConfidence?: number;
  triggeredRuleId?: string;
  lastTransferText?: string;
  lastTransferFeedback?: SolutionCheckResult;
}

export interface DemoScenario {
  id: string;
  subject: Subject;
  title: string;
  subtitle: string;
  problem: string;
  attempt: string;
}

export interface ImpactMetrics {
  totalDiagnosed: number;
  totalRepaired: number;
  totalSolvedIndependently: number;
  totalTransferPassed: number;
  subjectsDiagnosed: number;
  repairRatePercent: number;
  independentSolveRatePercent: number;
  avgConfidence: number;
  avgFeynmanAttempts: number;
  totalHintsUsed: number;
  errorBreakdown: {
    errorType: ErrorType;
    count: number;
    percent: number;
  }[];
  subjectBreakdown: {
    subject: Subject;
    diagnosed: number;
    repaired: number;
    solved: number;
  }[];
}
