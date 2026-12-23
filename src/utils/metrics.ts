import type { DiagnosticSession, ErrorType, ImpactMetrics, Subject } from '../types';

const ALL_ERROR_TYPES: ErrorType[] = [
  'Conceptual Misconception',
  'Missing Prerequisite',
  'Procedural Slip',
];

export function getActiveBranch(session: DiagnosticSession) {
  return session.activeBranch === 'alternative'
    ? session.diagnosis.alternative
    : session.diagnosis.primary;
}

export function computeImpactMetrics(sessions: DiagnosticSession[]): ImpactMetrics {
  const totalDiagnosed = sessions.length;
  const totalRepaired = sessions.filter((s) => s.repaired).length;
  const totalSolvedIndependently = sessions.filter((s) => s.solvedIndependently).length;
  const totalTransferPassed = sessions.filter((s) => Boolean(s.transferSolved)).length;

  const repairRatePercent =
    totalDiagnosed === 0 ? 0 : Math.round((totalRepaired / totalDiagnosed) * 100);

  // Percentage of diagnosed problems solved by the student themselves after micro-repair.
  const independentSolveRatePercent =
    totalDiagnosed === 0
      ? 0
      : Math.round((totalSolvedIndependently / totalDiagnosed) * 100);

  const avgConfidence =
    totalDiagnosed === 0
      ? 0
      : Math.round(
          sessions.reduce((sum, s) => sum + getActiveBranch(s).confidenceScore, 0) /
            totalDiagnosed,
        );

  const attemptedRepairs = sessions.filter((s) => s.feynmanAttempts > 0);
  const avgFeynmanAttempts =
    attemptedRepairs.length === 0
      ? 0
      : Math.round(
          (attemptedRepairs.reduce((sum, s) => sum + s.feynmanAttempts, 0) /
            attemptedRepairs.length) *
            10,
        ) / 10;

  const totalHintsUsed = sessions.reduce((sum, s) => sum + s.hintsUsed, 0);

  const errorCounts = new Map<ErrorType, number>();
  ALL_ERROR_TYPES.forEach((et) => errorCounts.set(et, 0));

  for (const s of sessions) {
    const et = getActiveBranch(s).errorType;
    errorCounts.set(et, (errorCounts.get(et) ?? 0) + 1);
  }

  const errorBreakdown = ALL_ERROR_TYPES.map((errorType) => {
    const count = errorCounts.get(errorType) ?? 0;
    return {
      errorType,
      count,
      percent: totalDiagnosed === 0 ? 0 : Math.round((count / totalDiagnosed) * 100),
    };
  });

  const subjectMap = new Map<
    Subject,
    { diagnosed: number; repaired: number; solved: number }
  >();
  for (const s of sessions) {
    const entry = subjectMap.get(s.subject) ?? { diagnosed: 0, repaired: 0, solved: 0 };
    entry.diagnosed += 1;
    if (s.repaired) entry.repaired += 1;
    if (s.solvedIndependently) entry.solved += 1;
    subjectMap.set(s.subject, entry);
  }

  const subjectBreakdown = Array.from(subjectMap.entries())
    .map(([subject, stats]) => ({ subject, ...stats }))
    .sort((a, b) => b.diagnosed - a.diagnosed);

  return {
    totalDiagnosed,
    totalRepaired,
    totalSolvedIndependently,
    totalTransferPassed,
    subjectsDiagnosed: subjectBreakdown.length,
    repairRatePercent,
    independentSolveRatePercent,
    avgConfidence,
    avgFeynmanAttempts,
    totalHintsUsed,
    errorBreakdown,
    subjectBreakdown,
  };
}

export function formatReportJson(sessions: DiagnosticSession[]): string {
  const metrics = computeImpactMetrics(sessions);
  return JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      product: 'TraceMind',
      metrics,
      sessions: sessions.map((s) => {
        const branch = getActiveBranch(s);
        return {
          id: s.id,
          createdAt: s.createdAt,
          subject: s.subject,
          problem: s.problem,
          attempt: s.attempt,
          activeBranch: s.activeBranch,
          errorType: branch.errorType,
          confidenceScore: branch.confidenceScore,
          rootCauseTitle: branch.rootCauseTitle,
          diagnosisSummary: branch.diagnosisSummary,
          repaired: s.repaired,
          solvedIndependently: s.solvedIndependently,
          feynmanAttempts: s.feynmanAttempts,
          hintsUsed: s.hintsUsed,
        };
      }),
    },
    null,
    2,
  );
}

export function formatReportText(sessions: DiagnosticSession[]): string {
  const metrics = computeImpactMetrics(sessions);
  const lines: string[] = [
    'TRACEMIND — DIAGNOSTIC & IMPACT REPORT',
    `Generated: ${new Date().toLocaleString()}`,
    '----------------------------------------',
    `Total Gaps Diagnosed: ${metrics.totalDiagnosed}`,
    `Root Prerequisites Repaired: ${metrics.totalRepaired} (${metrics.repairRatePercent}%)`,
    `Solved Independently After Repair: ${metrics.totalSolvedIndependently} (${metrics.independentSolveRatePercent}%)`,
    `Average Diagnostic Confidence: ${metrics.avgConfidence}%`,
    `Total Quick Hints Used: ${metrics.totalHintsUsed}`,
    '',
    'ERROR TYPE BREAKDOWN',
    ...metrics.errorBreakdown.map(
      (item) => `- ${item.errorType}: ${item.count} (${item.percent}%)`,
    ),
    '',
    'SESSION LOG',
  ];

  if (sessions.length === 0) {
    lines.push('No diagnostic sessions recorded yet.');
  } else {
    sessions.forEach((s, idx) => {
      const branch = getActiveBranch(s);
      const status = s.solvedIndependently
        ? 'Mastered Independently'
        : s.repaired
          ? 'Prerequisite Repaired (Target Unlocked)'
          : 'Needs Repair';
      lines.push(
        '',
        `${idx + 1}. [${s.subject}] ${branch.rootCauseTitle}`,
        `   Date: ${new Date(s.createdAt).toLocaleString()}`,
        `   Error Type: ${branch.errorType} (${branch.confidenceScore}% confidence)`,
        `   Status: ${status}`,
        `   Problem: ${s.problem.replace(/\s+/g, ' ').slice(0, 180)}`,
        `   Summary: ${branch.diagnosisSummary}`,
      );
    });
  }

  return lines.join('\n');
}
