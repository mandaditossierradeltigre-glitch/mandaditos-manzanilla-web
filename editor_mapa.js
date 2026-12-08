let CENTRO = [20.005114, -103.155594];
let ALTITUD_BASE_MSNM = 2060;
let DESNIVEL_MAX_ZONA_C = 180;
let TARIFA_BANDERAZO = 25;
let COSTO_POR_KM = 5.0;
let COSTO_KM_BRECHA = 12.0;
let COSTO_METRO_DESNIVEL = 0.50;
let TARIFA_MINIMA_GLOBAL = 30;

const map = L.map('map').setView(CENTRO, 14);
const marcadorCentro = L.marker(CENTRO).addTo(map).bindPopup(`⛪ Centro: ${CENTRO[0]}, ${CENTRO[1]}`).openPopup();
const capaRutaSim = L.layerGroup().addTo(map);

map.on('contextmenu', (e) => {
  CENTRO = [Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6))];
  marcadorCentro.setLatLng(CENTRO).setPopupContent(`⛪ Centro: ${CENTRO[0]}, ${CENTRO[1]}`).openPopup();
  generarBases();
});

const osmLayer = L.tileLayer('https://' + 'tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: 'OpenStreetMap'
}).addTo(map);
const topoLayer = L.tileLayer('https://' + 'a.tile.opentopomap.org/{z}/{x}/{y}.png', {
  maxZoom: 17,
  attribution: 'OpenTopoMap (Curvas de Nivel)'
});

const googleSatLayer = L.tileLayer('https://' + 'mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
  maxNativeZoom: 19,
  maxZoom: 20,
  attribution: 'Google Satélite'
});
const satLayer = L.tileLayer('https://' + 'server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
  maxNativeZoom: 16,
  maxZoom: 20,
  attribution: 'Satélite Esri'
});

L.control.layers({
  '🏔️ Curvas de Nivel (Topo)': topoLayer,
  '🗺️ Calles (OSM)': osmLayer,
  '🛰️ Google Satélite (Brechas)': googleSatLayer,
  '🛰️ Satélite Esri': satLayer
}).addTo(map);

let zonas = { A: null, B: null, C: null };
let brechasLista = [];
let dibujandoBrecha = false;
let brechaActualPts = [];
let brechaActualLinea = null;

function alternarModoBrecha() {
  const btn = document.getElementById('btnBrecha');
  if (!dibujandoBrecha) {
    dibujandoBrecha = true;
    brechaActualPts = [];
    if (brechaActualLinea) { map.removeLayer(brechaActualLinea); brechaActualLinea = null; }
    btn.textContent = '✅ Terminar Brecha Actual';
    btn.style.background = '#15803d';
    document.getElementById('salida').value = '🛤️ MODO BRECHA ACTIVO:\nHaz clic siguiendo la brecha sobre la imagen satelital (desde la carretera hasta el final).\nCuando termines, presiona "✅ Terminar Brecha Actual".';
  } else {
    dibujandoBrecha = false;
    btn.textContent = '🛤️ Dibujar Nueva Brecha';
    btn.style.background = '#d97706';
    if (brechaActualLinea) { map.removeLayer(brechaActualLinea); brechaActualLinea = null; }
    if (brechaActualPts.length >= 2) {
      const nom = prompt('Nombre de esta brecha (ej. Camino Cabañas Alta):', `Brecha ${brechasLista.length + 1}`) || `Brecha ${brechasLista.length + 1}`;
      agregarBrechaAlMapa(nom, brechaActualPts);
      document.getElementById('salida').value = `✅ Brecha "${nom}" agregada. Presiona "💾 Guardar Polígonos y Brechas en Sheets" para conservarla.`;
    }
    brechaActualPts = [];
  }
  alternarModoClic();
}

function agregarBrechaAlMapa(nombre, ptsIniciales) {
  const pts = ptsIniciales.map(p => [Number(Number(p[0]).toFixed(6)), Number(Number(p[1]).toFixed(6))]);
  const poly = L.polyline(pts, { color: '#f97316', weight: 4, dashArray: '8, 6' }).addTo(map);
  poly.bindTooltip(`🛤️ ${nombre}`);
  const markers = [];

  function refrescarMarcadoresBrecha() {
    markers.forEach(m => map.removeLayer(m));
    markers.length = 0;
    pts.forEach((pt, idx) => {
      const mk = L.marker(pt, {
        draggable: true,
        icon: L.divIcon({
          className: '',
          html: '<div style="width:10px;height:10px;border-radius:50%;background:#f97316;border:2px solid #fff;box-shadow:0 0 3px #000;"></div>',
          iconSize: new L.Point(10, 10),
          iconAnchor: new L.Point(5, 5)
        })
      }).addTo(map);

      mk.on('drag', (e) => {
        const ll = e.target.getLatLng();
        pts[idx] = [Number(ll.lat.toFixed(6)), Number(ll.lng.toFixed(6))];
        poly.setLatLngs(pts);
      });

      const borrarPuntoBrecha = (e) => {
        if (e) L.DomEvent.stopPropagation(e);
        if (pts.length > 2) {
          pts.splice(idx, 1);
          poly.setLatLngs(pts);
          refrescarMarcadoresBrecha();
        }
      };

      mk.on('dblclick', borrarPuntoBrecha);
      mk.on('contextmenu', borrarPuntoBrecha);
      markers.push(mk);
    });
  }

  refrescarMarcadoresBrecha();

  poly.on('click', (e) => {
    if (dibujandoBrecha) return;
    const cb = document.getElementById('modoCotizarClic');
    if (e.originalEvent.shiftKey || (cb && cb.checked)) return;
    L.DomEvent.stopPropagation(e);
    const nuevo = [Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6))];
    let mejorIdx = 1, minDist = Infinity;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const d = Math.hypot(nuevo[0] - (a[0] + b[0]) / 2, nuevo[1] - (a[1] + b[1]) / 2);
      if (d < minDist) { minDist = d; mejorIdx = i + 1; }
    }
    pts.splice(mejorIdx, 0, nuevo);
    poly.setLatLngs(pts);
    refrescarMarcadoresBrecha();
  });

  brechasLista.push({ nombre, pts, poly, markers });
}

function borrarUltimaBrecha() {
  const ultima = brechasLista.pop();
  if (!ultima) {
    alert('No hay brechas dibujadas para borrar.');
    return;
  }
  map.removeLayer(ultima.poly);
  ultima.markers.forEach(m => map.removeLayer(m));
  document.getElementById('salida').value = `🗑️ Brecha "${ultima.nombre}" eliminada. Presiona "💾 Guardar Polígonos y Brechas en Sheets" para confirmar.`;
}

function crearPoligonoDesdePuntos(clave, pts, color) {
  if (zonas[clave]) {
    map.removeLayer(zonas[clave].poly);
    zonas[clave].markers.forEach(m => map.removeLayer(m));
  }
  const copiaPts = pts.map(p => [Number(p[0]), Number(p[1])]);
  const poly = L.polygon(copiaPts, { color, fillColor: color, fillOpacity: 0.16, weight: 2.5 }).addTo(map);
  const markers = [];

  function refrescarMarcadores() {
    markers.forEach(m => map.removeLayer(m));
    markers.length = 0;
    copiaPts.forEach((pt, idx) => {
      const mk = L.marker(pt, {
        draggable: true,
        icon: L.divIcon({
          className: '',
          html: `<div style="width:11px;height:11px;border-radius:50%;background:#fff;border:2.5px solid ${color};box-shadow:0 0 4px #000;"></div>`,
          iconSize: new L.Point(11, 11),
          iconAnchor: new L.Point(5, 5)
        })
      }).addTo(map);

      mk.on('drag', (e) => {
        const ll = e.target.getLatLng();
        copiaPts[idx] = [Number(ll.lat.toFixed(6)), Number(ll.lng.toFixed(6))];
        poly.setLatLngs(copiaPts);
        actualizarTexto();
      });

      const borrarVertice = (e) => {
        if (e) L.DomEvent.stopPropagation(e);
        if (copiaPts.length > 3) {
          copiaPts.splice(idx, 1);
          poly.setLatLngs(copiaPts);
          refrescarMarcadores();
          actualizarTexto();
        }
      };

      mk.on('dblclick', borrarVertice);
      mk.on('contextmenu', borrarVertice);
      markers.push(mk);
    });
  }

  poly.on('click', (e) => {
    if (dibujandoBrecha) return;
    const cb = document.getElementById('modoCotizarClic');
    if (e.originalEvent.shiftKey || (cb && cb.checked)) return;
    L.DomEvent.stopPropagation(e);
    const nuevo = [Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6))];
    let mejorIdx = 0, minDist = Infinity;
    for (let i = 0; i < copiaPts.length; i++) {
      const a = copiaPts[i];
      const b = copiaPts[(i + 1) % copiaPts.length];
      const d = Math.hypot(nuevo[0] - (a[0] + b[0]) / 2, nuevo[1] - (a[1] + b[1]) / 2);
      if (d < minDist) { minDist = d; mejorIdx = i + 1; }
    }
    copiaPts.splice(mejorIdx, 0, nuevo);
    poly.setLatLngs(copiaPts);
    refrescarMarcadores();
    actualizarTexto();
  });

  refrescarMarcadores();
  zonas[clave] = { poly, markers, pts: copiaPts };
  alternarModoClic();
}

function crearPoligonoEditable(clave, radioKm, color) {
  const pts = [];
  const n = 20;
  for (let i = 0; i < n; i++) {
    const ang = (2 * Math.PI * i) / n;
    const dLat = (radioKm / 111.32) * Math.cos(ang);
    const dLon = (radioKm / (111.32 * Math.cos(CENTRO[0] * Math.PI / 180))) * Math.sin(ang);
    pts.push([Number((CENTRO[0] + dLat).toFixed(6)), Number((CENTRO[1] + dLon).toFixed(6))]);
  }
  crearPoligonoDesdePuntos(clave, pts, color);
}

function generarBases() {
  crearPoligonoEditable('C', parseFloat(document.getElementById('kmC').value), '#ef4444');
  crearPoligonoEditable('B', parseFloat(document.getElementById('kmB').value), '#f59e0b');
  crearPoligonoEditable('A', parseFloat(document.getElementById('kmA').value), '#22c55e');
  actualizarTexto();
}

function puntoEnPoly(lat, lon, poly) {
  if (!poly || poly.length < 3) return false;
  let dentro = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const yi = poly[i][0], xi = poly[i][1];
    const yj = poly[j][0], xj = poly[j][1];
    const inter = ((yi > lat) !== (yj > lat)) && (lon < (xj - xi) * (lat - yi) / ((yj - yi) || 1e-12) + xi);
    if (inter) dentro = !dentro;
  }
  return dentro;
}

function distHaversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371.0;
  const p1 = lat1 * Math.PI / 180, p2 = lat2 * Math.PI / 180;
  const dp = (lat2 - lat1) * Math.PI / 180, dl = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function distPuntoASegmentoKm(lat, lon, lat1, lon1, lat2, lon2) {
  const dx = lon2 - lon1, dy = lat2 - lat1;
  let t = (dx === 0 && dy === 0) ? 0 : ((lon - lon1) * dx + (lat - lat1) * dy) / (dx * dx + dy * dy);
  t = Math.max(0, Math.min(1, t));
  const proyLat = lat1 + t * dy;
  const proyLon = lon1 + t * dx;
  return { dist: distHaversineKm(lat, lon, proyLat, proyLon), proy: [Number(proyLat.toFixed(6)), Number(proyLon.toFixed(6))] };
}

function conectarConBrechasJS(latDest, lonDest, kmCalle, coordsCalle) {
  if (!coordsCalle.length) return { kmCalle, kmBrecha: 0, coordsCalle, coordsBrecha: [] };

  let mejor = null;
  let mejorDist = 0.40; // 400 m de captura en cualquier punto a lo largo de la brecha

  for (const br of brechasLista) {
    const pts = br.pts;
    if (pts.length < 2) continue;

    let minSegDist = Infinity, segIdx = 0, puntoEnganche = pts[pts.length - 1];
    for (let i = 0; i < pts.length - 1; i++) {
      const res = distPuntoASegmentoKm(latDest, lonDest, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      if (res.dist < minSegDist) {
        minSegDist = res.dist;
        segIdx = i;
        puntoEnganche = res.proy;
      }
    }

    if (minSegDist <= mejorDist) {
      const subPts = pts.slice(0, segIdx + 1);
      subPts.push(puntoEnganche);

      if (subPts.length >= 2) {
        let kmB = 0;
        for (let i = 0; i < subPts.length - 1; i++) {
          kmB += distHaversineKm(subPts[i][0], subPts[i][1], subPts[i + 1][0], subPts[i + 1][1]);
        }
        mejorDist = minSegDist;
        mejor = { kmBrecha: Number(kmB.toFixed(2)), coordsBrecha: subPts };
      }
    }
  }

  // 1. PRIORIDAD ABSOLUTA (Zona A, B, C o Fuera): si el destino está cerca de una brecha naranja,
  // corta la ruta azul en el inicio de la brecha (nodo 0) y cobra toda la brecha a tarifa de terracería.
  if (mejor) {
    const inicioBrecha = mejor.coordsBrecha[0];
    let idxCorte = 0, minCorte = Infinity;
    coordsCalle.forEach((p, i) => {
      const d = distHaversineKm(p[0], p[1], inicioBrecha[0], inicioBrecha[1]);
      if (d < minCorte) { minCorte = d; idxCorte = i; }
    });
    const calleRecortada = coordsCalle.slice(0, idxCorte + 1);
    let kmC = 0;
    for (let i = 0; i < calleRecortada.length - 1; i++) {
      kmC += distHaversineKm(calleRecortada[i][0], calleRecortada[i][1], calleRecortada[i + 1][0], calleRecortada[i + 1][1]);
    }
    return {
      kmCalle: Number(kmC.toFixed(2)),
      kmBrecha: mejor.kmBrecha,
      coordsCalle: calleRecortada,
      coordsBrecha: mejor.coordsBrecha
    };
  }

  // 2. Respaldo automático: si NO hay brecha manual, cualquier tramo fuera de Zona B pasa a tarifa de brecha
  let idxSalidaB = -1;
  for (let i = 0; i < coordsCalle.length; i++) {
    const pt = coordsCalle[i];
    const enA = zonas.A && puntoEnPoly(pt[0], pt[1], zonas.A.pts);
    const enB = zonas.B && puntoEnPoly(pt[0], pt[1], zonas.B.pts);
    if (!enA && !enB) {
      idxSalidaB = Math.max(0, i - 1);
      break;
    }
  }

  if (idxSalidaB >= 0 && idxSalidaB < coordsCalle.length - 1) {
    const calleTramo = coordsCalle.slice(0, idxSalidaB + 1);
    const brechaAutoTramo = coordsCalle.slice(idxSalidaB);
    let kmC = 0, kmB = 0;
    for (let i = 0; i < calleTramo.length - 1; i++) {
      kmC += distHaversineKm(calleTramo[i][0], calleTramo[i][1], calleTramo[i + 1][0], calleTramo[i + 1][1]);
    }
    for (let i = 0; i < brechaAutoTramo.length - 1; i++) {
      kmB += distHaversineKm(brechaAutoTramo[i][0], brechaAutoTramo[i][1], brechaAutoTramo[i + 1][0], brechaAutoTramo[i + 1][1]);
    }
    return {
      kmCalle: Number(kmC.toFixed(2)),
      kmBrecha: Number(kmB.toFixed(2)),
      coordsCalle: calleTramo,
      coordsBrecha: brechaAutoTramo
    };
  }

  return { kmCalle, kmBrecha: 0, coordsCalle, coordsBrecha: [] };
}

async function cotizarPuntoReal(latDest, lonDest) {
  const kmMaxCarr = +document.getElementById('kmMaxCarr').value || 10.0;
  let kmCalle = 0;
  let coordsCalle = [[CENTRO[0], CENTRO[1]], [latDest, lonDest]];

  try {
    const hostOsrm = 'router' + '.' + 'project-osrm' + '.' + 'org';
    const urlOsrm = `https://${hostOsrm}/route/v1/driving/${CENTRO[1]},${CENTRO[0]};${lonDest},${latDest}?overview=simplified&geometries=geojson`;
    const resp = await fetch(urlOsrm, { signal: AbortSignal.timeout(4000) });
    const rOsrm = await resp.json();
    const ruta = rOsrm.routes && rOsrm.routes[0];
    if (ruta) {
      kmCalle = Number((ruta.distance / 1000).toFixed(2));
      coordsCalle = ruta.geometry.coordinates.map(c => [c[1], c[0]]);
    }
  } catch (e) {}

  if (!kmCalle) {
    kmCalle = Number((distHaversineKm(CENTRO[0], CENTRO[1], latDest, lonDest) * 1.35).toFixed(2));
  }

  const rutaHibrida = conectarConBrechasJS(latDest, lonDest, kmCalle, coordsCalle);
  kmCalle = rutaHibrida.kmCalle;
  const kmBrecha = rutaHibrida.kmBrecha;
  coordsCalle = rutaHibrida.coordsCalle;
  const coordsBrecha = rutaHibrida.coordsBrecha;
  const distTotal = Number((kmCalle + kmBrecha).toFixed(2));
  const todasCoords = coordsCalle.concat(coordsBrecha);

  const paso = Math.max(1, Math.floor(todasCoords.length / 25));
  const muestra = todasCoords.filter((_, i) => i % paso === 0);

  let desMax = 0;
  let fuenteAlt = 'Sin dato';
  try {
    const hostRender = 'mandaditos-sierra-bot' + '.' + 'onrender' + '.' + 'com';
    const locs = muestra.slice(0, 25).map(p => `${p[0].toFixed(5)},${p[1].toFixed(5)}`).join('|');
    const rElev = await fetch(`https://${hostRender}/api/elevacion?locs=${encodeURIComponent(locs)}`, { signal: AbortSignal.timeout(10000) }).then(r => r.json());
    if (rElev.ok) {
      desMax = Number(rElev.desnivel_max || 0);
      fuenteAlt = 'Render/SRTM';
    }
  } catch (e) {}


  const alertas = [];
  if (distTotal > kmMaxCarr) alertas.push(`Excede tope (${distTotal} > ${kmMaxCarr} km)`);
  if (desMax > DESNIVEL_MAX_ZONA_C) alertas.push(`Desnivel excedido (±${Math.round(desMax)} > ${DESNIVEL_MAX_ZONA_C} m)`);

  const orden = { A: 1, B: 2, C: 3 };
  let zonaFinal = 'A';
  let fueraPoligono = false;
  for (const pt of muestra) {
    let zp = 'FUERA';
    if (zonas.A && puntoEnPoly(pt[0], pt[1], zonas.A.pts)) zp = 'A';
    else if (zonas.B && puntoEnPoly(pt[0], pt[1], zonas.B.pts)) zp = 'B';
    else if (zonas.C && puntoEnPoly(pt[0], pt[1], zonas.C.pts)) zp = 'C';
    if (zp === 'FUERA') {
      fueraPoligono = true;
    } else if (orden[zp] > orden[zonaFinal]) {
      zonaFinal = zp;
    }
  }
  if (fueraPoligono) alertas.push('Fuera de Zona C');

  const costoCalle = kmCalle * COSTO_POR_KM;
  const costoBrecha = kmBrecha * COSTO_KM_BRECHA;
  const costoAlt = desMax * COSTO_METRO_DESNIVEL;
  const costo = Math.max(TARIFA_MINIMA_GLOBAL, Math.round(TARIFA_BANDERAZO + costoCalle + costoBrecha + costoAlt));
  const desglose = `$${TARIFA_BANDERAZO} base + $${costoCalle.toFixed(1)} calle (${kmCalle} km)` +
    (kmBrecha > 0 ? ` + $${costoBrecha.toFixed(1)} brecha (${kmBrecha} km)` : '') +
    ` + $${costoAlt.toFixed(1)} alt`;

  return {
    ok: alertas.length === 0,
    motivo: alertas.join(' | '),
    zona: fueraPoligono ? 'EXPANSIÓN (Fuera C)' : zonaFinal,
    costo,
    desglose,
    distTotal,
    kmCalle,
    kmBrecha,
    desMax: Math.round(desMax),
    fuenteAlt,
    coordsCalle,
    coordsBrecha
  };
}

async function cotizarEnCoordenada(lat, lon) {
  capaRutaSim.clearLayers();
  lat = Number(lat.toFixed(6));
  lon = Number(lon.toFixed(6));
  const pop = L.popup().setLatLng([lat, lon]).setContent('⏳ Calculando ruta, brechas y elevación...').openOn(map);
  const res = await cotizarPuntoReal(lat, lon);

  if (res.coordsCalle && res.coordsCalle.length) {
    L.polyline(res.coordsCalle, { color: '#38bdf8', weight: 4 }).addTo(capaRutaSim);
  }
  if (res.coordsBrecha && res.coordsBrecha.length) {
    L.polyline(res.coordsBrecha, { color: '#f97316', weight: 5, dashArray: '6, 6' }).addTo(capaRutaSim);
  }

  if (!res.ok) {
    pop.setContent(
      `🟠 <b>Proyección Fuera de Cobertura — $${res.costo} MXN</b><br>` +
      `<span style="color:#b91c1c;">⚠️ ${res.motivo}</span><br>` +
      `Ruta: <b>${res.distTotal} km</b> | Desnivel: <b>±${res.desMax} m</b> (${res.fuenteAlt})<br>` +
      `<small>${res.desglose}</small>`
    );
  } else {
    pop.setContent(
      `✅ <b>Zona ${res.zona} — $${res.costo} MXN</b><br>` +
      `Ruta: <b>${res.distTotal} km</b> | Desnivel: <b>±${res.desMax} m</b> (${res.fuenteAlt})<br>` +
      `<small>${res.desglose}</small>`
    );
  }
}

map.on('click', (e) => {
  if (dibujandoBrecha) {
    const pt = [Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6))];
    brechaActualPts.push(pt);
    if (brechaActualLinea) map.removeLayer(brechaActualLinea);
    brechaActualLinea = L.polyline(brechaActualPts, { color: '#fb923c', weight: 4 }).addTo(map);
    return;
  }
  const cb = document.getElementById('modoCotizarClic');
  if (e.originalEvent.shiftKey || (cb && cb.checked)) {
    cotizarEnCoordenada(e.latlng.lat, e.latlng.lng);
  }
});

function alternarModoClic() {
  const activo = document.getElementById('modoCotizarClic').checked || dibujandoBrecha;
  ['A', 'B', 'C'].forEach(k => {
    if (zonas[k] && zonas[k].poly && zonas[k].poly._path) {
      zonas[k].poly._path.style.pointerEvents = activo ? 'none' : 'auto';
    }
  });
}
