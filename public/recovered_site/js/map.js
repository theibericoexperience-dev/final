// Recovered site map script — minimal, uses Leaflet and precomputed geometries
// Behavior:
// - Waits for Leaflet and DOM to be ready
// - Loads precomputed geometries from /recovered_site/data/geometries.json (if present)
// - Queues postMessage commands received before initialization
// - Supports actions: drawRoutes, activatePreview, fitRoute, showDay

(function(){
  let map = null;
  let polylines = [];
  let markers = null;
  let routesWithDays = [];
  let precomputedGeometries = null;
  const messageQueue = [];

  const coordsByName = {
    'Madrid': [40.4168, -3.7038],
    'Escorial': [40.5913, -4.1479],
    'Avila': [40.6565, -4.6819],
    'Plasencia': [40.0316, -6.0910],
    'Jerte (Gargantas)': [40.2090, -6.4730],
    'Hervás': [40.2550, -6.3890],
    'Granadilla': [39.1883, -6.4170],
    'Alburquerque': [39.0628, -7.0802],
    'Barruecos': [39.4578, -6.7635],
    'Dehesa': [38.9900, -7.0150],
    'Trujillo': [39.4580, -5.8880],
    'Guadalupe': [39.4986, -5.8681],
    'Mérida': [38.9167, -6.3333],
    'Elvas': [38.8917, -7.1631],
    'Badajoz': [38.8794, -6.9707],
    'Campomaior': [38.7300, -7.2990],
    'Juromenha': [38.6550, -7.2500],
    'Vila Viçosa': [38.7836, -7.2311],
    'Marble': [38.7667, -7.3000],
    'Monsaraz': [38.4326, -7.4113],
    'Jerez de Los Caballeros': [38.5500, -6.7920],
    'Setubal tour': [38.5244, -8.8942],
    'Winery': [38.5333, -8.9000],
    'Lisbon': [38.7223, -9.1393],
    'Depart': [38.7223, -9.1393],
    'Barcelona': [41.3851, 2.1734],
    'Tarragona': [41.1189, 1.2445],
    'Delta': [40.6410, 0.9020],
    'Ponta Delgada': [37.7412, -25.6756],
    'Sete Cidades': [37.8560, -25.6770],
    'Faja Grande': [37.6833, -25.6667],
    'Corvo': [39.6720, -31.1130]
  };

  function init(){
    try{
      map = L.map('map', {zoomControl: false, attributionControl: false}).setView([40.0, -3.0], 5);
      L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap contributors &amp; CARTO',
        subdomains: 'abcd',
        maxZoom: 19
      }).addTo(map);
      polylines = [];
      markers = L.layerGroup().addTo(map);

      // notify parent (map appears initialized)
      try{ if(window.parent) window.parent.postMessage({ action: 'mapReady' }, '*'); }catch(e){}

      // add a visible overlay inside the iframe so user can see initialization
      try{
        const ov = document.createElement('div');
        ov.id = 'recovered-map-overlay';
        ov.style.position = 'absolute';
        ov.style.left = '8px';
        ov.style.top = '8px';
        ov.style.zIndex = '99998';
        ov.style.padding = '6px 8px';
        ov.style.background = 'rgba(255,255,255,0.95)';
        ov.style.border = '1px solid rgba(0,0,0,0.08)';
        ov.style.color = '#111';
        ov.style.fontSize = '12px';
        ov.textContent = 'map initialized';
        document.body.appendChild(ov);
        setTimeout(()=>{ try{ ov.textContent = 'iframe loaded'; }catch(e){} }, 900);
        setTimeout(()=>{ try{ ov.remove(); }catch(e){} }, 3500);
      }catch(e){}

      // add a small debug overlay inside the iframe to make initialization visible
      try {
        let dbgEl = document.getElementById('debug-map-overlay');
        if (!dbgEl) {
          dbgEl = document.createElement('div');
          dbgEl.id = 'debug-map-overlay';
          dbgEl.style.position = 'absolute';
          dbgEl.style.left = '8px';
          dbgEl.style.top = '8px';
          dbgEl.style.zIndex = '99999';
          dbgEl.style.padding = '6px 8px';
          dbgEl.style.background = 'rgba(255,255,255,0.95)';
          dbgEl.style.border = '1px solid rgba(0,0,0,0.08)';
          dbgEl.style.color = '#111';
          dbgEl.style.fontSize = '12px';
          dbgEl.style.borderRadius = '6px';
          dbgEl.textContent = 'map initialized';
          document.body.appendChild(dbgEl);
          setTimeout(() => { try { dbgEl && dbgEl.remove(); } catch (e) {} }, 4000);
        }
      } catch (e) {}

      // process queued messages (if any)
      while(messageQueue.length) processMessage(messageQueue.shift());

      // load precomputed geometries in background
      fetch('/recovered_site/data/geometries.json').then(r => r.json()).then(d => {
        precomputedGeometries = d;
        console.info('[recovered map] loaded precomputed geometries', Object.keys(d || {}));
      }).catch(()=>{});

    }catch(e){
      console.error('[recovered map] init failed', e);
    }
  }

  function clearRoutes(){
    polylines.forEach(p => { try{ map.removeLayer(p); }catch(e){} });
    polylines = [];
    try{ markers.clearLayers(); }catch(e){}
  }

  function animatePolyline(poly, latlngs){
    let i = 0; const drawn = [];
    const step = Math.max(1, Math.floor(latlngs.length / 200));
    const iv = setInterval(()=>{
      const next = Math.min(latlngs.length, i + step);
      for(let j=i;j<next;j++) drawn.push(latlngs[j]);
      poly.setLatLngs(drawn.slice());
      i = next;
      if(i >= latlngs.length) clearInterval(iv);
    }, 16);
  }

  function drawRoutes(routes, opts = {}){
    clearRoutes();
    routesWithDays = routes.map(r => ({ ...r, days: r.days || [], _cached: null }));

    routesWithDays.forEach((route, idx) => {
      const rawPoints = (route.points || []).map(pt => typeof pt === 'string' ? (coordsByName[pt] || null) : pt).filter(Boolean);
      if(rawPoints.length < 2) return;

      if(route._cached && Array.isArray(route._cached) && route._cached.length){
        const latlngs = route._cached;
        const poly = L.polyline(latlngs, { color: route.color || '#ff6b6b', weight: 4, opacity: 0.9 }).addTo(map);
        try{ poly.on('click', ()=>{ if(window.parent) window.parent.postMessage({ action: 'routeClicked', index: idx }, '*'); }); }catch(e){}
        polylines.push(poly);
        animatePolyline(poly, latlngs);
        return;
      }

      // prefer precomputed geometry for main/tour
      if(precomputedGeometries && precomputedGeometries.main && route.title && /main|tour/i.test(route.title)){
        try{
          const geom = precomputedGeometries.main; // [[lat,lng],...]
          route._cached = geom;
          const poly = L.polyline([], { color: route.color || '#ff6b6b', weight: 4, opacity: 0.95 }).addTo(map);
          try{ poly.on('click', ()=>{ if(window.parent) window.parent.postMessage({ action: 'routeClicked', index: idx }, '*'); }); }catch(e){}
          polylines.push(poly);
          animatePolyline(poly, geom);
        }catch(e){ console.warn('[recovered map] precomputed draw failed', e); }
        return;
      }

      // fallback: straight lines
      const poly = L.polyline(rawPoints, { color: route.color || '#ff6b6b', weight: 4, opacity: 0.9 }).addTo(map);
      try{ poly.on('click', ()=>{ if(window.parent) window.parent.postMessage({ action: 'routeClicked', index: idx }, '*'); }); }catch(e){}
      polylines.push(poly);
      animatePolyline(poly, rawPoints);
    });

    if(opts.doFit && polylines.length){
      setTimeout(()=>{
        try{ const group = L.featureGroup(polylines); map.fitBounds(group.getBounds(), { padding: [30,30] }); }catch(e){}
      }, 300);
    }
    // notify parent that routes were drawn (debugging aid)
    try{ if(window.parent) window.parent.postMessage({ action: 'routesDrawn', count: polylines.length }, '*'); }catch(e){}
  }

  function processMessage(msg){
    if(!msg || !msg.action) return;
    if(msg.action === 'drawRoutes' && Array.isArray(msg.routes)){
      const routes = msg.routes.map(r => {
        const rawInputPoints = (r.points && Array.isArray(r.points) && r.points.length) ? r.points : ([]);
        let pointsSource = rawInputPoints;
        if((!pointsSource || !pointsSource.length) && Array.isArray(r.days)) pointsSource = r.days.flat().filter(Boolean);
        const points = (pointsSource || []).map(pt => typeof pt === 'string' ? (coordsByName[pt] || null) : pt).filter(Boolean);
        return { title: r.title, color: r.color, points, days: r.days };
      });
      drawRoutes(routes, { doFit: !!msg.doFit });
      return;
    }

    if(msg.action === 'activatePreview' && typeof msg.index === 'number'){
      const idx = msg.index;
      if(polylines[idx]){
        polylines.forEach((p,i)=>{ try{ p.setStyle({ weight: i===idx?6:3, opacity: i===idx?1:0.4 }); }catch(e){} });
        try{ map.fitBounds(polylines[idx].getBounds(), { padding:[30,30] }); }catch(e){}
      }
      return;
    }

    if(msg.action === 'fitRoute' && typeof msg.index === 'number'){
      const poly = polylines[msg.index]; if(poly) try{ map.fitBounds(poly.getBounds(), { padding:[30,30] }); }catch(e){}
      return;
    }

    if(msg.action === 'showDay' && typeof msg.routeIndex === 'number' && typeof msg.dayIndex === 'number'){
      try{ markers.clearLayers(); }catch(e){}
      const route = routesWithDays[msg.routeIndex]; if(!route) return;
      const dayPoints = (route.days && route.days[msg.dayIndex]) || [];
      const latlngs = dayPoints.map(pt => Array.isArray(pt) ? pt : (coordsByName[pt] || null)).filter(Boolean);
      if(!latlngs.length) return;
      latlngs.forEach(ll=> L.circleMarker(ll, { radius:8, color: route.color||'#333', fillColor:'#fff', weight:2 }).addTo(markers));
      try{ const group = L.featureGroup(latlngs.map(ll=>L.marker(ll))); map.fitBounds(group.getBounds(), { padding:[30,30] }); }catch(e){}
      return;
    }
  }

  // queue or process incoming messages
  window.addEventListener('message', (ev)=>{
    const data = (typeof ev.data === 'string') ? (() => { try{ return JSON.parse(ev.data); }catch(e){ return ev.data; } })() : ev.data;
    if(!map) { messageQueue.push(data); return; }
    processMessage(data);
  });

  // wait for DOM and Leaflet
  function readyAndLeaflet(){
    if(typeof L !== 'undefined' && document.readyState === 'complete') return true;
    return false;
  }

  function startWhenReady(){
    if(readyAndLeaflet()) return init();
    const interval = setInterval(()=>{ if(readyAndLeaflet()){ clearInterval(interval); init(); } }, 80);
    // Also try to initialize as soon as the DOM 'load' event fires
    try{ window.addEventListener('load', function onLoad(){ try{ if(readyAndLeaflet()){ init(); } }catch(e){} }, { once: true }); }catch(e){}
    try{ document.addEventListener && document.addEventListener('DOMContentLoaded', function onDom(){ try{ if(readyAndLeaflet()){ init(); } }catch(e){} }, { once: true }); }catch(e){}
    // fail-safe: try initialization after some time
    setTimeout(()=>{ if(!map){ try{ init(); }catch(e){} } }, 5000);
  }

  startWhenReady();
})();
