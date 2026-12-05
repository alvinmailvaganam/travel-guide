const $ = id => document.getElementById(id);
const toggle = $('google-map-toggle');
const surface = $('trip-google-map');
const results = $('trip-google-results');
const status = $('trip-google-status');
const bridge = window.tripPlannerBridge;
let map, sdkLoad, info, pins = [], open = false, access = '', revision = 0;

function message(text) {
  status.textContent = text;
  status.hidden = !text;
}

function clearResults() {
  info?.close();
  for (const pin of pins) pin.setMap(null);
  pins = [];
  results.replaceChildren();
}

function setOpen(value) {
  open = value;
  surface.hidden = !value;
  results.hidden = !value;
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
  info = undefined;
  message('');
}

function loadSdk(key) {
  if (sdkLoad) return sdkLoad;
  window.google ||= {};
  const maps = (window.google.maps ||= {});
  if (!maps.importLibrary) {
    let scriptReady;
    const libraries = new Set();
    maps.importLibrary = (name, ...args) => {
      libraries.add(name);
      scriptReady ||= new Promise((resolve, reject) => {
        queueMicrotask(() => {
          const url = new URL('https://maps.googleapis.com/maps/api/js');
          url.search = new URLSearchParams({
            libraries: [...libraries].join(','),
            key,
            callback: 'google.maps.__ib__'
          });
          const script = document.createElement('script');
          maps.__ib__ = resolve;
          script.src = url.href;
          script.onerror = () => reject(new Error('Chrome could not download the Google Maps script.'));
          document.head.append(script);
        });
      });
      return scriptReady.then(() => maps.importLibrary(name, ...args));
    };
  }

  sdkLoad = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Google Maps did not finish starting.')), 15000);
    window.gm_authFailure = () => {
      clearTimeout(timeout);
      reject(new Error('Google rejected Maps authorization for this site.'));
      if (open) setOpen(false);
      message('Google rejected Maps authorization. OpenStreetMap is still available.');
    };
    maps.importLibrary('maps').then(resolve, reject).finally(() => clearTimeout(timeout));
  });
  return sdkLoad;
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
      const { Map: GoogleMap, InfoWindow } = await loadSdk(browserKey);
      if (expected !== revision) return;
      setOpen(true);
      const [lat, lng] = bridge.current().center;
      map = new GoogleMap(surface, {
        center: { lat, lng }, zoom: 13, streetViewControl: false,
        mapTypeControlOptions: { mapTypeIds: ['roadmap', 'satellite', 'terrain'] }
      });
      info = new InfoWindow();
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

function showPlaces(places, Marker) {
  clearResults();
  for (const place of places) {
    const point = { lat: place.location?.latitude, lng: place.location?.longitude };
    if (!Number.isFinite(point.lat) || !Number.isFinite(point.lng)) continue;
    const title = place.displayName?.text || 'Place';
    const pin = new Marker({ map, position: point, title });
    pins.push(pin);
    const row = document.createElement('li');
    const link = document.createElement('a');
    link.href = 'https://www.google.com/maps/search/?' + new URLSearchParams({
      api: '1', query: title, query_place_id: place.id
    });
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = title;
    row.append(link);
    for (const attribution of place.attributions || []) {
      if (attribution.provider) row.append(' · ' + attribution.provider);
    }
    results.append(row);
    pin.addListener('click', () => {
      const panel = document.createElement('div');
      panel.append(...Array.from(row.childNodes, node => node.cloneNode(true)));
      info.setContent(panel);
      info.open({ anchor: pin, map });
    });
  }
  message(pins.length ? pins.length + ' places from Google Maps.' : 'Google found no places in this area.');
}

async function search(category) {
  const button = $('refresh');
  if (!open || !map || !access || button.disabled) return;
  if (['Saved', 'Visited', 'Street', 'Vegetarian', 'GlutenFree'].includes(category)) {
    message('Choose another category for Google Places or use OpenStreetMap for this filter.');
    return;
  }
  const expected = revision;
  const center = map.getCenter();
  if (!center) return;
  button.disabled = true;
  try {
    const cloud = window.tripCloud;
    const { Marker } = await google.maps.importLibrary('marker');
    if (!open || expected !== revision) return;
    const response = await cloud.mapsRequest({
      action: 'search', tripId: cloud.active?.id, category,
      latitude: center.lat(), longitude: center.lng()
    });
    if (open && expected === revision) showPlaces(response.places, Marker);
  } catch (error) {
    if (open && expected === revision) message(error.code === 'functions/resource-exhausted'
      ? 'Monthly search limit reached. OpenStreetMap is still available.'
      : 'Google Places is temporarily unavailable.');
  } finally {
    button.disabled = false;
  }
}

window.tripGoogleMap = { active: () => open, search, updateAccess };
updateAccess();
