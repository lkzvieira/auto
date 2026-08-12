import test from 'node:test';
import assert from 'node:assert/strict';

import {
  analyzeReviews,
  matchThemes,
  normalize,
  recurringPhrases,
  splitSentences,
} from '../server/analyze.js';
import { composeReview } from '../server/compose.js';
import { getDemoPlace, searchDemoPlaces } from '../server/demo-data.js';

test('normalize strips accents and case', () => {
  assert.equal(normalize('PÉSSIMO  Atendimento'), 'pessimo atendimento');
});

test('splitSentences breaks on punctuation and newlines', () => {
  const sentences = splitSentences('Waited an hour. The food was cold!\nNever again');
  assert.deepEqual(sentences, ['Waited an hour.', 'The food was cold!', 'Never again']);
});

test('matchThemes finds themes in English and Portuguese', () => {
  const en = matchThemes('The waiter was rude and the bathroom was dirty.');
  assert.deepEqual(en.map((t) => t.id).sort(), ['cleanliness', 'staff-attitude']);

  const pt = matchThemes('Atendimento pessimo, a garconete foi grosseira e o lugar estava sujo.');
  assert.ok(pt.map((t) => t.id).includes('staff-attitude'));
  assert.ok(pt.map((t) => t.id).includes('cleanliness'));
});

test('matchThemes attaches the sentence a keyword came from', () => {
  const [theme] = matchThemes('Great location. We waited 45 minutes for nothing.');
  assert.equal(theme.id, 'wait-time');
  assert.deepEqual(theme.sentences, ['We waited 45 minutes for nothing.']);
});

test('keyword matching respects word boundaries', () => {
  assert.equal(matchThemes('The slowdownish thing').length, 0);
  assert.equal(matchThemes('Service was slow').length > 0, true);
});

test('recurringPhrases only keeps phrases seen in several reviews', () => {
  const phrases = recurringPhrases([
    'the wait time was terrible',
    'wait time was terrible again',
    'lovely place',
  ]);
  const found = phrases.map((p) => p.phrase);
  assert.ok(found.includes('wait time'));
  assert.ok(!found.includes('lovely place'));
});

test('recurringPhrases never joins words across a sentence boundary', () => {
  const phrases = recurringPhrases(
    ['They forgot my sandwich. Completely wrong order.', 'They forgot my sandwich. Completely wrong order.'],
    { minDocs: 2 },
  ).map((p) => p.phrase);
  assert.ok(phrases.includes('forgot my sandwich'));
  assert.ok(!phrases.some((p) => p.includes('sandwich completely')));
});

test('recurringPhrases drops filler words standing alone', () => {
  const phrases = recurringPhrases(['dirty place here', 'dirty place here'], { minDocs: 2 }).map(
    (p) => p.phrase,
  );
  assert.ok(!phrases.includes('place'));
  assert.ok(phrases.includes('dirty place'));
});

test('analyzeReviews summarises totals and the rating distribution', () => {
  const analysis = analyzeReviews([
    { rating: 1, text: 'Rude staff and a long wait.' },
    { rating: 2, text: 'The place was dirty.' },
    { rating: 3, text: 'It was fine.' },
    { rating: 5, text: 'Delicious food and friendly staff.' },
  ]);

  assert.equal(analysis.totals.count, 4);
  assert.equal(analysis.totals.negativeCount, 2);
  assert.equal(analysis.totals.positiveCount, 1);
  assert.equal(analysis.totals.neutralCount, 1);
  assert.equal(analysis.totals.average, 2.75);
  assert.deepEqual(analysis.totals.distribution, { 1: 1, 2: 1, 3: 1, 4: 0, 5: 1 });
});

test('pain points come only from 1-2 star reviews', () => {
  const analysis = analyzeReviews([
    { rating: 1, text: 'Extremely dirty tables.' },
    { rating: 5, text: 'A bit dirty but I loved it.' },
  ]);
  const cleanliness = analysis.painPoints.find((p) => p.id === 'cleanliness');
  assert.equal(cleanliness.count, 1);
  assert.equal(analysis.totals.negativeCount, 1);
});

test('pain points are ranked by severity and carry evidence', () => {
  const analysis = analyzeReviews([
    { author: 'A', rating: 1, text: 'Cockroach on the table, filthy bathroom.' },
    { author: 'B', rating: 1, text: 'The place is dirty and smelled bad.' },
    { author: 'C', rating: 2, text: 'No parking nearby.' },
  ]);

  assert.equal(analysis.painPoints[0].id, 'cleanliness');
  assert.equal(analysis.painPoints[0].count, 2);
  assert.equal(analysis.painPoints[0].severityPct, 100);
  assert.ok(analysis.painPoints[0].quotes.length > 0);
  assert.ok(analysis.painPoints[0].quotes[0].text.length > 0);
});

test('praise is collected from 4-5 star reviews', () => {
  const analysis = analyzeReviews([
    { rating: 5, text: 'Friendly staff and delicious cake.' },
    { rating: 4, text: 'Very friendly team.' },
    { rating: 1, text: 'Slow service.' },
  ]);
  const staff = analysis.praise.find((p) => p.id === 'good-staff');
  assert.equal(staff.count, 2);
});

test('analyzeReviews tolerates empty and malformed input', () => {
  const analysis = analyzeReviews([{ rating: 'x' }, null, { rating: 9, text: '' }]);
  assert.equal(analysis.totals.count, 1);
  assert.equal(analysis.totals.distribution[5], 1);
  assert.deepEqual(analysis.painPoints, []);
});

test('demo dataset is searchable and analysable end to end', () => {
  const matches = searchDemoPlaces('aurora');
  assert.equal(matches.length, 1);

  const { place, reviews } = getDemoPlace(matches[0].id);
  assert.equal(place.name, 'Cafe Aurora');
  assert.ok(reviews.length >= 10);

  const analysis = analyzeReviews(reviews);
  assert.ok(analysis.painPoints.length >= 5);
  assert.ok(analysis.totals.negativeCount > 0);
});

test('composeReview builds a draft from the selected points', () => {
  const result = composeReview({
    placeName: 'Cafe Aurora',
    rating: 1,
    points: [
      { id: 'wait-time', label: 'Waiting time & delays', note: 'We waited 50 minutes.' },
      { id: 'cleanliness', label: 'Cleanliness & hygiene' },
    ],
    ownExperience: 'Went on a Saturday night with two friends',
    language: 'en',
  });

  assert.match(result.draft, /Cafe Aurora/);
  assert.match(result.draft, /We waited 50 minutes\./);
  assert.match(result.draft, /Went on a Saturday night with two friends\./);
  assert.deepEqual(result.covered, ['Waiting time & delays', 'Cleanliness & hygiene']);
  assert.ok(result.wordCount > 20);
  assert.ok(result.disclosure.includes('first-hand'));
});

test('composeReview honours the Portuguese language option', () => {
  const result = composeReview({
    placeName: 'Cafe Aurora',
    rating: 2,
    language: 'pt',
    points: [{ id: 'staff-attitude' }],
  });
  assert.match(result.draft, /experiência|Infelizmente|Queria/i);
  assert.equal(result.language, 'pt');
  assert.ok(result.disclosure.includes('rascunho'));
});

test('the constructive tone lowercases the sentence it leads into', () => {
  const result = composeReview({
    rating: 2,
    tone: 'constructive',
    language: 'pt',
    points: [{ id: 'billing' }],
  });
  assert.match(result.draft, /reclamação: houve problema na cobrança/);
});

test('variant changes the wording of the draft', () => {
  const base = { placeName: 'X', rating: 1, points: [{ id: 'wait-time' }] };
  const a = composeReview({ ...base, variant: 0 }).draft;
  const b = composeReview({ ...base, variant: 1 }).draft;
  assert.notEqual(a, b);
});

test('length caps how many issues make it into the draft', () => {
  const points = [
    { id: 'wait-time' },
    { id: 'cleanliness' },
    { id: 'price-value' },
    { id: 'billing' },
    { id: 'delivery' },
  ];
  assert.equal(composeReview({ rating: 1, points, length: 'short' }).covered.length, 2);
  assert.equal(composeReview({ rating: 1, points, length: 'medium' }).covered.length, 4);
  assert.equal(composeReview({ rating: 1, points, length: 'detailed' }).covered.length, 5);
});

test('composeReview falls back to a generic sentence for unknown themes', () => {
  const result = composeReview({
    rating: 2,
    points: [{ id: 'mystery-theme', label: 'Something else' }],
  });
  assert.match(result.draft, /something else/i);
});

test('a high rating produces a positive framing', () => {
  const result = composeReview({ placeName: 'X', rating: 5, points: [], recommend: true });
  assert.match(result.draft, /good experience|got most of it right|enjoyed my visit/i);
});
