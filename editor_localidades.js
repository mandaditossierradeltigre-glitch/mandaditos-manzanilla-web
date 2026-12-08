const capaINEGI = L.layerGroup().addTo(map);

const LOCALIDADES_INEGI = [
  // --- LA MANZANILLA DE LA PAZ ---
  ["La Manzanilla de la Paz (Centro)", 20.005114, -103.155594, 2060],
  ["Villa Morelos", 20.014722, -103.116944, 2110],
  ["La Soledad", 19.992222, -103.128889, 2095],
  ["El Sabino", 20.032222, -103.173889, 2140],
  ["Agua Caliente", 19.976667, -103.158611, 2040],
  ["Las Cuevas", 20.015833, -103.186389, 2120],
  ["El Tepozán", 19.985556, -103.182778, 2080],
  ["La Tuna", 20.045833, -103.152778, 2180],
  ["Palo Verde", 19.964167, -103.132222, 2050],
  ["San José de la Paz", 20.038889, -103.119444, 2150],
  ["El Rodeo", 19.995833, -103.108333, 2130],
  ["La Cañada", 20.018056, -103.116667, 2105],
  ["El Chiflón", 20.014444, -103.168056, 2135],
  ["La Presa", 20.011944, -103.162500, 2125],
  ["Los Ocotes", 20.022222, -103.158333, 2145],
  ["El Mirador", 20.009722, -103.147222, 2090],
  ["Las Crucitas", 19.998611, -103.169444, 2075],
  ["El Llano", 20.001389, -103.141667, 2065],
  ["La Loma", 20.012500, -103.151389, 2100],
  ["El Sauz", 19.988889, -103.148611, 2055],
  ["La Joya", 20.028333, -103.148611, 2130],
  ["El Potrero", 19.994444, -103.161111, 2070],
  ["Las Mesas", 20.036111, -103.161111, 2165],
  ["El Zapote", 19.981944, -103.138889, 2060],
  ["La Barranca", 20.006944, -103.175000, 2095],
  ["El Cerrito", 20.008333, -103.136111, 2085],
  ["Los Pinos", 20.019444, -103.141667, 2115],
  ["El Tejocote", 20.041667, -103.136111, 2170],
  ["La Ciénega", 19.979167, -103.169444, 2045],
  ["El Capulín", 20.025000, -103.180556, 2135],
  ["Paso de Piedra", 19.990278, -103.120833, 2090],

  // --- CONCEPCIÓN DE BUENOS AIRES (VECINAS / EXPANSIÓN) ---
  ["Concepción de Buenos Aires (Centro)", 19.976389, -103.261111, 2110],
  ["Rancho Viejo (Concepción)", 19.991667, -103.241667, 2130],
  ["Paso de la Yerbabuena", 19.961111, -103.238889, 2085],
  ["Toluquilla", 19.952778, -103.255556, 2070],
  ["La Esperanza (Concepción)", 20.005556, -103.258333, 2160],
  ["El Aguacate (Concepción)", 19.983333, -103.219444, 2100]
];


function actualizarFactoresDesdeUI() {
  const b = document.getElementById('inBanderazo');
  const ck = document.getElementById('inCostoKm');
  const cb = document.getElementById('inCostoBrecha');
  const ca = document.getElementById('inCostoAlt');
  if (b) TARIFA_BANDERAZO = Number(b.value);
  if (ck) COSTO_POR_KM = Number(ck.value);
  if (cb) COSTO_KM_BRECHA = Number(cb.value);
  if (ca) COSTO_METRO_DESNIVEL = Number(ca.value);
}

function mostrarLocalidadesINEGI() {
  capaINEGI.clearLayers();
  LOCALIDADES_INEGI.forEach(item => {
    const nom = item[0], lat = item[1], lon = item[2];
    let zona = 'Fuera de Cobertura';
    let color = '#6b7280';
    if (zonas.A && puntoEnPoly(lat, lon, zonas.A.pts)) {
      zona = 'Pavimento / Urbano (Verde)';
      color = '#22c55e';
    } else if (zonas.C && puntoEnPoly(lat, lon, zonas.C.pts)) {
      zona = 'Cobertura Rural (Rojo)';
      color = '#ef4444';
    }
    L.circleMarker([lat, lon], { radius: 6, color: '#fff', fillColor: color, fillOpacity: 0.95, weight: 1.5 })
      .bindPopup(`<b>${nom}</b><br>Ubicación: ${zona}`)
      .addTo(capaINEGI);
  });
  document.getElementById('salida').value = `📍 Mostrando ${LOCALIDADES_INEGI.length} localidades INEGI en el mapa.`;
}

function listarLocalidadesPorZona() {
  const grupos = { PAV: [], RURAL: [], FUERA: [] };
  LOCALIDADES_INEGI.forEach(item => {
    const nom = item[0], lat = item[1], lon = item[2];
    if (zonas.A && puntoEnPoly(lat, lon, zonas.A.pts)) grupos.PAV.push(nom);
    else if (zonas.C && puntoEnPoly(lat, lon, zonas.C.pts)) grupos.RURAL.push(nom);
    else grupos.FUERA.push(nom);
  });
  document.getElementById('salida').value =
    `🟢 PAVIMENTO / URBANO (${grupos.PAV.length}): ${grupos.PAV.join(', ') || 'Ninguna'}\n\n` +
    `🔴 COBERTURA RURAL (${grupos.RURAL.length}): ${grupos.RURAL.join(', ') || 'Ninguna'}\n\n` +
    `⚫ FUERA DE COBERTURA (${grupos.FUERA.length}): ${grupos.FUERA.join(', ') || 'Ninguna'}`;
}

async function simularTarifasLocalidades() {
  actualizarFactoresDesdeUI();
  capaINEGI.clearLayers();
  capaRutaSim.clearLayers();
  const salida = document.getElementById('salida');
  const dentro = LOCALIDADES_INEGI.filter(item => zonas.C && puntoEnPoly(item[1], item[2], zonas.C.pts));

  if (!dentro.length) {
    salida.value = '⚠️ No hay localidades dentro del límite de cobertura o aún no cargan los polígonos.';
    return;
  }

  salida.value = `⏳ Cotizando ${dentro.length} localidades dentro de cobertura (pavimento + terracería + altura)...`;
  const lineas = [];

  for (const item of dentro) {
    const nom = item[0], lat = item[1], lon = item[2];
    await new Promise(r => setTimeout(r, 250));
    const res = await cotizarPuntoReal(lat, lon);
    const color = !res.ok ? '#6b7280' : (res.kmBrecha > 0 ? '#dc2626' : '#16a34a');
    const etiqueta = res.ok ? `$${res.costo}` : '⛔ Fuera';

    L.circleMarker([lat, lon], { radius: 8, color: '#fff', fillColor: color, fillOpacity: 0.95, weight: 2 })
      .bindTooltip(`${nom}: ${etiqueta}`, { permanent: true, direction: 'top', className: 'etiq-tarifa' })
      .bindPopup(res.ok
        ? `<b>${nom}</b><br>Tarifa: <b>$${res.costo} MXN</b> (${res.zona})<br>Ruta: ${res.distTotal} km | Desnivel: ±${res.desMax} m<br><small>${res.desglose}</small>`
        : `<b>${nom}</b><br>⛔ ${res.motivo} (${res.distTotal || '?'} km)`)
      .addTo(capaINEGI);

    lineas.push(res.ok
      ? `• ${nom}: $${res.costo} | ${res.zona} | ${res.distTotal} km | ±${res.desMax} m (${res.desglose})`
      : `• ${nom}: ⛔ ${res.motivo} (${res.distTotal || '?'} km)`);
  }

  salida.value = `📊 SIMULACIÓN DE TARIFAS (${dentro.length} localidades):\n\n` + lineas.join('\n');
}

