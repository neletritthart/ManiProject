// Campus geography shared by the 3D page, the 2D map and the route map on the main site.
// The OpenStreetMap extract (data.json) stores positions in metres around an origin:
// x grows eastwards, z grows southwards. This turns them into latitude / longitude.
const CampusGeo = (() => {
  const base = document.currentScript ? new URL('.', document.currentScript.src).href : '';
  let data = null, loading = null, places = new Map();

  const M_PER_DEG_LAT = 111200;
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

  // Residence names used on the site that are listed under another name on the map
  const ALIASES = {
    "maison de l argentine": 'Fondation argentine',
    'maison de cuba': 'Fondation Rosa Abreu de Grancher',
    'maison de la suede': 'Maison des Étudiants Suédois',
    'maison de mexico': 'Maison du Mexique',
    'maison de l iran': 'Fondation Avicenne',
    'maison de la grece': 'Fondation Hellénique',
  };
  // The same foundation appears under a long and a short name
  const MERGED = { 'Fondation Émile et Louise Deutsch de la Meurthe': 'Fondation Deutsch de la Meurthe' };

  function toLatLng(x, z) {
    const [lon0, lat0] = data.origin;
    return [lat0 - z / M_PER_DEG_LAT, lon0 + x / (M_PER_DEG_LAT * Math.cos(lat0 * Math.PI / 180))];
  }

  const area = p => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return a / 2; };
  function centroid(p) {
    const a = area(p); if (!a) return p[0];
    let x = 0, z = 0;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const f = p[j][0] * p[i][1] - p[i][0] * p[j][1]; x += (p[j][0] + p[i][0]) * f; z += (p[j][1] + p[i][1]) * f; }
    return [x / (6 * a), z / (6 * a)];
  }

  function init(D) {
    if (data) return;
    data = D;
    for (const b of D.buildings) {
      if (!b.c || !b.n) continue;
      const name = MERGED[b.n] || b.n;
      if (!places.has(name)) places.set(name, { name, parts: [] });
      places.get(name).parts.push({ id: b.id, xz: b.p, area: Math.abs(area(b.p)) });
    }
    for (const pl of places.values()) {
      pl.parts.sort((a, b) => b.area - a.area);
      pl.parts.forEach(p => { p.latlngs = p.xz.map(([x, z]) => toLatLng(x, z)); });
      pl.center = toLatLng(...centroid(pl.parts[0].xz)); // centre of the largest building
      pl.bounds = L_bounds(pl.parts.flatMap(p => p.latlngs));
    }
  }
  function L_bounds(points) {
    const lat = points.map(p => p[0]), lng = points.map(p => p[1]);
    return [[Math.min(...lat), Math.min(...lng)], [Math.max(...lat), Math.max(...lng)]];
  }

  async function load() {
    if (data) return;
    loading ||= fetch(base + 'data.json').then(r => { if (!r.ok) throw new Error('map data ' + r.status); return r.json(); }).then(init);
    try { await loading; } catch (e) { loading = null; throw e; }
  }

  // A building by the name used on the site, or by its name on the map
  function place(name) {
    if (!name) return null;
    if (places.has(name)) return places.get(name);
    const key = norm(name);
    if (ALIASES[key]) return places.get(ALIASES[key]) || null;
    for (const [n, pl] of places) if (norm(n) === key) return pl;
    return null;
  }

  return {
    init, load, place, toLatLng, places: () => places,
    campusBounds: () => L_bounds(data.campus.map(([x, z]) => toLatLng(x, z))),
  };
})();
