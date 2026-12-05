const $ = id => document.getElementById(id);
const toggle = $('google-map-toggle');
const descriptionsButton = $('refresh-with-descriptions');
const descriptionLimitMessage = 'Monthly description limit reached.';
const surface = $('trip-google-map');
const results = $('trip-google-results');
const count = $('trip-google-count');
const directory = $('trip-google-directory');
const status = $('trip-google-status');
const bridge = window.tripPlannerBridge;
let map, mapFrame, info, pins = [], open = false, access = '', revision = 0;

function message(text) {
  status.textContent = text;
  status.hidden = !text;
}

function clearResults() {
  info?.close();
  for (const pin of pins) pin.setMap(null);
  pins = [];
  results.replaceChildren();
  count.textContent = ' · Click Refresh Places to search this area.';
}

function setOpen(value) {
  open = value;
  surface.hidden = !value;
  directory.hidden = !value;
  descriptionsButton.hidden = !value;
  $('count').hidden = value;
  $('places').hidden = value;
  for (const id of ['map', 'legend', 'reset-map', 'map-status']) $(id).hidden = value;
  $('refresh-help').hidden = value || !access;
  toggle.textContent = value ? 'Use OpenStreetMap' : 'Open Google Map';
  if (!value) bridge.publicMapView();
}

function updateAccess() {
  const cloud = window.tripCloud;
  const destination = bridge.current();
  const trip = cloud?.active;
  const next = !cloud?.mapsRequest ? '' : cloud.admin
    ? 'admin:' + destination.id + ':' + (trip?.id || '')
    : trip?.destination?.id === destination.id ? 'guest:' + trip.id : '';
  toggle.hidden = !next;
  if (next === access) {
    if (open) $('refresh-help').hidden = true;
    return;
  }
  access = next;
  revision++;
  clearResults();
  if (open) setOpen(false);
  surface.replaceChildren();
  map = undefined;
  mapFrame = undefined;
  info = undefined;
  message('');
}

function createMapFrame(key, center, expected) {
  const frame = document.createElement('iframe');
  frame.title = 'Interactive Google Map';
  frame.referrerPolicy = 'strict-origin';
  frame.style.cssText = 'display:block;width:100%;height:100%;border:0';
  frame.src = './google-map-frame.html?v=2';
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      frame.remove();
      reject(new Error('The Google map frame did not finish starting.'));
    }, 18000);
    frame.addEventListener('load', async () => {
      try {
        if (expected !== revision) throw new Error('Map access changed.');
        const instance = await frame.contentWindow.startTripMap(key, center, () => {
          if (expected !== revision || !open) return;
          setOpen(false);
          clearResults();
          message('Google rejected Maps authorization. OpenStreetMap is still available.');
        });
        clearTimeout(timeout);
        resolve(instance);
      } catch (e) {
        clearTimeout(timeout);
        frame.remove();
        reject(e);
      }
    }, { once: true });
    surface.replaceChildren(frame);
  });
}

toggle.onclick = async () => {
  if (open) {
    revision++;
    clearResults();
    setOpen(false);
    message('');
    return;
  }
  if (!access || toggle.disabled) return;
  const expected = revision;
  toggle.disabled = true;
  try {
    if (!map) {
      const cloud = window.tripCloud;
      const { browserKey } = await cloud.mapsRequest({ action: 'map', tripId: cloud.active?.id });
      if (expected !== revision) return;
      const [lat, lng] = bridge.current().center;
      const instance = await createMapFrame(browserKey, { lat, lng }, expected);
      if (expected !== revision) return;
      mapFrame = instance;
      map = instance.map;
      info = instance.info;
      setOpen(true);
    } else setOpen(true);
    message('Move the map, choose a category, then click Refresh Places.');
  } catch (error) {
    if (expected !== revision) return;
    console.warn('Trip Planner map could not open:', error.code || error.message);
    if (open) setOpen(false);
    message(error.code === 'functions/resource-exhausted'
      ? 'Monthly map limit reached. Use OpenStreetMap.'
      : 'Google Maps is unavailable. OpenStreetMap is still available.');
  } finally {
    toggle.disabled = false;
  }
};

const resultPin = {
  path: 'M 0,0 C -2,-4 -10,-10 -10,-17 A 10,10 0 0 1 10,-17 C 10,-10 2,-4 0,0 Z M 4,-17 A 4,4 0 1 0 -4,-17 A 4,4 0 1 0 4,-17 Z',
  fillColor: '#176c69',
  fillOpacity: 1,
  strokeColor: '#fff',
  strokeWeight: 2,
  scale: 1.15
};

function showPlaces(places, Marker) {
  clearResults();
  let selectedCard;
  for (const place of places) {
    const point = { lat: place.location?.latitude, lng: place.location?.longitude };
    if (!Number.isFinite(point.lat) || !Number.isFinite(point.lng)) continue;

    const title = place.displayName?.text || 'Place';
    const pin = new Marker({ map, position: point, title, icon: resultPin });
    pins.push(pin);
    const card = document.createElement('article');
    card.className = 'place';
    card.style.gridTemplateColumns = 'minmax(0,1fr)';
    const content = document.createElement('div');
    const heading = document.createElement('h3');
    heading.textContent = title;
    const actions = document.createElement('div');
    actions.className = 'actions';
    const locate = document.createElement('button');
    locate.type = 'button';
    locate.textContent = 'Show on Map';
    locate.setAttribute('aria-label', 'Show ' + title + ' on map');

    const link = document.createElement('a');
    link.href = 'https://www.google.com/maps/search/?' + new URLSearchParams({
      api: '1', query: title, query_place_id: place.id
    });
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'Open in Google Maps ↗';
    actions.append(locate, link);
    const type = place.primaryTypeDisplayName?.text?.trim();
    if (type && type.toLowerCase() !== title.trim().toLowerCase()) {
      const category = document.createElement('div');
      category.className = 'category';
      category.textContent = type;
      content.append(category);
    }
    content.append(heading);
    const googleSummary = place.editorialSummary;
    const hasGoogleSummary = Boolean(googleSummary?.text?.trim());
    const summary = hasGoogleSummary ? googleSummary.text : bridge.guideSummary(title, point.lat, point.lng);
    if (summary) {
      const description = document.createElement('p');
      description.textContent = summary;
      if (hasGoogleSummary && googleSummary.languageCode) description.lang = googleSummary.languageCode;
      content.append(description);
    }
    const address = place.formattedAddress?.trim();
    if (address) {
      const detail = document.createElement('p');
      detail.textContent = address;
      content.append(detail);
    }
    content.append(actions);

    for (const attribution of place.attributions || []) {
      if (!attribution.provider) continue;
      const credit = document.createElement('p');
      const href = attribution.providerUri;
      if (typeof href === 'string' && /^https?:\/\//i.test(href)) {
        const source = document.createElement('a');
        source.href = href;
        source.target = '_blank';
        source.rel = 'noopener noreferrer';
        source.textContent = attribution.provider;
        credit.append(source);
      } else credit.textContent = attribution.provider;
      content.append(credit);
    }
    card.append(content);
    results.append(card);

    function highlight() {
      selectedCard?.classList.remove('chosen');
      card.classList.add('chosen');
      selectedCard = card;
      const panel = surface.querySelector('iframe').contentDocument.createElement('div');
      const destination = link.cloneNode(true);
      destination.textContent = title;
      panel.append(destination);
      info.setContent(panel);
      info.open({ anchor: pin, map });
    }
    locate.onclick = () => {
      map.panTo(point);
      highlight();
    };
    pin.addListener('click', highlight);
  }
  count.textContent = pins.length ? ' · ' + pins.length + (pins.length === 1 ? ' place' : ' places') : ' · No places found in this area.';
  message('');
}

async function search(category, withDescriptions = false) {
  const button = $('refresh');
  if (!open || !map || !access || button.disabled) return;
  if (['Saved', 'Visited'].includes(category)) {
    message('Switch to OpenStreetMap to view your saved or visited places.');
    return;
  }
  const expected = revision;
  const center = map.getCenter();
  const viewport = map.getBounds()?.toJSON();
  if (!center) return;
  button.disabled = true;
  descriptionsButton.disabled = true;
  try {
    const cloud = window.tripCloud;
    const { Marker } = await mapFrame.loadMarkers();
    if (!open || expected !== revision) return;
    const response = await cloud.mapsRequest({
      action: 'search', tripId: cloud.active?.id, category,
      latitude: center.lat(), longitude: center.lng(), viewport, withDescriptions
    });
    if (!open || expected !== revision) return;
    showPlaces(response.places, Marker);
    if (response.descriptionsRemaining === 0) message(descriptionLimitMessage);
    else if (withDescriptions && response.places.length &&
        !response.places.some(place => place.editorialSummary?.text?.trim())) {
      message('Google had no descriptions for these results.');
    }
  } catch (error) {
    if (!open || expected !== revision) return;
    if (error.code === 'functions/resource-exhausted') {
      message(error.details?.limit === 'descriptions' ? descriptionLimitMessage
        : 'Monthly search limit reached. OpenStreetMap is still available.');
    } else message('Google Places is temporarily unavailable.');
  } finally {
    button.disabled = false;
    descriptionsButton.disabled = false;
  }
}

window.tripGoogleMap = { active: () => open, search, updateAccess };
updateAccess();
