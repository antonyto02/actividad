// Guion offline: todo el guion en una página, sin depender del sistema.
// Si algo falla, cada quien lee desde aquí y Antonio les dice qué caso y qué final salieron.
// Se arma directo de guion.js, así nunca queda desfasado.
import { PASOS, PERSONAJES, OPCIONES, ACTORES } from '../guion.js';

const $ = (s) => document.querySelector(s);
const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
const nombre = (k) => PERSONAJES[k]?.nombre || k;
const CARTA = { A: 'admite', D: 'defiende' };

// "Caso 6 · Idaly y Reyes admiten", igual que en 8_escenarios.md
function tituloCaso(n, cuando) {
  const admiten = ACTORES.filter((k) => cuando['a' + k] === 'A').map(nombre);
  const quien = admiten.length === 0 ? 'Los tres defienden'
    : admiten.length === ACTORES.length ? 'Los tres admiten'
    : admiten.length === 1 ? `Solo ${admiten[0]} admite`
    : `${admiten.slice(0, -1).join(', ')} y ${admiten.at(-1)} admiten`;
  return `Caso ${n} · ${quien}`;
}

function condicion(cuando) {
  if (cuando.v2) return `Solo si gana la opción ${cuando.v2}: ${OPCIONES.v2.opciones[cuando.v2].titulo}`;
  if (cuando.v3) return `Solo si culpan a ${OPCIONES.v3.opciones[cuando.v3].titulo}`;
  return 'Cartas: ' + ACTORES.filter((k) => cuando['a' + k]).map((k) => `${nombre(k)} ${CARTA[cuando['a' + k]]}`).join(' · ');
}

// Cada texto lleva el color de quien lo dice; los de "¿Quién eres?" se resaltan.
const de = (quien) => `data-quien="${quien}" style="--t:${PERSONAJES[quien].tinta}"`;

function linea(l, paso) {
  // Solo se marca la condición cuando cambia una línea suelta (por ejemplo, el cierre según el culpable).
  const cond = l.cuando && !paso.cuando ? `<span class="cond">[${esc(condicion(l.cuando))}]</span> ` : '';
  if (l.tipo === 'linea') return `<p class="l" ${de(l.quien)}><b>${esc(nombre(l.quien).toUpperCase())}:</b>${cond}${esc(l.texto)}</p>`;
  if (l.tipo === 'narra') return `<p class="l" ${de('ANTONIO')}><b>ANTONIO:</b>${cond}${esc(l.texto)}</p>`;
  if (l.tipo === 'acotacion') return `<p class="acot">(${esc(l.texto)})</p>`;
  if (l.tipo === 'nota') return `<p class="nota" ${de('ANTONIO')}>Nota para Antonio: ${esc(l.texto)}</p>`;
  if (l.tipo === 'mimica') return `<p class="acot" ${de(l.quien)}>(${esc(nombre(l.quien))}, sin hablar: ${esc(l.texto)})</p>`;
  if (l.tipo === 'llamada') {
    if (l.indicacion) return `<p class="acot" ${de(l.quien)}>(${esc(nombre(l.quien))} contesta el teléfono. ${esc(l.indicacion)})</p>`;
    return `<p class="l" ${de(l.quien)}><b>${esc(nombre(l.quien).toUpperCase())}</b> <i>(al teléfono${l.modo === 'saliente' ? ', llama al cliente' : ''})</i>: ${esc(l.texto)}</p>`;
  }
  return '';
}

function cronometro(paso) {
  const c = paso.cronometro;
  if (!paso.overlay?.actitud) {
    return `<p class="nota">Orden: ${c.secciones.map((s) => `sección de ${esc(nombre(s.quien))}`).join(', ')}.</p>`;
  }
  return c.secciones.map((s) => `
    <h3 style="color:${PERSONAJES[s.quien].tinta}">Abogados de ${esc(nombre(s.quien))} <span class="meta">· ${esc(PERSONAJES[s.quien].rol)}</span></h3>
    ${s.pista ? `<p class="nota">Pista: ${esc(s.pista)}</p>` : ''}
    <ul>${Object.entries(s.opciones).map(([k, o]) => `<li><b>${CARTA[k] === 'admite' ? 'Admite' : 'Defiende'}:</b> ${esc(o.titulo)}</li>`).join('')}</ul>`).join('');
}

function votacion(paso) {
  const v = OPCIONES[paso.votacion];
  return `<p><b>${esc(v.pregunta)}</b></p><ul>${Object.entries(v.opciones).map(([k, o]) =>
    `<li><b>${k}) ${esc(o.titulo)}.</b> ${esc(o.texto ?? '')}</li>`).join('')}</ul>`;
}

function pintarPaso(paso) {
  // Dentro de un caso o un final basta con "El viernes", "La reunión", etc.
  let titulo = paso.titulo.replace(/^Escena [12] · (Caso \d+ · )?/, '');
  const final = titulo.match(/^Escena 3 · Final [A-C](?: \((.*)\))?$/);
  if (final) titulo = final[1] ? final[1][0].toUpperCase() + final[1].slice(1) : 'La reunión';
  let html = `<h3>${esc(titulo)}</h3>`;
  if (paso.hora) html += `<p class="meta">${esc(paso.hora)}</p>`;
  if (paso.cronometro) html += cronometro(paso);
  if (paso.votacion) html += votacion(paso);
  return html + paso.lineas.map((l) => linea(l, paso)).join('');
}

// ---------------------------------------------------------------- partes del guion
const antes = [];   // Escena 1 y las cartas
const medio = [];   // breakpoint, propuestas y votación de la solución
const despues = []; // el juicio, el cierre y gracias
const casos = new Map();   // '1'..'8' -> sus 3 pasos
const finales = new Map(); // 'A'..'C' -> sus pasos
for (const paso of PASOS) {
  const caso = paso.id.match(/^e2-c(\d+)-/);
  if (caso) {
    if (!casos.has(caso[1])) casos.set(caso[1], []);
    casos.get(caso[1]).push(paso);
  } else if (paso.cuando?.v2) {
    if (!finales.has(paso.cuando.v2)) finales.set(paso.cuando.v2, []);
    finales.get(paso.cuando.v2).push(paso);
  } else {
    (casos.size === 0 ? antes : finales.size === 0 ? medio : despues).push(paso);
  }
}

$('#guion').innerHTML = `
  <p class="sobre">Sociodrama · Guion offline</p>
  <h1>El deploy del viernes</h1>
  <p class="nota">¿Quién eres? Se resaltan tus textos.</p>
  <div class="selector quien" data-elige="yo">${[...ACTORES, 'ANTONIO'].map((k) =>
    `<button data-valor="${k}" style="--t:${PERSONAJES[k].tinta}"><b>${esc(nombre(k))}</b><span>${esc(PERSONAJES[k].rol)}</span></button>`).join('')}</div>

  ${antes.map((p, i) => (p.titulo.startsWith('Escena 1') && !antes[i - 1]?.titulo.startsWith('Escena 1')
    ? '<h2 class="salto">Escena 1 · El deploy</h2>' : '') + pintarPaso(p)).join('')}

  <h2 class="salto">Escena 2 · El caso de las cartas</h2>
  <p class="nota">Antonio les dice qué caso salió.</p>
  <div class="selector" data-elige="caso">${[...casos.keys()].map((n) => `<button data-valor="${n}">${n}</button>`).join('')}</div>
  <div id="caso"></div>

  ${medio.map(pintarPaso).join('')}

  <h2 class="salto">Escena 3 · El final</h2>
  <p class="nota">Antonio les dice qué solución ganó.</p>
  <div class="selector finales" data-elige="final">${[...finales.keys()].map((k) =>
    `<button data-valor="${k}"><b>${k}</b>${esc(OPCIONES.v2.opciones[k].titulo)}</button>`).join('')}</div>
  <div id="final"></div>

  ${despues.map(pintarPaso).join('')}`;

// Resaltado de "¿Quién eres?": una regla por personaje.
const resaltado = document.createElement('style');
resaltado.textContent = ['ANTONIO', ...ACTORES].map((k) => `body[data-yo="${k}"] [data-quien="${k}"]`).join(',\n')
  + ' { background: color-mix(in srgb, var(--t) 14%, #fff); box-shadow: inset 4px 0 0 var(--t); }';
document.head.append(resaltado);

// ---------------------------------------------------------------- lo que eligieron (se guarda por si recargan)
const guardado = (que) => { try { return localStorage.getItem('offline-' + que); } catch { return null; } };
const eleccion = { yo: guardado('yo'), caso: guardado('caso'), final: guardado('final') };

function pintarEleccion() {
  document.body.dataset.yo = eleccion.yo || '';
  for (const b of document.querySelectorAll('.selector button')) {
    b.classList.toggle('activo', eleccion[b.parentElement.dataset.elige] === b.dataset.valor);
  }
  const caso = casos.get(eleccion.caso);
  $('#caso').innerHTML = caso
    ? `<p class="elegido">${esc(tituloCaso(eleccion.caso, caso[0].cuando))}</p><p class="meta cond">${esc(condicion(caso[0].cuando))}</p>${caso.map(pintarPaso).join('')}`
    : '<p class="nota vacio">Elige el caso para ver sus diálogos.</p>';
  const final = finales.get(eleccion.final);
  $('#final').innerHTML = final
    ? `<p class="elegido">Final ${eleccion.final} · ${esc(OPCIONES.v2.opciones[eleccion.final].titulo)}</p>${final.map(pintarPaso).join('')}`
    : '<p class="nota vacio">Elige el final para ver sus diálogos.</p>';
}

document.addEventListener('click', (ev) => {
  const b = ev.target.closest('.selector button');
  if (!b) return;
  const que = b.parentElement.dataset.elige;
  // "¿Quién eres?" se quita tocándolo otra vez; el caso y el final solo se cambian.
  eleccion[que] = que === 'yo' && eleccion.yo === b.dataset.valor ? '' : b.dataset.valor;
  try { localStorage.setItem('offline-' + que, eleccion[que]); } catch { /* sin espacio: igual funciona */ }
  pintarEleccion();
});
pintarEleccion();

// Con https (Railway) la página queda guardada: abre aunque se caiga el internet o el servidor.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js', { scope: '/offline' }).catch(() => {});
