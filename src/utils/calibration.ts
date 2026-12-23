import type { Subject } from '../types';

export const DEFAULT_USER_CONFIDENCE = 60;
export const BLINDSPOT_THRESHOLD = 70;

export interface ConfidenceClassification {
  value: number;
  isBlindspot: boolean;
  shortKind: 'Blindspot' | 'Gap';
  label: 'Critical Blindspot Repaired' | 'Concept Gap Filled';
}

export function clampConfidence(value: number | undefined): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_USER_CONFIDENCE;
  }
  return Math.max(10, Math.min(100, Math.round(value)));
}

export function classifyConfidence(value: number | undefined): ConfidenceClassification {
  const safeValue = clampConfidence(value);
  const isBlindspot = safeValue >= BLINDSPOT_THRESHOLD;
  return {
    value: safeValue,
    isBlindspot,
    shortKind: isBlindspot ? 'Blindspot' : 'Gap',
    label: isBlindspot ? 'Critical Blindspot Repaired' : 'Concept Gap Filled',
  };
}

export function resolveTriggeredRuleId(params: {
  subject: Subject;
  problem: string;
  attempt: string;
  rootCauseTitle?: string;
}): string {
  const combined = `${params.problem} ${params.attempt} ${params.rootCauseTitle ?? ''}`.toLowerCase();

  if (
    params.subject === 'Physics' &&
    /\b(ball|thrown|peak|highest point|velocity.*acceleration|15\s*m\/s)\b/.test(combined)
  ) {
    return 'kinematics_peak_v0';
  }
  if (
    params.subject === 'Computer Science' &&
    /\b(recurs|factorial|base case|recursionerror|stack)\b/.test(combined)
  ) {
    return 'recursion_base_case';
  }
  if (
    params.subject === 'Economics' &&
    /\b(demand|supply|coffee|frost|shift|movement|curve)\b/.test(combined)
  ) {
    return 'economics_shift_vs_movement';
  }
  if (/\b(?:distribut|parenthes|expand|factor)|\d\s*\(/.test(combined)) {
    return 'distributive_property_grouping';
  }
  return 'custom_keyword_match';
}

export interface BallKinematicsState {
  time: number;
  velocity: number;
  acceleration: number;
  phase: 'Rising' | 'At Peak' | 'Falling';
}

export function computeBallKinematics(rawTime: number): BallKinematicsState {
  const time = Math.max(0, Math.min(3, Math.round(rawTime * 10) / 10));
  const rawVelocity = 15 - 9.8 * time;
  const velocity = Math.abs(rawVelocity) < 0.05 ? 0 : Math.round(rawVelocity * 10) / 10;
  const acceleration = -9.8;
  const phase: BallKinematicsState['phase'] =
    Math.abs(rawVelocity) <= 0.5 ? 'At Peak' : rawVelocity > 0 ? 'Rising' : 'Falling';

  return { time, velocity, acceleration, phase };
}

export function formatAntiParrotStatus(feedback?: {
  understood?: boolean;
  parroted?: boolean;
  isStuck?: boolean;
  overlapPercent?: number;
}): string {
  if (!feedback) return 'Standby · Awaiting own-words check';
  if (feedback.isStuck) return 'Blocked · Vague or stuck response';
  if (feedback.parroted) {
    return typeof feedback.overlapPercent === 'number'
      ? `Rejected · High overlap (${feedback.overlapPercent}%)`
      : 'Rejected · Verbatim / high overlap detected';
  }
  if (feedback.understood) return 'Passed · Original phrasing verified';
  return 'Needs refinement · Missing concept keyword or length';
}
