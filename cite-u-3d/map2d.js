// Flat 2D view of the campus (Leaflet + OpenStreetMap tiles), sharing the panel with the 3D view.
// `ctx` gives access to what the page already knows: places, houses, filters and the selection.
function createMap2D(ctx) {
  const el = document.getElementById('map2d');
  const coarse = matchMedia('(pointer: coarse)').matches;
  let map = null, tag = null;
  const houseLayers = new Map(); // house name -> polygons
  const pinLayers = [];          // one entry per place: { marker, p }
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

  function houseStyle(selected) {
    const accent = css('--accent');
    return selected
      ? { color: accent, weight: 3, opacity: 1, fillColor: accent, fillOpacity: 0.5 }
      : { color: accent, weight: 1.5, opacity: 0.7, fillColor: accent, fillOpacity: 0.12 };
  }

  function build() {
    map = L.map(el, { zoomControl: !coarse, attributionControl: false, zoomSnap: 0.5, minZoom: 13, maxZoom: 19 });
    if (map.zoomControl) map.zoomControl.setPosition('bottomright');
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);
    const bounds = CampusGeo.campusBounds();
    map.setMaxBounds(L.latLngBounds(bounds).pad(2));

    // Houses and buildings: outlines you can click
    for (const name of ctx.houses.keys()) {
      const place = CampusGeo.place(name);
      if (!place) continue;
      const polys = place.parts.map(part => {
        const poly = L.polygon(part.latlngs, houseStyle(false)).addTo(map);
        poly.bindTooltip(name, { sticky: true, className: 'tip2d' });
        poly.on('click', () => ctx.select({ type: 'house', name }));
        return poly;
      });
      houseLayers.set(name, polys);
    }

    // Places and services: coloured pins, with their name once zoomed in
    for (const p of ctx.pois) {
      const [lat, lng] = CampusGeo.toLatLng(p.x, p.z);
      const icon = L.divIcon({ className: 'pin2d' + (p.cat === 'transit' ? ' transit' : ''), iconSize: [30, 30], html: '<b style="--c:var(' + ctx.cats[p.cat].v + ')"></b>' });
      const marker = L.marker([lat, lng], { icon, keyboard: false });
      marker.bindTooltip(ctx.name(p), { permanent: true, direction: 'right', offset: [8, 0], className: 'poi-tip' + (p.cat === 'transit' ? ' transit-tip' : '') });
      marker.on('click', () => ctx.select(Object.assign(p, { type: 'poi' })));
      pinLayers.push({ marker, p });
    }
    const labelsByZoom = () => el.classList.toggle('few-labels', map.getZoom() < 17.5);
    map.on('zoomend', labelsByZoom); labelsByZoom();
    refreshFilter();
  }

  // Area of the map not covered by the panel
  function insets() {
    const panel = document.getElementById('panel');
    const open = !document.body.classList.contains('panel-closed');
    const r = { top: 70, right: 20, bottom: 20, left: 20 };
    if (!open || !panel.offsetWidth) return r;
    // On a phone held upright the panel is a sheet at the bottom; otherwise it sits on the left
    if (panel.offsetWidth > innerWidth * 0.6) r.bottom = panel.offsetHeight + 40;
    else r.left = panel.offsetLeft + panel.offsetWidth + 20;
    return r;
  }

  function fitTo(bounds, maxZoom, animate = true) {
    const i = insets();
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const options = { paddingTopLeft: [i.left, i.top], paddingBottomRight: [i.right, i.bottom], maxZoom, animate: animate && !reduce, duration: 0.8 };
    if (options.animate) map.flyToBounds(bounds, options); else map.fitBounds(bounds, options);
  }

  function refreshFilter() {
    if (!map) return;
    for (const { marker, p } of pinLayers) {
      const on = ctx.active.has(p.cat);
      if (on && !map.hasLayer(marker)) marker.addTo(map);
      if (!on && map.hasLayer(marker)) marker.remove();
    }
  }

  function refreshLang() {
    if (!map) return;
    for (const { marker, p } of pinLayers) marker.setTooltipContent(ctx.name(p));
    if (tag && ctx.selected()) tag.setContent(ctx.itemName(ctx.selected()));
  }

  // Highlights what is selected, without moving the map
  function sync() {
    if (!map) return;
    const sel = ctx.selected();
    for (const [name, polys] of houseLayers) polys.forEach(p => p.setStyle(houseStyle(!!sel && sel.type === 'house' && sel.name === name)));
    for (const { marker, p } of pinLayers) marker.getElement()?.classList.toggle('sel', sel === p);
    if (tag) { tag.remove(); tag = null; }
    if (sel) {
      const ll = sel.type === 'house' ? CampusGeo.place(sel.name)?.center : CampusGeo.toLatLng(sel.x, sel.z);
      if (ll) { tag = L.tooltip({ permanent: true, direction: 'top', offset: [0, sel.type === 'house' ? 0 : -12], className: 'tag2d' }).setLatLng(ll).setContent(ctx.itemName(sel)); tag.addTo(map); }
    }
  }

  function focus(item) {
    if (!map || !item) return;
    if (item.type === 'house') {
      const place = CampusGeo.place(item.name);
      if (place) fitTo(place.bounds, 18.5);
    } else {
      const ll = CampusGeo.toLatLng(item.x, item.z);
      fitTo(L.latLngBounds([ll, ll]), 18);
    }
  }

  return {
    // Returns false when the map library could not be loaded (offline)
    show() {
      if (typeof L === 'undefined') return false;
      el.hidden = false;
      const first = !map;
      if (first) build();
      map.invalidateSize();
      sync();
      if (ctx.selected()) focus(ctx.selected());
      else if (first) fitTo(CampusGeo.campusBounds(), 17, false);
      return true;
    },
    hide() { el.hidden = true; },
    overview() { if (map) fitTo(CampusGeo.campusBounds(), 17); },
    focus, sync, refreshFilter, refreshLang,
    restyle() { sync(); },
  };
}
