import type { DiagnosticBranch, DiagnosticSession } from '../types';
import { getTransferMcq } from '../data/transferMcq';

export interface RepairCardData {
  subject: string;
  title: string;
  brokenPrerequisite: string;
  oneSentenceRule: string;
  transferQuestion: string;
  transferContext: string;
  studentRule: string;
  repairedAtLabel: string;
  confidenceScore: number;
}

export function buildRepairCardData(
  session: DiagnosticSession,
  branch: DiagnosticBranch,
): RepairCardData {
  const rootNode = branch.nodes.find((n) => n.role === 'root') ?? branch.nodes[0];
  const mcq = getTransferMcq(session.subject, rootNode.title, session.problem);
  const transferQuestion = session.transferProblem?.question ?? mcq.question;
  const transferContext = session.transferProblem?.title ?? mcq.title;
  const oneSentenceRule =
    mcq.oneSentenceRule || rootNode.summary || `Apply "${rootNode.title}" carefully before computing the final answer.`;

  const repairedDate = session.repairedAt ? new Date(session.repairedAt) : new Date();
  const repairedAtLabel = repairedDate.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  return {
    subject: session.subject,
    title: rootNode.title,
    brokenPrerequisite: branch.diagnosisSummary,
    oneSentenceRule,
    transferQuestion,
    transferContext,
    studentRule: session.lastFeynmanText?.trim() || '',
    repairedAtLabel,
    confidenceScore: branch.confidenceScore,
  };
}

export function formatRepairCardMarkdown(card: RepairCardData): string {
  const lines = [
    `# TraceMind Study Repair Card — ${card.title}`,
    `**Subject:** ${card.subject} · **Diagnostic Confidence:** ${card.confidenceScore}% · **Verified:** ${card.repairedAtLabel}`,
    '',
    `## The Broken Prerequisite`,
    card.brokenPrerequisite,
    '',
    `## The 1-Sentence Rule`,
    card.oneSentenceRule,
  ];

  if (card.studentRule) {
    lines.push('', `## My Own-Words Explanation`, `> ${card.studentRule}`);
  }

  lines.push(
    '',
    `## The Transfer Question (${card.transferContext})`,
    card.transferQuestion,
    '',
    `---`,
    `_Generated locally by TraceMind (Zero-Spoiler Prerequisite Repair)_`,
  );

  return lines.join('\n');
}
