# Review Radar

Search a place **by name**, read what its reviews actually say, and get the
recurring problems in the 1–2★ reviews ranked and backed by quotes. A second tab
turns those findings into a review draft you can edit and publish yourself.

No dependencies — Node's standard library serves the API and the front-end.

```bash
npm start          # http://localhost:3000
npm test           # 21 unit tests
```

Runs on the bundled demo dataset out of the box. Add a Google API key to search
real places (see [Live Google data](#live-google-data)).

---

## The two tabs

### 1. Analyse reviews

Type a place name → pick it from the matches → the app loads its reviews and shows:

| Section | What it gives you |
| --- | --- |
| **Stat row** | Review count, average rating, how many are 1–2★, share negative, how many are 4–5★ |
| **Rating breakdown** | Distribution across 1–5★, with the negative rows highlighted |
| **Worst points in the 1–2★ reviews** | The ranked list — each theme with how many bad reviews mention it, their average rating, a severity bar, and the exact sentences it was pulled from |
| **Recurring phrases** | Words and short phrases that show up across several different bad reviews |
| **What the 4–5★ reviews credit** | The same clustering applied to praise, so you can see what not to break |
| **The 1–2★ reviews** | Every bad review in full, tagged with the themes it matched |

**How the ranking works.** Reviews rated 1–2★ are matched against a taxonomy of
14 complaint themes (`server/themes.js`) — staff attitude, waiting time,
cleanliness, billing, wrong items, delivery, bookings, and so on. Each theme
carries English and Portuguese keywords, matched on word boundaries against text
that has been lowercased and stripped of accents, so `péssimo`, `pessimo` and
`PÉSSIMO` all hit. Themes are then ordered by:

```
severity = (reviews mentioning it) × (theme weight) × (3 − their average rating)
```

So a complaint raised by six reviewers who all gave 1★ outranks one raised by
two who gave 2★, and hygiene or billing problems outrank parking. The bar shown
in the UI is that score relative to the worst theme.

Every theme is expandable to the sentences it was extracted from, with the
author and rating — nothing in the ranking is a black box.

### 2. Compose a review

Press **“Use these in Compose →”** and the pain points cross over as a tick list,
with the three most severe pre-selected. From there:

- tick the issues **you personally experienced** and add your own detail to each
- describe what happened in your own words (this leads the draft)
- set rating, tone (direct / balanced / constructive), length, and language (EN / PT-BR)
- optionally name something worth crediting, and whether you'd recommend it
- **Generate draft** → edit freely in the box → **Copy**
- **Reword** re-runs it with different phrasing

The draft is assembled from sentence templates, deterministically — no model
call, no API key. It is only ever returned to your browser: the app has no
ability to post to Google, and Google removes reviews that are not a genuine
first-hand experience, which the composer states on every draft.

---

## Live Google data

1. Create a key in the [Google Cloud console](https://console.cloud.google.com/)
   under **APIs & Services → Credentials**.
2. Enable **Places API (New)** on the same project.
3. `cp .env.example .env` and set `GOOGLE_MAPS_API_KEY`.
4. `npm start` — the badge in the header switches to *Live: Google Places API*.

### The limit you need to know about

**The Places API returns at most 5 reviews per place**, chosen by Google, and
they cannot be paged through. That is a platform restriction, not something this
app can work around. The UI shows a banner saying so whenever live data is in
use, and the analysis is honest about operating on that sample.

If you own the business and need the full review history — and the ability to
reply to reviews — that lives behind the
[Google Business Profile API](https://developers.google.com/my-business), which
requires OAuth and Google's approval for your verified locations. The analysis
engine here is source-agnostic: point `POST /api/analyze` at any array of
reviews and it works the same.

Without a key, everything runs against `server/demo-data.js` (two invented
places, 30 reviews, mixed English and Portuguese) so the full flow is usable and
testable offline.

---

## API

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Whether a Google key is configured and which source is live |
| `GET` | `/api/search?q=<name>` | Find places by name. `&region=BR&language=pt` optional |
| `GET` | `/api/places/:id` | Place + its reviews + the full analysis |
| `POST` | `/api/analyze` | `{ "reviews": [{ "rating": 1, "text": "…" }] }` → analysis, for reviews from anywhere |
| `POST` | `/api/compose` | `{ placeName, rating, points, tone, length, language, ownExperience, praise, recommend, variant }` → draft |

```bash
curl -s localhost:3000/api/places/demo-cafe-aurora | jq '.analysis.painPoints[0]'
```

## Layout

```
server/
  index.js       HTTP server, routes, static files, .env reader
  places.js      Google Places API (New) client + demo fallback
  analyze.js     clustering, severity ranking, phrase extraction
  themes.js      the complaint/praise taxonomy (EN + PT keywords)
  compose.js     draft assembly from pain points
  demo-data.js   offline sample places
public/          single-page front-end, no build step
tests/           node:test suite
```

### Tuning it for your business

Most tuning is data, not code. Add keywords or a whole new theme to
`server/themes.js` — an id, a label, a `weight`, and the words your customers
actually use. The matcher, the ranking, and the UI pick it up with no other
change. Adding a matching entry to `POINT_TEMPLATES` in `server/compose.js` lets
the composer write about it too; without one it falls back to a generic sentence.
