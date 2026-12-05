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
  if (typeof window.google?.maps?.Map === 'function') return Promise.resolve();
  if (sdkLoad) return sdkLoad;

  sdkLoad = new Promise((resolve, reject) => {
    window.google ||= {};
    const maps = (window.google.maps ||= {});
    const url = new URL('https://maps.googleapis.com/maps/api/js');
    url.search = new URLSearchParams({
      key, v: 'quarterly', libraries: 'maps,marker',
      callback: 'google.maps.tripPlannerReady', loading: 'async',
      auth_referrer_policy: 'origin'
    });

    const script = document.createElement('script');
    let loadStarted = false;
    let libraryError;
    const finish = error => {
      clearTimeout(timeout);
      clearInterval(check);
      if (error) reject(error);
      else resolve();
    };
    const ready = () => {
      if (typeof maps.Map === 'function' && typeof maps.InfoWindow === 'function') finish();
    };
    const check = setInterval(ready, 150);
    const timeout = setTimeout(() => {
      finish(libraryError || new Error(loadStarted
        ? 'Google downloaded the Maps script, but the map library did not start.'
        : 'Google did not finish downloading the Maps script.'));
    }, 20000);
    maps.tripPlannerReady = ready;
    window.gm_authFailure = () => {
      finish(new Error('Google rejected Maps authorization for this site.'));
      if (open) setOpen(false);
      message('Google rejected Maps authorization. OpenStreetMap is still available.');
    };
    script.onload = () => {
      loadStarted = true;
      ready();
      if (typeof maps.Map !== 'function' && typeof maps.importLibrary === 'function') {
        maps.importLibrary('maps').then(ready, error => { libraryError = error; });
      }
    };
    script.onerror = () => finish(new Error('Chrome could not download the Google Maps script.'));
    script.src = url.href;
    document.head.append(script);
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
      await loadSdk(browserKey);
      if (expected !== revision) return;
      setOpen(true);
      const [lat, lng] = bridge.current().center;
      map = new google.maps.Map(surface, {
        center: { lat, lng }, zoom: 13, streetViewControl: false,
        mapTypeControlOptions: { mapTypeIds: ['roadmap', 'satellite', 'terrain'] }
      });
      info = new google.maps.InfoWindow();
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

function showPlaces(places) {
  clearResults();
  for (const place of places) {
    const point = { lat: place.location?.latitude, lng: place.location?.longitude };
    if (!Number.isFinite(point.lat) || !Number.isFinite(point.lng)) continue;
    const title = place.displayName?.text || 'Place';
    const pin = new google.maps.Marker({ map, position: point, title });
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
    const response = await cloud.mapsRequest({
      action: 'search', tripId: cloud.active?.id, category,
      latitude: center.lat(), longitude: center.lng()
    });
    if (open && expected === revision) showPlaces(response.places);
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
