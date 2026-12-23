import type { Subject } from '../types';

export interface TransferMcqOption {
  id: string;
  label: string;
  isCorrect: boolean;
  feedback: string;
}

export interface TransferMcq {
  id: string;
  title: string;
  contextLabel: string;
  question: string;
  options: [TransferMcqOption, TransferMcqOption, TransferMcqOption];
  oneSentenceRule: string;
}

const MCQ_BY_KEYWORD: { pattern: RegExp; mcq: TransferMcq }[] = [
  {
    pattern: /velocity|accelerat|kinematic|gravity|free fall|peak|rate of change/,
    mcq: {
      id: 'mcq-physics-kinematics',
      title: 'Lunar Rock Toss',
      contextLabel: 'New Context · Moon Gravity (1.6 m/s²)',
      question:
        'An astronaut tosses a rock straight up on the Moon where gravity pulls downward at 1.6 m/s². At the exact highest point (speed = 0), what is the rock’s acceleration?',
      options: [
        {
          id: 'a',
          label: '1.6 m/s² downward — gravity never pauses',
          isCorrect: true,
          feedback: 'Mastery confirmed! You separated momentary zero speed from constant downward acceleration in a brand-new context.',
        },
        {
          id: 'b',
          label: '0 m/s² — it stops moving at the top',
          isCorrect: false,
          feedback: 'Not quite — zero speed at one instant only describes velocity right now, not the ongoing lunar pull.',
        },
        {
          id: 'c',
          label: '1.6 m/s² upward — the toss force still acts',
          isCorrect: false,
          feedback: 'Once the rock leaves the astronaut’s hand, only downward lunar gravity acts on it.',
        },
      ],
      oneSentenceRule:
        'Momentary zero velocity does not mean zero acceleration whenever a net force keeps acting.',
    },
  },
  {
    pattern: /force|mass|newton|inertia|friction/,
    mcq: {
      id: 'mcq-physics-force',
      title: 'Heavy Crate vs. Cart on Ice',
      contextLabel: 'New Context · Frictionless Rink',
      question:
        'You push a 10 kg sled and a 40 kg sled with the exact same horizontal net force on smooth ice. How do their accelerations compare?',
      options: [
        {
          id: 'a',
          label: 'The 10 kg sled accelerates 4× faster',
          isCorrect: true,
          feedback: 'Nailed it! With a = F / m, smaller mass gives proportionally larger acceleration for the same net force.',
        },
        {
          id: 'b',
          label: 'Both accelerate equally because the force matches',
          isCorrect: false,
          feedback: 'Remember mass resists acceleration — the heavier sled changes speed more slowly under the same push.',
        },
        {
          id: 'c',
          label: 'The 40 kg sled accelerates 4× faster',
          isCorrect: false,
          feedback: 'More mass lowers acceleration when force stays fixed.',
        },
      ],
      oneSentenceRule:
        'Acceleration equals net force divided by mass, so heavier objects accelerate less under the same push.',
    },
  },
  {
    pattern: /base case|recurs|stack|factorial/,
    mcq: {
      id: 'mcq-cs-recursion',
      title: 'Countdown Sum Bug',
      contextLabel: 'New Context · Recursive Sum Function',
      question:
        'A teammate writes `def sum_down(n): return n + sum_down(n - 1)` expecting `sum_down(3)` to return `6`. Which addition fixes the crash?',
      options: [
        {
          id: 'a',
          label: 'Add `if n <= 0: return 0` before the recursive call',
          isCorrect: true,
          feedback: 'Exact transfer! That base case returns a plain value so the call stack can unwind cleanly.',
        },
        {
          id: 'b',
          label: 'Multiply the return line by `n` instead of adding',
          isCorrect: false,
          feedback: 'Changing the math operator does not stop `sum_down` from calling itself forever.',
        },
        {
          id: 'c',
          label: 'Call `sum_down(n - 2)` to count down faster',
          isCorrect: false,
          feedback: 'Skipping by 2 still flies past zero into negative infinity without a stop rule.',
        },
      ],
      oneSentenceRule:
        'Every recursive function needs a base case that returns a plain value without calling itself.',
    },
  },
  {
    pattern: /\bloop\b|while|for loop|off-by-one|infinite loop|iterat/,
    mcq: {
      id: 'mcq-cs-loop',
      title: 'Sensor Polling Loop',
      contextLabel: 'New Context · Battery Monitor',
      question:
        'A loop `while battery > 0: print("OK")` freezes the app forever when battery starts at 80. What is missing?',
      options: [
        {
          id: 'a',
          label: 'An update inside the loop that moves `battery` toward 0',
          isCorrect: true,
          feedback: 'Spot on! Every loop body must make measurable progress toward its exit condition.',
        },
        {
          id: 'b',
          label: 'Changing `>` to `>=` in the loop header',
          isCorrect: false,
          feedback: 'If `battery` never changes from 80, it stays forever true under both checks.',
        },
        {
          id: 'c',
          label: 'A second `print` statement after the loop',
          isCorrect: false,
          feedback: 'Code after the loop never runs until the condition turns false.',
        },
      ],
      oneSentenceRule:
        'A loop only terminates when its body consistently updates the variable checked by its exit condition.',
    },
  },
  {
    pattern: /shift|movement|supply|demand|price|curve|shock/,
    mcq: {
      id: 'mcq-econ-market',
      title: 'Avocado Drought Shock',
      contextLabel: 'New Context · Fresh Produce Market',
      question:
        'A drought wipes out half of the avocado harvest, driving prices up so shoppers buy fewer avocados. What happened to the demand curve?',
      options: [
        {
          id: 'a',
          label: 'Demand curve stayed put; buyers moved up along it',
          isCorrect: true,
          feedback: 'Sharp thinking! Own price is already on the vertical axis, so the supply shock caused a movement along demand.',
        },
        {
          id: 'b',
          label: 'Demand curve shifted left immediately',
          isCorrect: false,
          feedback: 'Only non-price shocks (like tastes or income) shift the demand curve itself.',
        },
        {
          id: 'c',
          label: 'Supply curve moved up along the demand line',
          isCorrect: false,
          feedback: 'Drought directly hurts growers, so the supply curve shifts left first.',
        },
      ],
      oneSentenceRule:
        'A change in a good’s own price moves buyers along the existing curve rather than shifting it.',
    },
  },
  {
    pattern: /derivative|slope|tangent|calculus|rate/,
    mcq: {
      id: 'mcq-math-derivative',
      title: 'Drone Altitude Peak',
      contextLabel: 'New Context · Flight Telemetry Curve',
      question:
        'A drone’s height curve crosses the ground level at t = 4s while steadily descending. What is its derivative h′(4)?',
      options: [
        {
          id: 'a',
          label: 'Negative — it is still moving downward at that instant',
          isCorrect: true,
          feedback: 'Transfer verified! A derivative measures instantaneous tilt/rate, never just current height.',
        },
        {
          id: 'b',
          label: 'Zero — because its height h(4) equals 0',
          isCorrect: false,
          feedback: 'Zero height only says where the drone is, not how steeply it is descending.',
        },
        {
          id: 'c',
          label: 'Positive — height stops falling below ground',
          isCorrect: false,
          feedback: 'Just before landing, the downward rate of change is strictly negative.',
        },
      ],
      oneSentenceRule:
        'The derivative measures instantaneous slope (rate of change), not the function’s current value.',
    },
  },
  {
    pattern: /probabilit|chance|dice|coin|independent|bayes|odds/,
    mcq: {
      id: 'mcq-math-probability',
      title: 'Fair Coin Streak',
      contextLabel: 'New Context · Repeated Independent Flips',
      question:
        'A fair coin lands on Heads 5 times in a row. What is the probability the 6th flip lands on Tails?',
      options: [
        {
          id: 'a',
          label: 'Still 50% — coins have no memory of past flips',
          isCorrect: true,
          feedback: 'Mastery confirmed! Independent trials reset every time regardless of recent streaks.',
        },
        {
          id: 'b',
          label: 'Over 80% — Tails is overdue to balance out',
          isCorrect: false,
          feedback: 'That is the gambler’s fallacy; past flips never alter the odds of the next independent flip.',
        },
        {
          id: 'c',
          label: 'Under 10% — Heads is on a hot streak',
          isCorrect: false,
          feedback: 'A fair coin stays 50/50 on every single independent toss.',
        },
      ],
      oneSentenceRule:
        'For independent events, previous outcomes never change the probability of the next trial.',
    },
  },
  {
    pattern: /photosynthesis|chloroplast|glucose|sunlight|light reaction/,
    mcq: {
      id: 'mcq-bio-photosynthesis',
      title: 'Shaded Greenhouse Leaf',
      contextLabel: 'New Context · Zero Light Condition',
      question:
        'A healthy plant gets plenty of water and CO₂ but sits in total darkness for 12 hours. What stalls first in photosynthesis?',
      options: [
        {
          id: 'a',
          label: 'Light reactions pause, starving the Calvin cycle of ATP/NADPH',
          isCorrect: true,
          feedback: 'Exact transfer! Without light energy entering first, the downstream sugar-building cycle loses its fuel.',
        },
        {
          id: 'b',
          label: 'Water uptake turns directly into glucose faster',
          isCorrect: false,
          feedback: 'Water alone cannot drive sugar synthesis without light-captured energy.',
        },
        {
          id: 'c',
          label: 'Oxygen output doubles because CO₂ is abundant',
          isCorrect: false,
          feedback: 'Oxygen is released when light splits water — darkness halts that step.',
        },
      ],
      oneSentenceRule:
        'Photosynthesis runs in sequence: light energy captures ATP/NADPH first, which then powers CO₂ fixation into sugar.',
    },
  },
  {
    pattern: /mitosis|chromosome|cell division|cytokinesis|sister chromatid/,
    mcq: {
      id: 'mcq-bio-mitosis',
      title: 'Skin Cell Repair Check',
      contextLabel: 'New Context · Diploid Tissue Growth',
      question:
        'A skin cell with 46 chromosomes completes DNA replication and undergoes one round of mitosis. What are the two daughter cells?',
      options: [
        {
          id: 'a',
          label: 'Two identical cells with 46 chromosomes each',
          isCorrect: true,
          feedback: 'Spot on! DNA copies once before mitosis splits sister chromatids evenly to keep chromosome count constant.',
        },
        {
          id: 'b',
          label: 'Two cells with 23 chromosomes each',
          isCorrect: false,
          feedback: 'Halving to 23 happens in meiosis (gametes), not everyday body-cell mitosis.',
        },
        {
          id: 'c',
          label: 'Four cells with 46 chromosomes each',
          isCorrect: false,
          feedback: 'One mitotic division produces exactly two daughter cells.',
        },
      ],
      oneSentenceRule:
        'Mitosis divides copied DNA evenly into two genetically identical cells with the same chromosome count.',
    },
  },
  {
    pattern: /distribut|parenthes|expand|factor|sign/,
    mcq: {
      id: 'mcq-math-distributive',
      title: 'Gift Bag Expansion',
      contextLabel: 'New Context · Algebraic Expression',
      question:
        'A classmate expands `3(2y + 5)` and writes `6y + 5`. Which option gives the right expansion and reason?',
      options: [
        {
          id: 'a',
          label: '`6y + 15` — the 3 multiplies every term inside the brackets',
          isCorrect: true,
          feedback: 'Nailed it! Distributing across both terms preserves equivalence.',
        },
        {
          id: 'b',
          label: '`6y + 8` — you multiply the first and add 3 to the second',
          isCorrect: false,
          feedback: 'The outer factor scales every term by multiplication, not addition.',
        },
        {
          id: 'c',
          label: '`21y` — combine `2y` and `5` first, then triple it',
          isCorrect: false,
          feedback: 'Variable and constant terms are unlike terms and cannot be merged.',
        },
      ],
      oneSentenceRule:
        'An outer multiplier distributes across every separate term inside parentheses.',
    },
  },
];

const FALLBACK_MCQ_BY_SUBJECT: Record<Subject, TransferMcq> = {
  Physics: MCQ_BY_KEYWORD[0].mcq,
  'Computer Science': MCQ_BY_KEYWORD[2].mcq,
  Economics: MCQ_BY_KEYWORD[4].mcq,
  Math: MCQ_BY_KEYWORD[9].mcq,
  Biology: MCQ_BY_KEYWORD[7].mcq,
  Other: {
    id: 'mcq-generic-transfer',
    title: 'First-Principles Stress Test',
    contextLabel: 'New Context · Rule Transfer',
    question:
      'You are handed a brand-new problem using the same concept with different numbers and wording. What proves you truly mastered the rule?',
    options: [
      {
        id: 'a',
        label: 'Restating the core rule first and verifying each step against it',
        isCorrect: true,
        feedback: 'Transfer verified! Anchoring each step to the core rule lets you solve unfamiliar problems reliably.',
      },
      {
        id: 'b',
        label: 'Reusing the final number from the previous example',
        isCorrect: false,
        feedback: 'Different contexts produce different final numbers — only the core rule transfers.',
      },
      {
        id: 'c',
        label: 'Skipping reasoning whenever the question looks familiar',
        isCorrect: false,
        feedback: 'Surface familiarity often hides a changed constraint or sign.',
      },
    ],
    oneSentenceRule:
      'Mastery means carrying the core rule into new contexts and verifying each step against it.',
  },
};

export function getTransferMcq(
  subject: Subject,
  rootTitle: string,
  problemText = '',
): TransferMcq {
  const combined = `${rootTitle} ${problemText}`.toLowerCase();
  const match = MCQ_BY_KEYWORD.find((entry) => entry.pattern.test(combined));
  if (match) return match.mcq;
  return FALLBACK_MCQ_BY_SUBJECT[subject] ?? FALLBACK_MCQ_BY_SUBJECT.Other;
}
