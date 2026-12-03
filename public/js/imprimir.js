// Guion completo para imprimir, armado directo de guion.js (así nunca queda desfasado).
import { PASOS, PERSONAJES, OPCIONES, ACTORES } from '../guion.js';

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
  if (!cuando) return '';
  if (cuando.v2) return `Solo si gana la opción ${cuando.v2}: ${OPCIONES.v2.opciones[cuando.v2].titulo}`;
  if (cuando.v3) return `Solo si culpan a ${OPCIONES.v3.opciones[cuando.v3].titulo}`;
  return 'Cartas: ' + ACTORES.filter((k) => cuando['a' + k]).map((k) => `${nombre(k)} ${CARTA[cuando['a' + k]]}`).join(' · ');
}

function linea(l, paso) {
  // Las líneas de los casos repiten la condición del paso; solo se marca cuando la línea es la única que cambia.
  const cond = l.cuando && !paso.cuando ? `<span class="cond">[${esc(condicion(l.cuando))}]</span> ` : '';
  if (l.tipo === 'linea') return `<p class="l"><b>${esc(nombre(l.quien).toUpperCase())}:</b>${cond}${esc(l.texto)}</p>`;
  if (l.tipo === 'narra') return `<p class="l"><b>ANTONIO:</b>${cond}${esc(l.texto)}</p>`;
  if (l.tipo === 'acotacion') return `<p class="acot">(${esc(l.texto)})</p>`;
  if (l.tipo === 'nota') return `<p class="nota">Nota para Antonio: ${esc(l.texto)}</p>`;
  if (l.tipo === 'mimica') return `<p class="acot">(${esc(nombre(l.quien))}, sin hablar: ${esc(l.texto)})</p>`;
  if (l.tipo === 'llamada') {
    if (l.indicacion) return `<p class="acot">(${esc(nombre(l.quien))} contesta el teléfono. ${esc(l.indicacion)})</p>`;
    return `<p class="l"><b>${esc(nombre(l.quien).toUpperCase())}</b> <i>(al teléfono${l.modo === 'saliente' ? ', llama al cliente' : ''})</i>: ${esc(l.texto)}</p>`;
  }
  return '';
}

function cronometro(paso) {
  const c = paso.cronometro;
  if (!paso.overlay?.actitud) {
    return `<p class="nota">Orden: ${c.secciones.map((s) => `sección de ${esc(nombre(s.quien))}`).join(', ')}.</p>`;
  }
  return c.secciones.map((s) => `
    <h3>Abogados de ${esc(nombre(s.quien))} <span class="meta">· ${esc(PERSONAJES[s.quien].rol)}</span></h3>
    ${s.pista ? `<p class="nota">Pista: ${esc(s.pista)}</p>` : ''}
    <ul>${Object.entries(s.opciones).map(([k, o]) => `<li><b>${CARTA[k] === 'admite' ? 'Admite' : 'Defiende'}:</b> ${esc(o.titulo)}</li>`).join('')}</ul>`).join('');
}

function votacion(paso) {
  const v = OPCIONES[paso.votacion];
  return `<p><b>${esc(v.pregunta)}</b></p><ul>${Object.entries(v.opciones).map(([k, o]) =>
    `<li><b>${k}) ${esc(o.titulo)}.</b> ${esc(o.texto)}</li>`).join('')}</ul>`;
}

let html = `
  <p class="sobre">Sociodrama · Técnicas de manejo de grupos</p>
  <h1>El deploy del viernes</h1>
  <table class="reparto">${['ANTONIO', ...ACTORES].map((k) => `<tr><td><b>${esc(nombre(k))}</b></td><td>${esc(PERSONAJES[k].rol)}</td></tr>`).join('')}</table>`;

let enEscena2 = false;
let enFinales = false;
for (const paso of PASOS) {
  const caso = paso.id.match(/^e2-c(\d+)-viernes$/);
  if (caso && !enEscena2) {
    enEscena2 = true;
    html += `<h2 class="salto">Escena 2 · El caso que salió de las cartas</h2><p class="nota">Se actúa solo el caso que coincide con las 3 cartas. Cada uno tiene el viernes, la madrugada y el lunes.</p>`;
  }
  if (/^f-/.test(paso.id) && !enFinales) {
    enFinales = true;
    html += `<h2 class="salto">Escena 3 · El final que ganó</h2><p class="nota">Se actúa solo el final de la solución que ganó. Sirve igual para los 8 casos.</p>`;
  }
  if (caso) html += `<h2 class="salto">${esc(tituloCaso(caso[1], paso.cuando))}</h2><p class="meta cond">${esc(condicion(paso.cuando))}</p>`;

  const titulo = paso.titulo.replace(/^Escena 2 · Caso \d+ · /, '');
  html += `<h3>${esc(titulo)}</h3>`;
  const meta = [paso.hora, !caso && !/^e2-c/.test(paso.id) && paso.cuando ? condicion(paso.cuando) : ''].filter(Boolean);
  if (meta.length) html += `<p class="meta">${meta.map(esc).join(' · ')}</p>`;
  if (paso.cronometro) html += cronometro(paso);
  if (paso.votacion) html += votacion(paso);
  html += paso.lineas.map((l) => linea(l, paso)).join('');
}

document.getElementById('guion').innerHTML = html;
