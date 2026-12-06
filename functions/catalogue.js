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
  return {
    wiki: candidates.map(candidate => candidate.item), osm: [...elements.values()], lookupFailures,
    duplicates: duplicates.size, unscanned: Math.max(0, pool.length - start - candidates.length),
    nextOffset: start + candidates.length < pool.length ? start + candidates.length : 0,
    sourceFailures: articles.filter(article => article.status === 'rejected').length
  };
}

module.exports = { destinations, fetchListings, importCategories, listings, matchingPlaces };
