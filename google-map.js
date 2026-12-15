const $ = id => document.getElementById(id);
const toggle = $('google-map-toggle');
const surface = $('trip-google-map');
const layerPicker = $('map-layer');
const status = $('trip-google-status');
const bridge = window.tripPlannerBridge;
let map, frame, info, access = '', revision = 0, open = false;
const pins = new Map();

function message(text) {
  status.textContent = text;
  status.hidden = !text;
}
function clearPins() {
  info?.close();
  for (const pin of pins.values()) pin.setMap(null);
  pins.clear();
}
function setOpen(value) {
  open = value;
  surface.hidden = !value;
  layerPicker.hidden = !value;
  if (value) layerPicker.value = map.getMapTypeId() || 'roadmap';
  $('map').hidden = value;
  $('legend').hidden = value;
  $('map-status').hidden = value;
  toggle.textContent = value ? 'Use Regular Map' : 'Satellite & Terrain';
  if (!value) bridge.publicMapView();
}

function updateAccess() {
  const cloud = window.tripCloud;
  const d = bridge.current();
  const trip = cloud?.active;
  const next = !cloud?.mapsRequest ? '' : cloud.admin
    ? 'admin:' + d.id + ':' + (trip?.id || '')
    : trip?.destination?.id === d.id ? 'guest:' + trip.id : '';
  toggle.hidden = !next;
  if (next === access) return;
  access = next;
  revision++;
  clearPins();
  if (open) setOpen(false);
  surface.replaceChildren();
  map = frame = info = undefined;
  message('');
}

function createMapFrame(key, center, expected) {
  const frame = document.createElement('iframe');
  frame.title = 'Interactive Google Map';
  frame.referrerPolicy = 'strict-origin';
  frame.style.cssText = 'display:block;width:100%;height:100%;border:0';
  frame.src = './google-map-frame.html';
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
          clearPins();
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

const resultPin = {
  path: 'M 0,0 C -2,-4 -10,-10 -10,-17 A 10,10 0 0 1 10,-17 C 10,-10 2,-4 0,0 Z M 4,-17 A 4,4 0 1 0 -4,-17 A 4,4 0 1 0 4,-17 Z',
  fillColor: '#176c69',
  fillOpacity: 1,
  strokeColor: '#fff',
  strokeWeight: 2,
  scale: 1.15
};

function draw(places) {
  if (!open || !map) return;
  const mapped = places.filter(place => place.point);
  const shown = new Set(mapped);
  for (const [place, pin] of pins) {
    if (shown.has(place)) continue;
    pin.setMap(null);
    pins.delete(place);
  }
  for (const place of mapped) {
    const [lat, lng] = place.point;
    const existing = pins.get(place);
    if (existing) {
      const pos = existing.getPosition();
      if (!pos || Math.abs(pos.lat() - lat) > 1e-6 || Math.abs(pos.lng() - lng) > 1e-6) {
        existing.setPosition({ lat, lng });
      }
      continue;
    }
    const pin = new frame.Marker({ map, position: { lat, lng }, title: place.name, icon: resultPin });
    pins.set(place, pin);
    pin.addListener('click', () => {
      bridge.selectCataloguePlace(place);
      showPlace(place, pin);
    });
  }
}
function showPlace(place, pin) {
  const doc = surface.querySelector('iframe').contentDocument;
  const panel = doc.createElement('div');
  const title = doc.createElement('strong');
  title.textContent = place.name;
  const detail = doc.createElement('p');
  detail.textContent = place.desc;
  const directions = doc.createElement('a');
  directions.href = bridge.directions(place);
  directions.textContent = 'Directions ↗';
  directions.target = '_blank';
  directions.rel = 'noopener noreferrer';
  panel.append(title, detail, directions);
  info.setContent(panel);
  info.open({ anchor: pin, map });
}
function locate(place) {
  const pin = pins.get(place);
  if (!pin) return;
  map.panTo(pin.getPosition());
  map.setZoom(Math.max(15, map.getZoom()));
  showPlace(place, pin);
}
function fit() {
  const positions = [...pins.values()].map(pin => pin.getPosition());
  if (positions.length === 1) {
    map.panTo(positions[0]);
    map.setZoom(15);
  } else if (positions.length > 1) {
    const bounds = new (surface.querySelector('iframe').contentWindow.google.maps.LatLngBounds)();
    for (const position of positions) bounds.extend(position);
    map.fitBounds(bounds, 40);
  }
}
layerPicker.onchange = () => { if (open) map.setMapTypeId(layerPicker.value); };
toggle.onclick = async () => {
  if (open) {
    info?.close();
    setOpen(false);
    message('');
    return;
  }
  if (!access || toggle.disabled) return;
  if (document.getElementById('map-body')?.hidden) document.getElementById('toggle-map')?.click();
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
      frame = instance;
      map = frame.map;
      info = frame.info;
    }
    setOpen(true);
    const firstView = pins.size === 0;
    draw(bridge.visibleCatalogue());
    if (firstView) fit();
  } catch (error) {
    if (expected !== revision) return;
    setOpen(false);
    message(error.code === 'functions/resource-exhausted'
      ? 'Monthly map limit reached. Use the regular map.'
      : 'Satellite and terrain layers are temporarily unavailable.');
  } finally {
    toggle.disabled = false;
  }
};

window.tripGoogleMap = { active: () => open, updateAccess, draw, locate, fit };
updateAccess();
