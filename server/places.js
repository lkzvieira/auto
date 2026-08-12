/**
 * Google Places API (New) client.
 *
 * Two calls are used:
 *   POST /v1/places:searchText   -> find a place from the name the user typed
 *   GET  /v1/places/{placeId}    -> place details including the review list
 *
 * Important limitation, surfaced in the UI as well: the Places API returns at
 * most 5 reviews per place, chosen by Google. For a full review history you
 * need the Google Business Profile API (owner OAuth, verified locations only).
 */

import { searchDemoPlaces, getDemoPlace } from './demo-data.js';

const BASE_URL = 'https://places.googleapis.com/v1';

const SEARCH_FIELDS = [
  'places.id',
  'places.displayName',
  'places.formattedAddress',
  'places.rating',
  'places.userRatingCount',
  'places.primaryTypeDisplayName',
  'places.googleMapsUri',
].join(',');

const DETAIL_FIELDS = [
  'id',
  'displayName',
  'formattedAddress',
  'rating',
  'userRatingCount',
  'googleMapsUri',
  'reviews',
].join(',');

export function hasApiKey() {
  return Boolean(process.env.GOOGLE_MAPS_API_KEY);
}

/** True when the id belongs to the bundled offline dataset. */
export function isDemoId(id = '') {
  return String(id).startsWith('demo-');
}

class PlacesError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.name = 'PlacesError';
    this.status = status;
  }
}

async function callGoogle(url, options = {}) {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) throw new PlacesError('GOOGLE_MAPS_API_KEY is not set', 400);

  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        ...(options.headers ?? {}),
      },
    });
  } catch (cause) {
    throw new PlacesError(`Could not reach the Google Places API: ${cause.message}`);
  }

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    const detail = body?.error?.message ?? response.statusText;
    if (response.status === 403) {
      throw new PlacesError(
        `Google rejected the request (403): ${detail}. Check that the Places API (New) is enabled for this key and that any HTTP referrer/IP restriction allows this server.`,
        403,
      );
    }
    throw new PlacesError(`Google Places API error (${response.status}): ${detail}`, 502);
  }

  return body;
}

function mapPlaceSummary(place) {
  return {
    id: place.id,
    name: place.displayName?.text ?? '(unnamed place)',
    address: place.formattedAddress ?? '',
    rating: place.rating ?? null,
    userRatingCount: place.userRatingCount ?? 0,
    type: place.primaryTypeDisplayName?.text ?? null,
    mapsUrl: place.googleMapsUri ?? null,
  };
}

function mapReview(review, index, placeId) {
  return {
    id: review.name ? review.name.split('/').pop() : `${placeId}-r${index + 1}`,
    author: review.authorAttribution?.displayName ?? 'Anonymous',
    rating: review.rating ?? 0,
    text: review.originalText?.text ?? review.text?.text ?? '',
    language: review.originalText?.languageCode ?? review.text?.languageCode ?? null,
    relativeTime: review.relativePublishTimeDescription ?? null,
    publishedAt: review.publishTime ?? null,
  };
}

/**
 * Search places by the name the user typed.
 * Falls back to the offline dataset when no API key is configured.
 */
export async function searchPlaces(query, { languageCode, regionCode, source } = {}) {
  const useDemo = source === 'demo' || !hasApiKey();
  if (useDemo) {
    return { source: 'demo', places: searchDemoPlaces(query) };
  }

  const body = {
    textQuery: query,
    maxResultCount: 10,
    ...(languageCode ? { languageCode } : {}),
    ...(regionCode ? { regionCode } : {}),
  };

  const data = await callGoogle(`${BASE_URL}/places:searchText`, {
    method: 'POST',
    headers: { 'X-Goog-FieldMask': SEARCH_FIELDS },
    body: JSON.stringify(body),
  });

  return { source: 'google', places: (data.places ?? []).map(mapPlaceSummary) };
}

/** Fetch one place plus the reviews Google exposes for it. */
export async function getPlaceReviews(placeId, { languageCode } = {}) {
  if (isDemoId(placeId)) {
    const demo = getDemoPlace(placeId);
    if (!demo) throw new PlacesError('Unknown demo place id', 404);
    return { source: 'demo', ...demo };
  }

  if (!hasApiKey()) {
    throw new PlacesError(
      'GOOGLE_MAPS_API_KEY is not set, so live places cannot be loaded. Use the demo dataset or add a key to .env.',
      400,
    );
  }

  const url = new URL(`${BASE_URL}/places/${encodeURIComponent(placeId)}`);
  if (languageCode) url.searchParams.set('languageCode', languageCode);

  const data = await callGoogle(url.toString(), {
    method: 'GET',
    headers: { 'X-Goog-FieldMask': DETAIL_FIELDS },
  });

  const reviews = (data.reviews ?? []).map((review, index) => mapReview(review, index, placeId));

  return {
    source: 'google',
    place: { ...mapPlaceSummary(data), reviewCount: reviews.length },
    reviews,
  };
}

export { PlacesError };
