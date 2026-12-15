'use strict';

const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const { monthlyKey, nextUsage, isAdministrator } = require('./quota');
const {
  fetchListings,
  importCategories,
  matchingPlaces,
  fetchSafeHtml,
  extractPlacesFromHtml,
  extractPlacesWithGemini,
  lookupOsmMatches,
  verifyWithGooglePlaces,
  resolveDestination,
  cleanPublicDestination,
  buildPlacesFallbackEntry,
  applyCatalogueUpdate,
  applyCatalogueDelete
} = require('./catalogue');

initializeApp();
const db = getFirestore();
const browserKey = defineSecret('TRIP_MAPS_BROWSER_KEY');
const placesSecret = defineSecret('TRIP_PLACES_SERVER_KEY');
const geminiSecret = defineSecret('TRIP_GEMINI_API_KEY');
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

function catalogueDocs(destinationId, customDestination) {
  const destination = resolveDestination(destinationId, customDestination);
  if (!destination) {
    throw new HttpsError('invalid-argument', 'Choose a valid destination first.');
  }
  return {
    destination,
    attempt: db.collection('catalogueImportRuns').doc(destinationId),
    published: db.collection('publishedCatalogues').doc(destinationId)
  };
}

async function consumeQuota(action, count = 1) {
  const month = db.collection('mapsUsage').doc(monthlyKey(new Date()));
  return db.runTransaction(async tx => {
    const usage = (await tx.get(month)).data();
    let current = usage;
    let next = null;
    for (let i = 0; i < count; i++) {
      next = nextUsage(current, action);
      if (next === null) return false;
      current = { ...current, [action]: next };
    }
    tx.set(month, { [action]: next }, { merge: true });
    return true;
  });
}

async function importCatalogue(request) {
  const { destinationId, categories = [], customDestination } = request.data ?? {};
  if (!Array.isArray(categories) || categories.length > importCategories.size ||
      categories.some(tag => !importCategories.has(tag))) {
    throw new HttpsError('invalid-argument', 'Choose valid place categories.');
  }
  const { destination, attempt, published } = catalogueDocs(destinationId, customDestination);
  if (!destination.seed?.length) {
    throw new HttpsError('invalid-argument', 'Paste a website URL to scan places for custom cities.');
  }
  const token = request.auth?.token;
  const scope = [...new Set(categories)].sort().join(',');
  const run = await db.runTransaction(async tx => {
    await requireAdministrator(token, tx);
    const [previous, snapshot] = await tx.getAll(attempt, published);
    const last = previous.data() ?? {};
    const startedAt = Date.now();
    if (startedAt - (last.startedAt ?? 0) < 60000) {
      if (last.scope === scope && last.report?.candidates.length) return { report: last.report };
      throw new HttpsError('resource-exhausted', 'Try again in a minute. This keeps requests to the public map service occasional.');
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
    if (added.length) tx.set(published, { places: [...existing, ...added], updatedAt: new Date() }, { merge: true });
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

async function importUrlCatalogue(request) {
  const { destinationId, url, categories = [], customDestination } = request.data ?? {};
  if (!Array.isArray(categories) || categories.length > importCategories.size ||
      categories.some(tag => !importCategories.has(tag))) {
    throw new HttpsError('invalid-argument', 'Choose valid place categories.');
  }
  const { destination, published } = catalogueDocs(destinationId, customDestination);
  const existing = await db.runTransaction(async tx => {
    await requireAdministrator(request.auth?.token, tx);
    const snap = await tx.get(published);
    return snap.data()?.places ?? [];
  });

  let page;
  try {
    page = await fetchSafeHtml(url);
  } catch (error) {
    throw new HttpsError('invalid-argument', error.message || 'Could not read that website URL.');
  }

  let extracted = null;
  let usedAi = false;
  const geminiKey = geminiSecret.value() || process.env.TRIP_GEMINI_API_KEY || '';
  if (geminiKey && await consumeQuota('ai', 1)) {
    try {
      extracted = await extractPlacesWithGemini(page.html, page.url, destination, geminiKey);
      usedAi = Boolean(extracted?.length);
    } catch { /* Fall back cleanly to free HTML parser */ }
  }
  if (!extracted?.length) {
    extracted = extractPlacesFromHtml(page.html, page.url);
  }
  if (!extracted.length) {
    return {
      imported: 0, candidates: 0, duplicates: 0, skipped: 0, closedSkipped: 0,
      placesVerified: 0, placesConfigured: Boolean(placesSecret.value() || process.env.TRIP_PLACES_SERVER_KEY), usedAi
    };
  }

  const osmResult = await lookupOsmMatches(extracted, destination, existing.map(p => p.name), categories);
  const placesKey = placesSecret.value() || process.env.TRIP_PLACES_SERVER_KEY || '';
  if (osmResult.osmUnavailable && !placesKey) {
    throw new HttpsError('unavailable', 'OpenStreetMap lookup did not respond. Please try again in a moment.');
  }
  const verified = [];
  let closedSkipped = 0;
  let placesUnverified = 0;
  let quotaHit = false;

  for (const place of osmResult.added) {
    if (!placesKey) {
      verified.push(place);
      continue;
    }
    const allowed = await consumeQuota('search', 1);
    if (!allowed) {
      quotaHit = true;
      break;
    }
    try {
      const check = await verifyWithGooglePlaces(place, destination, placesKey);
      if (check.status === 'operational') {
        verified.push({ ...place, verifiedOpen: true });
      } else if (check.status === 'closed') {
        closedSkipped++;
      } else {
        placesUnverified++;
      }
    } catch (error) {
      console.warn('Google Places check failed', { place: place.name, message: error.message });
      placesUnverified++;
    }
  }

  if (placesKey && !quotaHit && Array.isArray(osmResult.unmatchedItems)) {
    for (const item of osmResult.unmatchedItems) {
      if (verified.length >= 15) break;
      const allowed = await consumeQuota('search', 1);
      if (!allowed) {
        quotaHit = true;
        break;
      }
      try {
        const check = await verifyWithGooglePlaces(item, destination, placesKey);
        if (check.status === 'operational') {
          verified.push(buildPlacesFallbackEntry(item, check, destination));
        } else if (check.status === 'closed') {
          closedSkipped++;
        } else {
          placesUnverified++;
        }
      } catch (error) {
        console.warn('Google Places fallback failed', { place: item.name, message: error.message });
        placesUnverified++;
      }
    }
  }

  const saved = await db.runTransaction(async tx => {
    await requireAdministrator(request.auth?.token, tx);
    const snap = await tx.get(published);
    const current = snap.data()?.places ?? [];
    const known = new Set(current.map(p => p.source));
    const knownNames = new Set(current.map(p => String(p.name || '').toLowerCase()));
    const toAdd = [];
    for (const place of verified) {
      if (known.has(place.source) || knownNames.has(place.name.toLowerCase())) continue;
      if (current.length + toAdd.length >= 250) break;
      known.add(place.source);
      knownNames.add(place.name.toLowerCase());
      toAdd.push(place);
    }
    if (toAdd.length) {
      tx.set(published, { places: [...current, ...toAdd], updatedAt: new Date() }, { merge: true });
    }
    const publicCard = cleanPublicDestination(customDestination);
    if (toAdd.length && publicCard) {
      tx.set(db.collection('publishedDestinations').doc(publicCard.id), { ...publicCard, updatedAt: new Date() }, { merge: true });
    }
    return toAdd.length;
  });

  return {
    imported: saved,
    candidates: extracted.length,
    duplicates: osmResult.duplicates,
    skipped: placesKey ? placesUnverified : (osmResult.skipped + placesUnverified),
    closedSkipped,
    placesVerified: placesKey ? verified.length : 0,
    placesConfigured: Boolean(placesKey),
    quotaHit,
    usedAi
  };
}

async function publishDestination(request) {
  const card = cleanPublicDestination(request.data?.destination);
  if (!card) {
    throw new HttpsError('invalid-argument', 'Choose a valid custom destination.');
  }
  await db.runTransaction(async tx => {
    await requireAdministrator(request.auth?.token, tx);
    tx.set(db.collection('publishedDestinations').doc(card.id), { ...card, updatedAt: new Date() }, { merge: true });
  });
  return { published: true, id: card.id };
}

async function updateCataloguePlace(request) {
  const { destinationId, customDestination, name, source, builtin, address, point } = request.data ?? {};
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 180) {
    throw new HttpsError('invalid-argument', 'Choose a valid place to edit.');
  }
  const { published } = catalogueDocs(destinationId, customDestination);
  const result = await db.runTransaction(async tx => {
    await requireAdministrator(request.auth?.token, tx);
    const snap = await tx.get(published);
    const next = applyCatalogueUpdate(snap.data(), { name, source, builtin, address, point });
    if (!next) {
      throw new HttpsError('invalid-argument', 'Enter a valid street address or latitude/longitude coordinates.');
    }
    tx.set(published, {
      places: next.places,
      overrides: next.overrides,
      hidden: next.hidden,
      updatedAt: new Date()
    }, { mergeFields: ['places', 'overrides', 'hidden', 'updatedAt'] });
    return next.location;
  });
  return { updated: true, address: result.address, point: result.point };
}

async function deleteCataloguePlace(request) {
  const { destinationId, customDestination, name, source, builtin } = request.data ?? {};
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 180) {
    throw new HttpsError('invalid-argument', 'Choose a valid place to delete.');
  }
  const { published } = catalogueDocs(destinationId, customDestination);
  await db.runTransaction(async tx => {
    await requireAdministrator(request.auth?.token, tx);
    const snap = await tx.get(published);
    const next = applyCatalogueDelete(snap.data(), { name, source, builtin });
    if (!next) {
      throw new HttpsError('invalid-argument', 'Choose a valid place to delete.');
    }
    tx.set(published, {
      places: next.places,
      overrides: next.overrides,
      hidden: next.hidden,
      updatedAt: new Date()
    }, { mergeFields: ['places', 'overrides', 'hidden', 'updatedAt'] });
  });
  return { deleted: true };
}

exports.tripMaps = onCall({
  region: 'northamerica-northeast1',
  cors: ['https://alvinmailvaganam.github.io'],
  secrets: [browserKey, placesSecret, geminiSecret],
  maxInstances: 2,
  timeoutSeconds: 50
}, async request => {
  const { action, tripId } = request.data ?? {};
  if (action === 'checkInvite') return checkInvite(request);
  if (action === 'publishDestination') return publishDestination(request);
  if (action === 'updateCataloguePlace') return updateCataloguePlace(request);
  if (action === 'deleteCataloguePlace') return deleteCataloguePlace(request);
  if (action === 'importUrl') return importUrlCatalogue(request);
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
