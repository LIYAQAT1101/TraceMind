import type { AdaptiveTone, Subject, ToneCopy } from '../types';

export interface SocraticOption {
  id: string;
  label: string;
  isCorrect: boolean;
  feedback: string;
}

export interface SocraticCheckpoint {
  id: string;
  prompt: ToneCopy;
  options: [SocraticOption, SocraticOption, SocraticOption];
}

export interface FeynmanRuleChoice {
  id: string;
  label: string;
  isCorrect: boolean;
  feedback: string;
}

export interface SocraticRepairFlow {
  commonTrap: string;
  checkpoints: [SocraticCheckpoint, SocraticCheckpoint];
  ruleChoices: [FeynmanRuleChoice, FeynmanRuleChoice, FeynmanRuleChoice];
}

const FLOWS_BY_ROOT: Record<string, SocraticRepairFlow> = {
  'Velocity vs. Acceleration': {
    commonTrap: 'Treating a momentary stop (zero speed) as proof that the ongoing pull switched off.',
    checkpoints: [
      {
        id: 'phys-p-1',
        prompt: {
          mentor:
            'Think about a tiny moment right before the peak and right after it. How is the ball’s direction changing across that split second?',
          visual:
            'Picture two snapshots: just before the top (moving up) and just after the top (moving down). Did the motion stay frozen?',
          coach:
            'Compare v(t) immediately before and immediately after the apex. What happened to the velocity vector?',
        },
        options: [
          {
            id: 'a',
            label: 'It flips from upward to downward',
            isCorrect: true,
            feedback: 'Exactly—changing direction proves velocity is actively changing right through the top.',
          },
          {
            id: 'b',
            label: 'It stays stuck at zero forever',
            isCorrect: false,
            feedback: 'If it stayed stuck at zero, the ball would hover in midair! Check the next blink.',
          },
          {
            id: 'c',
            label: 'Gravity pauses and turns back on',
            isCorrect: false,
            feedback: 'Nothing physically shields the ball from Earth at the top—keep checking what changes.',
          },
        ],
      },
      {
        id: 'phys-p-2',
        prompt: {
          mentor:
            'Now separate the two jobs: speed checks where motion stands right now, while acceleration tracks what changes it. Which pull never takes a break?',
          visual:
            'Even when the car on a ramp pauses for one movie frame, which invisible tug is still tilting it backward?',
          coach:
            'Net force drives acceleration (a = F/m). Does the downward gravitational force vanish at v = 0?',
        },
        options: [
          {
            id: 'a',
            label: 'Downward pull acts steadily the whole trip',
            isCorrect: true,
            feedback: 'Spot on! Now put that idea into plain words in the Feynman Check below.',
          },
          {
            id: 'b',
            label: 'Upward throw force keeps pushing forever',
            isCorrect: false,
            feedback: 'Once the ball leaves your hand, your hand is no longer pushing it.',
          },
          {
            id: 'c',
            label: 'All forces cancel out at the exact peak',
            isCorrect: false,
            feedback: 'With no air resistance, gravity is the only force acting—nothing balances it.',
          },
        ],
      },
    ],
    ruleChoices: [
      {
        id: 'r1',
        label: 'A ball can pause for a blink while gravity keeps tugging it downward nonstop.',
        isCorrect: true,
        feedback: 'Nailed it—you separated momentary stillness from the steady downward pull!',
      },
      {
        id: 'r2',
        label: 'Whenever speed reads zero, acceleration automatically drops to zero too.',
        isCorrect: false,
        feedback: 'Careful—that mixes up the snapshot of speed with what changes the motion.',
      },
      {
        id: 'r3',
        label: 'Gravity switches off briefly at the top and restarts once the ball drops.',
        isCorrect: false,
        feedback: 'Earth keeps pulling the entire flight—no brief switch-off occurs.',
      },
    ],
  },
  'Rate of Change Through Zero': {
    commonTrap: 'Assuming a line crossing zero on a graph suddenly has a flat slope at that point.',
    checkpoints: [
      {
        id: 'phys-a-1',
        prompt: {
          mentor:
            'If a thermometer drops steadily from +2° to -2°, crossing 0° at noon, did the room stop cooling at noon?',
          visual:
            'Imagine a straight slide going downhill across ground level (0). Is the slide flat at that single dot?',
          coach:
            'For a linear crossing f(t) = 0, does the slope f′(t) equal zero at the intercept?',
        },
        options: [
          {
            id: 'a',
            label: 'No—the downward tilt stays steady across zero',
            isCorrect: true,
            feedback: 'Yes! Crossing zero only describes height, not tilt.',
          },
          {
            id: 'b',
            label: 'Yes—anything hitting zero has zero slope',
            isCorrect: false,
            feedback: 'Try tracing your finger straight through zero on a downhill line—it keeps dropping.',
          },
          {
            id: 'c',
            label: 'The slope flips sign exactly at zero',
            isCorrect: false,
            feedback: 'On a straight downhill line, the steepness and direction stay identical.',
          },
        ],
      },
      {
        id: 'phys-a-2',
        prompt: {
          mentor:
            'Great—so which part of a velocity-vs-time line tells us acceleration?',
          visual:
            'Look at the line itself: height shows current speed, and tilt shows how fast speed shifts. Which one is acceleration?',
          coach:
            'Match acceleration to its graphical feature on a v-t plot.',
        },
        options: [
          {
            id: 'a',
            label: 'The steepness (slope) of the line',
            isCorrect: true,
            feedback: 'Right! Ready to lock in the rule in plain words below.',
          },
          {
            id: 'b',
            label: 'Just the vertical height of the dot',
            isCorrect: false,
            feedback: 'Vertical height only reports velocity at that instant.',
          },
          {
            id: 'c',
            label: 'The total area under the starting point',
            isCorrect: false,
            feedback: 'Area tracks distance traveled, not acceleration.',
          },
        ],
      },
    ],
    ruleChoices: [
      {
        id: 'r1',
        label: 'A straight downhill trend keeps the same steepness even right as it passes through zero.',
        isCorrect: true,
        feedback: 'Exactly right—crossing zero never flattens a steady slope!',
      },
      {
        id: 'r2',
        label: 'Passing zero always flattens the slope to zero for that instant.',
        isCorrect: false,
        feedback: 'Height and steepness are separate measurements.',
      },
      {
        id: 'r3',
        label: 'You can only find steepness when values stay positive.',
        isCorrect: false,
        feedback: 'Negative and zero crossings still sit on the same sloped line.',
      },
    ],
  },
  'Explicit Base Case': {
    commonTrap: 'Expecting Python to automatically stop multiplying once the input hits zero.',
    checkpoints: [
      {
        id: 'cs-p-1',
        prompt: {
          mentor:
            'Let’s trace your function by hand: after calling `factorial(1)` and then `factorial(0)`, what does Python call next without an `if` check?',
          visual:
            'Picture nested boxes with no tiny solid bottom box. After opening box `0`, which box opens next?',
          coach:
            'Evaluate `factorial(n - 1)` when `n = 0` with no terminating guard.',
        },
        options: [
          {
            id: 'a',
            label: '`factorial(-1)`, then `-2`, forever',
            isCorrect: true,
            feedback: 'Exactly—Python blindly keeps counting down until memory fills up.',
          },
          {
            id: 'b',
            label: 'It returns `0` automatically',
            isCorrect: false,
            feedback: 'There is no `if n == 0` line, so Python never knows to stop at zero.',
          },
          {
            id: 'c',
            label: 'It skips negative numbers automatically',
            isCorrect: false,
            feedback: 'Code only skips numbers when you explicitly tell it to check.',
          },
        ],
      },
      {
        id: 'cs-p-2',
        prompt: {
          mentor:
            'So what single job does the base case perform inside a recursive function?',
          visual:
            'Like the bottom stair where you step off, what should the stopping branch give back?',
          coach:
            'Select the defining property of a terminating recursive branch.',
        },
        options: [
          {
            id: 'a',
            label: 'Hands back a plain answer with no self-call',
            isCorrect: true,
            feedback: 'Spot on! Now confirm the core rule below to unlock the fix.',
          },
          {
            id: 'b',
            label: 'Calls itself one extra time to double-check',
            isCorrect: false,
            feedback: 'Calling itself again keeps the loop alive instead of stopping it.',
          },
          {
            id: 'c',
            label: 'Multiplies the answer by zero to end',
            isCorrect: false,
            feedback: 'Even multiplying by zero still fails if the call chain never stops!',
          },
        ],
      },
    ],
    ruleChoices: [
      {
        id: 'r1',
        label: 'Like nested dolls with a solid core, recursion must include a stop rule that returns a plain value.',
        isCorrect: true,
        feedback: 'Clean and clear—you nailed why a base case stops infinite self-calls!',
      },
      {
        id: 'r2',
        label: 'Multiplying by zero makes Python exit any recursive loop automatically.',
        isCorrect: false,
        feedback: 'Python never guesses math shortcuts—it needs an explicit stopping branch.',
      },
      {
        id: 'r3',
        label: 'Recursion stops on its own once inputs become negative.',
        isCorrect: false,
        feedback: 'Negative numbers keep shrinking forever without a guard condition.',
      },
    ],
  },
  'Call Stack Evaluation Order': {
    commonTrap: 'Assuming outer multiplication executes before the inner recursive call returns.',
    checkpoints: [
      {
        id: 'cs-a-1',
        prompt: {
          mentor:
            'When Python sees `2 * factorial(1)`, which part has to produce a real number first?',
          visual:
            'Think of sticky notes: you cannot write the total until the note above yours passes back a number.',
          coach:
            'In `n * f(n - 1)`, identify the evaluation dependency order.',
        },
        options: [
          {
            id: 'a',
            label: 'The inner call `factorial(1)` must finish first',
            isCorrect: true,
            feedback: 'Yes! That waiting keeps old frames stacked in memory.',
          },
          {
            id: 'b',
            label: 'Python finishes multiplying `2 *` immediately',
            isCorrect: false,
            feedback: 'It cannot multiply `2` until it knows what number `factorial(1)` gives back.',
          },
          {
            id: 'c',
            label: 'Both run independently and ignore each other',
            isCorrect: false,
            feedback: 'The outer expression depends directly on the inner return value.',
          },
        ],
      },
      {
        id: 'cs-a-2',
        prompt: {
          mentor:
            'Because each frame waits for a return value, what triggers the `RecursionError`?',
          visual:
            'When waiting plates keep piling up toward the ceiling without removing any, what happens?',
          coach:
            'Identify the direct runtime cause of `RecursionError`.',
        },
        options: [
          {
            id: 'a',
            label: 'Unreturned frames fill the memory stack limit',
            isCorrect: true,
            feedback: 'Right! Now pick or type the core rule below.',
          },
          {
            id: 'b',
            label: 'Multiplying large numbers overflows integers',
            isCorrect: false,
            feedback: 'Python handles huge integers easily—the crash comes from waiting calls.',
          },
          {
            id: 'c',
            label: 'Zero is illegal inside multiplication',
            isCorrect: false,
            feedback: 'Multiplying by zero is completely legal in Python.',
          },
        ],
      },
    ],
    ruleChoices: [
      {
        id: 'r1',
        label: 'Waiting function calls stack up like piled plates until a returning value lets them unwind.',
        isCorrect: true,
        feedback: 'Exactly—stack frames grow until a base case finally sends a number back!',
      },
      {
        id: 'r2',
        label: 'Python always multiplies left-to-right before opening inner calls.',
        isCorrect: false,
        feedback: 'Arguments must finish evaluating before multiplication can run.',
      },
      {
        id: 'r3',
        label: 'RecursionError only happens when numbers turn negative.',
        isCorrect: false,
        feedback: 'It happens whenever stack depth exceeds Python’s limit without returning.',
      },
    ],
  },
  'Shift vs. Movement Along Curve': {
    commonTrap: 'Confusing a higher price tag on coffee with a shift of the entire demand curve.',
    checkpoints: [
      {
        id: 'econ-p-1',
        prompt: {
          mentor:
            'Take a second to check the axes of a demand graph: is coffee’s own price already listed on the vertical axis?',
          visual:
            'Look at your printed pizza menu: the price tags $2, $4, $6 are already rows on the same sheet.',
          coach:
            'Check whether the trigger variable (own price) is endogenous to the demand axis.',
        },
        options: [
          {
            id: 'a',
            label: 'Yes—own price is right on the vertical axis',
            isCorrect: true,
            feedback: 'Right! When a variable on the axis changes, you move along the existing curve.',
          },
          {
            id: 'b',
            label: 'No—only buyer income sits on the axis',
            isCorrect: false,
            feedback: 'Income is an outside factor; price itself is drawn on the vertical axis.',
          },
          {
            id: 'c',
            label: 'Curves always redraw for every price tag change',
            isCorrect: false,
            feedback: 'Then a curve would never hold more than one price at a time!',
          },
        ],
      },
      {
        id: 'econ-p-2',
        prompt: {
          mentor:
            'So when coffee doubles in price, did shoppers stop wanting coffee at *every* price—or just buy less at the higher price?',
          visual:
            'On the ladder of price rungs, climbing from $4 to $6 means moving to a new rung, not dragging the ladder sideways.',
          coach:
            'Distinguish a change in quantity demanded from a shift in demand.',
        },
        options: [
          {
            id: 'a',
            label: 'Just fewer cups at that higher price (same curve)',
            isCorrect: true,
            feedback: 'Spot on! Now capture that rule below to unlock the problem.',
          },
          {
            id: 'b',
            label: 'Preferences dropped at every possible price',
            isCorrect: false,
            feedback: 'A frost raises price; it doesn’t magically make people dislike coffee taste.',
          },
          {
            id: 'c',
            label: 'Demand shifts left and stays permanently lower',
            isCorrect: false,
            feedback: 'Wait—that describes a shift from outside news, not a price-axis change.',
          },
        ],
      },
    ],
    ruleChoices: [
      {
        id: 'r1',
        label: 'A new price tag just moves shoppers to another row on the same menu instead of rewriting it.',
        isCorrect: true,
        feedback: 'Crystal clear—you nailed movement along a curve vs. shifting the curve!',
      },
      {
        id: 'r2',
        label: 'Whenever a good gets pricier, its entire demand curve shifts left.',
        isCorrect: false,
        feedback: 'Careful—own-price moves you along the existing line, not sideways.',
      },
      {
        id: 'r3',
        label: 'Weather shocks directly lower buyers’ taste for a product.',
        isCorrect: false,
        feedback: 'Weather hits sellers’ crops first, raising the price tag.',
      },
    ],
  },
  'Supply Shock vs. Demand Shock': {
    commonTrap: 'Skipping straight to shoppers without checking which side of the market the frost hit first.',
    checkpoints: [
      {
        id: 'econ-a-1',
        prompt: {
          mentor:
            'Picture the frost hitting coffee farms: who directly lost their crop first?',
          visual:
            'On the market seesaw (growers vs. shoppers), which team did the bad weather land on?',
          coach:
            'Classify the frost event as a direct supply-side or demand-side shock.',
        },
        options: [
          {
            id: 'a',
            label: 'Growers / sellers making coffee beans',
            isCorrect: true,
            feedback: 'Yes! Fewer beans means the supply side moves first.',
          },
          {
            id: 'b',
            label: 'Shoppers drinking coffee at home',
            isCorrect: false,
            feedback: 'Shoppers didn’t lose their preference for coffee—only the price changed later.',
          },
          {
            id: 'c',
            label: 'Both sides shifted identically at once',
            isCorrect: false,
            feedback: 'Trace the dominoes in order: weather hits crops before prices rise.',
          },
        ],
      },
      {
        id: 'econ-a-2',
        prompt: {
          mentor:
            'Once supply shifts left and pushes the price up, how do shoppers respond?',
          visual:
            'Second domino: the higher price tag moves buyers to a new spot on which curve?',
          coach:
            'Identify the secondary demand-side reaction after the equilibrium price rises.',
        },
        options: [
          {
            id: 'a',
            label: 'They slide up along their existing demand line',
            isCorrect: true,
            feedback: 'Exactly! Lock in that rule below.',
          },
          {
            id: 'b',
            label: 'Their demand line also jumps to the left',
            isCorrect: false,
            feedback: 'The higher price is an own-price move, not an outside demand shock.',
          },
          {
            id: 'c',
            label: 'They buy more cups at the doubled price',
            isCorrect: false,
            feedback: 'Higher prices lower the quantity demanded along the line.',
          },
        ],
      },
    ],
    ruleChoices: [
      {
        id: 'r1',
        label: 'Weather hits sellers first, lifting the price tag so buyers slide along their unchanged line.',
        isCorrect: true,
        feedback: 'Spot on—tracing the first domino keeps supply and demand separate!',
      },
      {
        id: 'r2',
        label: 'Any big market event shifts both supply and demand in the same direction.',
        isCorrect: false,
        feedback: 'Check who is directly affected first before moving any curve.',
      },
      {
        id: 'r3',
        label: 'Prices rise only when shoppers change their tastes first.',
        isCorrect: false,
        feedback: 'A smaller harvest also lifts price by shrinking supply.',
      },
    ],
  },
  'The Distributive Property': {
    commonTrap: 'Multiplying only the first term inside parentheses and leaving the second untouched.',
    checkpoints: [
      {
        id: 'math-p-1',
        prompt: {
          mentor:
            'In `2(3x + 4)`, how many separate terms sit inside the parentheses?',
          visual:
            'Picture 2 gift bags holding two kinds of fruit: apples (`3x`) and bananas (`4`). How many item types sit in each bag?',
          coach:
            'Count the additive terms inside the grouping symbols before multiplying.',
        },
        options: [
          {
            id: 'a',
            label: 'Two separate terms: `3x` and `4`',
            isCorrect: true,
            feedback: 'Yes! Both items are part of the bundle being multiplied.',
          },
          {
            id: 'b',
            label: 'Only the first term `3x`',
            isCorrect: false,
            feedback: 'Look past the `+` sign—`4` is sitting inside the same parentheses!',
          },
          {
            id: 'c',
            label: 'One combined term `7x`',
            isCorrect: false,
            feedback: 'You cannot merge `3x` and `4` because one has `x` and one does not.',
          },
        ],
      },
      {
        id: 'math-p-2',
        prompt: {
          mentor:
            'So when you unpack 2 identical boxes, which items get scaled by 2?',
          visual:
            'When you empty both gift bags onto the table, what got doubled?',
          coach:
            'Apply the outer scalar across every term in the group.',
        },
        options: [
          {
            id: 'a',
            label: 'Every separate item inside gets multiplied',
            isCorrect: true,
            feedback: 'Right! Now confirm the rule in plain words below.',
          },
          {
            id: 'b',
            label: 'Only the variable piece gets doubled',
            isCorrect: false,
            feedback: 'Leaving the constant alone changes the total value of the boxes.',
          },
          {
            id: 'c',
            label: 'Add 2 instead of multiplying the second piece',
            isCorrect: false,
            feedback: 'A number directly outside parentheses means multiplication, not addition.',
          },
        ],
      },
    ],
    ruleChoices: [
      {
        id: 'r1',
        label: 'Doubling two identical boxes means doubling both the apples and the bananas inside every box.',
        isCorrect: true,
        feedback: 'Perfect everyday picture—both items inside get scaled equally!',
      },
      {
        id: 'r2',
        label: 'The outside number only multiplies whichever term touches the parenthesis.',
        isCorrect: false,
        feedback: 'Stopping at the first term leaves the remaining items unscaled.',
      },
      {
        id: 'r3',
        label: 'You combine unlike terms first, then multiply by the outside number.',
        isCorrect: false,
        feedback: 'Variable and constant terms must stay separate during distribution.',
      },
    ],
  },
};

function createDefaultFlow(subject: Subject, rootTitle: string): SocraticRepairFlow {
  return {
    commonTrap: `Jumping ahead before verifying the foundational rule behind "${rootTitle}".`,
    checkpoints: [
      {
        id: `${subject}-def-1`,
        prompt: {
          mentor:
            'Slow down for 5 seconds: before solving with any numbers, what is the first thing to double-check?',
          visual:
            'Picture putting the #1 rule on a tiny sticky note above the problem. What goes on it?',
          coach:
            'Identify the core invariant or constraint before executing the final calculation.',
        },
        options: [
          {
            id: 'a',
            label: 'Check the exact rule or condition holding the step together',
            isCorrect: true,
            feedback: 'Exactly—verifying the base rule prevents compounding slips.',
          },
          {
            id: 'b',
            label: 'Jump straight to the final number by gut feel',
            isCorrect: false,
            feedback: 'Shortcuts often hide a subtle condition that flips the outcome.',
          },
          {
            id: 'c',
            label: 'Copy the pattern from a different topic blindly',
            isCorrect: false,
            feedback: 'Always verify the setting and rule fit this specific question.',
          },
        ],
      },
      {
        id: `${subject}-def-2`,
        prompt: {
          mentor:
            'How do you know your answer is rock-solid instead of just a lucky guess?',
          visual:
            'Think of checking a receipt line by line instead of squinting at the bottom total.',
          coach:
            'Select the best verification habit before locking in a final solution.',
        },
        options: [
          {
            id: 'a',
            label: 'Pair the result with a 1-sentence reason tied to the rule',
            isCorrect: true,
            feedback: 'Spot on! Now pick or type the core rule below to unlock your target problem.',
          },
          {
            id: 'b',
            label: 'Stop as soon as a number looks familiar',
            isCorrect: false,
            feedback: 'Familiar numbers can still come from a skipped or reversed step.',
          },
          {
            id: 'c',
            label: 'Skip checking intermediate transitions',
            isCorrect: false,
            feedback: 'Hidden leaps between steps are where most slips sneak in.',
          },
        ],
      },
    ],
    ruleChoices: [
      {
        id: 'r1',
        label: 'Checking the basic rule and linking each small step line by line catches slips before guessing.',
        isCorrect: true,
        feedback: 'Well said—you verified the core principle and earned the unlock!',
      },
      {
        id: 'r2',
        label: 'The fastest shortcut always beats checking the underlying rule.',
        isCorrect: false,
        feedback: 'Shortcuts without verification lead to fragile guesses.',
      },
      {
        id: 'r3',
        label: 'Only the final number matters, not how each step connects.',
        isCorrect: false,
        feedback: 'Reasoning-verified mastery depends on knowing why the step works.',
      },
    ],
  };
}

export function getSocraticRepairFlow(subject: Subject, rootTitle: string): SocraticRepairFlow {
  if (FLOWS_BY_ROOT[rootTitle]) return FLOWS_BY_ROOT[rootTitle];
  const lower = rootTitle.toLowerCase();
  if (/distribut|parenthes/.test(lower)) return FLOWS_BY_ROOT['The Distributive Property'];
  if (/velocity|accelerat/.test(lower)) return FLOWS_BY_ROOT['Velocity vs. Acceleration'];
  if (/base case|recursion/.test(lower)) return FLOWS_BY_ROOT['Explicit Base Case'];
  if (/shift|movement/.test(lower)) return FLOWS_BY_ROOT['Shift vs. Movement Along Curve'];
  return createDefaultFlow(subject, rootTitle);
}

export function getTonePrompt(copy: ToneCopy, tone: AdaptiveTone): string {
  return copy[tone] || copy.mentor;
}
