'use strict';

const dns = require('node:dns/promises');
const net = require('node:net');

const destinations = new Map([
  [
    "tulum",
    {
      "article": "Tulum",
      "bounds": [
        -87.51,
        20.15,
        -87.36,
        20.28
      ],
      "seed": [
        "Taquería Honorio",
        "Antojitos La Chiapaneca",
        "Parque Dos Aguas",
        "Palma Central",
        "Batey Mojito & Guarapo Bar",
        "La Guarida",
        "Gran Cenote",
        "Parque del Jaguar",
        "Zona Arqueológica de Tulum",
        "Playa Paraíso",
        "Banamex Tulum",
        "ADO Tulum",
        "Car rental Tulum",
        "DelCielo",
        "El Camello Jr.",
        "ARCA",
        "Playa Pescadores",
        "Playa Las Palmas",
        "Cenote Escondido",
        "Cenote Dos Ojos",
        "Cenote Taak Bi Ha",
        "Cenote Zacil-Ha",
        "Museo de la Costa Oriental",
        "Cenote Calavera",
        "Cenote Cristal",
        "Casa Cenote",
        "Cenote Car Wash",
        "Chedraui Selecto Tulum",
        "Farmacias YZA Plaza Real",
        "La Hoja Verde",
        "Burrito Amor"
      ]
    }
  ],
  [
    "riviera-maya",
    {
      "article": "Riviera Maya",
      "bounds": [
        -87.36,
        20.32,
        -87.01,
        20.67
      ],
      "seed": [
        "Akumal Bay",
        "Xpu-Há Beach",
        "Aktun Chen",
        "Sian Ka’an Biosphere Reserve",
        "Playa del Carmen Quinta Avenida",
        "Mercado Municipal Playa del Carmen",
        "Calle 12 Playa del Carmen",
        "ADO Playa del Carmen",
        "Playa del Carmen ferry terminal",
        "BIO-Natural Playa del Carmen",
        "La Cueva del Chango"
      ]
    }
  ],
  [
    "cozumel",
    {
      "article": "Cozumel",
      "bounds": [
        -87.05,
        20.24,
        -86.73,
        20.64
      ],
      "seed": [
        "Punta Sur Eco Beach Park",
        "El Cielo Cozumel",
        "Chankanaab",
        "San Gervasio",
        "Museo de la Isla de Cozumel",
        "Mercado Municipal Cozumel",
        "Playa Palancar",
        "Muelle Fiscal San Miguel de Cozumel",
        "Bank ATM San Miguel de Cozumel",
        "Vegan Barrio",
        "Nahual Plant Based Cuisine by Sol de Maple"
      ]
    }
  ]
]);
const site = 'https://en.wikivoyage.org';
const breakfast = ['Superfoods Life', 'https://www.superfoodslife.com/best-breakfast-tulum/'];
const tulumDining = ['MICHELIN Guide', 'https://guide.michelin.com/ca/en/quintana-roo/tulum_2069429/restaurants'];
const playaDining = ['MICHELIN Guide', 'https://guide.michelin.com/ca/en/quintana-roo/playa-del-carmen_2068368/restaurants'];
const rivieraTourism = ['Mexican Caribbean', 'https://mexicancaribbean.travel/destinations/playa-del-carmen'];
const cozumelTourism = ['Mexican Caribbean', 'https://mexicancaribbean.travel/destinations/isla-cozumel'];
const researchedSources = new Map([
  ['Tulum', [
    [breakfast, 'eat', ['Botánica Garden Café', "Ki'Bok Coffee", 'Italdo Cafe Bistro', "Ziggy's", 'Alma Verde']],
    [tulumDining, 'eat', ['Mestixa', 'Cetli', 'NÜ Tulum', 'Casa Banana', 'Hartwood']]
  ]],
  ['Riviera Maya', [
    [playaDining, 'eat', ['Axiote Cocina de Mexico', 'Le Chique', 'Cocina de Autor Riviera Maya', 'Bu’ul', 'Woodend']],
    [rivieraTourism, 'see', ['Punta Esmeralda', 'Cenote Jardín del Edén', 'Cenote Cristalino', 'Cenote Azul']]
  ]],
  ['Cozumel', [
    [cozumelTourism, 'see', ['Faro Celarain', 'Laguna Colombia', 'Parque Benito Juárez']],
    [['Turismo Cozumel', 'https://turismo.cozumel.gob.mx/que-hacer/'], 'see', ['Isla de la Pasión']]
  ]]
]);
const additionalArticles = new Map([['Riviera Maya', ['Playa del Carmen', 'Akumal']]]);
const agent = 'TripPlannerCatalogue/1.0 (https://github.com/alvinmailvaganam/travel-guide)';
const suggestions = {
  see: ['Culture', 'Beach', 'Nature', 'Wildlife'],
  do: ['Culture', 'Nature', 'Beach', 'Wildlife', 'Nightlife'],
  eat: ['Food', 'Vegetarian', 'GlutenFree', 'Street', 'Nightlife'],
  drink: ['Nightlife', 'Dive', 'Clubs', 'Food'],
  buy: ['Shopping', 'Bank', 'Pharmacy', 'Essentials'],
  go: ['Transport', 'Rental'],
  other: ['Bank', 'Transport', 'Rental', 'Pharmacy', 'Hospital', 'Essentials']
};
const descriptors = {
  Food: 'A place to eat', Vegetarian: 'A restaurant with vegetarian options listed',
  GlutenFree: 'A restaurant with gluten-free options listed', Street: 'A street food venue',
  Beach: 'A beach', Culture: 'A cultural attraction', Nature: 'An outdoor attraction',
  Wildlife: 'A wildlife attraction', Nightlife: 'A bar or evening venue', Shopping: 'A shop or market',
  Dive: 'A pub', Clubs: 'A nightclub', Bank: 'A bank or ATM', Transport: 'A transport stop',
  Rental: 'A car rental business', Pharmacy: 'A pharmacy', Hospital: 'A hospital', Essentials: 'A public service'
};
const importCategories = new Set(Object.keys(descriptors));

function inScope(item, categories) {
  if (item.section === 'any') return true;
  return Object.hasOwn(suggestions, item.section) &&
    (!categories.length || suggestions[item.section].some(kind => categories.includes(kind)));
}

const normalize = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

function plain(value, limit) {
  const text = String(value ?? '').trim();
  return text.length <= limit && !/[<>{}[\]|]|https?:/i.test(text) ? text : '';
}

function website(value) {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password
      ? url.href.slice(0, 500) : '';
  } catch { return ''; }
}

function listings(text) {
  const result = [];
  for (const match of text.matchAll(/\{\{\s*(see|do|eat|drink|buy|go|listing)\s*(?=\|)/gi)) {
    let end = match.index + match[0].length;
    let depth = 1;
    let part = '';
    const params = {};
    while (depth && end < text.length) {
      const pair = text.slice(end, end + 2);
      if (pair === '{{' || pair === '}}') {
        depth += pair === '{{' ? 1 : -1;
        if (depth) part += pair;
        end += 2;
        if (depth) continue;
      }
      if (!depth || (depth === 1 && text[end] === '|')) {
        const separator = part.indexOf('=');
        if (separator > 0) params[part.slice(0, separator).trim().toLowerCase()] = part.slice(separator + 1).trim();
        part = '';
      } else {
        part += text[end];
      }
      end++;
    }
    if (!depth) result.push({ ...params, section: match[1].toLowerCase() === 'listing' ? params.type : match[1].toLowerCase() });
  }
  return result;
}

function placeTags(tags, item) {
  const { amenity, tourism, natural, shop, leisure } = tags;
  if (['restaurant', 'cafe', 'fast_food', 'food_court', 'ice_cream'].includes(amenity)) {
    const description = String(item.content ?? '').toLowerCase();
    const offers = term => description.split(/[.!?\n]/).some(sentence =>
      !/\b(?:no|not|without|unclear|may|might)\b/.test(sentence) && term.test(sentence));
    const foodTags = [];
    if (tags['diet:gluten_free'] === 'only' ||
        offers(/\b(?:serves|offers|has|with)\b[^;]{0,60}\bgluten[- ]free (?:options|dishes|menu|food)\b|\b(?:a |an )?(?:dedicated|entirely|fully) gluten[- ]free\b/)) foodTags.push('GlutenFree');
    if (['yes', 'only'].includes(tags['diet:vegan']) ||
        ['yes', 'only'].includes(tags['diet:vegetarian']) ||
        offers(/\b(?:vegetarian|vegan) (?:restaurant|cafe|café|menu|options|dishes)\b/)) foodTags.push('Vegetarian');
    if (tags.street_vendor === 'yes' ||
        offers(/\bstreet food\b|\bfood (?:truck|stand|stall)\b|\btaco (?:stand|stall)\b/)) foodTags.push('Street');
    return [...foodTags, 'Food'];
  }
  if (amenity === 'marketplace' || shop && shop !== 'no') return ['Shopping'];
  if (amenity === 'pub') return ['Dive', 'Nightlife'];
  if (amenity === 'nightclub') return ['Clubs', 'Nightlife'];
  if (amenity === 'bar') return ['Nightlife'];
  if (natural === 'beach') return ['Beach'];
  if (['zoo', 'aquarium'].includes(tourism)) return ['Wildlife'];
  if (tags.historic || ['museum', 'gallery', 'artwork'].includes(tourism)) return ['Culture'];
  if (tags.water === 'cenote' || natural === 'cave_entrance' || ['park', 'nature_reserve'].includes(leisure)) return ['Nature'];
  if (tourism === 'attraction') return ['Culture'];
  if (['bank', 'atm'].includes(amenity)) return ['Bank'];
  if (['bus_station', 'ferry_terminal'].includes(amenity) || tags.railway === 'station') return ['Transport'];
  if (amenity === 'car_rental') return ['Rental'];
  if (amenity === 'pharmacy') return ['Pharmacy'];
  if (amenity === 'hospital') return ['Hospital'];
  if (['police', 'toilets', 'post_office'].includes(amenity)) return ['Essentials'];
  return [];
}

function matchingPlaces(wiki, osm, destination, existing, categoriesToImport = []) {
  const used = new Set([...destination.seed, ...existing].map(normalize));
  const added = [];
  const categories = {};
  let duplicate = 0, skipped = 0;
  const seen = new Set();
  const byName = new Map();
  for (const row of osm) {
    if (row.tags?.disused === 'yes' || row.tags?.abandoned === 'yes' ||
        row.tags?.opening_hours === 'closed' || row.tags?.['demolished:building']) continue;
    const key = normalize(row.tags?.name);
    if (!key) continue;
    const matches = byName.get(key) ?? [];
    matches.push(row);
    byName.set(key, matches);
  }
  const [west, south, east, north] = destination.bounds;
  const recommendation = ['Wikivoyage', site + '/wiki/' + encodeURIComponent(destination.article.replace(/ /g, '_'))];
  for (const item of wiki) {
    const name = plain(item.name, 120);
    const key = normalize(name);
    if (!name || key.length < 5 || !inScope(item, categoriesToImport) || seen.has(key)) continue;
    seen.add(key);
    if (used.has(key)) { duplicate++; continue; }
    const coordinates = articlePoint(item);
    if (!coordinates && !item.recommendation) { skipped++; continue; }
    const matches = (byName.get(key) ?? []).filter(row => {
      const { lat, lon } = row.center ?? row;
      return lat >= south && lat <= north && lon >= west && lon <= east &&
        (!coordinates || distance(lat, lon, coordinates) <= 250) &&
        placeTags(row.tags, item).some(kind => suggestions[item.section].includes(kind));
    });
    if (matches.length !== 1) { skipped++; continue; }
    const row = matches[0];
    const tags = placeTags(row.tags, item);
    const kind = categoriesToImport.length ? tags.find(tag => categoriesToImport.includes(tag)) : tags[0];
    if (!kind) { skipped++; continue; }
    const { lat, lon } = row.center ?? row;
    const address = plain(item.address, 180) ||
      [plain(row.tags['addr:housenumber'], 15), plain(row.tags['addr:street'], 145)].filter(Boolean).join(' ');
    const cuisine = plain(row.tags.cuisine, 80).replaceAll(';', ', ').replaceAll('_', ' ');
    const dietNote = tags.includes('GlutenFree') ? ' Confirm ingredients and preparation with the venue.' : '';
    const desc = descriptors[kind] + ' in the ' + destination.article + ' area' +
      (cuisine ? ' serving ' + cuisine + ' cuisine.' : '.') + dietNote;
    added.push({
      name, desc, address, tags,
      point: [lat, lon], website: website(item.url || row.tags.website),
      source: 'https://www.openstreetmap.org/' + row.type + '/' + row.id,
      recommendation: item.recommendation ?? recommendation, price: 'unknown', osm: false
    });
    used.add(key);
    categories[kind] = (categories[kind] ?? 0) + 1;
  }
  return { added, categories, duplicate, skipped };
}

async function readSource(url, timeout = 14000) {
  const response = await fetch(url, {
    headers: { 'User-Agent': agent },
    signal: AbortSignal.timeout(timeout)
  });
  if (!response.ok) throw new Error('Source returned HTTP ' + response.status);
  return response.json();
}

function articlePoint(item) {
  const lat = item.lat && Number(item.lat);
  const lon = item.long && Number(item.long);
  return Number.isFinite(lat) && Number.isFinite(lon) ? [lat, lon] : null;
}

function distance(lat, lon, [referenceLat, referenceLon]) {
  const northSouth = (lat - referenceLat) * 111195;
  const eastWest = (lon - referenceLon) * 111195 * Math.cos(referenceLat * Math.PI / 180);
  return Math.hypot(northSouth, eastWest);
}

async function fetchListings(destination, categoriesToImport = [], existing = [], offset = 0) {
  const pages = [destination.article, ...(additionalArticles.get(destination.article) ?? [])];
  const articles = await Promise.allSettled(pages.map(async article => {
    const params = new URLSearchParams({
      action: 'parse', page: article, prop: 'wikitext', format: 'json', formatversion: '2', redirects: '1'
    });
    const wiki = await readSource(site + '/w/api.php?' + params, 10000);
    if (typeof wiki.parse?.wikitext !== 'string') throw new Error('Travel guide could not be read');
    const title = wiki.parse.title || article;
    const recommendation = ['Wikivoyage', site + '/wiki/' + encodeURIComponent(title.replaceAll(' ', '_'))];
    return listings(wiki.parse.wikitext).filter(articlePoint).map(item => ({ ...item, recommendation }));
  }));
  const curated = (researchedSources.get(destination.article) ?? [])
    .flatMap(([recommendation, section, names]) => names.map(name => ({ name, section, recommendation })));
  const records = [...curated, ...articles.flatMap(article => article.status === 'fulfilled' ? article.value : [])];
  const [west, south, east, north] = destination.bounds;
  const known = new Set([...destination.seed, ...existing].map(normalize));
  const lookups = new Map();
  const duplicates = new Set();
  for (const item of records) {
    const name = plain(item.name, 120);
    const key = normalize(name);
    if (key.length < 5 || !inScope(item, categoriesToImport)) continue;
    if (known.has(key)) { duplicates.add(key); continue; }
    const coords = articlePoint(item);
    if (coords && (coords[0] < south || coords[0] > north || coords[1] < west || coords[1] > east)) continue;
    const current = lookups.get(key);
    if (!current || coords && !articlePoint(current.item)) {
      const [lat, lon] = coords ?? [(south + north) / 2, (west + east) / 2];
      lookups.set(key, { item, name, lat, lon });
    }
  }
  const pool = [...lookups.values()];
  const start = offset < pool.length ? offset : 0;
  const candidates = pool.slice(start, start + 12);
  const { elements, lookupFailures } = await queryOsmElements(candidates, destination.bounds, 5);
  if (lookupFailures && lookupFailures === candidates.length) throw new Error('Map checks did not respond');
  return {
    wiki: candidates.map(candidate => candidate.item), osm: [...elements.values()], lookupFailures,
    duplicates: duplicates.size, unscanned: Math.max(0, pool.length - start - candidates.length),
    nextOffset: start + candidates.length < pool.length ? start + candidates.length : 0,
    sourceFailures: articles.filter(article => article.status === 'rejected').length
  };
}

async function queryOsmElements(pool, bounds, minNameLength = 3) {
  const elements = new Map();
  let lookupFailures = 0;
  let photonDown = false;
  for (let i = 0; i < pool.length; ) {
    const slice = pool.slice(i, i + (photonDown ? 1 : 2));
    i += slice.length;
    const responses = await Promise.allSettled(slice.map(async ({ name, lat, lon }) => {
      if (!photonDown) {
        try {
          const params = new URLSearchParams({ q: name, lat, lon, bbox: bounds.join(','), limit: '6' });
          const res = await readSource('https://photon.komoot.io/api/?' + params, 5500);
          if (Array.isArray(res.features) && res.features.length) return res.features;
        } catch (error) {
          photonDown = true;
          console.warn('Photon lookup failed, switching to Nominatim', { message: error.message });
        }
      }
      await new Promise(resolve => setTimeout(resolve, 350));
      return searchNominatim(name, bounds);
    }));
    for (const result of responses) {
      if (result.status !== 'fulfilled' || !Array.isArray(result.value)) {
        lookupFailures++;
        continue;
      }
      for (const feature of result.value) {
        const detail = feature.properties ?? {};
        const type = { N: 'node', W: 'way', R: 'relation' }[detail.osm_type];
        const [lon, lat] = feature.geometry?.coordinates ?? [];
        if (!type || !Number.isSafeInteger(detail.osm_id) || !detail.osm_key ||
            normalize(detail.name).length < minNameLength || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;
        elements.set(type + '/' + detail.osm_id, {
          type, id: detail.osm_id, lat, lon,
          tags: {
            name: detail.name, [detail.osm_key]: detail.osm_value,
            'addr:street': detail.street, 'addr:housenumber': detail.housenumber
          }
        });
      }
    }
  }
  return { elements, lookupFailures };
}

async function searchNominatim(name, bounds) {
  const [west, south, east, north] = bounds;
  const params = new URLSearchParams({
    q: name,
    format: 'jsonv2',
    addressdetails: '1',
    viewbox: `${west},${north},${east},${south}`,
    bounded: '1',
    limit: '5'
  });
  const rows = await readSource('https://nominatim.openstreetmap.org/search?' + params, 6500);
  if (!Array.isArray(rows)) return [];
  const features = [];
  for (const row of rows) {
    const lat = Number(row.lat), lon = Number(row.lon);
    const type = { node: 'N', way: 'W', relation: 'R' }[row.osm_type];
    const osmId = Number(row.osm_id);
    if (!type || !Number.isSafeInteger(osmId) || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const addr = row.address ?? {};
    features.push({
      properties: {
        osm_type: type,
        osm_id: osmId,
        osm_key: row.category || 'amenity',
        osm_value: row.type || 'yes',
        name: row.name || String(row.display_name || '').split(',')[0].trim(),
        street: addr.road || '',
        housenumber: addr.house_number || ''
      },
      geometry: { coordinates: [lon, lat] }
    });
  }
  return features;
}

async function lookupOsmMatches(candidates, destination, existing = [], categoriesToImport = []) {
  const [west, south, east, north] = destination.bounds;
  const known = new Set([...(destination.seed ?? []), ...existing].map(normalize));
  const lookups = new Map();
  const duplicates = new Set();
  for (const item of candidates) {
    const name = plain(item.name, 120);
    const key = normalize(name);
    if (key.length < 3 || !inScope(item, categoriesToImport)) continue;
    if (known.has(key)) { duplicates.add(key); continue; }
    const coords = articlePoint(item);
    if (coords && (coords[0] < south || coords[0] > north || coords[1] < west || coords[1] > east)) continue;
    const current = lookups.get(key);
    if (!current || (coords && !articlePoint(current.item))) {
      const [lat, lon] = coords ?? [(south + north) / 2, (west + east) / 2];
      lookups.set(key, { item, name, lat, lon });
    }
  }
  const pool = [...lookups.values()].slice(0, 15);
  const { elements, lookupFailures } = await queryOsmElements(pool, destination.bounds, 3);
  if (lookupFailures && lookupFailures === pool.length) {
    return {
      added: [], unmatchedItems: pool.map(p => p.item),
      duplicates: duplicates.size, skipped: pool.length, lookupFailures,
      osmUnavailable: true, unscanned: Math.max(0, lookups.size - pool.length)
    };
  }
  const osm = [...elements.values()];
  const rows = [];
  for (const row of osm) {
    if (row.tags?.disused === 'yes' || row.tags?.abandoned === 'yes' ||
        row.tags?.opening_hours === 'closed' || row.tags?.['demolished:building']) continue;
    const key = normalize(row.tags?.name);
    if (key) rows.push({ key, row });
  }
  const added = [];
  const unmatchedItems = [];
  let skipped = 0;
  for (const { item, name } of pool) {
    const key = normalize(name);
    const coordinates = articlePoint(item);
    const allowedTags = item.section === 'any' ? null : suggestions[item.section];
    const matches = rows.filter(({ key: osmKey, row }) => {
      if (osmKey !== key && !(osmKey.length >= 4 && key.length >= 4 && (osmKey.includes(key) || key.includes(osmKey)))) {
        return false;
      }
      const { lat, lon } = row.center ?? row;
      return lat >= south && lat <= north && lon >= west && lon <= east &&
        (!coordinates || distance(lat, lon, coordinates) <= 250) &&
        placeTags(row.tags, item).some(kind => !allowedTags || allowedTags.includes(kind));
    }).map(entry => entry.row);
    if (!matches.length) {
      skipped++;
      unmatchedItems.push(item);
      continue;
    }
    const anchor = matches.find(r => normalize(r.tags?.name) === key) || matches[0];
    const allClose = matches.every(row => distance(row.lat, row.lon, [anchor.lat, anchor.lon]) <= 250);
    if (!allClose) {
      skipped++;
      unmatchedItems.push(item);
      continue;
    }
    const row = anchor;
    const tags = placeTags(row.tags, item);
    if (item.category && !tags.includes(item.category) && descriptors[item.category]) tags.unshift(item.category);
    const kind = categoriesToImport.length ? tags.find(tag => categoriesToImport.includes(tag)) : tags[0];
    if (!kind) { skipped++; continue; }
    const address = plain(item.address, 180) ||
      [plain(row.tags['addr:housenumber'], 15), plain(row.tags['addr:street'], 145)].filter(Boolean).join(' ');
    const cuisine = plain(row.tags.cuisine, 80).replaceAll(';', ', ').replaceAll('_', ' ');
    const dietNote = tags.includes('GlutenFree') ? ' Confirm ingredients and preparation with the venue.' : '';
    const desc = plain(item.desc, 220) || (descriptors[kind] + ' in the ' + destination.article + ' area' +
      (cuisine ? ' serving ' + cuisine + ' cuisine.' : '.') + dietNote);
    added.push({
      name, desc, address, tags,
      point: [row.lat, row.lon], website: website(item.url || row.tags.website),
      source: 'https://www.openstreetmap.org/' + row.type + '/' + row.id,
      recommendation: item.recommendation, price: 'unknown', osm: false
    });
  }
  return { added, unmatchedItems, duplicates: duplicates.size, skipped, lookupFailures, osmUnavailable: false, unscanned: Math.max(0, lookups.size - pool.length) };
}

function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    const [a, b] = parts;
    return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
  }
  if (net.isIPv6(ip)) {
    const low = ip.toLowerCase();
    return low === '::1' || low === '::' || low.startsWith('fe80:') || low.startsWith('fc') || low.startsWith('fd') ||
      (low.startsWith('::ffff:') && isPrivateIp(low.slice(7)));
  }
  return true;
}

async function assertPublicUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl ?? '').trim());
  } catch {
    throw new Error('Enter a valid https:// website URL.');
  }
  if (!['https:', 'http:'].includes(parsed.protocol) || parsed.username || parsed.password || !parsed.hostname) {
    throw new Error('Only public http/https website URLs are allowed.');
  }
  const host = parsed.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('Private or local network URLs are not allowed.');
  }
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error('Private IP addresses are not allowed.');
    return parsed.href;
  }
  const records = await dns.lookup(host, { all: true });
  if (!records.length || records.some(entry => isPrivateIp(entry.address))) {
    throw new Error('Could not verify a public IP address for that website.');
  }
  return parsed.href;
}

async function fetchSafeHtml(rawUrl) {
  let currentUrl = await assertPublicUrl(rawUrl);
  for (let hops = 0; hops < 3; hops++) {
    const response = await fetch(currentUrl, {
      headers: { 'User-Agent': agent, Accept: 'text/html,application/xhtml+xml' },
      redirect: 'manual',
      signal: AbortSignal.timeout(10000)
    });
    if (response.status >= 300 && response.status < 400 && response.headers.get('location')) {
      currentUrl = await assertPublicUrl(new URL(response.headers.get('location'), currentUrl).href);
      continue;
    }
    if (!response.ok) throw new Error('Website returned HTTP ' + response.status + '.');
    const type = (response.headers.get('content-type') || '').toLowerCase();
    if (!type.includes('html') && !type.includes('xml')) {
      throw new Error('That link did not return a webpage.');
    }
    const text = await response.text();
    if (text.length > 1500000) return { html: text.slice(0, 1500000), url: currentUrl };
    return { html: text, url: currentUrl };
  }
  throw new Error('Too many redirects from that website.');
}

function decodeHtml(text) {
  return String(text ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/\s+/g, ' ')
    .trim();
}

function sectionForSchemaType(typeValue) {
  const types = (Array.isArray(typeValue) ? typeValue : [typeValue]).map(t => String(t ?? '').toLowerCase());
  if (types.some(t => /bar|pub|nightclub/.test(t))) return 'drink';
  if (types.some(t => /restaurant|cafe|bakery|food|icecream/.test(t))) return 'eat';
  if (types.some(t => /store|shop|pharmacy/.test(t))) return 'buy';
  if (types.some(t => /tourist|museum|park|beach|attraction|landmark|place/.test(t))) return 'see';
  return 'see';
}

const SKIP_HEADING = /^(?:table of contents|related|more |read more|subscribe|sign up|newsletter|leave a comment|comments|share|about|contact|menu|privacy|cookie|faq|frequently asked|introduction|conclusion|getting there|where to stay|how to|best time|summary|consider |carry |for |what to |where to |when to |hit the |explore a |getting around|tips for |youtube$|instagram$|tiktok$|facebook$|pinterest$|twitter$|linkedin$|patreon$|breakfast$|lunch|dinner$)/i;

function cleanCandidateName(raw) {
  let name = decodeHtml(raw)
    .replace(/^(?:#?\d{1,3}[.):\-–—]\s+|[-•*]\s+)/, '')
    .replace(/\s*\([^)]{0,40}\)\s*$/, '')
    .trim();
  if (name.includes(' - ')) name = name.split(' - ')[0].trim();
  if (name.includes(' — ')) name = name.split(' — ')[0].trim();
  if (name.length < 3 || name.length > 80 || SKIP_HEADING.test(name) || /:$/.test(name)) return '';
  if (name.split(/\s+/).length > 8 || /[?!]$/.test(name)) return '';
  return plain(name, 80);
}

function extractPlacesFromHtml(html, pageUrl) {
  const host = new URL(pageUrl).hostname.replace(/^www\./, '');
  const recommendation = [host, pageUrl];
  const seen = new Set();
  const candidates = [];
  const push = (rawName, section = 'eat', extra = {}) => {
    const name = cleanCandidateName(rawName);
    const key = normalize(name);
    if (!name || key.length < 3 || seen.has(key)) return;
    seen.add(key);
    candidates.push({ name, section, recommendation, ...extra });
  };

  for (const match of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const parsed = JSON.parse(match[1]);
      const queue = [parsed];
      while (queue.length && candidates.length < 40) {
        const node = queue.shift();
        if (!node || typeof node !== 'object') continue;
        if (Array.isArray(node)) { queue.push(...node); continue; }
        if (Array.isArray(node['@graph'])) queue.push(...node['@graph']);
        if (Array.isArray(node.itemListElement)) queue.push(...node.itemListElement);
        if (node.item && typeof node.item === 'object') queue.push(node.item);
        const typeText = Array.isArray(node['@type']) ? node['@type'].join(' ') : String(node['@type'] ?? '');
        if (/restaurant|cafe|bakery|food|bar|pub|nightclub|localbusiness|tourist|museum|park|beach|store|pharmacy|place/i.test(typeText) && node.name) {
          const geo = node.geo ?? {};
          const addr = typeof node.address === 'string' ? node.address :
            [node.address?.streetAddress, node.address?.addressLocality].filter(Boolean).join(', ');
          push(node.name, sectionForSchemaType(node['@type']), {
            address: plain(addr, 180),
            url: website(node.url),
            lat: geo.latitude,
            long: geo.longitude
          });
        }
      }
    } catch { /* Ignore invalid JSON-LD blocks */ }
  }

  const mainMatch = html.match(/<(?:main|article)\b[^>]*>([\s\S]*?)<\/(?:main|article)>/i);
  const body = (mainMatch ? mainMatch[1] : html)
    .replace(/<(script|style|nav|header|footer|aside|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ');

  for (const match of body.matchAll(/<h[2-4]\b[^>]*>([\s\S]*?)<\/h[2-4]>/gi)) {
    if (candidates.length >= 30) break;
    push(match[1], 'any');
  }
  for (const match of body.matchAll(/<li\b[^>]*>\s*(?:<(?:strong|b|a)\b[^>]*>([\s\S]*?)<\/(?:strong|b|a)>)/gi)) {
    if (candidates.length >= 30) break;
    push(match[1], 'any');
  }
  return candidates.slice(0, 24);
}

async function extractPlacesWithGemini(html, pageUrl, destination, geminiKey) {
  if (!geminiKey) return null;
  const host = new URL(pageUrl).hostname.replace(/^www\./, '');
  const stripped = decodeHtml(
    html.replace(/<(script|style|nav|header|footer|aside|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
  ).slice(0, 22000);
  if (stripped.length < 80) return null;

  const prompt = `Extract up to 15 specific named physical venues (exact business names of restaurants, cafes, bars, beaches, cenotes, parks, attractions, shops) in or near ${destination.article} from this webpage text. Do NOT include section headings (like Breakfast, Lunch, What to Do), generic tips (like Carry cash, Hit the Beach), or social media names. Return ONLY a JSON array of objects with {"name":"exact venue name","category":"Food|Vegetarian|GlutenFree|Street|Nightlife|Nature|Culture|Beach|Shopping|Essentials","desc":"brief 1-sentence summary based only on the webpage"}. Text:\n${stripped}`;
  const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=' + encodeURIComponent(geminiKey);
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0 }
    }),
    signal: AbortSignal.timeout(12000)
  });
  if (!response.ok) {
    console.warn('Gemini extraction returned non-OK', { status: response.status });
    return null;
  }
  const payload = await response.json();
  const rawJson = payload.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawJson) return null;
  const parsed = JSON.parse(rawJson);
  if (!Array.isArray(parsed)) return null;
  const recommendation = [host, pageUrl];
  const categoryToSection = {
    Food: 'eat', Vegetarian: 'eat', GlutenFree: 'eat', Street: 'eat',
    Nightlife: 'drink', Dive: 'drink', Clubs: 'drink',
    Beach: 'see', Culture: 'see', Nature: 'see', Wildlife: 'see',
    Shopping: 'buy', Bank: 'other', Pharmacy: 'other', Hospital: 'other', Essentials: 'other',
    Transport: 'go', Rental: 'go'
  };
  const out = [];
  for (const entry of parsed.slice(0, 15)) {
    const name = cleanCandidateName(entry?.name);
    const category = Object.hasOwn(categoryToSection, entry?.category) ? entry.category : 'Food';
    const section = categoryToSection[category];
    const desc = plain(entry?.desc, 220);
    if (name) out.push({ name, section, category, desc, recommendation });
  }
  return out.length ? out : null;
}

function tagsFromPlacesType(primaryType, fallbackCategory) {
  const t = String(primaryType ?? '').toLowerCase();
  const tags = [];
  if (fallbackCategory && Object.hasOwn(descriptors, fallbackCategory)) tags.push(fallbackCategory);
  if (/vegan|vegetarian/.test(t) && !tags.includes('Vegetarian')) tags.push('Vegetarian');
  if (/restaurant|cafe|coffee|bakery|ice_cream|meal|food/.test(t) && !tags.includes('Food')) tags.push('Food');
  if (/night_club/.test(t) && !tags.includes('Clubs')) tags.push('Clubs', 'Nightlife');
  else if (/bar|pub|cocktail|lounge/.test(t) && !tags.includes('Nightlife')) tags.push('Nightlife');
  if (/beach/.test(t) && !tags.includes('Beach')) tags.push('Beach');
  if (/park|nature|natural_feature/.test(t) && !tags.includes('Nature')) tags.push('Nature');
  if (/museum|art_gallery|tourist_attraction|historical/.test(t) && !tags.includes('Culture')) tags.push('Culture');
  if (/store|shop|market|mall/.test(t) && !tags.includes('Shopping')) tags.push('Shopping');
  if (/pharmacy|drugstore/.test(t) && !tags.includes('Pharmacy')) tags.push('Pharmacy');
  if (!tags.length) tags.push('Essentials');
  if (tags.includes('Vegetarian') && !tags.includes('Food')) tags.push('Food');
  return [...new Set(tags)];
}

function buildPlacesFallbackEntry(item, placesResult, destination) {
  const tags = tagsFromPlacesType(placesResult.primaryType, item.category);
  const kind = tags[0];
  return {
    name: item.name,
    desc: plain(item.desc, 220) || (descriptors[kind] + ' in the ' + destination.article + ' area.'),
    address: plain(item.address, 180) || '',
    tags,
    point: null,
    website: website(item.url),
    source: 'https://www.google.com/maps/place/?q=place_id:' + encodeURIComponent(placesResult.placeId),
    recommendation: item.recommendation,
    price: 'unknown',
    osm: false,
    verifiedOpen: true
  };
}

async function verifyWithGooglePlaces(place, destination, placesKey) {
  if (!placesKey) return { status: 'skipped-no-key' };
  const [west, south, east, north] = destination.bounds;
  const query = [place.name, destination.article, destination.country].filter(Boolean).join(', ');
  const response = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': placesKey,
      'X-Goog-FieldMask': 'places.id,places.businessStatus,places.displayName,places.location,places.primaryType'
    },
    body: JSON.stringify({
      textQuery: query,
      pageSize: 3,
      locationRestriction: {
        rectangle: {
          low: { latitude: south, longitude: west },
          high: { latitude: north, longitude: east }
        }
      }
    }),
    signal: AbortSignal.timeout(7000)
  });
  if (!response.ok) throw new Error('Google Places check returned HTTP ' + response.status);
  const data = await response.json();
  const hits = Array.isArray(data.places) ? data.places : [];
  const targetKey = normalize(place.name);
  for (const hit of hits) {
    const lat = hit.location?.latitude;
    const lon = hit.location?.longitude;
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    if (place.point) {
      if (distance(lat, lon, place.point) > 1500) continue;
    } else if (lat < south || lat > north || lon < west || lon > east) {
      continue;
    }
    const hitKey = normalize(hit.displayName?.text);
    if (!hitKey || (!hitKey.includes(targetKey) && !targetKey.includes(hitKey) && hits.length > 1)) continue;
    if (hit.businessStatus === 'OPERATIONAL') {
      return { status: 'operational', placeId: hit.id || normalize(place.name), primaryType: hit.primaryType || '' };
    }
    if (hit.businessStatus === 'CLOSED_PERMANENTLY' || hit.businessStatus === 'CLOSED_TEMPORARILY') {
      return { status: 'closed' };
    }
  }
  return { status: 'unverified' };
}

function resolveDestination(destinationId, customDestination) {
  if (destinations.has(destinationId)) return destinations.get(destinationId);
  if (!customDestination || typeof customDestination !== 'object') return null;
  const id = String(customDestination.id ?? '');
  const article = plain(customDestination.name, 100);
  const country = plain(customDestination.country, 80);
  const bounds = customDestination.bounds;
  if (!/^[a-z0-9-]{2,80}$/.test(id) || id !== destinationId || !article ||
      !Array.isArray(bounds) || bounds.length !== 4 || !bounds.every(Number.isFinite)) {
    return null;
  }
  const [west, south, east, north] = bounds;
  if (west >= east || south >= north || east - west > 3 || north - south > 3 ||
      south < -90 || north > 90 || west < -180 || east > 180) {
    return null;
  }
  return { article, country, bounds, seed: [] };
}

function cleanPublicDestination(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = String(raw.id ?? '');
  if (!/^[a-z0-9-]{2,80}$/.test(id) || destinations.has(id)) return null;
  const name = plain(raw.name, 100);
  const region = plain(raw.region, 140);
  const tag = plain(raw.tag, 100) || 'Custom destination';
  const description = plain(raw.description, 300);
  const country = plain(raw.country, 80);
  const countryCode = plain(raw.countryCode, 8);
  const timezone = plain(raw.timezone, 80);
  const color = /^#[0-9a-f]{6}$/i.test(String(raw.color ?? '')) ? raw.color : '#386f91';
  const center = raw.center;
  const bounds = raw.bounds;
  if (!name || !Array.isArray(center) || center.length !== 2 || !center.every(Number.isFinite) ||
      Math.abs(center[0]) > 90 || Math.abs(center[1]) > 180 ||
      !Array.isArray(bounds) || bounds.length !== 4 || !bounds.every(Number.isFinite)) {
    return null;
  }
  const [west, south, east, north] = bounds;
  if (west >= east || south >= north || east - west > 3 || north - south > 3 ||
      south < -90 || north > 90 || west < -180 || east > 180) {
    return null;
  }
  return { id, name, region, tag, description, country, countryCode, timezone, color, center, bounds };
}

function cleanCatalogueLocation(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const rawAddress = raw.address == null ? '' : String(raw.address).trim();
  if (rawAddress.length > 220 || /[<>{}|]|https?:/i.test(rawAddress)) return null;
  let point = null;
  if (raw.point != null) {
    if (!Array.isArray(raw.point) || raw.point.length !== 2) return null;
    const lat = Number(raw.point[0]);
    const lon = Number(raw.point[1]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
      return null;
    }
    point = [Number(lat.toFixed(6)), Number(lon.toFixed(6))];
  }
  return { address: rawAddress, point };
}

function matchesCataloguePlace(place, key, source) {
  if (!place || typeof place !== 'object') return false;
  if (source && place.source === source) return true;
  return normalize(place.name) === key;
}

function applyCatalogueUpdate(currentDoc, input) {
  const key = normalize(input?.name);
  if (!key) return null;
  const location = cleanCatalogueLocation(input);
  if (!location) return null;
  const source = typeof input?.source === 'string' ? input.source.trim() : '';
  const builtin = Boolean(input?.builtin);
  const places = Array.isArray(currentDoc?.places) ? [...currentDoc.places] : [];
  const overrides = currentDoc?.overrides && typeof currentDoc.overrides === 'object'
    ? { ...currentDoc.overrides }
    : {};
  const hidden = Array.isArray(currentDoc?.hidden)
    ? currentDoc.hidden.filter(entry => entry !== key)
    : [];

  let updatedImported = false;
  for (let i = 0; i < places.length; i++) {
    if (matchesCataloguePlace(places[i], key, source)) {
      places[i] = { ...places[i], address: location.address, point: location.point };
      updatedImported = true;
    }
  }
  if (builtin || !updatedImported) {
    overrides[key] = { address: location.address, point: location.point };
  } else {
    delete overrides[key];
  }
  return { places, overrides, hidden, location };
}

function applyCatalogueDelete(currentDoc, input) {
  const key = normalize(input?.name);
  if (!key) return null;
  const source = typeof input?.source === 'string' ? input.source.trim() : '';
  const builtin = Boolean(input?.builtin);
  const existingPlaces = Array.isArray(currentDoc?.places) ? currentDoc.places : [];
  const places = existingPlaces.filter(place => !matchesCataloguePlace(place, key, source));
  const overrides = currentDoc?.overrides && typeof currentDoc.overrides === 'object'
    ? { ...currentDoc.overrides }
    : {};
  delete overrides[key];
  const hidden = Array.isArray(currentDoc?.hidden) ? [...currentDoc.hidden] : [];
  const removedFromPlaces = existingPlaces.length - places.length;
  if ((builtin || removedFromPlaces === 0) && !hidden.includes(key) && hidden.length < 300) {
    hidden.push(key);
  }
  return { places, overrides, hidden, removedFromPlaces };
}

module.exports = {
  destinations,
  fetchListings,
  importCategories,
  listings,
  matchingPlaces,
  assertPublicUrl,
  fetchSafeHtml,
  extractPlacesFromHtml,
  extractPlacesWithGemini,
  lookupOsmMatches,
  verifyWithGooglePlaces,
  resolveDestination,
  cleanPublicDestination,
  buildPlacesFallbackEntry,
  normalize,
  cleanCatalogueLocation,
  applyCatalogueUpdate,
  applyCatalogueDelete
};
