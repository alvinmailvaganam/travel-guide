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

  assert.equal(monthlyKey(new Date('2026-07-15T12:00:00Z')), '2026-07');
  assert.equal(nextUsage({}, 'map'), 1);
  assert.equal(nextUsage({ map: limits.map - 1 }, 'map'), limits.map);
  assert.equal(nextUsage({ map: limits.map }, 'map'), null);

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
