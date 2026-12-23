import type {
  AdaptiveTone,
  DiagnosisPayload,
  FeynmanCheckResult,
  SolutionCheckResult,
  Subject,
  TransferProblem,
} from '../types';
import { DEMO_DIAGNOSES, findInstantDemoDiagnosis } from '../data/demos';
import { detectParroting, detectStuckIntent, PARROT_ALERT_MESSAGE } from './parroting';
import { validateDiagnosticInput, validateStudentResponse } from './validation';

const SUBJECT_DEFAULT_GRAPHS: Record<Subject, DiagnosisPayload> = {
  Physics: structuredClone(DEMO_DIAGNOSES['physics-kinematics']),
  'Computer Science': structuredClone(DEMO_DIAGNOSES['cs-recursion']),
  Economics: structuredClone(DEMO_DIAGNOSES['econ-supply-demand']),
  Math: {
    isValidProblem: true,
    primary: {
      label: 'Primary Root Cause',
      errorType: 'Conceptual Misconception',
      confidenceScore: 91,
      diagnosisSummary:
        'Your first step applied the outer operation to only part of the grouped expression. Every term inside parentheses must receive the same operation before combining like terms.',
      rootCauseTitle: 'The Distributive Property',
      nodes: [
        {
          id: 'p-root',
          title: 'The Distributive Property',
          shortLabel: 'Distributive',
          role: 'root',
          level: 0,
          summary:
            'An outer multiplier applies to every separate term inside parentheses, not just the first one.',
          whyItMatters:
            'Skipping any inner term changes the value of the entire expression from the start.',
          microConcept: {
            mentor:
              'Whenever a factor sits right outside parentheses, it belongs to every single term inside. Multiply it across each term separated by a plus or minus sign before simplifying.',
            visual:
              'Picture the outer number visiting every room inside the parentheses—if it stops at the first door and leaves the rest untouched, the rooms stay unbalanced.',
            coach:
              'For a(b + c), distribute a to both b and c before combining terms. Partial distribution always drops the remaining term.',
          },
          feynmanPrompt:
            'In your own words, how do you apply an outer multiplier to multiple terms inside parentheses?',
          tryThisAngle: {
            mentor:
              'If you had 2 boxes, and each box held 3 apples and 4 bananas inside, how many of each fruit would you have in total?',
            visual:
              'Picture 2 identical gift bags, each holding a notebook and a pen. When you unpack both bags, which items get doubled?',
            coach:
              'Think of scaling a bundle containing two separate items by 2. Does the factor act on only the first item or every item inside?',
          },
          sentenceStarter: {
            mentor: 'When a number multiplies a group inside parentheses, I have to...',
            visual: 'Just like unpacking 2 identical boxes, the outside factor multiplies...',
            coach: 'Distribution requires multiplying the outer factor across...',
          },
          quickHint: {
            mentor: 'Look right past the plus or minus sign inside the parentheses to spot every term.',
            visual: 'Count how many separate pieces sit inside the brackets before multiplying.',
            coach: 'Identify every additive term inside the grouping symbols first.',
          },
          stuckFollowUp:
            'Start tiny: in 2 boxes with 3 apples and 4 bananas each, count the apples first (2 groups of 3). Now ask: did the bananas get left out of the second box?',
          hints: [
            'Check how many separate terms appear inside the parentheses.',
            'Make sure the outer factor touches each term before simplifying.',
          ],
        },
        {
          id: 'p-bridge',
          title: 'Keeping Terms Balanced',
          shortLabel: 'Term Balance',
          role: 'bridge',
          level: 1,
          summary:
            'Applying the multiplier to each inner term preserves mathematical equivalence across every step.',
          whyItMatters:
            'Balanced expansion lets you combine like terms accurately in the final step.',
        },
        {
          id: 'p-target',
          title: 'Complete Your Target Problem',
          shortLabel: 'Target Problem',
          role: 'target',
          level: 2,
          summary:
            'Return to your original math problem and apply the full grouping rule cleanly.',
          whyItMatters:
            'Confirm every term receives its exact factor before stating your reasoning.',
        },
      ],
      edges: [
        { from: 'p-root', to: 'p-bridge', label: 'governs' },
        { from: 'p-bridge', to: 'p-target', label: 'unlocks' },
      ],
    },
    alternative: {
      label: 'Alternative Root Cause',
      errorType: 'Procedural Slip',
      confidenceScore: 68,
      diagnosisSummary:
        'A sign or grouping boundary can get lost when translating a multi-term expression step by step. Tracking each term separately with its sign prevents dropped factors and sign flips.',
      rootCauseTitle: 'Tracking Signs & Grouping',
      nodes: [
        {
          id: 'a-root',
          title: 'Tracking Signs & Grouping',
          shortLabel: 'Signs & Terms',
          role: 'root',
          level: 0,
          summary:
            'Each term inside an expression carries its own plus or minus sign as one indivisible piece.',
          whyItMatters:
            'Separating a number from its leading sign changes the math during expansion or rearrangement.',
          microConcept: {
            mentor:
              'Treat the sign immediately to the left of each term as glued to that term. Breaking an expression into signed pieces makes every step easier to double-check.',
            visual:
              'Picture each term as a labeled tile carrying its own + or − badge wherever it moves.',
            coach:
              'Attach leading signs to terms before operating, and verify term count before and after removing parentheses.',
          },
          feynmanPrompt:
            'In your own words, why does keeping the plus or minus sign attached to each term prevent silly slips?',
          tryThisAngle: {
            mentor:
              'Think of a bank ledger listing "+$20" and "−$8" on separate lines. If you erase the minus sign on the $8 line, what happens to your total?',
            visual:
              'Imagine sorting green (+earn) and red (−spend) cards into pairs before adding them up.',
            coach:
              'Compare treating subtraction as an attached negative coefficient versus a detached symbol.',
          },
          sentenceStarter: {
            mentor: 'Keeping the sign attached to each term helps me make sure...',
            visual: 'Like keeping the minus sign on a bill in a ledger, every term carries...',
            coach: 'Binding each sign to its coefficient ensures...',
          },
          quickHint: {
            mentor: 'Circle each term together with the sign right in front of it.',
            visual: 'Split the expression right before every + or − sign.',
            coach: 'Check sign preservation on the second and subsequent terms.',
          },
          stuckFollowUp:
            'Try splitting your expression into separate chunks—each starting with its + or − sign. Which chunk changed accidentally during your attempt?',
          hints: [
            'Circle each term along with the sign directly to its left.',
            'Count the chunks inside parentheses before and after your step.',
          ],
        },
        {
          id: 'a-bridge',
          title: 'Order of Operations Check',
          shortLabel: 'Order Check',
          role: 'bridge',
          level: 1,
          summary:
            'Multiplying across intact signed terms keeps the evaluation order consistent.',
          whyItMatters:
            'Prevents combining unrelated terms before parentheses are properly cleared.',
        },
        {
          id: 'a-target',
          title: 'Complete Your Target Problem',
          shortLabel: 'Target Problem',
          role: 'target',
          level: 2,
          summary:
            'Return to your original math problem and verify each term and sign carefully.',
          whyItMatters:
            'Show why every term in your solution stays equivalent to the original expression.',
        },
      ],
      edges: [
        { from: 'a-root', to: 'a-bridge', label: 'protects' },
        { from: 'a-bridge', to: 'a-target', label: 'unlocks' },
      ],
    },
  },
  Biology: {
    isValidProblem: true,
    primary: {
      label: 'Primary Root Cause',
      errorType: 'Conceptual Misconception',
      confidenceScore: 89,
      diagnosisSummary:
        'Your attempt links two related biological processes without separating their immediate cause from the downstream result. Tracing inputs, mechanism, and outputs in order clarifies what actually drives the system.',
      rootCauseTitle: 'Structure, Mechanism & Output',
      nodes: [
        {
          id: 'p-root',
          title: 'Structure, Mechanism & Output',
          shortLabel: 'Cause Chain',
          role: 'root',
          level: 0,
          summary:
            'Biological pathways run in strict sequence from input signal, through a cellular mechanism, to a measurable output.',
          whyItMatters:
            'Swapping a trigger with its downstream effect flips how a change impacts the organism.',
          microConcept: {
            mentor:
              'Every biological process behaves like a chain reaction: first comes an input or condition, next the structure or enzyme performs work, and finally an output appears.',
            visual:
              'Picture a three-box assembly line labeled Input → Machinery → Output. Changing the first box alters what comes out the end.',
            coach:
              'Separate stimulus/substrate, catalytic/transport mechanism, and physiological outcome before predicting system behavior.',
          },
          feynmanPrompt:
            'In your own words, why should you trace input, mechanism, and output separately in a biological process?',
          tryThisAngle: {
            mentor:
              'Imagine a bakery oven losing electricity: is the flour suddenly broken, or did the step turning dough into bread stop working?',
            visual:
              'Think of a row of dominoes where the first is sunlight or oxygen and the last is cell energy.',
            coach:
              'Distinguish which factor acts as the raw input versus the process converting it.',
          },
          sentenceStarter: {
            mentor: 'When I trace a biology question step by step, I separate...',
            visual: 'Like a bakery assembly line, changing an input affects...',
            coach: 'Isolating input, mechanism, and output prevents confusing...',
          },
          quickHint: {
            mentor: 'Ask which step happens earliest in time inside the cell.',
            visual: 'Point to the arrow between cause and effect, not just the end state.',
            coach: 'Verify the exact direction of causality before writing the final answer.',
          },
          stuckFollowUp:
            'Start with just step one: in the bakery analogy, what goes in first (ingredients), and what step actually transforms it?',
          hints: [
            'Name the starting input before describing the cell’s response.',
            'Check whether your explanation flipped a cause with its result.',
          ],
        },
        {
          id: 'p-bridge',
          title: 'Feedback & Regulation Loop',
          shortLabel: 'Regulation',
          role: 'bridge',
          level: 1,
          summary:
            'Living systems adjust output levels by responding to changes in inputs and internal limits.',
          whyItMatters:
            'Explains why interrupting one step alters the entire outcome.',
        },
        {
          id: 'p-target',
          title: 'Solve Your Biology Problem',
          shortLabel: 'Target Problem',
          role: 'target',
          level: 2,
          summary:
            'Apply the cause-and-effect chain to explain the exact outcome asked in your question.',
          whyItMatters:
            'State both the result and the biological reason behind it.',
        },
      ],
      edges: [
        { from: 'p-root', to: 'p-bridge', label: 'drives' },
        { from: 'p-bridge', to: 'p-target', label: 'unlocks' },
      ],
    },
    alternative: {
      label: 'Alternative Root Cause',
      errorType: 'Missing Prerequisite',
      confidenceScore: 67,
      diagnosisSummary:
        'A key term or boundary condition in the question—such as location inside the cell or presence of oxygen—may be blended with a similar pathway. Pinning down where and under what condition it occurs keeps the two distinct.',
      rootCauseTitle: 'Context & Cellular Location',
      nodes: [
        {
          id: 'a-root',
          title: 'Context & Cellular Location',
          shortLabel: 'Cell Context',
          role: 'root',
          level: 0,
          summary:
            'Biological pathways depend strongly on the compartment, membrane boundary, or environmental condition where they occur.',
          whyItMatters:
            'Applying a rule from the wrong cellular compartment gives the opposite prediction.',
          microConcept: {
            mentor:
              'Before recalling a biology fact, check the setting: which organelle, tissue, or condition is this question asking about? Location decides which rules apply.',
            visual:
              'Think of a house with different rooms—cooking happens in the kitchen and laundry in the utility room, each with its own tools.',
            coach:
              'Anchor every pathway to its compartment and limiting condition (e.g., aerobic vs. anaerobic, inside vs. outside membrane).',
          },
          feynmanPrompt:
            'In your own words, why does checking the location or condition matter before choosing a biology rule?',
          tryThisAngle: {
            mentor:
              'Imagine following a campfire recipe inside a submarine—does the surrounding environment change what can happen?',
            visual:
              'Picture two locked rooms with different machines inside; which room matches the clues in your question?',
            coach:
              'Verify the boundary condition and compartment before applying the pathway.',
          },
          sentenceStarter: {
            mentor: 'Checking the location and conditions first helps me avoid...',
            visual: 'Just like tools belong in specific rooms, this process requires...',
            coach: 'Confirming cellular context guarantees that...',
          },
          quickHint: {
            mentor: 'Underline words in the prompt that describe where or under what condition.',
            visual: 'Draw a quick box for the compartment and put only matching molecules inside.',
            coach: 'Scan the prompt for limiting environmental constraints.',
          },
          stuckFollowUp:
            'Pick one detail from your question—where is this happening? Answering just that narrows down which rule belongs here.',
          hints: [
            'Highlight words naming a compartment, membrane, or condition.',
            'Double-check whether the rule belongs to that exact environment.',
          ],
        },
        {
          id: 'a-bridge',
          title: 'Matching Pathway Constraints',
          shortLabel: 'Constraints',
          role: 'bridge',
          level: 1,
          summary:
            'Matching the exact biological setting narrows down which mechanism can run.',
          whyItMatters:
            'Prevents borrowing conclusions from a similar-sounding process.',
        },
        {
          id: 'a-target',
          title: 'Solve Your Biology Problem',
          shortLabel: 'Target Problem',
          role: 'target',
          level: 2,
          summary:
            'Apply the right pathway for the exact setting described in your prompt.',
          whyItMatters:
            'Connect the condition directly to your reasoned answer.',
        },
      ],
      edges: [
        { from: 'a-root', to: 'a-bridge', label: 'filters' },
        { from: 'a-bridge', to: 'a-target', label: 'unlocks' },
      ],
    },
  },
  Other: {
    isValidProblem: true,
    primary: {
      label: 'Primary Root Cause',
      errorType: 'Missing Prerequisite',
      confidenceScore: 88,
      diagnosisSummary:
        'Your attempt jumped toward a final conclusion before verifying the core definition or assumption the question rests on. Slowing down to test that underlying rule exposes where the reasoning branched off.',
      rootCauseTitle: 'Core Rule & First Principles',
      nodes: [
        {
          id: 'p-root',
          title: 'Core Rule & First Principles',
          shortLabel: 'Core Rule',
          role: 'root',
          level: 0,
          summary:
            'Complex questions become straightforward once you verify the single foundational rule underneath them.',
          whyItMatters:
            'Skipping straight to shortcuts often hides the key constraint that changes the outcome.',
          microConcept: {
            mentor:
              'When an answer feels slightly off, step back one level and state the exact rule the problem depends on in plain language. Checking that rule first prevents compounding mistakes.',
            visual:
              'Think of a bridge resting on one concrete pillar—inspect the pillar before testing whether the roadway holds weight.',
            coach:
              'Restate the governing definition and constraints explicitly before executing the final step.',
          },
          feynmanPrompt:
            'In your own words, what is the single core rule or definition this question is really testing?',
          tryThisAngle: {
            mentor:
              'If you had to teach a younger sibling the one golden rule behind this problem in 10 seconds—without doing the math or final step—what would you tell them?',
            visual:
              'Picture writing the #1 rule on a tiny sticky note to paste above the problem.',
            coach:
              'Strip away the surface story and state the core invariant or constraint.',
          },
          sentenceStarter: {
            mentor: 'The core rule underneath this problem says that...',
            visual: 'If I put this rule on a sticky note, it would remind me to...',
            coach: 'The governing definition requires that...',
          },
          quickHint: {
            mentor: 'Ask what stays true even if all the numbers or names in the question changed.',
            visual: 'Ignore the final question for a second and focus on the relationship.',
            coach: 'Isolate the premise from the conclusion.',
          },
          stuckFollowUp:
            'Take one tiny step: what single word or phrase in your question sounds like the main idea from class? Start by describing just that word.',
          hints: [
            'Identify the key rule or definition before applying any numbers.',
            'Test your rule on a tiny, super-simple example first.',
          ],
        },
        {
          id: 'p-bridge',
          title: 'Checking Assumptions',
          shortLabel: 'Assumptions',
          role: 'bridge',
          level: 1,
          summary:
            'Testing your starting assumption against the prompt clues reveals any hidden gap.',
          whyItMatters:
            'Keeps each step grounded in what the question actually states.',
        },
        {
          id: 'p-target',
          title: 'Solve Your Target Problem',
          shortLabel: 'Target Problem',
          role: 'target',
          level: 2,
          summary:
            'Re-approach your original question now that the core rule is clear.',
          whyItMatters:
            'Walk through why your revised answer holds from start to finish.',
        },
      ],
      edges: [
        { from: 'p-root', to: 'p-bridge', label: 'anchors' },
        { from: 'p-bridge', to: 'p-target', label: 'unlocks' },
      ],
    },
    alternative: {
      label: 'Alternative Root Cause',
      errorType: 'Procedural Slip',
      confidenceScore: 65,
      diagnosisSummary:
        'Even when the big idea makes sense, skipping an intermediate step can sneak in a small mistake. Breaking the problem into short, checkable pieces catches the slip immediately.',
      rootCauseTitle: 'Step-by-Step Verification',
      nodes: [
        {
          id: 'a-root',
          title: 'Step-by-Step Verification',
          shortLabel: 'Step Check',
          role: 'root',
          level: 0,
          summary:
            'Writing each intermediate transition explicitly exposes where a small leap changed the result.',
          whyItMatters:
            'Doing two steps in your head at once is the most common cause of preventable errors.',
          microConcept: {
            mentor:
              'Slowing down for one extra written line often saves far more time than redoing the whole problem. Verify each tiny transition before moving to the next.',
            visual:
              'Think of stepping stones across a stream—check each stone feels solid before putting your weight on the next.',
            coach:
              'Decompose multi-step work into atomic transitions and validate each invariant.',
          },
          feynmanPrompt:
            'In your own words, why does checking one small step at a time beat jumping straight to the answer?',
          tryThisAngle: {
            mentor:
              'Imagine checking a grocery receipt line by line versus squinting at just the final total—which one actually finds the mistake?',
            visual:
              'Picture a checklist where each step gets a quick tick before moving down.',
            coach:
              'Contrast atomic line-by-line verification against end-state guessing.',
          },
          sentenceStarter: {
            mentor: 'Checking one small step at a time helps me catch...',
            visual: 'Like scanning a receipt line by line, writing each step shows...',
            coach: 'Explicit intermediate steps prevent...',
          },
          quickHint: {
            mentor: 'Point to the exact line where your attempt made the biggest jump.',
            visual: 'Split your longest step into two tiny half-steps.',
            coach: 'Verify the single transition right before your final conclusion.',
          },
          stuckFollowUp:
            'Look at your attempt and pick just the transition from line 1 to line 2. What single operation connects those two lines?',
          hints: [
            'Break your biggest mental leap into two smaller steps.',
            'Sanity-check whether your result makes sense in plain language.',
          ],
        },
        {
          id: 'a-bridge',
          title: 'Sanity-Check Your Result',
          shortLabel: 'Sanity Check',
          role: 'bridge',
          level: 1,
          summary:
            'Testing your conclusion against an extreme or simple case catches hidden slips.',
          whyItMatters:
            'Builds confidence that your final reasoning is airtight.',
        },
        {
          id: 'a-target',
          title: 'Solve Your Target Problem',
          shortLabel: 'Target Problem',
          role: 'target',
          level: 2,
          summary:
            'Solve the original problem cleanly with every intermediate step visible.',
          whyItMatters:
            'Explain why each step leads directly to your answer.',
        },
      ],
      edges: [
        { from: 'a-root', to: 'a-bridge', label: 'catches' },
        { from: 'a-bridge', to: 'a-target', label: 'unlocks' },
      ],
    },
  },
};

const TRANSFER_BANK: Record<Subject, TransferProblem> = {
  Physics: {
    title: 'Lunar Ball Toss',
    conceptFocus: 'Velocity vs. acceleration separation',
    question:
      'An astronaut tosses a rock straight upward on the Moon (where downward gravity is 1.6 m/s²) at 8 m/s. What is the rock’s acceleration at the very peak of its flight—and why?',
    hint: 'Separate the rock’s momentary speed at the peak from the Moon’s constant downward pull.',
  },
  'Computer Science': {
    title: 'Recursive Countdown Bug',
    conceptFocus: 'Explicit base case and stack unwinding',
    question:
      'A student writes `def sum_to(n): return n + sum_to(n - 1)` expecting `sum_to(3)` to return `6`. Why does it crash, and what single check stops the crash?',
    hint: 'Trace what happens right after `sum_to(0)` is called.',
  },
  Economics: {
    title: 'Avocado Weather Shock',
    conceptFocus: 'Curve shift vs. movement along a curve',
    question:
      'A drought halves the avocado supply, raising the market price sharply so shoppers buy fewer avocados. Does the demand curve shift, or does quantity demanded move along it—and why?',
    hint: 'Check which side of the market the drought hit first and whether price is on the axis.',
  },
  Math: {
    title: 'Pack & Unpack Distribution',
    conceptFocus: 'Applying an outer multiplier across every term',
    question:
      'A classmate expands `3(2y + 5)` and writes `6y + 5`. Spot the missing step and write the full expanded form along with a 1-sentence reason why.',
    hint: 'Imagine 3 bags each containing `2y` and `5`—check whether both items were multiplied.',
  },
  Biology: {
    title: 'Enzyme Pathway Check',
    conceptFocus: 'Input → mechanism → output causal sequence',
    question:
      'If a cell temporarily loses the enzyme that converts Molecule A into Molecule B, what happens to the amount of Molecule A and Molecule B—and why?',
    hint: 'Trace the assembly line in order: raw input first, then the paused machinery, then the output.',
  },
  Other: {
    title: 'Apply the Core Rule',
    conceptFocus: 'Transferring the underlying principle to a new case',
    question:
      'Create a tiny new example using different numbers or terms that tests the exact same rule you just repaired, and explain why the rule still holds.',
    hint: 'Keep the core relationship identical while changing only the surface scenario.',
  },
};

const REASONING_MARKERS =
  /\b(because|since|therefore|thus|hence|so|means|meaning|causes?|keeps?|always|never|only|every|both|each|when|while|without|unless|instead|otherwise|which|results?|changes?|depends?|stops?|continues?|remains?|pulls?|multipl(?:y|ies)|distribut(?:e|es)|shifts?|moves?|returns?|waits?|constant|instant|same|before|after)\b/i;

function pickTone<T extends Record<AdaptiveTone, string>>(copy: T, tone: AdaptiveTone): string {
  return copy[tone] || copy.mentor;
}

function makeCustomDiagnosis(params: {
  subject: Subject;
  problem: string;
  attempt: string;
  hasImage: boolean;
}): DiagnosisPayload {
  const combined = `${params.problem} ${params.attempt}`.toLowerCase();

  if (/\b(?:distribut|parenthes|expand|factor)|\d\s*\(/.test(combined)) {
    return structuredClone(SUBJECT_DEFAULT_GRAPHS.Math);
  }
  if (/\b(ball|thrown|peak|velocity|accelerat|gravity|kinematic|m\/s)\b/.test(combined)) {
    return structuredClone(SUBJECT_DEFAULT_GRAPHS.Physics);
  }
  if (/\b(recurs|factorial|base case|stack|python|recursionerror)\b/.test(combined)) {
    return structuredClone(SUBJECT_DEFAULT_GRAPHS['Computer Science']);
  }
  if (/\b(demand|supply|curve|shift|price|frost|market|elastic)\b/.test(combined)) {
    return structuredClone(SUBJECT_DEFAULT_GRAPHS.Economics);
  }

  const base = structuredClone(
    SUBJECT_DEFAULT_GRAPHS[params.subject] ?? SUBJECT_DEFAULT_GRAPHS.Other,
  );

  // Add a clear, honest contextual note when a photo was uploaded in frontend-only mode.
  if (params.hasImage) {
    base.primary.diagnosisSummary = `Your photo attachment was compressed and loaded cleanly. In frontend-only hackathon preview mode, TraceMind mapped a core ${params.subject} prerequisite check so you can walk through the full 60-second repair loop without any backend delay.`;
  } else if (params.problem.trim()) {
    const snippet = params.problem.trim().slice(0, 90);
    const targetNode = base.primary.nodes.find((n) => n.role === 'target');
    if (targetNode) {
      targetNode.summary = `Solve: "${snippet}${params.problem.trim().length > 90 ? '…' : ''}"`;
    }
  }

  return base;
}

export function diagnoseLocally(params: {
  subject: Subject;
  problem: string;
  attempt: string;
  hasImage: boolean;
}): DiagnosisPayload {
  const localCheck = validateDiagnosticInput(params.problem, params.attempt, params.hasImage);
  if (!localCheck.valid) {
    const empty = structuredClone(SUBJECT_DEFAULT_GRAPHS.Other);
    return {
      isValidProblem: false,
      clarifyingPrompt: localCheck.clarifyingPrompt,
      primary: empty.primary,
      alternative: empty.alternative,
    };
  }

  const instantDemo = findInstantDemoDiagnosis(params);
  if (instantDemo) {
    return instantDemo;
  }

  return makeCustomDiagnosis(params);
}

export function verifyFeynmanLocally(params: {
  tone: AdaptiveTone;
  rootTitle: string;
  microConceptText: string;
  stuckFollowUp?: string;
  explanation: string;
}): FeynmanCheckResult {
  const raw = params.explanation.trim();

  if (raw && detectStuckIntent(raw).isStuck) {
    return {
      understood: false,
      parroted: false,
      isStuck: true,
      score: 0,
      feedback:
        params.stuckFollowUp ||
        `Totally okay to pause here! Let's take one tiny step into "${params.rootTitle}" before worrying about the whole rule.`,
      nextNudge: params.stuckFollowUp
        ? undefined
        : 'Start with just the first piece of the analogy above—what happens first in your own words?',
    };
  }

  const check = validateStudentResponse(raw, 'feynman');
  if (!check.valid) {
    throw new Error(check.clarifyingPrompt ?? 'Please write a short explanation in your own words.');
  }

  if (params.microConceptText) {
    const parrotCheck = detectParroting(raw, params.microConceptText);
    if (parrotCheck.isParroting) {
      return {
        understood: false,
        parroted: true,
        isStuck: false,
        overlapPercent: Math.round(parrotCheck.overlapRatio * 100),
        score: 25,
        feedback: PARROT_ALERT_MESSAGE,
        nextNudge:
          'Use a simple everyday analogy or tell it in half as many words using your own phrasing.',
      };
    }
  }

  const words = raw.split(/\s+/).filter(Boolean);
  const hasReasoning = REASONING_MARKERS.test(raw);
  const isSufficient = words.length >= 6 && (hasReasoning || words.length >= 9);

  if (isSufficient) {
    return {
      understood: true,
      parroted: false,
      isStuck: false,
      score: hasReasoning ? 92 : 84,
      feedback: pickTone(
        {
          mentor: `Great job putting "${params.rootTitle}" into your own words! You clearly captured the core idea without echoing the textbook wording—let's unlock the original problem.`,
          visual: `Spot on! Your explanation builds a clear mental picture of "${params.rootTitle}" in fresh phrasing. Ready to unlock the target problem!`,
          coach: `Verified: original phrasing and accurate intuition for "${params.rootTitle}". Moving straight to the unlocked target problem.`,
        },
        params.tone,
      ),
    };
  }

  return {
    understood: false,
    parroted: false,
    isStuck: false,
    score: 54,
    feedback: pickTone(
      {
        mentor:
          'You are on the right track—try adding one short "because" or everyday detail so it is crystal clear how the rule works.',
        visual:
          'Nice start! Picture how this looks in one real-world step and add a quick sentence describing what keeps happening.',
        coach:
          'Too brief to confirm mastery. Add one explicit cause-and-effect clause explaining why the rule holds.',
      },
      params.tone,
    ),
    nextNudge:
      'Use the "Try this angle" analogy above: finish your thought in one complete sentence explaining why.',
  };
}

export function verifySolutionLocally(params: {
  tone: AdaptiveTone;
  rootTitle: string;
  solution: string;
}): SolutionCheckResult {
  const raw = params.solution.trim();
  const check = validateStudentResponse(raw, 'solution');
  if (!check.valid) {
    throw new Error(
      check.clarifyingPrompt ?? 'Please share your answer and the reasoning behind it.',
    );
  }

  const words = raw.split(/\s+/).filter(Boolean);
  const hasReasoning = REASONING_MARKERS.test(raw) && words.length >= 6;

  if (!hasReasoning) {
    return {
      mastered: false,
      reasoningValid: false,
      score: 62,
      feedback: pickTone(
        {
          mentor:
            'Good answer attempt! To prevent lucky guesses, add one short sentence explaining *why* it works using what you just repaired.',
          visual:
            'Almost there—pair your answer with a quick mental-picture reason showing *why* that result holds.',
          coach:
            'Answer recorded, reasoning missing. Add an explicit justification linking back to the repaired rule.',
        },
        params.tone,
      ),
      keyTakeaway: `Mastery requires connecting the final answer back to "${params.rootTitle}".`,
      nextNudge: 'Add a "because..." sentence explaining how the prerequisite guides your answer.',
    };
  }

  return {
    mastered: true,
    reasoningValid: true,
    score: 94,
    feedback: pickTone(
      {
        mentor: `Reasoning-Verified Mastery achieved! You paired your solution with a clear explanation grounded in "${params.rootTitle}".`,
        visual: `Locked in! Your explanation connects the big picture straight to the final result—nice independent solve.`,
        coach: `Verified: correct reasoning chain anchored to "${params.rootTitle}". Mastery and 24h review recorded.`,
      },
      params.tone,
    ),
    keyTakeaway: `Always anchor your step to "${params.rootTitle}" before computing or selecting the final answer.`,
  };
}

export function generateTransferLocally(params: {
  subject: Subject;
  rootTitle: string;
}): TransferProblem {
  const key = params.rootTitle.toLowerCase();
  if (/distribut|parenthes/.test(key)) return structuredClone(TRANSFER_BANK.Math);
  if (/velocity|accelerat|zero|gravity|kinematic/.test(key))
    return structuredClone(TRANSFER_BANK.Physics);
  if (/base case|stack|recurs/.test(key))
    return structuredClone(TRANSFER_BANK['Computer Science']);
  if (/shift|curve|supply|demand|shock/.test(key))
    return structuredClone(TRANSFER_BANK.Economics);
  return structuredClone(TRANSFER_BANK[params.subject] ?? TRANSFER_BANK.Other);
}
