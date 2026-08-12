/**
 * Review Radar front-end.
 * Plain ES modules, no build step, no framework.
 */

const state = {
  place: null,
  reviews: [],
  analysis: null,
  variant: 0,
};

const $ = (id) => document.getElementById(id);

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const stars = (n) => '★'.repeat(n) + '☆'.repeat(Math.max(0, 5 - n));
const pct = (value) => `${Math.round((value ?? 0) * 100)}%`;

async function api(path, options) {
  const response = await fetch(path, options);
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || `Request failed (${response.status})`);
  return payload;
}

/* ── tabs ─────────────────────────────────────────────────────────────────── */

function showTab(name) {
  for (const tab of document.querySelectorAll('.tab')) {
    const active = tab.dataset.tab === name;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', String(active));
  }
  for (const panel of document.querySelectorAll('.panel')) {
    panel.classList.toggle('is-active', panel.id === `panel-${name}`);
  }
}

document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => showTab(tab.dataset.tab));
});

/* ── source badge ─────────────────────────────────────────────────────────── */

api('/api/health')
  .then((health) => {
    const badge = $('source-badge');
    if (health.googleConfigured) {
      badge.textContent = 'Live: Google Places API';
      badge.classList.add('is-live');
    } else {
      badge.textContent = 'Demo data (no API key)';
      badge.title = 'Set GOOGLE_MAPS_API_KEY in .env to search real places.';
    }
  })
  .catch(() => {
    $('source-badge').textContent = 'offline';
  });

/* ── search ───────────────────────────────────────────────────────────────── */

$('search-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const query = $('search-input').value.trim();
  if (!query) return;

  setHint('Searching…');
  $('search-results').innerHTML = '';

  try {
    const { places, source } = await api(`/api/search?q=${encodeURIComponent(query)}`);
    if (places.length === 0) {
      setHint('No place matched that name. Try including the city.', true);
      return;
    }
    setHint(
      `${places.length} match${places.length === 1 ? '' : 'es'}${source === 'demo' ? ' (demo dataset)' : ''} — pick one.`,
    );
    renderSearchResults(places);
  } catch (error) {
    setHint(error.message, true);
  }
});

function setHint(message, isError = false) {
  const hint = $('search-hint');
  hint.textContent = message;
  hint.classList.toggle('is-error', isError);
}

function renderSearchResults(places) {
  const container = $('search-results');
  container.innerHTML = '';

  for (const place of places) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'result';
    button.innerHTML = `
      <span>
        <strong>${escapeHtml(place.name)}</strong>
        <small>${escapeHtml(place.address || '')}</small>
      </span>
      <small>${place.rating ? `${place.rating.toFixed(1)}★` : 'no rating'} · ${place.userRatingCount ?? 0} reviews</small>
    `;
    button.addEventListener('click', () => loadPlace(place.id));
    container.appendChild(button);
  }
}

/* ── analysis ─────────────────────────────────────────────────────────────── */

async function loadPlace(placeId) {
  setHint('Loading reviews…');
  try {
    const data = await api(`/api/places/${encodeURIComponent(placeId)}`);
    state.place = data.place;
    state.reviews = data.reviews;
    state.analysis = data.analysis;
    setHint('');
    $('search-results').innerHTML = '';
    renderAnalysis(data);
  } catch (error) {
    setHint(error.message, true);
  }
}

function renderAnalysis({ place, analysis, notice }) {
  $('analysis').hidden = false;

  $('place-header').innerHTML = `
    <h2>${escapeHtml(place.name)}</h2>
    <p>${escapeHtml(place.address || '')}${
      place.mapsUrl ? ` · <a href="${escapeHtml(place.mapsUrl)}" target="_blank" rel="noopener">Open in Maps</a>` : ''
    }</p>
  `;

  const noticeEl = $('notice');
  noticeEl.hidden = !notice;
  if (notice) noticeEl.textContent = notice;

  const t = analysis.totals;
  $('stat-grid').innerHTML = [
    stat('Reviews analysed', t.count),
    stat('Average rating', t.average ? `${t.average.toFixed(2)}★` : '—'),
    stat('1–2★ reviews', t.negativeCount, true),
    stat('Share negative', pct(t.negativeShare), true),
    stat('4–5★ reviews', t.positiveCount),
  ].join('');

  renderDistribution(t);
  renderPainPoints(analysis);
  renderChips('phrases', analysis.recurringPhrases.map((p) => ({ text: p.phrase, count: p.count })),
    'Nothing repeated across two or more bad reviews yet.');
  renderChips('praise', analysis.praise.map((p) => ({ text: p.label, count: p.count })),
    'No recurring praise found in the 4–5★ reviews.');
  renderNegativeReviews(analysis.negativeReviews);

  $('compose-place').value = place.name;
  renderComposePoints(analysis.painPoints);
}

function stat(label, value, bad = false) {
  return `<div class="stat${bad ? ' is-bad' : ''}">
    <div class="value">${escapeHtml(value)}</div>
    <div class="label">${escapeHtml(label)}</div>
  </div>`;
}

function renderDistribution(totals) {
  const max = Math.max(...Object.values(totals.distribution), 1);
  $('distribution').innerHTML = [5, 4, 3, 2, 1]
    .map((rating) => {
      const count = totals.distribution[rating] ?? 0;
      const share = totals.count > 0 ? count / totals.count : 0;
      return `<div class="dist-row${rating <= 2 ? ' is-bad' : ''}">
        <span>${rating}★</span>
        <span class="dist-bar"><span class="dist-fill" style="width:${(count / max) * 100}%"></span></span>
        <span>${count} · ${pct(share)}</span>
      </div>`;
    })
    .join('');
}

function renderPainPoints(analysis) {
  const list = $('painpoints');
  const sub = $('painpoints-sub');
  const { painPoints, totals, uncategorisedCount } = analysis;

  if (painPoints.length === 0) {
    sub.textContent =
      totals.negativeCount === 0
        ? 'No 1–2★ reviews in this set.'
        : 'The bad reviews did not match any known theme — see the raw list below.';
    list.innerHTML = '';
    return;
  }

  sub.textContent = `Ranked by severity = how often the theme appears × how angry those reviewers were × how damaging the topic is. Based on ${totals.negativeCount} review${totals.negativeCount === 1 ? '' : 's'} rated 1–2★${uncategorisedCount ? `, ${uncategorisedCount} of which matched no theme` : ''}.`;

  list.innerHTML = painPoints
    .map(
      (point, index) => `
      <li class="pain">
        <div class="pain-head">
          <span class="pain-rank">${index + 1}</span>
          <span class="pain-title">${escapeHtml(point.label)}</span>
          <span class="pain-meta">${point.count} review${point.count === 1 ? '' : 's'} · ${pct(point.share)} of bad reviews · avg ${point.avgRating.toFixed(1)}★</span>
        </div>
        <div class="severity"><span class="severity-fill" style="width:${point.severityPct}%"></span></div>
        <details>
          <summary>Evidence (${point.quotes.length})</summary>
          <div class="quotes">
            ${point.quotes
              .map(
                (q) =>
                  `<div class="quote"><em>“${escapeHtml(q.text)}”</em><br />— ${escapeHtml(q.author)}, ${q.rating}★</div>`,
              )
              .join('')}
          </div>
          <p class="meta">Matched on: ${escapeHtml(point.keywords.slice(0, 8).join(', '))}</p>
        </details>
      </li>`,
    )
    .join('');
}

function renderChips(elementId, items, emptyMessage) {
  const container = $(elementId);
  if (items.length === 0) {
    container.innerHTML = `<p class="empty">${escapeHtml(emptyMessage)}</p>`;
    return;
  }
  container.innerHTML = items
    .map((item) => `<span class="chip">${escapeHtml(item.text)}<b>${item.count}</b></span>`)
    .join('');
}

function renderNegativeReviews(reviews) {
  const container = $('negative-reviews');
  if (reviews.length === 0) {
    container.innerHTML = '<p class="empty">No 1–2★ reviews in this set.</p>';
    return;
  }
  container.innerHTML = reviews
    .map(
      (review) => `
      <article class="review">
        <div class="review-head">
          <span class="review-stars">${stars(review.rating)}</span>
          <span>${escapeHtml(review.author)}</span>
          <span>${escapeHtml(review.relativeTime || '')}</span>
        </div>
        <p>${escapeHtml(review.text) || '<em>(no text)</em>'}</p>
        <div class="tags">${review.themes.map((t) => `<span class="tag">${escapeHtml(t.label)}</span>`).join('')}</div>
      </article>`,
    )
    .join('');
}

/* ── compose ──────────────────────────────────────────────────────────────── */

$('send-to-compose').addEventListener('click', () => {
  if (!state.analysis) return;
  renderComposePoints(state.analysis.painPoints, true);
  showTab('compose');
});

/**
 * Render the tickable issue list. `preselect` ticks the three most severe
 * points, which is what "Use these in Compose" is for.
 */
function renderComposePoints(painPoints, preselect = false) {
  const container = $('compose-points');
  if (!painPoints || painPoints.length === 0) {
    container.innerHTML =
      '<p class="empty">Analyse a place first — the issues found in its 1–2★ reviews show up here.</p>';
    return;
  }

  container.innerHTML = painPoints
    .map(
      (point, index) => `
      <div class="point">
        <label>
          <input type="checkbox" data-id="${escapeHtml(point.id)}" data-label="${escapeHtml(point.label)}" ${
            preselect && index < 3 ? 'checked' : ''
          } />
          <span>
            ${escapeHtml(point.label)}
            <span class="point-meta">${point.count} bad review${point.count === 1 ? '' : 's'} mention this · avg ${point.avgRating.toFixed(1)}★</span>
          </span>
        </label>
        <input class="note" type="text" placeholder="Your own detail about this (optional)" data-note-for="${escapeHtml(point.id)}" />
      </div>`,
    )
    .join('');
}

function collectSelectedPoints() {
  return [...document.querySelectorAll('#compose-points input[type="checkbox"]:checked')].map(
    (checkbox) => {
      const note = document.querySelector(`[data-note-for="${CSS.escape(checkbox.dataset.id)}"]`);
      return {
        id: checkbox.dataset.id,
        label: checkbox.dataset.label,
        note: note?.value.trim() || '',
      };
    },
  );
}

async function generateDraft() {
  const recommendRaw = $('compose-recommend').value;
  const payload = {
    placeName: $('compose-place').value.trim(),
    rating: Number($('compose-rating').value),
    tone: $('compose-tone').value,
    length: $('compose-length').value,
    language: $('compose-language').value,
    ownExperience: $('compose-own').value.trim(),
    praise: $('compose-praise')
      .value.split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    recommend: recommendRaw === '' ? null : recommendRaw === 'true',
    points: collectSelectedPoints(),
    variant: state.variant,
  };

  try {
    const result = await api('/api/compose', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    $('draft-output').value = result.draft;
    $('draft-meta').textContent = `${result.wordCount} words · ${result.charCount} characters · covers: ${
      result.covered.length ? result.covered.join(', ') : 'no specific issue selected'
    }`;
    $('draft-disclosure').textContent = result.disclosure;
  } catch (error) {
    $('draft-meta').textContent = error.message;
  }
}

$('compose-form').addEventListener('submit', (event) => {
  event.preventDefault();
  state.variant = 0;
  generateDraft();
});

$('regenerate').addEventListener('click', () => {
  state.variant += 1;
  generateDraft();
});

$('copy-draft').addEventListener('click', async () => {
  const text = $('draft-output').value;
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    $('draft-meta').textContent = 'Copied to clipboard.';
  } catch {
    $('draft-output').select();
    $('draft-meta').textContent = 'Press Ctrl/Cmd+C to copy.';
  }
});
