import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, '..');

function read(relPath) {
  return fs.readFileSync(path.join(root, relPath), 'utf8');
}

test('all JavaScript files pass Node syntax check', () => {
  const jsFiles = [
    ...fs.readdirSync(root).filter(f => f.endsWith('.js')),
    ...fs.readdirSync(path.join(root, 'functions'))
      .filter(f => f.endsWith('.js'))
      .map(f => path.join('functions', f))
  ];
  for (const relPath of jsFiles) {
    execFileSync(process.execPath, ['--check', path.join(root, relPath)]);
  }
});

test('Firebase project config and rules files exist and match', () => {
  const firebaseJson = JSON.parse(read('firebase.json'));
  const firebaserc = JSON.parse(read('.firebaserc'));
  const firebaseConfig = read('firebase-config.js');
  const projectId = firebaseConfig.match(/projectId:\s*"([^"]+)"/)?.[1];

  assert.ok(projectId, 'projectId should exist in firebase-config.js');
  assert.equal(firebaserc.projects?.default, projectId);
  assert.ok(fs.existsSync(path.join(root, firebaseJson.firestore.rules)));
  assert.ok(fs.existsSync(path.join(root, firebaseJson.functions.source, 'index.js')));
});

test('service worker CORE files exist and cover local assets in index.html', () => {
  const sw = read('sw.js');
  const html = read('index.html');
  const coreBlock = sw.match(/const\s+CORE\s*=\s*\[([\s\S]*?)\]/)?.[1];
  assert.ok(coreBlock, 'CORE array should be defined in sw.js');

  const coreEntries = [...coreBlock.matchAll(/'([^']+)'/g)].map(m => m[1]);
  assert.ok(coreEntries.includes('./'));

  for (const entry of coreEntries) {
    if (entry === './') continue;
    const clean = entry.replace(/^\.\//, '').split('?')[0];
    assert.ok(fs.existsSync(path.join(root, clean)), `Missing CORE file: ${clean}`);
  }

  const localAssets = [...html.matchAll(/(?:src|href)="(\.\/[^"?]+)/g)].map(m => m[1]);
  for (const asset of localAssets) {
    assert.ok(coreEntries.includes(asset), `Asset ${asset} from index.html missing in sw.js CORE`);
  }
});

test('cloud-sync uses local persistence, invite copy UI, and backend invite check', () => {
  const sync = read('cloud-sync.js');
  const fn = read('functions/index.js');
  const html = read('index.html');
  assert.match(sync, /browserLocalPersistence/);
  assert.doesNotMatch(sync, /browserSessionPersistence/);
  assert.match(html, /id="cloud-copy-invite"/);
  assert.match(sync, /cloud-copy-invite/);
  assert.match(sync, /action:\s*'checkInvite'/);
  assert.match(fn, /action === 'checkInvite'/);
});

test('firestore.rules enforces default deny and covers catalogue destinations', () => {
  const rules = read('firestore.rules');
  const { destinations } = require(path.join(root, 'functions', 'catalogue.js'));

  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write:\s*if false;\s*\}/);
  for (const id of destinations.keys()) {
    assert.ok(
      rules.includes(`'${id}'`) || /match \/publishedCatalogues\/\{destination\}[\s\S]*allow get:\s*if true;/.test(rules),
      `Destination '${id}' from functions/catalogue.js is not permitted in firestore.rules`
    );
  }
});

test('iPhone 13 mini mobile layout, safe areas, and collapsible map are wired', () => {
  const html = read('index.html');
  const css = read('planner.css');
  const js = read('planner.js');
  assert.match(html, /viewport-fit=cover/);
  assert.match(html, /id="toggle-map"/);
  assert.match(html, /id="map-body"/);
  assert.match(js, /setMapCollapsed/);
  assert.match(css, /env\(safe-area-inset-/);
  assert.match(css, /@media\(max-width:430px\)/);
  assert.match(css, /font-size:16px/);
});

test('functions/quota.js enforces monthly keys, limits, and admin rules', () => {
  const { limits, monthlyKey, nextUsage, isAdministrator } = require(path.join(root, 'functions', 'quota.js'));

  assert.equal(limits.search, 4750);
  assert.equal(monthlyKey(new Date('2026-07-15T12:00:00Z')), '2026-07');
  assert.equal(nextUsage({}, 'map'), 1);
  assert.equal(nextUsage({ map: limits.map - 1 }, 'map'), limits.map);
  assert.equal(nextUsage({ map: limits.map }, 'map'), null);
  assert.equal(nextUsage({ search: limits.search }, 'search'), null);

  assert.equal(
    isAdministrator(
      { email_verified: true, email: 'admin@example.com', firebase: { sign_in_provider: 'google.com' } },
      'admin@example.com'
    ),
    true
  );
  assert.equal(
    isAdministrator(
      { email_verified: true, email: 'admin@example.com', firebase: { sign_in_provider: 'emailLink' } },
      'admin@example.com'
    ),
    false
  );
});

test('URL scraper extracts places safely, blocks private IPs, and resolves custom cities', async () => {
  const {
    assertPublicUrl,
    extractPlacesFromHtml,
    resolveDestination,
    buildPlacesFallbackEntry
  } = require(path.join(root, 'functions', 'catalogue.js'));

  await assert.rejects(() => assertPublicUrl('http://127.0.0.1/test'));
  await assert.rejects(() => assertPublicUrl('http://169.254.169.254/latest/meta-data/'));
  await assert.rejects(() => assertPublicUrl('https://localhost:8080/'));
  await assert.rejects(() => assertPublicUrl('file:///etc/passwd'));

  const html = `
    <html><head><script type="application/ld+json">
      {"@type":"Restaurant","name":"Hartwood","url":"https://hartwoodtulum.com"}
    </script></head>
    <body><main>
      <h2>Table of Contents</h2>
      <h2>1. Arca</h2>
      <ul><li><strong>Cetli</strong> - great food</li></ul>
    </main></body></html>
  `;
  const places = extractPlacesFromHtml(html, 'https://example.com/tulum-food');
  assert.deepEqual(places.map(p => p.name), ['Hartwood', 'Arca', 'Cetli']);

  assert.ok(resolveDestination('tulum'));
  assert.ok(resolveDestination('city-6173331', {
    id: 'city-6173331', name: 'Vancouver', country: 'Canada', bounds: [-123.25, 49.18, -123.0, 49.35]
  }));
  assert.equal(resolveDestination('city-bad', {
    id: 'city-bad', name: 'Too Wide', bounds: [-10, -10, 10, 10]
  }), null);

  assert.match(read('index.html'), /id="catalogue-url-form"/);
  assert.match(read('planner.js'), /action:'importUrl',destinationId:destination\.id,url,categories:\[\]/);
  assert.match(read('planner.js'), /loadPublicDestinations/);
  assert.match(read('cloud-sync.js'), /publishedDestinations/);
  assert.match(read('functions/index.js'), /action === 'importUrl'/);
  assert.match(read('functions/index.js'), /action === 'publishDestination'/);
  const fallback = buildPlacesFallbackEntry(
    { name: 'Matcha Mama', category: 'Vegetarian', desc: 'Smoothie bowls.', recommendation: ['example.com', 'https://example.com'] },
    { placeId: 'ChIJtest', primaryType: 'cafe' },
    { article: 'Tulum' }
  );
  assert.equal(fallback.verifiedOpen, true);
  assert.ok(fallback.tags.includes('Vegetarian') && fallback.tags.includes('Food'));
  assert.match(fallback.source, /place_id:ChIJtest/);
});

test('admin catalogue place location edit and delete work for imported and built-in places', () => {
  const {
    cleanCatalogueLocation,
    applyCatalogueUpdate,
    applyCatalogueDelete
  } = require(path.join(root, 'functions', 'catalogue.js'));

  assert.deepEqual(
    cleanCatalogueLocation({ address: 'Calle 8 Sur, La Veleta, Tulum', point: [20.20151234, -87.47919876] }),
    { address: 'Calle 8 Sur, La Veleta, Tulum', point: [20.201512, -87.479199] }
  );
  assert.deepEqual(cleanCatalogueLocation({ address: 'Tulum Centro', point: null }), { address: 'Tulum Centro', point: null });
  assert.equal(cleanCatalogueLocation({ address: '<script>alert(1)</script>', point: null }), null);
  assert.equal(cleanCatalogueLocation({ address: 'https://evil.example', point: null }), null);
  assert.equal(cleanCatalogueLocation({ address: 'Valid', point: [95, -87] }), null);

  const importedDoc = {
    places: [
      { name: 'La Hoja Verde', address: 'Old Address', point: [20.1, -87.4], source: 'https://osm.org/1' },
      { name: 'Other Cafe', address: 'Main St', point: [20.2, -87.5], source: 'https://osm.org/2' }
    ],
    overrides: {},
    hidden: []
  };

  const editedImported = applyCatalogueUpdate(importedDoc, {
    name: 'La Hoja Verde',
    source: 'https://osm.org/1',
    builtin: false,
    address: 'Calle Beta Sur, Tulum Centro',
    point: [20.2108, -87.4631]
  });
  assert.equal(editedImported.places[0].address, 'Calle Beta Sur, Tulum Centro');
  assert.deepEqual(editedImported.places[0].point, [20.2108, -87.4631]);
  assert.deepEqual(editedImported.overrides, {});

  const editedBuiltin = applyCatalogueUpdate(editedImported, {
    name: 'Burrito Amor',
    source: '',
    builtin: true,
    address: 'Avenida Tulum Pte, Tulum',
    point: [20.2089, -87.4682]
  });
  assert.deepEqual(editedBuiltin.overrides['burrito amor'], {
    address: 'Avenida Tulum Pte, Tulum',
    point: [20.2089, -87.4682]
  });

  const deletedImported = applyCatalogueDelete(editedBuiltin, {
    name: 'La Hoja Verde',
    source: 'https://osm.org/1',
    builtin: false
  });
  assert.deepEqual(deletedImported.places.map(p => p.name), ['Other Cafe']);
  assert.equal(deletedImported.hidden.includes('la hoja verde'), false);

  const deletedBuiltin = applyCatalogueDelete(deletedImported, {
    name: 'Burrito Amor',
    source: '',
    builtin: true
  });
  assert.equal(deletedBuiltin.hidden.includes('burrito amor'), true);
  assert.equal('burrito amor' in deletedBuiltin.overrides, false);

  assert.match(read('functions/index.js'), /action === 'updateCataloguePlace'/);
  assert.match(read('functions/index.js'), /action === 'deleteCataloguePlace'/);
  assert.match(read('planner.js'), /action:'updateCataloguePlace'/);
  assert.match(read('planner.js'), /action:'deleteCataloguePlace'/);
  assert.match(read('cloud-sync.js'), /overrides:/);
  assert.match(read('cloud-sync.js'), /hidden:/);
});
