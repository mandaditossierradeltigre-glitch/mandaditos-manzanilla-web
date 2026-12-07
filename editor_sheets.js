const RENDER_URL_CFG = 'https://mandaditos-sierra-bot.onrender.com';

async function cargarConfigDesdeSheets() {
  const salida = document.getElementById('salida');
  if (salida) salida.value = '⏳ Cargando polígonos, brechas y tarifas desde Google Sheets...';
  try {
    const r = await fetch(`${RENDER_URL_CFG}/api/config-zonas`, { signal: AbortSignal.timeout(60000) }).then(res => res.json());
    if (!r || !r.ok) return;

    if (r.KM_LIMITE_ZONA_A !== undefined) document.getElementById('kmA').value = r.KM_LIMITE_ZONA_A;
    if (r.KM_LIMITE_ZONA_B !== undefined) document.getElementById('kmB').value = r.KM_LIMITE_ZONA_B;
    if (r.KM_LIMITE_ZONA_C !== undefined) document.getElementById('kmC').value = r.KM_LIMITE_ZONA_C;
    if (r.KM_MAX_CARRETERA !== undefined) document.getElementById('kmMaxCarr').value = r.KM_MAX_CARRETERA;

    if (r.ALTITUD_BASE_MSNM !== undefined) ALTITUD_BASE_MSNM = Number(r.ALTITUD_BASE_MSNM);
    if (r.DESNIVEL_MAX_ZONA_C !== undefined) DESNIVEL_MAX_ZONA_C = Number(r.DESNIVEL_MAX_ZONA_C);
    if (r.TARIFA_BANDERAZO !== undefined) TARIFA_BANDERAZO = Number(r.TARIFA_BANDERAZO);
    if (r.COSTO_POR_KM !== undefined) COSTO_POR_KM = Number(r.COSTO_POR_KM);
    if (r.COSTO_KM_BRECHA !== undefined) COSTO_KM_BRECHA = Number(r.COSTO_KM_BRECHA);
    if (r.COSTO_METRO_DESNIVEL !== undefined) COSTO_METRO_DESNIVEL = Number(r.COSTO_METRO_DESNIVEL);
    if (document.getElementById('inBanderazo')) document.getElementById('inBanderazo').value = TARIFA_BANDERAZO;
    if (document.getElementById('inCostoKm')) document.getElementById('inCostoKm').value = COSTO_POR_KM;
    if (document.getElementById('inCostoBrecha')) document.getElementById('inCostoBrecha').value = COSTO_KM_BRECHA;
    if (document.getElementById('inCostoAlt')) document.getElementById('inCostoAlt').value = COSTO_METRO_DESNIVEL;

    if (r.TARIFA_MINIMA_GLOBAL !== undefined) TARIFA_MINIMA_GLOBAL = Number(r.TARIFA_MINIMA_GLOBAL);

    if (r.CENTRO_LAT && r.CENTRO_LON) {
      CENTRO = [Number(r.CENTRO_LAT), Number(r.CENTRO_LON)];
      marcadorCentro.setLatLng(CENTRO).setPopupContent(`⛪ Centro: ${CENTRO[0]}, ${CENTRO[1]}`);
    }

    const coloresZonas = { C: '#ef4444', B: '#f59e0b', A: '#22c55e' };
    let cargoAlgoSheets = false;
    ['C', 'B', 'A'].forEach((k) => {
      const raw = r[`POLIGONO_${k}`];
      if (raw) {
        try {
          const pts = typeof raw === 'string' ? JSON.parse(raw) : raw;
          if (Array.isArray(pts) && pts.length >= 3) {
            crearPoligonoDesdePuntos(k, pts, coloresZonas[k]);
            cargoAlgoSheets = true;
          }
        } catch (e) {}
      }
    });

    if (Array.isArray(r.BRECHAS)) {
      brechasLista.forEach(b => { map.removeLayer(b.poly); b.markers.forEach(m => map.removeLayer(m)); });
      brechasLista.length = 0;
      r.BRECHAS.forEach(b => {
        if (b.pts && b.pts.length >= 2) agregarBrechaAlMapa(b.nombre || 'Brecha', b.pts);
      });
    }

    if (cargoAlgoSheets) {
      actualizarTexto();
    } else if (salida) {
      salida.value = 'ℹ️ Sin polígonos guardados en Geometria_Mapa. Usa "Generar Zonas Base".';
    }
  } catch (e) {
    if (salida) salida.value = '⚠️ Error cargando desde Sheets: ' + e.message;
  }
}

async function guardarPoligonosEnSheets() {
  if (!zonas.A || !zonas.B || !zonas.C) {
    alert('⚠️ Primero genera o carga las 3 zonas (A, B y C).');
    return;
  }
  const salida = document.getElementById('salida');
  if (salida) salida.value = '⏳ Guardando polígonos y brechas en Geometria_Mapa...';

  try {
    const payload = {
      POLIGONO_A: zonas.A.pts,
      POLIGONO_B: zonas.B.pts,
      POLIGONO_C: zonas.C.pts,
      BRECHAS: brechasLista.map(b => ({ nombre: b.nombre, pts: b.pts }))
    };
    const resp = await fetch(`${RENDER_URL_CFG}/api/guardar-poligonos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(60000)
    }).then(r => r.json());

    if (resp && resp.ok) {
      actualizarTexto();
      alert(`✅ ¡Listo! Polígonos y ${brechasLista.length} brecha(s) guardados en Google Sheets (Geometria_Mapa).`);
    } else {
      alert('❌ Error al guardar: ' + (resp && resp.error ? resp.error : 'Respuesta inválida'));
    }
  } catch (e) {
    alert('❌ Error de conexión con Render: ' + e.message);
  }
}

function actualizarTexto() {
  const fmt = (arr) => JSON.stringify(arr || []);
  document.getElementById('salida').value =
    `POLIGONO_ZONA_A = ${fmt(zonas.A ? zonas.A.pts : [])}\n\n` +
    `POLIGONO_ZONA_B = ${fmt(zonas.B ? zonas.B.pts : [])}\n\n` +
    `POLIGONO_ZONA_C = ${fmt(zonas.C ? zonas.C.pts : [])}`;
}

function copiarCodigo() {
  const ta = document.getElementById('salida');
  ta.select();
  document.execCommand('copy');
  alert('✅ Coordenadas copiadas como respaldo local.');
}

function cargarDesdeTexto() {
  try {
    const txt = document.getElementById('salida').value;
    const extraer = (nombre) => {
      const pos = txt.indexOf(nombre);
      if (pos === -1) return null;
      const ini = txt.indexOf('[[', pos);
      const fin = txt.indexOf(']]', ini);
      if (ini === -1 || fin === -1) return null;
      return JSON.parse(txt.slice(ini, fin + 2));
    };
    const pA = extraer('POLIGONO_ZONA_A');
    const pB = extraer('POLIGONO_ZONA_B');
    const pC = extraer('POLIGONO_ZONA_C');
    let cargados = 0;
    if (pC && pC.length >= 3) { crearPoligonoDesdePuntos('C', pC, '#ef4444'); cargados++; }
    if (pB && pB.length >= 3) { crearPoligonoDesdePuntos('B', pB, '#f59e0b'); cargados++; }
    if (pA && pA.length >= 3) { crearPoligonoDesdePuntos('A', pA, '#22c55e'); cargados++; }
    if (cargados > 0) {
      actualizarTexto();
      alert('✅ ' + cargados + ' polígono(s) cargados en el mapa.');
    } else {
      alert('⚠️ No encontré listas válidas de POLIGONO_ZONA_A, B o C en el cuadro.');
    }
  } catch (e) {
    alert('⚠️ Error leyendo el formato: ' + e.message);
  }
}

cargarConfigDesdeSheets();
