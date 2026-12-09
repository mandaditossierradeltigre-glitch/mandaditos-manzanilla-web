const capaINEGI = L.layerGroup().addTo(map);

const LOCALIDADES_INEGI = [
  // --- LA MANZANILLA DE LA PAZ (31) ---
  ["EL AGUACATE (LA SABANILLA)", 20.046944, -103.060989, 1957],
  ["LAS CUEVAS", 19.972599, -103.093459, 1998],
  ["LOMA ALTA", 20.029427, -103.080892, 1974],
  ["LLANO COLORADO", 20.033611, -103.031846, 1760],
  ["LA MOTA", 20.057329, -103.133591, 1926],
  ["REGLADERO", 19.985304, -103.070519, 1924],
  ["SABINILLA", 20.009433, -103.076502, 1862],
  ["LA SOLEDAD", 19.982229, -103.100337, 2059],
  ["LA TUNA", 20.008872, -103.087834, 1887],
  ["LAS VERDOLAGAS", 19.997684, -103.055676, 1851],
  ["VILLA MORELOS", 20.055773, -103.146831, 1921],
  ["LA ATARJEA", 19.992767, -103.159236, 2107],
  ["TIENDA NUEVA", 19.969444, -103.097500, 2038],
  ["CASA DE ALTOS (LA SOLEDAD)", 19.993247, -103.115069, 2034],
  ["EL RINCÓN", 19.991019, -103.137440, 2058],
  ["PROLONGACIÓN LÁZARO CÁRDENAS (EL REGADILLO)", 20.005490, -103.141917, 2020],
  ["AGUA ESCONDIDA", 19.999861, -103.125871, 1998],
  ["LA ATARJEA (LOS CORRALES)", 20.046702, -103.118555, 1882],
  ["LA BECERRERA", 20.059640, -103.171623, 1977],
  ["EL CAPULÍN (LOS CORRALES)", 20.038973, -103.133158, 1890],
  ["EL CARRETÓN", 20.010270, -103.183387, 2141],
  ["LA LAJITA", 20.020999, -103.151951, 2100],
  ["LAS LOMAS", 20.068593, -103.126724, 1971],
  ["MESA DEL HOYANCO", 20.055779, -103.033024, 1820],
  ["PALOS ALTOS", 20.076221, -103.130282, 2029],
  ["RANCHO SANTA MARÍA", 20.000497, -103.123815, 1999],
  ["EL RETOÑAL", 20.009354, -103.168652, 2118],
  ["SABINILLA DE ABAJO", 20.032421, -103.049062, 1833],
  ["SAN RAFAEL", 20.052344, -103.169014, 1950],
  ["EL PALO HERRADO", 19.975663, -103.108754, 2097],
  ["COLONIA SAN RAFAEL", 20.016877, -103.154197, 2083],

  // --- CONCEPCIÓN DE BUENOS AIRES (55) ---
  ["CONCEPCIÓN DE BUENOS AIRES", 19.978610, -103.257222, 2121],
  ["EL AGUACATE (CONCEPCIÓN)", 19.931844, -103.187223, 1869],
  ["BARRANCA LA PRIMAVERA (BARRANCA DEL MUERTO)", 20.015473, -103.215156, 2004],
  ["CERRITO DE LA CAMPANA", 20.048968, -103.255238, 1911],
  ["CRUZ DE TIERRA", 19.966523, -103.195233, 2085],
  ["LOS FRESNOS", 19.944469, -103.203331, 1921],
  ["EL LAUREL", 19.923411, -103.201887, 1982],
  ["MENGUARO", 19.937368, -103.153611, 1910],
  ["EL MESÓN", 20.041298, -103.215317, 1928],
  ["RANCHO OBSCURO", 19.967736, -103.250891, 2119],
  ["PASO DE LA YERBABUENA", 20.043935, -103.231746, 1868],
  ["RANCHO VIEJO", 20.053038, -103.196221, 1963],
  ["EL RECREO (AGUA CALIENTE)", 19.937666, -103.179005, 1900],
  ["EL SALTO", 20.066673, -103.241193, 1848],
  ["LOS SAUCES", 20.035070, -103.217478, 1921],
  ["TOLUQUILLA", 20.018124, -103.242086, 1940],
  ["VALLE FLORIDO", 19.954216, -103.188537, 1922],
  ["AGUA PUERCA (AGUA ESCONDIDA)", 19.983375, -103.204530, 2160],
  ["LOS PLACERES", 19.938889, -103.198333, 1899],
  ["LOS LLANOS", 20.016389, -103.268888, 1981],
  ["PUERTA DEL CAPULÍN", 19.970353, -103.216241, 2153],
  ["EL AGUA FRÍA (VARAL DEL LEÓN)", 19.942854, -103.276591, 2153],
  ["EL TORO", 19.920160, -103.257699, 2204],
  ["RANCHO PARAÍSO", 19.967774, -103.237854, 2161],
  ["LAS ALAZANAS (PALO ALTO)", 20.042934, -103.193222, 2041],
  ["EL ARRIERO", 19.975685, -103.224983, 2065],
  ["EL BEJUCO", 19.981264, -103.168370, 2150],
  ["LA BUEYERA (LA BECERRA)", 20.055274, -103.175094, 1970],
  ["EL CARRETÓN (SAN RAFAEL)", 20.002831, -103.180775, 2171],
  ["LA CEBADILLA (RANCHO LA ESMERALDA)", 19.990300, -103.172336, 2109],
  ["EL COLOMO", 20.038242, -103.209840, 1941],
  ["COLUMBA (LA CAMPANA)", 20.021927, -103.249915, 1918],
  ["GUADALAJARITA", 20.004171, -103.166722, 2101],
  ["GUATIPINQUE", 19.988005, -103.265444, 2079],
  ["LA LAGUNILLA (LA FLOREÑA)", 20.033379, -103.188957, 2020],
  ["LA LAJITA (FYFO)", 20.039169, -103.163723, 1981],
  ["LLANO LARGO", 20.056505, -103.258665, 1907],
  ["LA MÁQUINA (OESTE)", 19.945279, -103.332624, 1981],
  ["LA MONA", 20.029359, -103.208103, 1975],
  ["LA MORA", 20.055250, -103.241403, 1850],
  ["LOS PALMOS", 19.934108, -103.162101, 1879],
  ["PALO HUECO", 19.956842, -103.309972, 2235],
  ["POTRERO NUEVO", 20.056293, -103.224784, 1877],
  ["LA PUENTECITA", 19.963982, -103.295915, 2137],
  ["RANCHO EL GATO", 20.011680, -103.238327, 1970],
  ["LA RETOÑERA", 20.021328, -103.180631, 2184],
  ["RÍO DEL QUEMADO", 19.977209, -103.248358, 2089],
  ["EL TULE", 19.966421, -103.170737, 2139],
  ["EL VARAL (EL VARAL DE LAS ROSAS)", 19.918712, -103.184573, 2026],
  ["LOS ZARZAMOROS", 19.957858, -103.299456, 2166],
  ["EL CORRAL DE MEJÍA", 19.880479, -103.166814, 1794],
  ["LA MÁQUINA (SUR)", 19.898333, -103.165556, 1819],
  ["SANTA GERTRUDIS", 20.042280, -103.310187, 1870],
  ["COLONIA LÁZARO CÁRDENAS DEL RÍO", 19.990034, -103.256938, 2116],
  ["LA LOMA BONITA", 19.973888, -103.252500, 2120]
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
  const todas = LOCALIDADES_INEGI;

  if (!todas.length) {
    salida.value = '⚠️ No hay localidades cargadas.';
    return;
  }

  salida.value = `⏳ Cotizando las ${todas.length} localidades INEGI (tarda ~20 seg para no saturar el servidor)...`;
  const lineas = [];
  const bounds = [];

  for (let idx = 0; idx < todas.length; idx++) {
    const item = todas[idx];
    const nom = item[0], lat = item[1], lon = item[2];
    bounds.push([lat, lon]);
    if (idx % 10 === 0) {
      salida.value = `⏳ Cotizando ${idx + 1} de ${todas.length} localidades...`;
    }
    await new Promise(r => setTimeout(r, 220));
    const res = await cotizarPuntoReal(lat, lon);
    const color = !res.ok ? '#f97316' : (res.kmBrecha > 0 ? '#dc2626' : '#16a34a');
    const etiqueta = res.ok ? `$${res.costo}` : `$${res.costo} (Exp)`;

    L.circleMarker([lat, lon], { radius: 7, color: '#fff', fillColor: color, fillOpacity: 0.95, weight: 2 })
      .bindTooltip(`${nom}: ${etiqueta}`, { permanent: false, direction: 'top', className: 'etiq-tarifa' })
      .bindPopup(res.ok
        ? `<b>${nom}</b><br>Tarifa: <b>$${res.costo} MXN</b> (${res.zona})<br>Ruta: ${res.distTotal} km | Desnivel: ±${res.desMax} m<br><small>${res.desglose}</small>`
        : `<b>${nom}</b><br>🟠 Proyección: <b>$${res.costo} MXN</b><br>⚠️ ${res.motivo}<br>Ruta: ${res.distTotal} km | Desnivel: ±${res.desMax} m<br><small>${res.desglose}</small>`)
      .addTo(capaINEGI);

    lineas.push(res.ok
      ? `✅ ${nom}: $${res.costo} | ${res.zona} | ${res.distTotal} km | ±${res.desMax} m`
      : `🟠 ${nom}: $${res.costo} [Fuera: ${res.motivo}] | ${res.distTotal} km | ±${res.desMax} m`);
  }

  if (bounds.length) map.fitBounds(bounds, { padding: [30, 30] });
  salida.value = `📊 SIMULACIÓN COMPLETA (${todas.length} localidades INEGI):\n\n` + lineas.join('\n');
}
  const csc = document.getElementById('inCostoSinCamino');
  const tt = document.getElementById('inTopeTarifa');
  if (csc) COSTO_KM_SIN_CAMINO = Number(csc.value);
  if (tt) TARIFA_MAX_COBERTURA = Number(tt.value);


