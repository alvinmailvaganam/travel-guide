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

async function requireAdministrator(token, tx) {
  if (!token) throw new HttpsError('unauthenticated', 'Sign in as the administrator.');
  const admin = await tx.get(db.doc('settings/tripAdmin'));
  if (!isAdministrator(token, admin.data()?.email)) {
    throw new HttpsError('permission-denied', 'Only the administrator can import places.');
  }
}

function catalogueDocs(destinationId) {
  if (!destinations.has(destinationId)) {
    throw new HttpsError('invalid-argument', 'Choose a destination with import sources.');
  }
  return {
    attempt: db.collection('catalogueImportRuns').doc(destinationId),
    published: db.collection('publishedCatalogues').doc(destinationId)
  };
}

async function importCatalogue(request) {
  const { destinationId, categories = [] } = request.data ?? {};
  if (!Array.isArray(categories) || categories.length > importCategories.size ||
      categories.some(tag => !importCategories.has(tag))) {
    throw new HttpsError('invalid-argument', 'Choose valid place categories.');
  }
  const { attempt, published } = catalogueDocs(destinationId);
  const token = request.auth?.token;
  const destination = destinations.get(destinationId);
  const scope = [...new Set(categories)].sort().join(',');
  const run = await db.runTransaction(async tx => {
    await requireAdministrator(token, tx);
    const [previous, snapshot] = await tx.getAll(attempt, published);
    const last = previous.data() ?? {};
    const startedAt = Date.now();
    if (startedAt - (last.startedAt ?? 0) < 3600000) {
      if (last.scope === scope && last.report?.candidates.length) return { report: last.report };
      throw new HttpsError('resource-exhausted', 'Try again in an hour. This keeps requests to the public map service occasional.');
    }
    const existing = snapshot.data()?.places ?? [];
    const offset = last.scope === scope ? last.nextOffset ?? 0 : 0;
    tx.set(attempt, { startedAt, scope, nextOffset: offset });
    return { startedAt, offset, existing };
  });
  if (run.report) return run.report;

  let external;
  try {
    external = await fetchListings(destination, categories, run.existing.map(place => place.name), run.offset);
  } catch (error) {
    console.warn('Catalogue sources unavailable', { destinationId, message: error.message });
    throw new HttpsError('unavailable', 'A catalogue source is unavailable. Try again later.');
  }
  const matches = matchingPlaces(external.wiki, external.osm, destination, run.existing.map(place => place.name), categories);
  const report = {
    startedAt: run.startedAt,
    candidates: matches.added,
    duplicates: external.duplicates,
    skipped: matches.skipped,
    lookupFailures: external.lookupFailures,
    sourceFailures: external.sourceFailures,
    unscanned: external.unscanned
  };
  await attempt.update({ report, nextOffset: external.nextOffset });
  return report;
}

async function publishCatalogue(request) {
  const { destinationId, startedAt, checked } = request.data ?? {};
  const { attempt, published } = catalogueDocs(destinationId);
  if (!Number.isSafeInteger(startedAt) || !Array.isArray(checked) || !checked.length ||
      checked.length > 12 || checked.some(index => !Number.isInteger(index) || index < 0 || index >= 12) ||
      new Set(checked).size !== checked.length) {
    throw new HttpsError('invalid-argument', 'Choose the places you checked.');
  }
  return db.runTransaction(async tx => {
    await requireAdministrator(request.auth?.token, tx);
    const [pending, snapshot] = await tx.getAll(attempt, published);
    const run = pending.data();
    const candidates = run?.report?.candidates ?? [];
    if (run?.startedAt !== startedAt || checked.some(index => index >= candidates.length)) {
      throw new HttpsError('failed-precondition', 'Run Scrape to Database again to get a current batch.');
    }
    const existing = snapshot.data()?.places ?? [];
    const known = new Set(existing.map(place => place.source));
    const added = [];
    const categories = {};
    const selectedCategories = run.scope.split(',').filter(Boolean);
    for (const index of checked) {
      const place = candidates[index];
      if (known.has(place.source)) continue;
      known.add(place.source);
      added.push(place);
      const kind = selectedCategories.length ? place.tags.find(tag => selectedCategories.includes(tag)) : place.tags[0];
      categories[kind] = (categories[kind] ?? 0) + 1;
    }
    if (existing.length + added.length > 250) {
      throw new HttpsError('resource-exhausted', 'This destination has reached the 250 imported-place limit.');
    }
    if (added.length) tx.set(published, { places: [...existing, ...added], updatedAt: new Date() });
    tx.update(attempt, { 'report.candidates': [] });
    return { imported: added.length, categories };
  });
}

async function checkInvite(request) {
  const raw = request.data?.email;
  if (typeof raw !== 'string') throw new HttpsError('invalid-argument', 'Enter a valid email address.');
  const email = raw.trim().toLowerCase();
  if (!email || email.length > 254 || email.includes('/') || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpsError('invalid-argument', 'Enter a valid email address.');
  }
  const snap = await db.collection('mailboxes').doc(email).collection('invitations').limit(1).get();
  return { invited: !snap.empty };
}

exports.tripMaps = onCall({
  region: 'northamerica-northeast1',
  cors: ['https://alvinmailvaganam.github.io'],
  secrets: [browserKey],
  maxInstances: 2,
  timeoutSeconds: 50
}, async request => {
  const { action, tripId } = request.data ?? {};
  if (action === 'checkInvite') return checkInvite(request);
  if (action === 'importCatalogue') return importCatalogue(request);
  if (action === 'publishCatalogue') return publishCatalogue(request);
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
