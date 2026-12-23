export interface ValidationResult {
  valid: boolean;
  clarifyingPrompt?: string;
  field?: 'problem' | 'attempt' | 'both' | 'text';
}

const MAX_INPUT_LENGTH = 2000;

/**
 * Sanitizes untrusted user text before placing it inside XML-delimited
 * prompt blocks so users cannot break out of delimiters or send control bytes.
 */
export function sanitizeForPrompt(raw: string, maxLength = MAX_INPUT_LENGTH): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/\u0000/g, '')
    .replace(/[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    // Neutralize any attempt to close our prompt XML tags.
    .replace(
      /<\/?\s*(student_problem|student_attempt|student_explanation|student_solution|feynman_explanation|final_solution|micro_concept|try_this_angle|system_rules|instructions)\s*>/gi,
      (match) => match.replace(/</g, '‹').replace(/>/g, '›'),
    )
    .trim()
    .slice(0, maxLength);
}

/**
 * Detects likely gibberish such as keyboard mashing, repeated characters,
 * pure punctuation/numbers with no context, or vowel-less random consonant runs.
 */
export function looksLikeGibberish(input: string): boolean {
  const cleaned = input.trim();
  if (!cleaned) return true;

  // Contains mostly punctuation or symbols (allowing short code/math snippets if alphanumeric ratio ok)
  const alphaNum = cleaned.match(/[a-zA-Z0-9]/g) ?? [];
  if (alphaNum.length < 3) return true;
  if (alphaNum.length / cleaned.length < 0.35) return true;

  // Single repeated character like "aaaaaa" or "1111111"
  if (/^(.)\1{4,}$/i.test(cleaned.replace(/\s+/g, ''))) return true;

  // Check average word sanity when there are no obvious math operators/code symbols
  const hasMathOrCode = /[=+\-*/^<>()[\]{}:;_]/.test(cleaned);
  const words = cleaned
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => /[a-z]/.test(w));

  if (!hasMathOrCode && words.length > 0) {
    // Classic keyboard mash substrings
    const mashPatterns = /(asdf|qwer|zxcv|hjkl|jkl;|poiuy|mnbvc|fdsa)/i;
    if (words.length <= 3 && words.every((w) => mashPatterns.test(w))) {
      return true;
    }

    // Long single token with no vowels and not code/acronym
    if (
      words.length === 1 &&
      words[0].length >= 7 &&
      !/[aeiouy]/.test(words[0])
    ) {
      return true;
    }

    // Excessive repeated character run inside a word (e.g., "hellooooooo" or "xxxxxx")
    const mashWordCount = words.filter(
      (w) => /(.)\1{4,}/.test(w) || (w.length >= 8 && !/[aeiouy]/.test(w)),
    ).length;
    if (mashWordCount / words.length >= 0.6) {
      return true;
    }
  }

  return false;
}

/**
 * Validates the diagnostic form before running a client-side diagnostic check.
 * Returns a calm 1-line starter question when input is blank, too brief, or gibberish.
 * When a handwritten/textbook photo is attached, typed text may be brief or omitted.
 */
export function validateDiagnosticInput(
  problem: string,
  attempt: string,
  hasImage = false,
): ValidationResult {
  const p = problem.trim();
  const a = attempt.trim();

  if (hasImage) {
    if (p && looksLikeGibberish(p) && p.length >= 6) {
      return {
        valid: false,
        field: 'problem',
        clarifyingPrompt:
          'I could not quite read that typed note — leave it blank to rely on the photo, or add one clear line about the question.',
      };
    }
    if (a && looksLikeGibberish(a) && a.length >= 6) {
      return {
        valid: false,
        field: 'attempt',
        clarifyingPrompt:
          'Add one brief sentence about what got you stuck in the photo, or leave the field blank.',
      };
    }
    return { valid: true };
  }

  if (!p && !a) {
    return {
      valid: false,
      field: 'both',
      clarifyingPrompt:
        'What question got you stuck, and what answer or reasoning did you try first?',
    };
  }

  if (!p) {
    return {
      valid: false,
      field: 'problem',
      clarifyingPrompt:
        'Could you paste or summarize the question you were working on so I can trace the prerequisite?',
    };
  }

  if (!a) {
    return {
      valid: false,
      field: 'attempt',
      clarifyingPrompt:
        'Even a rough guess helps — what did you try, and where did your thinking feel shaky?',
    };
  }

  if (looksLikeGibberish(p) || p.length < 10) {
    return {
      valid: false,
      field: 'problem',
      clarifyingPrompt:
        'I could not quite read that problem — could you rephrase it in one clear sentence?',
    };
  }

  if (looksLikeGibberish(a) || a.length < 8) {
    return {
      valid: false,
      field: 'attempt',
      clarifyingPrompt:
        'Tell me a tiny bit more about your approach — what answer did you get and why did it feel right?',
    };
  }

  // Catch casual non-educational greetings
  const trivialGreeting = /^(hi|hello|hey|yo|sup|test|testing|ok|okay|nothing|idk|help|none|pls|please)[.!?\s]*$/i;
  if (trivialGreeting.test(p) || trivialGreeting.test(a)) {
    return {
      valid: false,
      field: trivialGreeting.test(p) ? 'problem' : 'attempt',
      clarifyingPrompt:
        'Which specific homework question or concept tripped you up today, and what did you try first?',
    };
  }

  return { valid: true };
}

/**
 * Validates a student's Feynman explanation or independent final solution attempt.
 */
export function validateStudentResponse(
  text: string,
  kind: 'feynman' | 'solution',
): ValidationResult {
  const cleaned = text.trim();
  if (!cleaned) {
    return {
      valid: false,
      field: 'text',
      clarifyingPrompt:
        kind === 'feynman'
          ? 'In 1–2 sentences of your own words, how would you explain this core idea to a friend?'
          : 'Write down your new answer and one sentence explaining why it holds up.',
    };
  }

  if (looksLikeGibberish(cleaned) || cleaned.length < 6) {
    return {
      valid: false,
      field: 'text',
      clarifyingPrompt:
        kind === 'feynman'
          ? 'Give it one short sentence in plain words — even an imperfect explanation helps check your understanding.'
          : 'Share both your updated answer and a quick line on the reasoning behind it.',
    };
  }

  return { valid: true };
}
