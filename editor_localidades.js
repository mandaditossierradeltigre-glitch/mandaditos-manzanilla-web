const capaINEGI = L.layerGroup().addTo(map);

const LOCALIDADES_INEGI = [
  ["La Manzanilla de la Paz (Centro)", 20.005114, -103.155594],
  ["Villa Morelos", 20.025833, -103.138611],
  ["La Soledad", 19.991667, -103.133333],
  ["El Sabino", 20.031944, -103.173611],
  ["Agua Caliente", 19.976389, -103.158333],
  ["Las Cuevas", 20.015556, -103.186111],
  ["El Tepozán", 19.985278, -103.182500],
  ["La Tuna", 20.045833, -103.152778],
  ["Palo Verde", 19.963889, -103.131944],
  ["San José de la Paz", 20.038889, -103.119444],
  ["El Rodeo", 19.995833, -103.108333],
  ["La Cañada", 20.018056, -103.116667]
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

async function simularTarifasLocalidades() {
  actualizarFactoresDesdeUI();
  capaINEGI.clearLayers();
  capaRutaSim.clearLayers();
  const salida = document.getElementById('salida');
  const dentro = LOCALIDADES_INEGI.filter(item => zonas.C && puntoEnPoly(item[1], item[2], zonas.C.pts));

  if (!dentro.length) {
    salida.value = '⚠️ No hay localidades dentro de Zona C o aún no se han cargado los polígonos.';
    return;
  }

  salida.value = `⏳ Cotizando ${dentro.length} localidades dentro de cobertura (calle + brecha + altura)...`;
  const lineas = [];

  for (const item of dentro) {
    const nom = item[0], lat = item[1], lon = item[2];
    await new Promise(r => setTimeout(r, 250));
    const res = await cotizarPuntoReal(lat, lon);
    const color = !res.ok ? '#6b7280' : (res.zona === 'A' ? '#16a34a' : (res.zona === 'B' ? '#d97706' : '#dc2626'));
    const etiqueta = res.ok ? `$${res.costo} (Z-${res.zona})` : '⛔ Fuera';

    L.circleMarker([lat, lon], { radius: 8, color: '#fff', fillColor: color, fillOpacity: 0.95, weight: 2 })
      .bindTooltip(`${nom}: ${etiqueta}`, { permanent: true, direction: 'top', className: 'etiq-tarifa' })
      .bindPopup(res.ok
        ? `<b>${nom}</b><br>Tarifa: <b>$${res.costo} MXN</b> (Zona ${res.zona})<br>Ruta: ${res.distTotal} km | Desnivel: ±${res.desMax} m<br><small>${res.desglose}</small>`
        : `<b>${nom}</b><br>⛔ ${res.motivo} (${res.distTotal || '?'} km)`)
      .addTo(capaINEGI);

    lineas.push(res.ok
      ? `• ${nom}: $${res.costo} | Zona ${res.zona} | ${res.distTotal} km | ±${res.desMax} m (${res.desglose})`
      : `• ${nom}: ⛔ ${res.motivo} (${res.distTotal || '?'} km)`);
  }

  salida.value = `📊 SIMULACIÓN DE TARIFAS (${dentro.length} localidades):\n\n` + lineas.join('\n');
}
