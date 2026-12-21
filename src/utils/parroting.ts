export const PARROT_ALERT_MESSAGE =
  "Looks like you echoed my explanation! Try explaining it in your own simple words—like you're teaching a friend.";

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'then', 'so', 'as', 'at', 'by', 'for',
  'in', 'of', 'on', 'to', 'up', 'is', 'it', 'be', 'are', 'was', 'were', 'been', 'being',
  'has', 'have', 'had', 'do', 'does', 'did', 'that', 'this', 'these', 'those', 'with',
  'from', 'into', 'than', 'when', 'where', 'which', 'while', 'will', 'would', 'could',
  'should', 'can', 'just', 'very', 'even', 'also', 'like', 'its', 'your', 'you', 'they',
  'them', 'their', 'not', 'only', 'over', 'about', 'because', 'more', 'most', 'some',
  'such', 'what', 'how', 'why', 'one', 'two', 'still', 'same',
]);

function normalizeTokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

function normalizePhrase(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface ParrotingCheckResult {
  isParroting: boolean;
  overlapRatio: number; // 0..1
  reason?: 'exact_substring' | 'high_word_overlap' | 'high_bigram_overlap';
}

/**
 * Computes whether a student's Feynman explanation closely copies or parrots
 * the AI-generated Micro-Concept text (threshold: > 65% word overlap,
 * direct long substring copy, or high consecutive-phrase overlap).
 */
export function detectParroting(
  studentText: string,
  referenceText: string,
  threshold = 0.65,
): ParrotingCheckResult {
  const sNorm = normalizePhrase(studentText);
  const rNorm = normalizePhrase(referenceText);

  if (!sNorm || !rNorm) {
    return { isParroting: false, overlapRatio: 0 };
  }

  // 1. Direct copy of a substantial chunk (8+ words or >= 60 chars)
  const sWordsRaw = sNorm.split(' ').filter(Boolean);
  if (sWordsRaw.length >= 6 && rNorm.includes(sNorm)) {
    return { isParroting: true, overlapRatio: 1, reason: 'exact_substring' };
  }

  // Check if any 8-word contiguous slice appears verbatim in reference
  if (sWordsRaw.length >= 8) {
    for (let i = 0; i <= sWordsRaw.length - 8; i++) {
      const slice = sWordsRaw.slice(i, i + 8).join(' ');
      if (rNorm.includes(slice)) {
        return { isParroting: true, overlapRatio: 0.92, reason: 'exact_substring' };
      }
    }
  }

  // 2. Content-word overlap (fraction of student's unique content words found in reference)
  const sTokens = normalizeTokens(studentText);
  const rTokens = normalizeTokens(referenceText);
  if (sTokens.length < 4 || rTokens.length === 0) {
    return { isParroting: false, overlapRatio: 0 };
  }

  const sSet = new Set(sTokens);
  const rSet = new Set(rTokens);
  let shared = 0;
  for (const w of sSet) {
    if (rSet.has(w)) shared += 1;
  }

  const overlapRatio = Number((shared / sSet.size).toFixed(3));
  if (overlapRatio > threshold) {
    return { isParroting: true, overlapRatio, reason: 'high_word_overlap' };
  }

  // 3. Bigram sequence overlap for lightly edited copy-pastes
  if (sWordsRaw.length >= 7) {
    const refBigrams = new Set<string>();
    const rWordsRaw = rNorm.split(' ').filter(Boolean);
    for (let i = 0; i < rWordsRaw.length - 1; i++) {
      refBigrams.add(`${rWordsRaw[i]} ${rWordsRaw[i + 1]}`);
    }
    let matchedBigrams = 0;
    const totalBigrams = sWordsRaw.length - 1;
    for (let i = 0; i < totalBigrams; i++) {
      if (refBigrams.has(`${sWordsRaw[i]} ${sWordsRaw[i + 1]}`)) {
        matchedBigrams += 1;
      }
    }
    const bigramRatio = Number((matchedBigrams / totalBigrams).toFixed(3));
    if (bigramRatio > 0.62) {
      return {
        isParroting: true,
        overlapRatio: Math.max(overlapRatio, bigramRatio),
        reason: 'high_bigram_overlap',
      };
    }
  }

  return { isParroting: false, overlapRatio };
}

export const STUCK_CARD_TITLE = "Let's break it down together";

const STUCK_PHRASE_PATTERNS: RegExp[] = [
  /\b(can'?t|cannot|don'?t|do not|didn'?t|won'?t|hard to)\s+(understand|get|follow|figure|explain)\b/i,
  /\b(not|never)\s+(understanding|getting|sure|following|clear)\b/i,
  /\b(i'?m|im|am|feeling|totally|really|still|super|so)\s+(stuck|lost|confused|blank|clueless)\b/i,
  /\b(no\s+idea|no\s+clue|idk|dunno|i\s+dk|beats\s+me)\b/i,
  /\b(what\s+(do\s+you\s+mean|does\s+that\s+mean|is\s+this))\b/i,
  /\b(explain\s+(again|simpler|simply|better|differently|more)|break\s+it\s+down|too\s+(hard|confusing|complicated))\b/i,
  /^(help|help\s+me|stuck|lost|confused|huh|what|\?+|none|nothing|skip|pass|nope|no)[.!?\s]*$/i,
];

export interface StuckIntentResult {
  isStuck: boolean;
  reason?: 'explicit_phrase' | 'too_few_words';
}

/**
 * Detects when a student expresses confusion/stuckness instead of attempting
 * an own-words explanation, so the UI can show warm step-by-step scaffolding
 * instead of "Almost there" or a misleading similarity percentage.
 */
export function detectStuckIntent(studentText: string): StuckIntentResult {
  const cleaned = studentText.trim();
  if (!cleaned) return { isStuck: false };

  const normalized = cleaned.replace(/[’‘]/g, "'");
  if (STUCK_PHRASE_PATTERNS.some((pattern) => pattern.test(normalized))) {
    return { isStuck: true, reason: 'explicit_phrase' };
  }

  // Meaningful non-stopword tokens (ignoring pure filler/punctuation).
  const meaningfulTokens = normalizeTokens(normalized);
  const rawWords = normalizePhrase(normalized).split(' ').filter(Boolean);
  if (rawWords.length > 0 && rawWords.length < 4 && meaningfulTokens.length < 3) {
    return { isStuck: true, reason: 'too_few_words' };
  }

  return { isStuck: false };
}

