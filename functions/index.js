'use strict';

const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const { limits, monthlyKey, nextUsage, isAdministrator } = require('./quota');

initializeApp();
const db = getFirestore();
const browserKey = defineSecret('TRIP_MAPS_BROWSER_KEY');
const placesKey = defineSecret('TRIP_PLACES_SERVER_KEY');
const textQueries = {
  Street: 'street food and food stalls',
  Vegetarian: 'vegetarian and vegan restaurants',
  GlutenFree: 'gluten-free restaurants'
};
const placeTypes = {
  Food: ['restaurant'], Coffee: ['cafe'], Nightlife: ['bar', 'night_club'],
  Dive: ['bar', 'pub'], Clubs: ['night_club'], Wildlife: ['zoo', 'aquarium'],
  Nature: ['park'], Culture: ['museum', 'tourist_attraction'], Beach: ['beach'],
  Shopping: ['shopping_mall', 'store'], Bank: ['bank', 'atm'], Rental: ['car_rental'],
  Transport: ['bus_station', 'train_station'], Pharmacy: ['pharmacy'],
  Hospital: ['hospital'], Essentials: ['supermarket', 'convenience_store']
};

async function requireAccess(auth, tripId, tx) {
  const token = auth?.token;
  if (token?.email_verified !== true || typeof token.email !== 'string') {
    throw new HttpsError('unauthenticated', 'Sign in with a verified email.');
  }
  const admin = (await tx.get(db.doc('settings/tripAdmin'))).data();
  if (isAdministrator(token, admin?.email)) return;
  if (typeof tripId !== 'string' || !/^[a-zA-Z0-9_-]{1,100}$/.test(tripId) || token.email.includes('/')) {
    throw new HttpsError('permission-denied', 'Open a trip you were invited to first.');
  }
  const trip = db.collection('trips').doc(tripId);
  const [tripDoc, grant] = await tx.getAll(trip, trip.collection('guests').doc(token.email.toLowerCase()));
  if (!tripDoc.exists || !['viewer', 'editor'].includes(grant.data()?.role)) {
    throw new HttpsError('permission-denied', 'You no longer have access to that trip.');
  }
}

const maxSearchRadius = 4000;

function getSearchViewport(viewport, latitude, longitude) {
  const { south, west, north, east } = viewport ?? {};
  if (![south, west, north, east].every(Number.isFinite) ||
      south < -90 || north > 90 || west < -180 || east > 180 ||
      south >= north || west >= east ||
      latitude < south || latitude > north || longitude < west || longitude > east) return null;

  const metersPerDegree = 111195;
  const longitudeScale = metersPerDegree * Math.max(0.01, Math.cos(latitude * Math.PI / 180));
  const latitudeMargin = maxSearchRadius / metersPerDegree;
  const longitudeMargin = maxSearchRadius / longitudeScale;
  const low = { latitude: Math.max(south, latitude - latitudeMargin), longitude: Math.max(west, longitude - longitudeMargin) };
  const high = { latitude: Math.min(north, latitude + latitudeMargin), longitude: Math.min(east, longitude + longitudeMargin) };
  const height = Math.max(latitude - low.latitude, high.latitude - latitude) * metersPerDegree;
  const width = Math.max(longitude - low.longitude, high.longitude - longitude) * longitudeScale;
  const radius = Math.min(maxSearchRadius, Math.max(1, Math.ceil(Math.hypot(height, width))));
  return { rectangle: { low, high }, radius };
}

function prepareSearch(data) {
  const { latitude, longitude, category } = data;
  if (!Number.isFinite(latitude) || Math.abs(latitude) > 90 ||
      !Number.isFinite(longitude) || Math.abs(longitude) > 180) {
    throw new HttpsError('invalid-argument', 'Choose a valid map area.');
  }
  const viewport = getSearchViewport(data.viewport, latitude, longitude);
  const area = { circle: { center: { latitude, longitude }, radius: viewport?.radius ?? maxSearchRadius } };
  if (Object.hasOwn(textQueries, category)) {
    return {
      method: 'searchText',
      body: {
        textQuery: textQueries[category], pageSize: 20,
        ...(viewport ? { locationRestriction: { rectangle: viewport.rectangle } } : { locationBias: area })
      }
    };
  }
  if (category !== 'All' && !Object.hasOwn(placeTypes, category)) {
    throw new HttpsError('invalid-argument', 'Choose a supported search category.');
  }
  return {
    method: 'searchNearby',
    rectangle: viewport?.rectangle,
    body: {
      maxResultCount: 20,
      rankPreference: 'DISTANCE',
      locationRestriction: area,
      ...(category === 'All' ? {} : { includedTypes: placeTypes[category] })
    }
  };
}

exports.tripMaps = onCall({
  region: 'northamerica-northeast1',
  cors: ['https://alvinmailvaganam.github.io'],
  secrets: [browserKey, placesKey],
  maxInstances: 2,
  timeoutSeconds: 20
}, async request => {
  const data = request.data ?? {};
  const { action, tripId } = data;
  if (action !== 'map' && action !== 'search') {
    throw new HttpsError('invalid-argument', 'Choose a map action.');
  }
  const search = action === 'search' ? prepareSearch(data) : null;
  const withDescriptions = action === 'search' && data.withDescriptions === true;
  const descriptionsRemaining = await db.runTransaction(async tx => {
    await requireAccess(request.auth, tripId, tx);
    const month = db.collection('mapsUsage').doc(monthlyKey(new Date()));
    const usage = (await tx.get(month)).data();
    const count = nextUsage(usage, action);
    if (count === null) {
      throw new HttpsError('resource-exhausted',
        action === 'map' ? 'Monthly map limit reached.' : 'Monthly search limit reached.');
    }
    if (!withDescriptions) {
      tx.set(month, { [action]: count }, { merge: true });
      return null;
    }

    const descriptions = nextUsage(usage, 'descriptions');
    if (descriptions === null) {
      throw new HttpsError('resource-exhausted', 'Monthly description limit reached.',
        { limit: 'descriptions' });
    }
    tx.set(month, { search: count, descriptions }, { merge: true });
    return limits.descriptions - descriptions;
  });
  if (action === 'map') return { browserKey: browserKey.value() };

  let result;
  try {
    const fields = 'places.id,places.displayName,places.location,places.googleMapsUri,places.attributions,places.primaryTypeDisplayName,places.formattedAddress';
    result = await fetch('https://places.googleapis.com/v1/places:' + search.method, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': placesKey.value(),
        'X-Goog-FieldMask': withDescriptions ? fields + ',places.editorialSummary' : fields
      },
      body: JSON.stringify(search.body),
      signal: AbortSignal.timeout(8000)
    });
    if (result.ok) {
      let places = (await result.json()).places ?? [];
      if (search.rectangle) {
        const { low, high } = search.rectangle;
        places = places.filter(({ location }) => location &&
          location.latitude >= low.latitude && location.latitude <= high.latitude &&
          location.longitude >= low.longitude && location.longitude <= high.longitude);
      }
      return withDescriptions ? { places, descriptionsRemaining } : { places };
    }
    console.warn('Trip Planner Places search failed', { category: data.category, method: search.method, status: result.status });
  } catch {
    throw new HttpsError('unavailable', 'Google Places is temporarily unavailable.');
  }
  throw new HttpsError('unavailable', 'Google Places is temporarily unavailable.');
});
