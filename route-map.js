// ── Route map (step 3) ─────────────────────────────────────────
// Shows where the open contact can be found. When the contact is elsewhere on the campus,
// the map draws the walking route from the resident's house (OpenStreetMap data and the
// public FOSSGIS walking router). Contacts inside the resident's own house are simply
// shown on that house. Where a contact is met is set in CONTACT_PLACES (data.js).

const LEAFLET_CSS = { href: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css', integrity: 'sha512-h9FcoyWjHcOcmEVkxOfTLnmZFWIH0iZhZT1H2TbOq55xssQGEJHEaIm+PgoUaZbRvQTNTluNOEfb1ZRy6D3BOw==' };
const LEAFLET_JS  = { src: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js', integrity: 'sha512-puJW3E/qXDqYp9IfhAI54BJEaWIfloJ7JWs7OeD5i6ruC9JZL1gERT1wjtwXFlh7CjE7ZJ+/vcRZRkIYIb6p4g==' };
const ROUTE_API   = 'https://routing.openstreetmap.de/routed-foot/route/v1/driving/'; // "driving" is the profile name of this walking instance
const TILE_URL    = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

let leafletReady = null, routeMap = null, routeLayers = null, routeRun = 0;
const routeCache = new Map();

function loadLeaflet() {
  if (window.L) return Promise.resolve();
  leafletReady ||= new Promise((resolve, reject) => {
    const css = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: LEAFLET_CSS.href, integrity: LEAFLET_CSS.integrity, crossOrigin: 'anonymous', referrerPolicy: 'no-referrer' });
    const js = Object.assign(document.createElement('script'), { src: LEAFLET_JS.src, integrity: LEAFLET_JS.integrity, crossOrigin: 'anonymous', referrerPolicy: 'no-referrer' });
    js.onload = resolve;
    js.onerror = () => { leafletReady = null; reject(new Error('Leaflet could not be loaded')); };
    document.head.append(css, js);
  });
  return leafletReady;
}

// ── Markup ──
function routeSectionHtml() {
  return `
  <section class="route-section" id="route-section">
    <h2 class="route-title">How to get there</h2>
    <p class="route-sub" id="route-sub" aria-live="polite"></p>
    <div class="route-map" id="route-map"><div class="route-loading">Loading the map…</div></div>
    <div class="route-summary" id="route-summary" hidden></div>
  </section>`;
}

// ── Helpers ──
const metres = d => d < 1000 ? `${Math.max(10, Math.round(d / 10) * 10)} m` : `${(d / 1000).toFixed(1)} km`;

async function fetchRoute(from, to) {
  const key = from.join() + '>' + to.join();
  if (routeCache.has(key)) return routeCache.get(key);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(`${ROUTE_API}${from[1]},${from[0]};${to[1]},${to[0]}?overview=full&geometries=geojson`, { signal: controller.signal });
    if (!res.ok) throw new Error('routing ' + res.status);
    const json = await res.json();
    if (json.code !== 'Ok' || !json.routes?.[0]) throw new Error('no route');
    routeCache.set(key, json.routes[0]);
    return json.routes[0];
  } finally { clearTimeout(timer); }
}

const flatDistance = (a, b) => { // metres between two [lat, lng] points
  const rad = Math.PI / 180, dLat = (b[0] - a[0]) * rad, dLng = (b[1] - a[1]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLng / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(h));
};

// ── The map ──
function showRouteMessage(text) {
  if (routeMap) { try { routeMap.remove(); } catch (_) { /* container already gone */ } routeMap = null; }
  const el = document.getElementById('route-map');
  if (el) el.innerHTML = `<div class="route-loading">${esc(text)}</div>`;
}

function prepareRouteMap(el) {
  if (routeMap && routeMap.getContainer() !== el) { try { routeMap.remove(); } catch (_) { /* old page */ } routeMap = null; }
  if (!routeMap) {
    el.innerHTML = '';
    // The page keeps scrolling over the map: no wheel zoom, and no one-finger drag on touch screens
    routeMap = L.map(el, { scrollWheelZoom: false, dragging: !IS_TOUCH, touchZoom: true, minZoom: 13, maxZoom: 19 });
    routeMap.attributionControl.setPrefix(false);
    L.tileLayer(TILE_URL, { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors · walking routes by <a href="https://routing.openstreetmap.de/" target="_blank" rel="noopener">FOSSGIS</a>' }).addTo(routeMap);
    routeLayers = L.layerGroup().addTo(routeMap);
  } else {
    routeLayers.clearLayers();
  }
  routeMap.invalidateSize();
}

function routePin(latlng, letter, kind, label) {
  const marker = L.marker(latlng, { keyboard: false, icon: L.divIcon({ className: 'route-pin ' + kind, html: `<span>${letter}</span>`, iconSize: [30, 30], iconAnchor: [15, 15] }) });
  marker.bindTooltip(label, { permanent: true, direction: 'top', offset: [0, -16], className: 'route-tip' });
  return marker;
}

const outline = (place, color) => place.parts.map(p => L.polygon(p.latlngs, { color, weight: 2.5, opacity: 1, fillColor: color, fillOpacity: 0.3 }));

// Draws what the open contact needs: the house alone, or the route to another place
async function updateRoute() {
  const run = ++routeRun;
  if (!document.getElementById('route-map')) return;
  const contact = state.results[state.routeCard ?? 0];
  if (!contact) return;
  const sub = document.getElementById('route-sub'), summary = document.getElementById('route-summary');
  summary.hidden = true;
  const houseName = state.selectedHouse;

  try { await Promise.all([loadLeaflet(), CampusGeo.load()]); }
  catch (_) { if (run === routeRun) { sub.textContent = ''; showRouteMessage('The map could not be loaded. Check your internet connection.'); } return; }
  const mapEl = document.getElementById('route-map');
  if (run !== routeRun || !mapEl) return;

  const house = CampusGeo.place(houseName);
  if (!house) { sub.textContent = ''; showRouteMessage(`We cannot place ${houseName || 'your house'} on the map yet.`); return; }
  const target = CONTACT_PLACES[contact.id];
  const destination = target && CampusGeo.place(target.building);
  prepareRouteMap(mapEl);

  const home = routePin(house.center, 'A', 'start', `You live here · ${houseName}`);

  // Contact inside the resident's own house: nothing to walk
  if (!destination || destination === house) {
    sub.innerHTML = `<strong>${esc(contact.name)}</strong> is inside ${esc(houseName)}${contact.location ? ` (${esc(contact.location.toLowerCase())})` : ''}. No need to cross the campus.`;
    outline(house, '#2563EB').forEach(p => p.addTo(routeLayers)); home.addTo(routeLayers);
    routeMap.fitBounds(house.bounds, { padding: [40, 40], maxZoom: 18 });
    return;
  }

  sub.innerHTML = `From <strong>${esc(houseName)}</strong> to <strong>${esc(contact.name)}</strong> · ${esc(target.label)}`;
  outline(house, '#2563EB').forEach(p => p.addTo(routeLayers));
  outline(destination, '#C2410C').forEach(p => p.addTo(routeLayers));
  home.addTo(routeLayers);
  routePin(destination.center, 'B', 'end', contact.name).addTo(routeLayers);
  routeMap.fitBounds(L.latLngBounds([house.center, destination.center]), { padding: [60, 60], maxZoom: 18 });

  let route = null;
  try { route = await fetchRoute(house.center, destination.center); } catch (_) { /* shown below */ }
  if (run !== routeRun || !document.getElementById('route-map')) return;

  const googleMaps = `https://www.google.com/maps/dir/?api=1&origin=${house.center.join(',')}&destination=${destination.center.join(',')}&travelmode=walking`;
  if (!route) {
    // No route service: a straight line and a rough estimate
    L.polyline([house.center, destination.center], { color: '#2563EB', weight: 4, dashArray: '6 8' }).addTo(routeLayers);
    const d = flatDistance(house.center, destination.center) * 1.3;
    summary.innerHTML = `<span class="route-time">About ${Math.max(1, Math.round(d / 80))} min</span><span class="route-dist">${metres(d)} on foot (estimate)</span><span class="route-note">Walking directions are not available right now.</span><a class="route-link" href="${googleMaps}" target="_blank" rel="noopener">Open in Google Maps</a>`;
    summary.hidden = false;
    return;
  }

  const line = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
  // Casing under the line, as on a navigation app, and dashed links from the building centres to the paths
  L.polyline(line, { color: '#fff', weight: 10, opacity: 0.95, lineCap: 'round', lineJoin: 'round' }).addTo(routeLayers);
  L.polyline(line, { color: '#2563EB', weight: 5, lineCap: 'round', lineJoin: 'round' }).addTo(routeLayers);
  L.polyline([house.center, line[0]], { color: '#2563EB', weight: 3, dashArray: '2 6' }).addTo(routeLayers);
  L.polyline([line[line.length - 1], destination.center], { color: '#2563EB', weight: 3, dashArray: '2 6' }).addTo(routeLayers);
  routeMap.fitBounds(L.latLngBounds([...line, house.center, destination.center]), { padding: [50, 50], maxZoom: 18 });

  const minutes = Math.max(1, Math.round(route.duration / 60));
  summary.innerHTML = `<span class="route-time">${minutes} min</span><span class="route-dist">${metres(route.distance)} on foot</span><a class="route-link" href="${googleMaps}" target="_blank" rel="noopener">Open in Google Maps</a>`;
  summary.hidden = false;
}
