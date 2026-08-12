/**
 * Review analysis engine.
 *
 * Everything here is local and deterministic: no external API, no model calls.
 * The goal is to turn a pile of reviews into (a) a readable picture of the
 * overall scores and (b) a ranked list of what specifically goes wrong in the
 * 1-2 star reviews, each item backed by the sentences it was extracted from.
 */

import { THEMES, POSITIVE_THEMES } from './themes.js';

/** Ratings at or below this are treated as the "bad reviews" set. */
export const NEGATIVE_MAX_RATING = 2;
/** Ratings at or above this are treated as praise. */
export const POSITIVE_MIN_RATING = 4;

const STOPWORDS = new Set([
  // English
  'the', 'a', 'an', 'and', 'or', 'but', 'if', 'of', 'to', 'in', 'on', 'at',
  'for', 'with', 'was', 'were', 'is', 'are', 'be', 'been', 'it', 'its', 'this',
  'that', 'they', 'them', 'we', 'us', 'our', 'i', 'my', 'me', 'you', 'your',
  'he', 'she', 'his', 'her', 'as', 'so', 'very', 'just', 'not', 'no', 'there',
  'here', 'had', 'have', 'has', 'did', 'do', 'does', 'would', 'will', 'can',
  'could', 'get', 'got', 'go', 'went', 'about', 'from', 'by', 'up', 'out',
  'all', 'more', 'than', 'then', 'when', 'what', 'who', 'how', 'because',
  'again', 'also', 'even', 'only', 'after', 'before', 'their', 'am', 'been',
  // Portuguese
  'o', 'os', 'as', 'um', 'uma', 'uns', 'umas', 'de', 'do', 'da', 'dos', 'das',
  'em', 'no', 'na', 'nos', 'nas', 'por', 'para', 'com', 'sem', 'que', 'e',
  'ou', 'mas', 'se', 'foi', 'era', 'sao', 'eh', 'esta', 'estava', 'ser',
  'ter', 'tem', 'tinha', 'eu', 'meu', 'minha', 'nos', 'nosso', 'nossa',
  'voce', 'ele', 'ela', 'eles', 'elas', 'isso', 'isto', 'aquilo', 'muito',
  'mais', 'menos', 'ja', 'ainda', 'so', 'nao', 'sim', 'la', 'ai', 'aqui',
  'quando', 'onde', 'como', 'porque', 'pois', 'depois', 'antes', 'todo',
  'toda', 'todos', 'todas', 'pra', 'pro', 'ao', 'aos', 'me', 'mim', 'meus',
]);

/**
 * Words that are too generic to be a useful "recurring word" on their own in a
 * review context. They are still allowed inside a longer phrase.
 */
const GENERIC_WORDS = new Set([
  'place', 'places', 'thing', 'things', 'people', 'person', 'really', 'clearly',
  'simply', 'actually', 'honestly', 'basically', 'something',
  'anything', 'nothing', 'always', 'never', 'ever', 'other', 'another', 'every',
  'lugar', 'lugares', 'coisa', 'coisas', 'pessoa', 'pessoas', 'realmente',
  'alguma', 'algum', 'nenhum', 'sempre', 'nunca', 'outro', 'outra', 'mesmo',
  'claramente', 'simplesmente', 'sinceramente',
]);

/** Lowercase + strip accents so "péssimo" and "pessimo" match the same keyword. */
export function normalize(text = '') {
  return String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Split a review body into sentence-ish chunks used as evidence quotes. */
export function splitSentences(text = '') {
  return String(text)
    .split(/(?<=[.!?])\s+|\n+/g)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const themeMatchers = new Map();

/**
 * One regex per theme, cached. Keywords are matched on word boundaries so
 * "slow" does not fire inside "slowdown-free" style words, while multi-word
 * keywords such as "cabelo na comida" still match as a phrase.
 */
function matcherFor(theme) {
  if (!themeMatchers.has(theme.id)) {
    const alternatives = theme.keywords
      .slice()
      .sort((a, b) => b.length - a.length)
      .map((kw) => escapeRegExp(normalize(kw)))
      .join('|');
    themeMatchers.set(theme.id, new RegExp(`(?<![a-z0-9])(${alternatives})(?![a-z0-9])`, 'g'));
  }
  return themeMatchers.get(theme.id);
}

/**
 * Find which themes a piece of text touches.
 * Returns [{ id, label, keywords, sentences }].
 */
export function matchThemes(text, themes = THEMES) {
  const normalized = normalize(text);
  if (!normalized) return [];

  const sentences = splitSentences(text);
  const results = [];

  for (const theme of themes) {
    const regex = matcherFor(theme);
    regex.lastIndex = 0;
    const hits = [...normalized.matchAll(regex)].map((m) => m[1]);
    if (hits.length === 0) continue;

    const unique = [...new Set(hits)];
    const evidence = sentences.filter((sentence) => {
      const ns = normalize(sentence);
      return unique.some((kw) => ns.includes(kw));
    });

    results.push({
      id: theme.id,
      label: theme.label,
      weight: theme.weight ?? 1,
      keywords: unique,
      sentences: evidence.length > 0 ? evidence : sentences.slice(0, 1),
    });
  }

  return results;
}

/**
 * Words and short phrases (1-3 tokens) that show up in several different bad
 * reviews. Counted per document, so a reviewer repeating themselves does not
 * inflate a phrase. N-grams never cross a sentence boundary, which would
 * otherwise glue unrelated words together ("sandwich completely wrong").
 */
export function recurringPhrases(texts, { minDocs = 2, limit = 12 } = {}) {
  const docFreq = new Map();

  for (const text of texts) {
    const seenInDoc = new Set();

    for (const sentence of splitSentences(text)) {
      const tokens = normalize(sentence)
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter(Boolean);

      for (let size = 1; size <= 3; size += 1) {
        for (let i = 0; i + size <= tokens.length; i += 1) {
          const gram = tokens.slice(i, i + size);
          // Skip phrases that are only filler, or that start/end on filler.
          if (STOPWORDS.has(gram[0]) || STOPWORDS.has(gram[gram.length - 1])) continue;
          if (gram.some((t) => t.length < 2)) continue;
          // A single word is only interesting if it carries some meaning.
          if (size === 1 && (gram[0].length < 5 || GENERIC_WORDS.has(gram[0]))) continue;
          const phrase = gram.join(' ');
          if (seenInDoc.has(phrase)) continue;
          seenInDoc.add(phrase);
          docFreq.set(phrase, (docFreq.get(phrase) ?? 0) + 1);
        }
      }
    }
  }

  const ranked = [...docFreq.entries()]
    .filter(([, count]) => count >= minDocs)
    .map(([phrase, count]) => ({ phrase, count }))
    .sort((a, b) => b.count - a.count || b.phrase.length - a.phrase.length);

  // Drop a short phrase when a longer phrase that contains it is equally common.
  const kept = [];
  for (const candidate of ranked) {
    const redundant = kept.some(
      (k) => k.count === candidate.count && k.phrase.includes(candidate.phrase),
    );
    if (!redundant) kept.push(candidate);
    if (kept.length >= limit) break;
  }

  return kept;
}

function ratingDistribution(reviews) {
  const dist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const review of reviews) {
    const rating = Math.round(Number(review.rating));
    if (rating >= 1 && rating <= 5) dist[rating] += 1;
  }
  return dist;
}

function average(values) {
  if (values.length === 0) return 0;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

function round(value, decimals = 2) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Main entry point.
 *
 * @param {Array<{id?:string, author?:string, rating:number, text:string, publishedAt?:string, relativeTime?:string}>} reviews
 * @returns {object} analysis payload consumed by the UI and by the composer
 */
export function analyzeReviews(reviews = []) {
  const clean = reviews
    .filter((r) => r && Number.isFinite(Number(r.rating)))
    .map((r, index) => ({
      id: r.id ?? `review-${index + 1}`,
      author: r.author ?? 'Anonymous',
      rating: Math.min(5, Math.max(1, Math.round(Number(r.rating)))),
      text: (r.text ?? '').trim(),
      publishedAt: r.publishedAt ?? null,
      relativeTime: r.relativeTime ?? null,
      language: r.language ?? null,
    }));

  const negative = clean.filter((r) => r.rating <= NEGATIVE_MAX_RATING);
  const positive = clean.filter((r) => r.rating >= POSITIVE_MIN_RATING);
  const neutral = clean.filter(
    (r) => r.rating > NEGATIVE_MAX_RATING && r.rating < POSITIVE_MIN_RATING,
  );

  // --- Pain points: cluster the 1-2 star reviews ------------------------------
  const buckets = new Map();
  const negativeReviews = [];

  for (const review of negative) {
    const matches = matchThemes(review.text, THEMES);
    negativeReviews.push({
      ...review,
      themes: matches.map((m) => ({ id: m.id, label: m.label })),
    });

    for (const match of matches) {
      if (!buckets.has(match.id)) {
        buckets.set(match.id, {
          id: match.id,
          label: match.label,
          weight: match.weight,
          reviewIds: new Set(),
          ratings: [],
          keywords: new Set(),
          quotes: [],
        });
      }
      const bucket = buckets.get(match.id);
      if (bucket.reviewIds.has(review.id)) continue;
      bucket.reviewIds.add(review.id);
      bucket.ratings.push(review.rating);
      match.keywords.forEach((kw) => bucket.keywords.add(kw));
      for (const sentence of match.sentences.slice(0, 2)) {
        bucket.quotes.push({
          reviewId: review.id,
          author: review.author,
          rating: review.rating,
          text: sentence,
        });
      }
    }
  }

  let painPoints = [...buckets.values()].map((bucket) => {
    const count = bucket.reviewIds.size;
    const avgRating = average(bucket.ratings);
    return {
      id: bucket.id,
      label: bucket.label,
      count,
      share: negative.length > 0 ? round(count / negative.length, 3) : 0,
      avgRating: round(avgRating, 2),
      // Frequency x how angry those reviewers were x how damaging the topic is.
      severity: round(count * bucket.weight * (3 - avgRating), 2),
      keywords: [...bucket.keywords].sort(),
      quotes: bucket.quotes.slice(0, 6),
    };
  });

  const maxSeverity = painPoints.reduce((max, p) => Math.max(max, p.severity), 0);
  painPoints = painPoints
    .map((p) => ({
      ...p,
      severityPct: maxSeverity > 0 ? Math.round((p.severity / maxSeverity) * 100) : 0,
    }))
    .sort((a, b) => b.severity - a.severity || b.count - a.count);

  const uncategorised = negativeReviews.filter((r) => r.themes.length === 0);

  // --- Praise: what the 4-5 star reviews keep mentioning ---------------------
  const praiseBuckets = new Map();
  for (const review of positive) {
    for (const match of matchThemes(review.text, POSITIVE_THEMES)) {
      if (!praiseBuckets.has(match.id)) {
        praiseBuckets.set(match.id, { id: match.id, label: match.label, reviewIds: new Set() });
      }
      praiseBuckets.get(match.id).reviewIds.add(review.id);
    }
  }
  const praise = [...praiseBuckets.values()]
    .map((b) => ({
      id: b.id,
      label: b.label,
      count: b.reviewIds.size,
      share: positive.length > 0 ? round(b.reviewIds.size / positive.length, 3) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const ratings = clean.map((r) => r.rating);

  return {
    generatedAt: new Date().toISOString(),
    totals: {
      count: clean.length,
      average: round(average(ratings), 2),
      distribution: ratingDistribution(clean),
      negativeCount: negative.length,
      neutralCount: neutral.length,
      positiveCount: positive.length,
      negativeShare: clean.length > 0 ? round(negative.length / clean.length, 3) : 0,
      withText: clean.filter((r) => r.text.length > 0).length,
    },
    painPoints,
    praise,
    recurringPhrases: recurringPhrases(negative.map((r) => r.text)),
    negativeReviews: negativeReviews.sort(
      (a, b) => a.rating - b.rating || b.text.length - a.text.length,
    ),
    uncategorisedCount: uncategorised.length,
  };
}
