import type { AdaptiveTone, DemoScenario, Subject } from '../types';

export const SUBJECTS: Subject[] = [
  'Math',
  'Physics',
  'Computer Science',
  'Biology',
  'Economics',
  'Other',
];

export interface ToneOption {
  id: AdaptiveTone;
  label: string;
  description: string;
}

export const TONE_OPTIONS: ToneOption[] = [
  {
    id: 'mentor',
    label: 'Encouraging Mentor',
    description: 'Warm, confidence-building guidance that normalizes productive struggle.',
  },
  {
    id: 'visual',
    label: 'Simple & Visual',
    description: 'Everyday analogies and clear mental pictures with minimal jargon.',
  },
  {
    id: 'coach',
    label: 'Direct Coach',
    description: 'Crisp, exam-focused breakdown that gets straight to the point.',
  },
];

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'physics-kinematics',
    subject: 'Physics',
    title: 'Ball at Its Peak',
    subtitle: 'Kinematics · Velocity vs. acceleration',
    problem:
      'A ball is thrown straight upward at 15 m/s from ground level (neglect air resistance). What is the ball’s acceleration at the very highest point of its path?',
    attempt:
      'At the highest point the ball stops moving for an instant, so its velocity is 0 m/s. Since it stopped, I think the acceleration must also be 0 m/s² right at the peak.',
  },
  {
    id: 'cs-recursion',
    subject: 'Computer Science',
    title: 'Infinite Factorial',
    subtitle: 'Python · Recursion & base case',
    problem:
      'Write a recursive Python function `factorial(n)` that returns `n!` for any non-negative integer `n`. Why does the student’s code crash with a RecursionError?',
    attempt:
      'I wrote:\n\ndef factorial(n):\n    return n * factorial(n - 1)\n\nI thought multiplying by factorial(n - 1) would automatically stop once it reaches zero because anything times zero is zero.',
  },
  {
    id: 'econ-supply-demand',
    subject: 'Economics',
    title: 'Coffee Price Surge',
    subtitle: 'Microeconomics · Shift vs. movement',
    problem:
      'A severe frost destroys half of the world’s coffee harvest, causing the price of coffee to double. How does this affect the demand curve for coffee?',
    attempt:
      'Because coffee costs twice as much now, fewer people want to buy it. That means the entire demand curve shifts to the left.',
  },
];

export interface RootScaffolding {
  tryThisAngle: Record<AdaptiveTone, string>;
  sentenceStarter: Record<AdaptiveTone, string>;
  quickHint: Record<AdaptiveTone, string>;
  stuckFollowUp: string;
}

export const DEMO_SCAFFOLDING: Record<
  string,
  { primary: RootScaffolding; alternative: RootScaffolding }
> = {
  'physics-kinematics': {
    primary: {
      tryThisAngle: {
        mentor:
          'Imagine holding a car on a steep hill with your foot lightly on the brake—it rolls to a brief standstill before rolling backward. Does gravity stop pulling on the car just because its speed hits zero for a blink?',
        visual:
          'Picture a car slowing down up a ramp, pausing for one frozen movie frame, then rolling back down. Is the hill suddenly flat during that single paused frame?',
        coach:
          'Consider a tossed ball reversing direction: speed momentarily passes through zero. Does the net downward force disappear at that instant?',
      },
      sentenceStarter: {
        mentor: 'Even when an object pauses for a split second at the top, gravity still...',
        visual: 'Like a car on a ramp, stopping for one frame only means speed is zero while...',
        coach: 'Instantaneous velocity can equal zero while acceleration remains...',
      },
      quickHint: {
        mentor: 'Separate how fast it is moving right now from the constant pull changing that speed.',
        visual: 'Think of velocity as a snapshot of motion and acceleration as the steady tug changing it.',
        coach: 'Distinguish v(t) at one instant from dv/dt, which tracks the ongoing force.',
      },
      stuckFollowUp:
        'Start small: right before the top, the ball goes up slowly; right after the top, it moves down slowly. For the direction to flip like that, something has to keep pulling it the whole time—what force never takes a break?',
    },
    alternative: {
      tryThisAngle: {
        mentor:
          'Suppose your bank balance drops from +$10 to -$10 across one steady day, passing through $0 at noon. Did your daily spending rate pause at noon just because the balance hit $0?',
        visual:
          'Think of a thermometer dropping steadily from +2° to -2° past 0°. Is the room suddenly done cooling at the exact second it reads 0°?',
        coach:
          'Evaluate a quantity changing linearly through zero: does passing zero imply the rate of change equals zero?',
      },
      sentenceStarter: {
        mentor: 'Passing through zero only tells us the current value, not whether...',
        visual: 'Just like temperature passing 0°, hitting zero on the way down still means...',
        coach: 'A variable crossing zero does not imply its slope or derivative...',
      },
      quickHint: {
        mentor: 'A rate of change measures how fast a value crosses through a point, not where it sits.',
        visual: 'Track the arrow between numbers, not the single number sitting in the middle.',
        coach: 'Check the sign difference immediately before and after the crossing instant.',
      },
      stuckFollowUp:
        'Try this tiny step: if the temperature is +1° at 1:00 and -1° at 3:00, it hits 0° at 2:00. Did it stop getting colder at 2:00? How does that compare to a ball’s upward-to-downward speed?',
    },
  },
  'cs-recursion': {
    primary: {
      tryThisAngle: {
        mentor:
          'Imagine opening a nested set of Russian dolls to find a surprise inside. If nobody ever made the smallest solid doll with nothing inside to open, what happens when you keep twisting each doll apart?',
        visual:
          'Picture a set of gift boxes nested inside each other with no tiny bottom box that says "Stop here." How many boxes would you end up opening?',
        coach:
          'Trace a chain of delegated tasks where each worker hands off a smaller version to another worker. What condition must stop the chain from growing forever?',
      },
      sentenceStarter: {
        mentor: 'A recursive function stops safely only when it includes a condition that...',
        visual: 'Just like the smallest solid doll, a base case tells the code when to...',
        coach: 'Without an explicit stopping condition, each recursive call...',
      },
      quickHint: {
        mentor: 'Python cannot read math intuition like "times zero"—it needs a clear stopping branch.',
        visual: 'Ask yourself which tiny input is so simple you already know its return value directly.',
        coach: 'Check whether your code ever returns a literal value without calling itself again.',
      },
      stuckFollowUp:
        'Start with just `n = 1`: trace your code line by line. It calls `factorial(0)`, then `factorial(-1)`, then `factorial(-2)`. What missing `if` check would tell Python to hand back a plain number instead of calling itself again?',
    },
    alternative: {
      tryThisAngle: {
        mentor:
          'Imagine stacking dinner plates for every friend you ask to double-check a recipe. Each friend puts a plate on the pile while waiting for the next friend’s answer—what happens if the pile hits the kitchen ceiling?',
        visual:
          'Picture sticky notes piled on your desk, one per unfinished question, before you get any answers back. What happens when the stack runs out of space?',
        coach:
          'Track pending function frames placed in memory before a return statement executes. Why does unbounded nesting overflow the call stack?',
      },
      sentenceStarter: {
        mentor: 'Before Python can finish multiplying, it keeps every waiting call inside...',
        visual: 'Like stacking notes until you run out of desk space, unreturned calls keep...',
        coach: 'Each unreturned recursive frame consumes stack memory until...',
      },
      quickHint: {
        mentor: 'Notice that multiplication happens only after the inner call hands an answer back.',
        visual: 'Count how many open questions wait in line simultaneously when calls never return.',
        coach: 'Separate winding down (stack growth) from unwinding (returning values).',
      },
      stuckFollowUp:
        'Trace `factorial(2)`: Python pauses `2 * ___` and opens a slot for `factorial(1)`, then pauses `1 * ___` for `factorial(0)`. Does it ever get to finish the multiplication while new slots keep piling up?',
    },
  },
  'econ-supply-demand': {
    primary: {
      tryThisAngle: {
        mentor:
          'Think of your favorite pizza place’s printed menu showing how many slices you’d buy at $2, $4, or $6. If the shop simply bumps the price tag from $4 to $6, did you need a brand-new menu—or did you just point to a different line on the same menu?',
        visual:
          'Picture a ladder leaning against a wall showing price on each rung. When the price tag climbs up one rung, are you stepping along the same ladder or dragging the whole ladder sideways?',
        coach:
          'Distinguish moving to a new price coordinate along a fixed demand schedule from rewriting the schedule because a non-price factor changed.',
      },
      sentenceStarter: {
        mentor: 'When only a good’s own price changes, buyers react by...',
        visual: 'Like pointing to a different line on the same menu, a price change only...',
        coach: 'Own-price changes alter quantity demanded along the curve, whereas a shift requires...',
      },
      quickHint: {
        mentor: 'Check whether the factor causing the change is printed on the vertical price axis.',
        visual: 'Same price axis variable = stay on the line; outside news = redraw the line.',
        coach: 'Separate own-price adjustments from exogenous factors like income or tastes.',
      },
      stuckFollowUp:
        'Try just the menu picture: if a $4 slice rises to $6, you buy fewer slices—that is a different row on the same price list. What kind of news (like doubling everyone’s paycheck) would change how many slices you want at *every* price?',
    },
    alternative: {
      tryThisAngle: {
        mentor:
          'Suppose a sudden freeze wipes out half the lemons at a farmers’ market. Who directly lost their crates of lemons—the shoppers walking around, or the growers trying to sell them?',
        visual:
          'Picture two separate teams on a market graph: growers making the product and shoppers buying it. Which team did the bad weather directly hit first?',
        coach:
          'Identify which market curve responds directly to a production input shock before reading the resulting equilibrium price change.',
      },
      sentenceStarter: {
        mentor: 'A harvest shock hits sellers first, which means the curve that actually shifts is...',
        visual: 'Because growers lost crates before shoppers changed their tastes, the shock moves...',
        coach: 'An input-availability shock shifts the supply schedule, causing price to adjust and...',
      },
      quickHint: {
        mentor: 'Trace the event in chronological order: frost happens first, price changes second.',
        visual: 'Follow the dominoes: weather hits crops → sellers’ side moves → price responds.',
        coach: 'Separate the initial curve shift from the secondary price reaction.',
      },
      stuckFollowUp:
        'Walk step one: did shoppers suddenly stop liking coffee because of the weather, or did farmers suddenly have fewer beans to sell? Which side of the market reacts first?',
    },
  },
};

export const DEMO_DIAGNOSES: Record<string, import('../types').DiagnosisPayload> = {
  'physics-kinematics': {
    isValidProblem: true,
    primary: {
      label: 'Primary Root Cause',
      errorType: 'Conceptual Misconception',
      confidenceScore: 94,
      diagnosisSummary:
        'You correctly noticed that the ball stops moving for a blink at the top, which means its velocity hits zero. The slip happens when zero velocity is treated as zero acceleration, ignoring that gravity keeps pulling without pause.',
      rootCauseTitle: 'Velocity vs. Acceleration',
      nodes: [
        {
          id: 'p-root',
          title: 'Velocity vs. Acceleration',
          shortLabel: 'v vs. a',
          role: 'root',
          level: 0,
          summary:
            'Velocity describes motion right now, while acceleration describes how quickly that velocity is changing.',
          whyItMatters:
            'An object can have zero speed for one instant while its velocity is still actively changing.',
          microConcept: {
            mentor:
              'Velocity tells you how fast an object is moving right now, while acceleration tells you how rapidly that motion is changing. Even at a split-second pause, an ongoing force keeps changing velocity.',
            visual:
              'Picture velocity as a single movie frame of speed and acceleration as the steady tug changing motion from one frame to the next. One paused frame does not turn off the tug.',
            coach:
              'Velocity v(t) is instantaneous speed with direction; acceleration a(t) = dv/dt is the rate velocity changes due to net force. v = 0 never forces a = 0.',
          },
          feynmanPrompt:
            'In your own words, why can an object have zero velocity for an instant while its acceleration is still non-zero?',
          tryThisAngle: DEMO_SCAFFOLDING['physics-kinematics'].primary.tryThisAngle,
          sentenceStarter: DEMO_SCAFFOLDING['physics-kinematics'].primary.sentenceStarter,
          quickHint: DEMO_SCAFFOLDING['physics-kinematics'].primary.quickHint,
          stuckFollowUp: DEMO_SCAFFOLDING['physics-kinematics'].primary.stuckFollowUp,
          hints: [
            'Compare the direction the ball moves just before the peak with just after.',
            'Ask whether Earth stops pulling on the ball just because speed hits zero.',
          ],
        },
        {
          id: 'p-bridge',
          title: 'Constant Downward Gravity',
          shortLabel: 'Gravity Pull',
          role: 'bridge',
          level: 1,
          summary:
            'During free fall with no air resistance, gravity acts continuously downward throughout the entire flight.',
          whyItMatters:
            'A constant net force produces the same acceleration on the way up, at the peak, and on the way down.',
        },
        {
          id: 'p-target',
          title: 'Acceleration at the Peak',
          shortLabel: 'Peak Problem',
          role: 'target',
          level: 2,
          summary:
            'Determine the ball’s exact acceleration at the very highest point of its vertical trajectory.',
          whyItMatters:
            'Apply the distinction between instantaneous speed and ongoing gravitational pull.',
        },
      ],
      edges: [
        { from: 'p-root', to: 'p-bridge', label: 'governs' },
        { from: 'p-bridge', to: 'p-target', label: 'unlocks' },
      ],
    },
    alternative: {
      label: 'Alternative Root Cause',
      errorType: 'Missing Prerequisite',
      confidenceScore: 71,
      diagnosisSummary:
        'Your reasoning treats the graph value at a single instant as if it equals the slope passing through that point. When velocity crosses from positive to negative through zero, the rate of change remains steep.',
      rootCauseTitle: 'Rate of Change Through Zero',
      nodes: [
        {
          id: 'a-root',
          title: 'Rate of Change Through Zero',
          shortLabel: 'Crossing Zero',
          role: 'root',
          level: 0,
          summary:
            'A quantity crossing through zero can still have a steady, non-zero slope across that moment.',
          whyItMatters:
            'Reading a value at one instant does not tell you how fast the value is changing.',
          microConcept: {
            mentor:
              'When a number drops smoothly from positive to negative, it must pass through zero along the way. Passing zero only tells you where the value sits, not whether the change has stopped.',
            visual:
              'Picture a straight downhill line crossing the horizontal axis on a chart. The dot sits at zero, yet the line stays tilted downward right through that dot.',
            coach:
              'A function crossing f(t) = 0 can retain a constant non-zero derivative f′(t). Always evaluate the slope across the point, not the point value itself.',
          },
          feynmanPrompt:
            'In your own words, why doesn’t a straight downward-sloping line become flat just because it crosses zero?',
          tryThisAngle: DEMO_SCAFFOLDING['physics-kinematics'].alternative.tryThisAngle,
          sentenceStarter: DEMO_SCAFFOLDING['physics-kinematics'].alternative.sentenceStarter,
          quickHint: DEMO_SCAFFOLDING['physics-kinematics'].alternative.quickHint,
          stuckFollowUp: DEMO_SCAFFOLDING['physics-kinematics'].alternative.stuckFollowUp,
          hints: [
            'Track the sign of velocity 0.1 seconds before and 0.1 seconds after the peak.',
            'Focus on the slope of the velocity-vs-time line rather than its height.',
          ],
        },
        {
          id: 'a-bridge',
          title: 'Velocity-Time Slope',
          shortLabel: 'v-t Slope',
          role: 'bridge',
          level: 1,
          summary:
            'Acceleration equals the slope of the velocity-vs-time graph, not the value of velocity itself.',
          whyItMatters:
            'In vertical free fall, that line stays straight and tilted right through the peak.',
        },
        {
          id: 'a-target',
          title: 'Acceleration at the Peak',
          shortLabel: 'Peak Problem',
          role: 'target',
          level: 2,
          summary:
            'Determine the ball’s exact acceleration at the very highest point of its vertical trajectory.',
          whyItMatters:
            'Read the slope crossing zero rather than assuming both value and slope vanish.',
        },
      ],
      edges: [
        { from: 'a-root', to: 'a-bridge', label: 'shapes' },
        { from: 'a-bridge', to: 'a-target', label: 'unlocks' },
      ],
    },
  },
  'cs-recursion': {
    isValidProblem: true,
    primary: {
      label: 'Primary Root Cause',
      errorType: 'Missing Prerequisite',
      confidenceScore: 95,
      diagnosisSummary:
        'Your recursive step shrinks `n` by 1 each time, which looks like it should head toward zero. However, Python does not stop automatically at zero—it keeps stepping into negative numbers until memory runs out.',
      rootCauseTitle: 'Explicit Base Case',
      nodes: [
        {
          id: 'p-root',
          title: 'Explicit Base Case',
          shortLabel: 'Base Case',
          role: 'root',
          level: 0,
          summary:
            'Every recursive function needs a stopping condition that returns a direct value without calling itself.',
          whyItMatters:
            'Without a base case, the function runs infinitely past the intended endpoint and crashes.',
          microConcept: {
            mentor:
              'A computer follows code literally and never guesses when a math pattern should stop. A base case is the clear check that gives back a simple answer directly so recursion can finish.',
            visual:
              'Think of a base case as the bottom floor of a staircase where you finally step off instead of taking another step down forever.',
            coach:
              'Recursion requires a terminating branch that returns a constant without self-invocation; otherwise the call depth exceeds Python’s stack limit.',
          },
          feynmanPrompt:
            'In your own words, why must a recursive function include an explicit base case instead of relying on math intuition?',
          tryThisAngle: DEMO_SCAFFOLDING['cs-recursion'].primary.tryThisAngle,
          sentenceStarter: DEMO_SCAFFOLDING['cs-recursion'].primary.sentenceStarter,
          quickHint: DEMO_SCAFFOLDING['cs-recursion'].primary.quickHint,
          stuckFollowUp: DEMO_SCAFFOLDING['cs-recursion'].primary.stuckFollowUp,
          hints: [
            'Trace what value of `n` is passed right after `factorial(0)`.',
            'Ask which smallest input has a value you can return directly without recursing.',
          ],
        },
        {
          id: 'p-bridge',
          title: 'Termination Guard in Code',
          shortLabel: 'Stop Guard',
          role: 'bridge',
          level: 1,
          summary:
            'An `if` check at the top of the function stops further self-calls before `n` turns negative.',
          whyItMatters:
            'Once the smallest case returns cleanly, all waiting multiplications can complete.',
        },
        {
          id: 'p-target',
          title: 'Fix Infinite Factorial',
          shortLabel: 'Factorial Bug',
          role: 'target',
          level: 2,
          summary:
            'Explain why `factorial(n)` raises a RecursionError and how to make it terminate safely.',
          whyItMatters:
            'Combine a clear stopping check with the existing recursive step.',
        },
      ],
      edges: [
        { from: 'p-root', to: 'p-bridge', label: 'enforces' },
        { from: 'p-bridge', to: 'p-target', label: 'unlocks' },
      ],
    },
    alternative: {
      label: 'Alternative Root Cause',
      errorType: 'Conceptual Misconception',
      confidenceScore: 73,
      diagnosisSummary:
        'Your intuition assumes Python multiplies by zero as soon as `n` reaches zero, ending the call. In reality, multiplication waits for the inner call to return first—and because no call ever returns, frames pile up forever.',
      rootCauseTitle: 'Call Stack Evaluation Order',
      nodes: [
        {
          id: 'a-root',
          title: 'Call Stack Evaluation Order',
          shortLabel: 'Call Stack',
          role: 'root',
          level: 0,
          summary:
            'Python pauses the current multiplication and pushes a new frame until the inner function call returns.',
          whyItMatters:
            'The outer operation cannot run until the deepest call hands back an actual number.',
          microConcept: {
            mentor:
              'Before Python can calculate `n * factorial(n - 1)`, it must finish evaluating `factorial(n - 1)` first. That means every unfinished call stays paused in memory waiting its turn.',
            visual:
              'Picture a tower of paused sticky notes on your desk—each note waits for the note above it to hand back a number before it can do its math.',
            coach:
              'Recursive expressions evaluate arguments before operators: frames accumulate on the call stack until a return unwinds them, causing RecursionError if unbounded.',
          },
          feynmanPrompt:
            'In your own words, why can’t Python multiply `n` by zero before the inner recursive call returns?',
          tryThisAngle: DEMO_SCAFFOLDING['cs-recursion'].alternative.tryThisAngle,
          sentenceStarter: DEMO_SCAFFOLDING['cs-recursion'].alternative.sentenceStarter,
          quickHint: DEMO_SCAFFOLDING['cs-recursion'].alternative.quickHint,
          stuckFollowUp: DEMO_SCAFFOLDING['cs-recursion'].alternative.stuckFollowUp,
          hints: [
            'Check whether Python knows the result of `factorial(0)` before calling `factorial(-1)`.',
            'Track the paused calls waiting on the stack simultaneously.',
          ],
        },
        {
          id: 'a-bridge',
          title: 'Unbounded Stack Growth',
          shortLabel: 'Stack Overflow',
          role: 'bridge',
          level: 1,
          summary:
            'Each waiting call uses a slot in memory; without returning, the stack hits Python’s safety limit.',
          whyItMatters:
            'This explains the exact RecursionError crash during execution.',
        },
        {
          id: 'a-target',
          title: 'Fix Infinite Factorial',
          shortLabel: 'Factorial Bug',
          role: 'target',
          level: 2,
          summary:
            'Explain why `factorial(n)` raises a RecursionError and how to make it terminate safely.',
          whyItMatters:
            'Understanding stack unwinding shows why every chain must return a concrete value.',
        },
      ],
      edges: [
        { from: 'a-root', to: 'a-bridge', label: 'drives' },
        { from: 'a-bridge', to: 'a-target', label: 'unlocks' },
      ],
    },
  },
  'econ-supply-demand': {
    isValidProblem: true,
    primary: {
      label: 'Primary Root Cause',
      errorType: 'Conceptual Misconception',
      confidenceScore: 93,
      diagnosisSummary:
        'You rightly connected a higher price with buyers wanting fewer cups of coffee. The gap is treating a change in the good’s own price as shifting the entire demand curve instead of moving to another point on the same curve.',
      rootCauseTitle: 'Shift vs. Movement Along Curve',
      nodes: [
        {
          id: 'p-root',
          title: 'Shift vs. Movement Along Curve',
          shortLabel: 'Shift vs. Move',
          role: 'root',
          level: 0,
          summary:
            'A change in a good’s own price moves along the curve; outside factors shift the entire curve.',
          whyItMatters:
            'Mixing up these two leads to predicting the wrong effect on market demand.',
          microConcept: {
            mentor:
              'A demand curve already records how much buyers want at every possible price. Changing the price tag moves you along that same curve rather than redrawing the curve itself.',
            visual:
              'Think of a curve like a printed ladder of price-quantity pairs: a new price means stepping to another rung, not dragging the whole ladder sideways.',
            coach:
              'Own-price changes alter quantity demanded (movement along D). Only non-price determinants (income, tastes, substitutes, expectations) shift D.',
          },
          feynmanPrompt:
            'In your own words, what is the difference between a change in quantity demanded and a shift of the demand curve?',
          tryThisAngle: DEMO_SCAFFOLDING['econ-supply-demand'].primary.tryThisAngle,
          sentenceStarter: DEMO_SCAFFOLDING['econ-supply-demand'].primary.sentenceStarter,
          quickHint: DEMO_SCAFFOLDING['econ-supply-demand'].primary.quickHint,
          stuckFollowUp: DEMO_SCAFFOLDING['econ-supply-demand'].primary.stuckFollowUp,
          hints: [
            'Check whether coffee’s price is already plotted on one of the graph axes.',
            'Ask whether buyers’ desire changed at *every* price or only because the tag rose.',
          ],
        },
        {
          id: 'p-bridge',
          title: 'Quantity Demanded Adjustment',
          shortLabel: 'Qty Demanded',
          role: 'bridge',
          level: 1,
          summary:
            'Higher coffee prices reduce the quantity demanded along the existing downward-sloping line.',
          whyItMatters:
            'This keeps the buyer preference schedule intact while reflecting the higher market price.',
        },
        {
          id: 'p-target',
          title: 'Coffee Harvest Price Effect',
          shortLabel: 'Coffee Market',
          role: 'target',
          level: 2,
          summary:
            'Explain how the doubled price from a frost affects the demand curve for coffee.',
          whyItMatters:
            'State clearly whether the demand curve shifts or stays fixed.',
        },
      ],
      edges: [
        { from: 'p-root', to: 'p-bridge', label: 'distinguishes' },
        { from: 'p-bridge', to: 'p-target', label: 'unlocks' },
      ],
    },
    alternative: {
      label: 'Alternative Root Cause',
      errorType: 'Missing Prerequisite',
      confidenceScore: 70,
      diagnosisSummary:
        'Your answer jumps straight to shoppers reacting without tracing which side of the market the frost actually disrupted first. A destroyed harvest hits producers directly, shifting supply before price rises for buyers.',
      rootCauseTitle: 'Supply Shock vs. Demand Shock',
      nodes: [
        {
          id: 'a-root',
          title: 'Supply Shock vs. Demand Shock',
          shortLabel: 'Market Shock',
          role: 'root',
          level: 0,
          summary:
            'Identify whether an event directly hits producers’ ability to sell or buyers’ willingness to purchase.',
          whyItMatters:
            'Shifting the wrong side of the market flips the predicted cause-and-effect chain.',
          microConcept: {
            mentor:
              'Every market story has a first domino: did something change for sellers making the item, or for buyers wanting it? Trace the shock on that side first before reading the new price.',
            visual:
              'Imagine two sides of a seesaw—growers on supply and shoppers on demand. Bad weather lands on the growers’ side first, which then moves the price.',
            coach:
              'Input or harvest shocks shift the supply curve first; the resulting price change then causes a movement along the unchanged demand curve.',
          },
          feynmanPrompt:
            'In your own words, why is it important to check which side of the market an event hits before drawing a shift?',
          tryThisAngle: DEMO_SCAFFOLDING['econ-supply-demand'].alternative.tryThisAngle,
          sentenceStarter: DEMO_SCAFFOLDING['econ-supply-demand'].alternative.sentenceStarter,
          quickHint: DEMO_SCAFFOLDING['econ-supply-demand'].alternative.quickHint,
          stuckFollowUp: DEMO_SCAFFOLDING['econ-supply-demand'].alternative.stuckFollowUp,
          hints: [
            'Ask whether the frost changed coffee drinkers’ tastes or farmers’ bean harvests.',
            'Trace the order: weather → supply → market price → buyers’ response.',
          ],
        },
        {
          id: 'a-bridge',
          title: 'Supply Shift Raises Price',
          shortLabel: 'Supply Shift',
          role: 'bridge',
          level: 1,
          summary:
            'Fewer coffee beans shift supply left, pushing the equilibrium price higher for consumers.',
          whyItMatters:
            'That higher price explains why shoppers buy less without demand itself shifting.',
        },
        {
          id: 'a-target',
          title: 'Coffee Harvest Price Effect',
          shortLabel: 'Coffee Market',
          role: 'target',
          level: 2,
          summary:
            'Explain how the doubled price from a frost affects the demand curve for coffee.',
          whyItMatters:
            'Separate the initial supply shock from how buyers respond along demand.',
        },
      ],
      edges: [
        { from: 'a-root', to: 'a-bridge', label: 'causes' },
        { from: 'a-bridge', to: 'a-target', label: 'unlocks' },
      ],
    },
  },
};

export function findInstantDemoDiagnosis(params: {
  subject: Subject;
  problem: string;
  attempt: string;
  hasImage: boolean;
}): import('../types').DiagnosisPayload | null {
  if (params.hasImage) return null;
  const trimmedProblem = params.problem.trim();
  const trimmedAttempt = params.attempt.trim();
  const matched = DEMO_SCENARIOS.find(
    (d) =>
      d.subject === params.subject &&
      d.problem.trim() === trimmedProblem &&
      d.attempt.trim() === trimmedAttempt,
  );
  if (!matched) return null;
  const payload = DEMO_DIAGNOSES[matched.id];
  if (!payload) return null;
  // Return a fresh clone so session mutations never alter the shared constant.
  return structuredClone(payload);
}


