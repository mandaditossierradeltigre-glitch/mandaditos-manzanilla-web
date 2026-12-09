let CENTRO = [20.005114, -103.155594];
let ALTITUD_BASE_MSNM = 2060;
let DESNIVEL_MAX_ZONA_C = 180;
let TARIFA_BANDERAZO = 24;
let COSTO_POR_KM = 4.0;
let COSTO_KM_BRECHA = 14.0;
let COSTO_KM_SIN_CAMINO = 75.0;
let COSTO_METRO_DESNIVEL = 0.50;
let TARIFA_MINIMA_GLOBAL = 30;
let TARIFA_MAX_COBERTURA = 100.0;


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

let elementoSeleccionado = null;

function seleccionarElementoEditable(obj) {
  if (elementoSeleccionado && elementoSeleccionado !== obj) {
    elementoSeleccionado.markers.forEach(m => map.removeLayer(m));
    elementoSeleccionado.markers.length = 0;
  }
  elementoSeleccionado = obj;
  if (obj && typeof obj.mostrarMarcadores === 'function') {
    obj.mostrarMarcadores();
  }
}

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
        copiaPts[idx] = [Number(ll.lat.toFixed(6)), Number(ll.lng.toFixed(6))];
        poly.setLatLngs(copiaPts);
        actualizarTexto();
      });

      mk.on('dragend', (e) => {
        const ll = e.target.getLatLng();
        cotizarEnCoordenada(ll.lat, ll.lng);
      });

      mk.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        const ll = e.target.getLatLng();
        cotizarEnCoordenada(ll.lat, ll.lng);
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

  const brechaObj = { nombre, pts, poly, markers, mostrarMarcadores: refrescarMarcadoresBrecha };

  poly.on('click', (e) => {
    if (dibujandoBrecha) return;
    const cb = document.getElementById('modoCotizarClic');
    if (e.originalEvent.shiftKey || (cb && cb.checked)) return;
    L.DomEvent.stopPropagation(e);
    if (elementoSeleccionado !== brechaObj) {
      seleccionarElementoEditable(brechaObj);
      return;
    }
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

  brechasLista.push(brechaObj);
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
        poly.setLatLngs([copiaPts]);
        actualizarTexto();
      });

      mk.on('dragend', (e) => {
        const ll = e.target.getLatLng();
        cotizarEnCoordenada(ll.lat, ll.lng);
      });

      mk.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        const ll = e.target.getLatLng();
        cotizarEnCoordenada(ll.lat, ll.lng);
      });

      const borrarVertice = (e) => {
        if (e) L.DomEvent.stopPropagation(e);
        if (copiaPts.length > 3) {
          copiaPts.splice(idx, 1);
          poly.setLatLngs([copiaPts]);
          refrescarMarcadores();
          actualizarTexto();
        }
      };

      mk.on('dblclick', borrarVertice);
      mk.on('contextmenu', borrarVertice);
      markers.push(mk);
    });
  }

  const zonaObj = { poly, markers, pts: copiaPts, mostrarMarcadores: refrescarMarcadores };

  poly.on('click', (e) => {
    if (dibujandoBrecha) return;
    const cb = document.getElementById('modoCotizarClic');
    if (e.originalEvent.shiftKey || (cb && cb.checked)) return;
    L.DomEvent.stopPropagation(e);
    if (elementoSeleccionado !== zonaObj) {
      seleccionarElementoEditable(zonaObj);
      return;
    }
    const nuevo = [Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6))];
    let mejorIdx = 0, minDist = Infinity;
    for (let i = 0; i < copiaPts.length; i++) {
      const a = copiaPts[i];
      const b = copiaPts[(i + 1) % copiaPts.length];
      const d = Math.hypot(nuevo[0] - (a[0] + b[0]) / 2, nuevo[1] - (a[1] + b[1]) / 2);
      if (d < minDist) { minDist = d; mejorIdx = i + 1; }
    }
    copiaPts.splice(mejorIdx, 0, nuevo);
    poly.setLatLngs([copiaPts]);
    refrescarMarcadores();
    actualizarTexto();
  });

  zonas[clave] = zonaObj;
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

let zonaBVisible = false;

function generarBases() {
  crearPoligonoEditable('C', parseFloat(document.getElementById('kmC').value), '#ef4444');
  crearPoligonoEditable('A', parseFloat(document.getElementById('kmA').value), '#22c55e');
  if (zonaBVisible) {
    crearPoligonoEditable('B', 4.8, '#f59e0b');
  } else if (zonas.B) {
    map.removeLayer(zonas.B.poly);
    zonas.B.markers.forEach(m => map.removeLayer(m));
    zonas.B = null;
  }
  actualizarTexto();
}

function alternarZonaB() {
  zonaBVisible = !zonaBVisible;
  const btn = document.getElementById('btnToggleB');
  if (zonaBVisible) {
    crearPoligonoEditable('B', 4.8, '#f59e0b');
    if (btn) btn.textContent = '🟡 Ocultar Zona B Circular';
  } else {
    if (zonas.B) {
      map.removeLayer(zonas.B.poly);
      zonas.B.markers.forEach(m => map.removeLayer(m));
      zonas.B = null;
    }
    if (btn) btn.textContent = '🟡 Mostrar Zona B Circular (Opcional)';
  }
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

function subdividirPolilineaJS(puntos, pasoKm = 0.035) {
  if (puntos.length < 2) return puntos;
  const res = [puntos[0]];
  for (let i = 0; i < puntos.length - 1; i++) {
    const p1 = puntos[i], p2 = puntos[i + 1];
    const d = distHaversineKm(p1[0], p1[1], p2[0], p2[1]);
    const n = Math.max(1, Math.ceil(d / pasoKm));
    for (let s = 1; s <= n; s++) {
      const t = s / n;
      res.push([p1[0] + t * (p2[0] - p1[0]), p1[1] + t * (p2[1] - p1[1])]);
    }
  }
  return res;
}

function conectarConBrechasJS(latDest, lonDest, kmCalle, coordsCalle) {
  if (!coordsCalle.length) return { kmCalle, kmBrecha: 0, kmSinCamino: 0, rutaCompleta: [], segmentosVisuales: [] };

  const rutaCamino = [...coordsCalle];
  const finOsrm = rutaCamino[rutaCamino.length - 1];
  const distCola = distHaversineKm(finOsrm[0], finOsrm[1], latDest, lonDest);
  let tramoSinCamino = [];

  if (distCola > 0.03) {
    let mejorPuente = null;
    let mejorDist = 0.40;
    for (const br of brechasLista) {
      const pts = br.pts;
      if (pts.length < 2) continue;
      let minSegDist = Infinity, segIdx = 0, puntoEnganche = pts[pts.length - 1];
      for (let i = 0; i < pts.length - 1; i++) {
        const res = distPuntoASegmentoKm(latDest, lonDest, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
        if (res.dist < minSegDist) { minSegDist = res.dist; segIdx = i; puntoEnganche = res.proy; }
      }
      if (minSegDist <= mejorDist) {
        let idxEnt = 0, minEnt = Infinity;
        pts.forEach((p, i) => {
          const d = distHaversineKm(p[0], p[1], finOsrm[0], finOsrm[1]);
          if (d < minEnt) { minEnt = d; idxEnt = i; }
        });
        const paso = segIdx >= idxEnt ? 1 : -1;
        const tramo = [];
        for (let i = idxEnt; paso > 0 ? i <= segIdx : i >= segIdx; i += paso) tramo.push(pts[i]);
        tramo.push(puntoEnganche);
        mejorDist = minSegDist;
        mejorPuente = tramo;
      }
    }

    if (mejorPuente && mejorPuente.length >= 2) {
      rutaCamino.push(...mejorPuente);
    }

    const ultimoCamino = rutaCamino[rutaCamino.length - 1];
    const distFinalSinCamino = distHaversineKm(ultimoCamino[0], ultimoCamino[1], latDest, lonDest);
    if (distFinalSinCamino > 0.025) {
      tramoSinCamino = [ultimoCamino, [latDest, lonDest]];
    }
  }

  let kmSinCamino = 0;
  if (tramoSinCamino.length === 2) {
    kmSinCamino = Number(distHaversineKm(tramoSinCamino[0][0], tramoSinCamino[0][1], tramoSinCamino[1][0], tramoSinCamino[1][1]).toFixed(2));
  }

  const rutaCompleta = tramoSinCamino.length ? rutaCamino.concat([tramoSinCamino[1]]) : rutaCamino;
  const puntosFinos = subdividirPolilineaJS(rutaCamino, 0.035);
  let kmPav = 0, kmTer = 0;
  const segmentosVisuales = [];
  let segActual = null;

  for (let i = 0; i < puntosFinos.length - 1; i++) {
    const p1 = puntosFinos[i], p2 = puntosFinos[i + 1];
    const segKm = distHaversineKm(p1[0], p1[1], p2[0], p2[1]);
    const midLat = (p1[0] + p2[0]) / 2;
    const midLon = (p1[1] + p2[1]) / 2;
    const enPav = zonas.A && puntoEnPoly(midLat, midLon, zonas.A.pts);
    const tipo = enPav ? 'pav' : 'ter';

    if (enPav) kmPav += segKm;
    else kmTer += segKm;

    if (!segActual || segActual.tipo !== tipo) {
      segActual = { tipo, pts: [p1, p2] };
      segmentosVisuales.push(segActual);
    } else {
      segActual.pts.push(p2);
    }
  }

  if (tramoSinCamino.length === 2) {
    segmentosVisuales.push({ tipo: 'sin_camino', pts: tramoSinCamino });
  }

  return {
    kmCalle: Number(kmPav.toFixed(2)),
    kmBrecha: Number(kmTer.toFixed(2)),
    kmSinCamino,
    rutaCompleta,
    segmentosVisuales
  };
}

async function cotizarPuntoReal(latDest, lonDest) {
  const kmMaxCarr = +document.getElementById('kmMaxCarr').value || 10.3;
  let rutaHibrida = null;

  try {
    const hostOsrm = 'router' + '.' + 'project-osrm' + '.' + 'org';
    const urlOsrm = `https://${hostOsrm}/route/v1/driving/${CENTRO[1]},${CENTRO[0]};${lonDest},${latDest}?alternatives=true&overview=full&geometries=geojson`;
    const resp = await fetch(urlOsrm, { signal: AbortSignal.timeout(5000) });
    const rOsrm = await resp.json();
    const rutas = rOsrm.routes || [];

    let menorCostoTrazo = Infinity;
    for (const rt of rutas) {
      const kmBase = Number((rt.distance / 1000).toFixed(2));
      const coords = rt.geometry.coordinates.map(c => [c[1], c[0]]);
      const evalRuta = conectarConBrechasJS(latDest, lonDest, kmBase, coords);
      const costoTrazo = (evalRuta.kmCalle * COSTO_POR_KM) + (evalRuta.kmBrecha * COSTO_KM_BRECHA) + (evalRuta.kmSinCamino * COSTO_KM_SIN_CAMINO);
      if (costoTrazo < menorCostoTrazo) {
        menorCostoTrazo = costoTrazo;
        rutaHibrida = evalRuta;
      }
    }
  } catch (e) {}

  if (!rutaHibrida) {
    const kmEst = Number((distHaversineKm(CENTRO[0], CENTRO[1], latDest, lonDest) * 1.35).toFixed(2));
    rutaHibrida = conectarConBrechasJS(latDest, lonDest, kmEst, [[CENTRO[0], CENTRO[1]], [latDest, lonDest]]);
  }

  const kmPavimento = rutaHibrida.kmCalle;
  const kmTerraceria = rutaHibrida.kmBrecha;
  const kmSinCamino = rutaHibrida.kmSinCamino || 0;
  const distTotal = Number((kmPavimento + kmTerraceria + kmSinCamino).toFixed(2));
  const todasCoords = rutaHibrida.rutaCompleta || [[CENTRO[0], CENTRO[1]], [latDest, lonDest]];

  const paso = Math.max(1, Math.floor(todasCoords.length / 45));
  const muestra = todasCoords.filter((_, i) => i % paso === 0);
  if (todasCoords.length) muestra.push(todasCoords[todasCoords.length - 1]);

  let desMax = 0;
  let fuenteAlt = 'Sin dato';
  try {
    const hostRender = 'mandaditos-sierra-bot' + '.' + 'onrender' + '.' + 'com';
    const locs = muestra.slice(0, 45).map(p => `${p[0].toFixed(5)},${p[1].toFixed(5)}`).join('|');
    const rElev = await fetch(`https://${hostRender}/api/elevacion?locs=${encodeURIComponent(locs)}`, { signal: AbortSignal.timeout(10000) }).then(r => r.json());
    if (rElev.ok) {
      desMax = Number(rElev.desnivel_max || 0);
      fuenteAlt = 'Render/SRTM';
    }
  } catch (e) {}

  const alertas = [];
  if (distTotal > kmMaxCarr) alertas.push(`Excede tope (${distTotal} > ${kmMaxCarr} km)`);
  if (desMax > DESNIVEL_MAX_ZONA_C) alertas.push(`Desnivel excedido (±${Math.round(desMax)} > ${DESNIVEL_MAX_ZONA_C} m)`);

  let fueraCobertura = false;
  for (const pt of muestra) {
    const enA = zonas.A && puntoEnPoly(pt[0], pt[1], zonas.A.pts);
    const enC = zonas.C && puntoEnPoly(pt[0], pt[1], zonas.C.pts);
    if (!enA && !enC) {
      fueraCobertura = true;
      break;
    }
  }
  if (fueraCobertura) alertas.push('Fuera de Polígono Rojo');

  const costoPav = kmPavimento * COSTO_POR_KM;
  const costoTer = kmTerraceria * COSTO_KM_BRECHA;
  const costoSin = kmSinCamino * COSTO_KM_SIN_CAMINO;
  const costoAlt = desMax * COSTO_METRO_DESNIVEL;
  const costo = Math.max(TARIFA_MINIMA_GLOBAL, Math.round(TARIFA_BANDERAZO + costoPav + costoTer + costoSin + costoAlt));

  if (costo > TARIFA_MAX_COBERTURA) {
    alertas.push(`Excede tarifa máx ($${costo} > $${TARIFA_MAX_COBERTURA})`);
  }

  const esUrbano = kmTerraceria === 0 && kmSinCamino === 0 && !fueraCobertura;
  const etiquetaTipo = fueraCobertura ? 'EXPANSIÓN' : (esUrbano ? 'URBANO' : 'RURAL / TERRACERÍA');
  const desglose = `$${TARIFA_BANDERAZO} base + $${costoPav.toFixed(1)} pav (${kmPavimento} km)` +
    (kmTerraceria > 0 ? ` + $${costoTer.toFixed(1)} terr (${kmTerraceria} km)` : '') +
    (kmSinCamino > 0 ? ` + $${costoSin.toFixed(1)} s/camino (${kmSinCamino} km)` : '') +
    ` + $${costoAlt.toFixed(1)} alt`;

  return {
    ok: alertas.length === 0,
    motivo: alertas.join(' | '),
    zona: etiquetaTipo,
    costo,
    desglose,
    distTotal,
    kmCalle: kmPavimento,
    kmBrecha: kmTerraceria,
    kmSinCamino,
    desMax: Math.round(desMax),
    fuenteAlt,
    segmentosVisuales: rutaHibrida.segmentosVisuales || []
  };
}

async function cotizarEnCoordenada(lat, lon) {
  capaRutaSim.clearLayers();
  lat = Number(lat.toFixed(6));
  lon = Number(lon.toFixed(6));
  const pop = L.popup().setLatLng([lat, lon]).setContent('⏳ Calculando pavimento, brechas, campo traviesa y elevación...').openOn(map);
  const res = await cotizarPuntoReal(lat, lon);

  for (const seg of res.segmentosVisuales) {
    const colorSeg = seg.tipo === 'pav' ? '#38bdf8' : (seg.tipo === 'ter' ? '#f97316' : '#c084fc');
    const dashSeg = seg.tipo === 'pav' ? null : (seg.tipo === 'ter' ? '6, 6' : '3, 6');
    L.polyline(seg.pts, { color: colorSeg, weight: seg.tipo === 'pav' ? 4 : 5, dashArray: dashSeg }).addTo(capaRutaSim);
  }

  if (!res.ok) {
    pop.setContent(
      `🟠 <b>${res.zona} — $${res.costo} MXN</b><br>` +
      `<span style="color:#b91c1c;">⚠️ ${res.motivo}</span><br>` +
      `Ruta: <b>${res.distTotal} km</b> | Desnivel: <b>±${res.desMax} m</b> (${res.fuenteAlt})<br>` +
      `<small>${res.desglose}</small>`
    );
  } else {
    pop.setContent(
      `✅ <b>${res.zona} — $${res.costo} MXN</b><br>` +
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
  if (activo) seleccionarElementoEditable(null);
  ['A', 'B', 'C'].forEach(k => {
    if (zonas[k] && zonas[k].poly && zonas[k].poly._path) {
      zonas[k].poly._path.style.pointerEvents = activo ? 'none' : 'auto';
    }
  });
}
const capaRedBrechasOSM = L.layerGroup().addTo(map);
let redBrechasVisible = false;

async function alternarRedBrechasZonaC() {
  const btn = document.getElementById('btnVerRedBrechas');
  const salida = document.getElementById('salida');

  if (redBrechasVisible) {
    capaRedBrechasOSM.clearLayers();
    redBrechasVisible = false;
    if (btn) btn.textContent = '🕸️ Ver Todas las Brechas en Zona C';
    if (salida) salida.value = '🕸️ Vista de red de caminos rurales oculta.';
    return;
  }

  if (!zonas.C || !zonas.C.pts || zonas.C.pts.length < 3) {
    alert('⚠️ Primero carga o genera el Polígono Rojo (Zona C).');
    return;
  }

  let minLat = Infinity, maxLat = -Infinity, minLon = Infinity, maxLon = -Infinity;
  zonas.C.pts.forEach(p => {
    if (p[0] < minLat) minLat = p[0];
    if (p[0] > maxLat) maxLat = p[0];
    if (p[1] < minLon) minLon = p[1];
    if (p[1] > maxLon) maxLon = p[1];
  });

  if (salida) salida.value = '⏳ Consultando red de brechas y caminos rurales de OpenStreetMap dentro de Zona C...';
  if (btn) btn.textContent = '⏳ Cargando red vial...';

  const queryOverpass = `[out:json][timeout:12];way["highway"~"track|path|unclassified|service|residential"](${minLat.toFixed(4)},${minLon.toFixed(4)},${maxLat.toFixed(4)},${maxLon.toFixed(4)});out geom;`;
  const servidores = [
    'https://' + 'overpass' + '.' + 'kumi' + '.' + 'systems/api/interpreter',
    'https://' + 'overpass-api' + '.' + 'de/api/interpreter'
  ];

  let data = null;
  let ultimoErr = '';

  for (const urlSrv of servidores) {
    try {
      const resp = await fetch(urlSrv, {
        method: 'POST',
        body: 'data=' + encodeURIComponent(queryOverpass),
        signal: AbortSignal.timeout(14000)
      });
      if (!resp.ok) {
        ultimoErr = `HTTP ${resp.status}`;
        continue;
      }
      const texto = await resp.text();
      if (!texto.trim().startsWith('{')) {
        ultimoErr = 'Servidor saturado (respuesta HTML)';
        continue;
      }
      data = JSON.parse(texto);
      if (data && Array.isArray(data.elements)) break;
    } catch (e) {
      ultimoErr = e.message;
    }
  }

  if (!data || !Array.isArray(data.elements)) {
    if (btn) btn.textContent = '🕸️ Ver Todas las Brechas en Zona C';
    if (salida) salida.value = `⚠️ Los servidores gratuitos de OpenStreetMap están saturados ahorita (${ultimoErr}). Intenta de nuevo en unos minutos.`;
    return;
  }

  capaRedBrechasOSM.clearLayers();
  let contVias = 0;

  data.elements.forEach(el => {
    if (el.type === 'way' && Array.isArray(el.geometry)) {
      const coords = el.geometry.map(g => [g.lat, g.lon]);
      if (coords.length < 2) return;

      const tocaZonaC = coords.some(pt => puntoEnPoly(pt[0], pt[1], zonas.C.pts));
      if (!tocaZonaC) return;

      const hw = (el.tags && el.tags.highway) || '';
      const esBrechaOSM = (hw === 'track' || hw === 'path' || (el.tags && el.tags.surface && el.tags.surface !== 'paved' && el.tags.surface !== 'asphalt'));
      const colorVia = esBrechaOSM ? '#fde047' : '#38bdf8';
      const nombreVia = (el.tags && el.tags.name) || (esBrechaOSM ? 'Brecha / Camino rural (OSM)' : `Calle (${hw})`);

      L.polyline(coords, {
        color: colorVia,
        weight: esBrechaOSM ? 3 : 2,
        opacity: 0.85,
        dashArray: esBrechaOSM ? '5, 5' : null
      }).bindTooltip(`🗺️ ${nombreVia}`).addTo(capaRedBrechasOSM);
      contVias++;
    }
  });

  brechasLista.forEach(br => br.poly.bringToFront());

  redBrechasVisible = true;
  if (btn) btn.textContent = '🙈 Ocultar Red de Brechas en Zona C';
  if (salida) {
    salida.value =
      `🕸️ RED DE CAMINOS EN ZONA C:\n` +
      `• Caminos/brechas preexistentes en OSM: ${contVias}\n` +
      `• Brechas manuales trazadas por ti: ${brechasLista.length}\n\n` +
      `🎨 Código de colores:\n` +
      `  - 🟡 Amarillo punteado: Brechas/terracería registradas en OSM\n` +
      `  - 🔵 Azul delgado: Calles/carreteras registradas en OSM\n` +
      `  - 🟠 Naranja grueso: Tus brechas manuales trazadas sobre satélite`;
  }
}
