'use strict';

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
const agent = 'TripPlannerCatalogue/1.0 (https://github.com/alvinmailvaganam/travel-guide)';
const suggestions = {
  see: ['Culture', 'Beach', 'Nature', 'Wildlife'],
  do: ['Culture', 'Nature', 'Beach', 'Wildlife'],
  eat: ['Food', 'Vegetarian', 'Street'],
  drink: ['Nightlife', 'Food'],
  buy: ['Shopping']
};
const descriptors = {
  Food: 'A place to eat', Vegetarian: 'A restaurant tagged as fully plant-based', Street: 'A food stall',
  Beach: 'A beach', Culture: 'A cultural attraction', Nature: 'An outdoor attraction',
  Wildlife: 'A wildlife attraction', Nightlife: 'A bar or evening venue', Shopping: 'A shop or market'
};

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
  for (const match of text.matchAll(/\{\{\s*(see|do|eat|drink|buy|listing)\s*(?=\|)/gi)) {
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

function category(tags) {
  if (['restaurant', 'cafe', 'fast_food', 'food_court', 'ice_cream'].includes(tags.amenity)) {
    if (tags['diet:vegan'] === 'only' || tags['diet:vegetarian'] === 'only') return 'Vegetarian';
    return 'Food';
  }
  if (tags.amenity === 'marketplace' || tags.shop && tags.shop !== 'no') return 'Shopping';
  if (['bar', 'pub', 'nightclub'].includes(tags.amenity)) return 'Nightlife';
  if (tags.natural === 'beach') return 'Beach';
  if (['zoo', 'aquarium'].includes(tags.tourism)) return 'Wildlife';
  if (tags.historic || ['museum', 'gallery', 'artwork'].includes(tags.tourism)) return 'Culture';
  if (tags.water === 'cenote' || tags.natural === 'cave_entrance' || ['park', 'nature_reserve'].includes(tags.leisure)) return 'Nature';
  if (tags.tourism === 'attraction') return 'Culture';
  return '';
}

function matchingPlaces(wiki, osm, destination, existing) {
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
    if (!name || key.length < 5 || !Object.hasOwn(suggestions, item.section) || seen.has(key)) continue;
    seen.add(key);
    if (used.has(key)) { duplicate++; continue; }
    const wikiLat = item.lat && Number(item.lat);
    const wikiLng = item.long && Number(item.long);
    if (!Number.isFinite(wikiLat) || !Number.isFinite(wikiLng)) { skipped++; continue; }
    const matches = (byName.get(key) ?? []).filter(row => {
      const { lat, lon } = row.center ?? row;
      const northSouth = (lat - wikiLat) * 111195;
      const eastWest = (lon - wikiLng) * 111195 * Math.cos(wikiLat * Math.PI / 180);
      return lat >= south && lat <= north && lon >= west && lon <= east &&
        Math.hypot(northSouth, eastWest) <= 250 &&
        suggestions[item.section].includes(category(row.tags));
    });
    if (matches.length !== 1) { skipped++; continue; }
    const row = matches[0];
    const kind = category(row.tags);
    const { lat, lon } = row.center ?? row;
    const address = plain(item.address, 180) ||
      [plain(row.tags['addr:housenumber'], 15), plain(row.tags['addr:street'], 145)].filter(Boolean).join(' ');
    const cuisine = plain(row.tags.cuisine, 80).replaceAll(';', ', ').replaceAll('_', ' ');
    const desc = descriptors[kind] + ' in the ' + destination.article + ' area' + (cuisine ? ' serving ' + cuisine + ' cuisine.' : '.');
    added.push({
      name, desc, address, tags: kind === 'Vegetarian' || kind === 'Street' ? [kind, 'Food'] : [kind],
      point: [lat, lon], website: website(item.url || row.tags.website),
      source: 'https://www.openstreetmap.org/' + row.type + '/' + row.id,
      recommendation, price: 'unknown', osm: false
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

async function fetchListings(destination) {
  const params = new URLSearchParams({
    action: 'parse', page: destination.article, prop: 'wikitext', format: 'json', formatversion: '2'
  });
  const wiki = await readSource(site + '/w/api.php?' + params);
  if (typeof wiki.parse?.wikitext !== 'string') throw new Error('Travel guide could not be read');
  const records = listings(wiki.parse.wikitext);
  const [west, south, east, north] = destination.bounds;
  const known = new Set(destination.seed.map(normalize));
  const lookups = new Map();
  for (const item of records) {
    const name = plain(item.name, 120);
    const key = normalize(name);
    const lat = item.lat && Number(item.lat), lon = item.long && Number(item.long);
    if (!name || known.has(key) || !Object.hasOwn(suggestions, item.section) ||
        !Number.isFinite(lat) || !Number.isFinite(lon) ||
        lat < south || lat > north || lon < west || lon > east) continue;
    lookups.set(key, { name, lat, lon });
  }
  const candidates = [...lookups.values()].slice(0, 18);
  const elements = new Map();
  let lookupFailures = 0;
  for (let i = 0; i < candidates.length; i += 2) {
    const responses = await Promise.allSettled(candidates.slice(i, i + 2).map(async ({ name, lat, lon }) => {
      const params = new URLSearchParams({ q: name, lat, lon, bbox: destination.bounds.join(','), limit: '6' });
      return readSource('https://photon.komoot.io/api/?' + params, 4500);
    }));
    for (const result of responses) {
      if (result.status !== 'fulfilled' || !Array.isArray(result.value.features)) {
        lookupFailures++;
        continue;
      }
      for (const feature of result.value.features) {
        const detail = feature.properties ?? {};
        const type = { N: 'node', W: 'way', R: 'relation' }[detail.osm_type];
        const [lon, lat] = feature.geometry?.coordinates ?? [];
        if (!type || !Number.isSafeInteger(detail.osm_id) || !detail.osm_key ||
            normalize(detail.name).length < 5 || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;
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
  if (lookupFailures && lookupFailures === candidates.length) throw new Error('Map checks did not respond');
  return { wiki: records, osm: [...elements.values()], lookupFailures };
}

module.exports = { destinations, fetchListings, listings, matchingPlaces };
