'use strict';

const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const { monthlyKey, nextUsage, isAdministrator } = require('./quota');
const { destinations, fetchListings, importCategories, matchingPlaces } = require('./catalogue');

initializeApp();
const db = getFirestore();
const browserKey = defineSecret('TRIP_MAPS_BROWSER_KEY');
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

async function importCatalogue(request) {
  const { destinationId, categories = [] } = request.data ?? {};
  if (!Array.isArray(categories) || categories.length > importCategories.size ||
      categories.some(tag => !importCategories.has(tag))) {
    throw new HttpsError('invalid-argument', 'Choose valid place categories.');
  }
  const destination = destinations.get(destinationId);
  if (!destination) throw new HttpsError('invalid-argument', 'Choose a destination with import sources.');
  const token = request.auth?.token;
  if (!token) throw new HttpsError('unauthenticated', 'Sign in as the administrator.');
  const attempt = db.collection('catalogueImportRuns').doc(destinationId);
  const published = db.collection('publishedCatalogues').doc(destinationId);
  await db.runTransaction(async tx => {
    const [admin, previous] = await tx.getAll(db.doc('settings/tripAdmin'), attempt);
    if (!isAdministrator(token, admin.data()?.email)) {
      throw new HttpsError('permission-denied', 'Only the administrator can import places.');
    }
    const now = Date.now();
    if (now - (previous.data()?.startedAt ?? 0) < 3600000) {
      throw new HttpsError('resource-exhausted', 'Try again in an hour. This keeps requests to the public map service occasional.');
    }
    tx.set(attempt, { startedAt: now });
  });

  let external;
  try {
    external = await fetchListings(destination, categories);
  } catch (error) {
    console.warn('Catalogue sources unavailable', { destinationId, message: error.message });
    throw new HttpsError('unavailable', 'A catalogue source is unavailable. Try again later.');
  }
  return db.runTransaction(async tx => {
    const snapshot = await tx.get(published);
    const existing = snapshot.data()?.places ?? [];
    const report = matchingPlaces(external.wiki, external.osm, destination, existing.map(place => place.name), categories);
    if (existing.length + report.added.length > 250) {
      throw new HttpsError('resource-exhausted', 'This destination has reached the 250 imported-place limit.');
    }
    if (report.added.length) tx.set(published, { places: [...existing, ...report.added], updatedAt: new Date() });
    return { imported: report.added.length, categories: report.categories, duplicates: report.duplicate, skipped: report.skipped, lookupFailures: external.lookupFailures };
  });
}

exports.tripMaps = onCall({
  region: 'northamerica-northeast1',
  cors: ['https://alvinmailvaganam.github.io'],
  secrets: [browserKey],
  maxInstances: 2,
  timeoutSeconds: 50
}, async request => {
  const { action, tripId } = request.data ?? {};
  if (action === 'importCatalogue') return importCatalogue(request);
  if (action !== 'map') throw new HttpsError('invalid-argument', 'Choose a map action.');

  await db.runTransaction(async tx => {
    await requireAccess(request.auth, tripId, tx);
    const month = db.collection('mapsUsage').doc(monthlyKey(new Date()));
    const count = nextUsage((await tx.get(month)).data(), 'map');
    if (count === null) throw new HttpsError('resource-exhausted', 'Monthly map limit reached.');
    tx.set(month, { map: count }, { merge: true });
  });
  return { browserKey: browserKey.value() };
});
