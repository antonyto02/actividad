import { PASOS, PERSONAJES, OPCIONES, lineasVisibles, turnos, indiceSiguiente, turnoLlamada, opcionesActitud } from '../guion.js';

const yo = (location.pathname.split('/').filter(Boolean).pop() || '').toUpperCase();
const esAntonio = yo === 'ANTONIO';

// La clave se pasa una sola vez por ?clave= y se guarda; luego la ruta queda limpia.
const params = new URLSearchParams(location.search);
if (params.has('clave')) {
  localStorage.setItem('clave', params.get('clave'));
  history.replaceState(null, '', location.pathname);
}
const clave = localStorage.getItem('clave') || '';

const $ = (s) => document.querySelector(s);
const nombre = (k) => PERSONAJES[k]?.nombre || k;
const tinta = (k) => PERSONAJES[k]?.tinta || '#777';
const av = (k) => `<span class="av" style="--t:${tinta(k)}">${nombre(k)[0]}</span>`;
const persona = PERSONAJES[yo];

if (!persona) {
  document.body.innerHTML = `<main class="sin-rol"><p>Abre tu link:</p>${Object.keys(PERSONAJES)
    .map((k) => `<a href="/${k.toLowerCase()}">${PERSONAJES[k].nombre}</a>`).join('')}</main>`;
  throw new Error('rol desconocido');
}

$('#nombre').innerHTML = `${av(yo)}${persona.nombre}`;
document.documentElement.style.setProperty('--tinta', persona.tinta);
document.title = `${persona.nombre} · Guion`;

// ---------------------------------------------------------------- campo para simular que trabajan
// Reyes y Jose escriben en su laptop e Idaly teclea en su iPad mientras leen lo que sigue.
// No se escribe nada: no es un input real, así que no se abre el teclado del iPad (se dibuja uno falso).
const tecleo = $('#tecleo');
const conTeclado = matchMedia('(hover: hover) and (pointer: fine)').matches; // laptop: sí · iPad o celular: no
// Celular: pantalla táctil chica (el lado corto mide menos de 600 px; un iPad mide 744 o más). En celular no aparece nada.
const esCelular = !conTeclado && Math.min(screen.width, screen.height) < 600;
const usaTecleo = !esAntonio && !esCelular;
// En el iPad se dibuja un teclado como el de iOS: las teclas se hunden al tocarlas, pero no escriben nada.
const FILAS_TECLADO = [
  [...'qwertyuiop', ['⌫', 1.5, 'gris']],
  [['', 0.4, 'hueco'], ...'asdfghjklñ', ['intro', 1.1, 'gris']],
  [['⇧', 1.25, 'gris'], ...'zxcvbnm,.', ['⇧', 1.25, 'gris']],
  [['.?123', 1.5, 'gris'], ['', 8.5], ['.?123', 1.5, 'gris']],
];
function dibujarTeclado() {
  tecleo.replaceChildren(...FILAS_TECLADO.map((fila) => {
    const div = document.createElement('div');
    div.className = 'fila';
    for (const t of fila) {
      const [texto, ancho = 1, tipo = ''] = Array.isArray(t) ? t : [t];
      const tecla = document.createElement('span');
      tecla.className = `tecla ${tipo}`;
      tecla.textContent = texto;
      tecla.style.flexGrow = ancho;
      div.append(tecla);
    }
    return div;
  }));
}

if (usaTecleo) {
  if (conTeclado) tecleo.querySelector('span').textContent = 'Escribe aquí';
  else dibujarTeclado();
  document.body.classList.toggle('tactil', !conTeclado);
  let quieto = 0;
  const escribiendo = () => {
    // Mientras teclean, el cursor deja de parpadear, como en un editor de verdad.
    tecleo.classList.add('escribiendo');
    clearTimeout(quieto);
    quieto = setTimeout(() => tecleo.classList.remove('escribiendo'), 600);
  };
  window.addEventListener('keydown', (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey || /^F\d{1,2}$/.test(ev.key) || ev.key === 'Escape') return; // atajos del navegador sí funcionan
    ev.preventDefault(); // no escribe nada ni mueve la página (la barra espaciadora tampoco)
    escribiendo();
  }, true);
  window.addEventListener('keyup', (ev) => { if (ev.key === ' ' || ev.key === 'Enter') ev.preventDefault(); }, true);
  tecleo.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    escribiendo();
    const tecla = ev.target.closest('.tecla:not(.hueco)');
    if (!tecla) return;
    tecla.classList.add('presionada');
    const soltar = (e) => {
      if (e.pointerId !== ev.pointerId) return;
      tecla.classList.remove('presionada');
      window.removeEventListener('pointerup', soltar);
      window.removeEventListener('pointercancel', soltar);
    };
    window.addEventListener('pointerup', soltar);
    window.addEventListener('pointercancel', soltar);
  });
}

// Solo aparece cuando los actores están actuando: no en las pausas, votaciones, narraciones ni en la llamada propia.
function actualizarTecleo() {
  const paso = PASOS[estado.i];
  const llamada = turnoLlamada(paso, estado.votos);
  const miLlamada = llamada.t?.quien === yo && estado.sub <= llamada.k && estado.llamada !== 'terminada';
  const actuan = !paso.congelado && !paso.votacion && !paso.cronometro
    && lineasVisibles(paso, estado.votos).some((l) => l.quien && l.quien !== 'ANTONIO');
  const ver = usaTecleo && actuan && !miLlamada;
  tecleo.hidden = !ver;
  document.body.classList.toggle('con-tecleo', ver);
}

const socket = io({ query: { p: yo } });
let estado = null;
let puedeControlar = false;
let ultimoEstadoVisible = '';

socket.on('connect', () => {
  $('#conexion').className = 'si';
  $('#conexion').title = 'Conectado';
  if (esAntonio) {
    socket.emit('verificar', clave, (ok) => {
      puedeControlar = ok;
      $('#controles').hidden = !ok;
      document.body.classList.toggle('con-controles', ok);
      if (estado) pintar();
    });
  }
});
socket.on('disconnect', () => {
  $('#conexion').className = 'no';
  $('#conexion').title = 'Sin conexión';
});
socket.on('estado', (e) => {
  estado = e;
  pintar();
});

// ---------------------------------------------------------------- utilidades
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');

// Turnos desde el actual: los que faltan del paso y, si se sabe, los del siguiente paso.
function proximos() {
  const paso = PASOS[estado.i];
  const lista = paso.cronometro ? [{ quien: '_pausa', tipo: 'pausa', texto: '' }] : turnos(paso, estado.votos).slice(estado.sub);
  const sig = indiceSiguiente(estado.i, estado.votos);
  if (sig != null && sig >= 0 && !PASOS[sig].cronometro) lista.push(...turnos(PASOS[sig], estado.votos));
  return lista;
}

// Marca en negritas las últimas palabras: es lo que hay que escuchar para entrar.
function conPie(texto, n = 5) {
  const palabras = texto.split(' ');
  if (palabras.length <= n) return `<strong>${esc(texto)}</strong>`;
  return `${esc(palabras.slice(0, -n).join(' '))} <strong>${esc(palabras.slice(-n).join(' '))}</strong>`;
}

// La carta que eligió la sección del que habla (si la línea depende de las cartas).
function eleccion(t) {
  const k = 'a' + t.quien;
  const o = t.cuando?.[k] && opcionesActitud(t.quien).find((x) => x.clave === t.cuando[k]);
  return o ? `<p class="eligio">Tu sección eligió: <b>${esc(o.titulo)}</b></p>` : '';
}

function textoTurno(t) {
  if (t.tipo === 'mimica') return '(mímica, sin hablar)';
  if (t.tipo === 'llamada') return t.texto ? `(al teléfono) ${t.texto}` : t.decirAntes ? `${t.decirAntes} (y contesta el teléfono)` : '(contesta el teléfono y cuelga)';
  return t.texto;
}

function lineaCue(t, { ahora = false, ultimo = false } = {}) {
  const base = textoTurno(t);
  const texto = t.tipo === 'mimica' ? base : ultimo ? conPie(base) : esc(base);
  return `<div class="pie${ahora ? ' en-curso' : ''}">${av(t.quien)}<div>
    <span class="quien">${nombre(t.quien)}${ahora ? '<em><i></i>Hablando ahora</em>' : ' · después'}</span>
    <p>${texto}</p></div></div>`;
}

function lineaPie(t) {
  const texto = esc(textoTurno(t));
  return `<div class="pie">${av(t.quien)}<div><span class="quien">${nombre(t.quien)}</span><p>${texto}</p></div></div>`;
}

function acotaciones(lista = []) {
  return lista.map((a) => `<p class="acotacion">(${esc(a)})</p>`).join('');
}

// ---------------------------------------------------------------- actor
// ---------------------------------------------------------------- llamada (la maneja el actor)
let pasoVisto = null;
let pasoDesde = 0;
let esperaLlamada = 0;

function pintarLlamada(paso, t) {
  const listo = Date.now() - pasoDesde >= (paso.overlay?.llamadaEn || 0);
  let html;
  let modo = 'ahora';
  if (estado.llamada === 'en-curso') {
    html = `<p class="etiqueta ahora">En llamada · Comercial Altavista</p>
      ${t.texto ? `<p class="entrada">Dile al cliente, con pausas como si lo escucharas:</p><p class="mi-linea">${esc(t.texto)}</p>` : ''}
      ${t.indicacion ? `<p class="mi-linea mimica">${esc(t.indicacion)}</p>` : ''}
      <button class="btn-llamada colgar" data-llamada="colgar">Colgar</button>`;
  } else if (t.modo === 'saliente') {
    html = `<p class="etiqueta ahora">Ahora tú</p>
      <p class="mi-linea">Llámale al cliente.</p>
      <button class="btn-llamada contestar" data-llamada="contestar">Llamar</button>`;
  } else if (!listo) {
    modo = 'prepara';
    html = `<p class="etiqueta">Prepárate</p>
      <p class="mi-linea en-espera">Va a sonar el teléfono en el proyector. Vas a contestar desde aquí.</p>
      ${t.decirAntes ? `<p class="entrada">Antes de contestar, le dices al equipo:</p><p class="mi-linea en-espera">${esc(t.decirAntes)}</p>` : ''}`;
  } else {
    html = `<p class="etiqueta ahora">Te está llamando</p>
      <p class="llama-quien">Comercial Altavista</p>
      ${t.decirAntes ? `<p class="entrada">Antes de contestar, dile al equipo:</p><p class="mi-linea">${esc(t.decirAntes)}</p>` : ''}
      <button class="btn-llamada contestar suena" data-llamada="contestar">Contestar</button>`;
  }
  $('#lineas').innerHTML = html;
  document.body.dataset.modo = modo;
}

function pintarActor() {
  const paso = PASOS[estado.i];
  if (paso.id !== pasoVisto) {
    pasoVisto = paso.id;
    pasoDesde = Date.now();
    clearTimeout(esperaLlamada);
    const ms = paso.overlay?.llamadaEn;
    if (ms) esperaLlamada = setTimeout(() => estado && pintar(), ms + 50);
  }
  const llamada = turnoLlamada(paso, estado.votos);
  if (llamada.t?.quien === yo && estado.sub <= llamada.k && estado.llamada !== 'terminada') {
    return pintarLlamada(paso, llamada.t);
  }
  const lista = proximos();
  const k = lista.findIndex((t) => t.quien === yo);
  let html;
  let marca;

  if (k === 0) {
    const t = lista[0];
    marca = `ahora-${estado.i}-${estado.sub}`;
    html = t.tipo === 'mimica'
      ? `<p class="etiqueta ahora">Ahora tú · mímica, sin hablar</p><p class="mi-linea mimica">${esc(t.texto)}</p>`
      : `<p class="etiqueta ahora">Ahora tú</p>${eleccion(t)}${acotaciones(t.acotaciones)}<p class="mi-linea">${esc(t.texto)}</p>${acotaciones(t.despues)}`;
  } else if (k > 0 && k <= 2) {
    const t = lista[k];
    marca = `prepara-${estado.i}-${estado.sub}`;
    const antes = lista[k - 1];
    const verbo = antes.tipo === 'pausa' ? 'Cuando Antonio retome la escena' : antes.tipo === 'mimica' ? 'Cuando termine la mímica de' : 'Cuando termine';
    html = `<p class="etiqueta">Te toca en</p><p class="numero">${k}</p>
      ${lista.slice(0, k).map((x, j) => (x.tipo === 'pausa' ? '' : lineaCue(x, { ahora: j === 0, ultimo: j === k - 1 }))).join('')}
      <p class="entrada">${verbo}${antes.tipo === 'pausa' ? '' : ' ' + nombre(antes.quien)}, ${t.tipo === 'mimica' || t.tipo === 'llamada' ? 'sigues tú:' : 'dices:'}</p>
      ${eleccion(t)}${t.tipo === 'mimica' ? '' : acotaciones(t.acotaciones)}
      <p class="mi-linea en-espera${t.tipo === 'mimica' ? ' mimica' : ''}">${t.tipo === 'llamada' ? 'Va a sonar el teléfono. Contestas desde aquí.' : esc(t.texto)}</p>`;
  } else {
    marca = paso.congelado ? 'congelado' : 'espera';
    const habla = !paso.congelado && lista[0] && lista[0].quien !== 'ANTONIO' ? lista[0].quien : null;
    // Si la escena cierra con una reacción de todos ("Los tres se miran"), la ven todos, no solo el último que habla.
    const reaccion = !paso.congelado && lista[0]?.despues?.length ? acotaciones(lista[0].despues) : '';
    html = `<p class="estado">${paso.congelado ? 'Breakpoint' : 'Espera'}</p>${paso.congelado ? '<p class="habla">En pausa. No te muevas.</p>' : ''}${habla ? `<p class="habla">${av(habla)}Habla ${nombre(habla)}</p>` : ''}${reaccion}`;
  }

  $('#lineas').innerHTML = html;
  document.body.dataset.modo = k === 0 ? 'ahora' : k > 0 && k <= 2 ? 'prepara' : paso.congelado ? 'congelado' : 'espera';
  if (marca.startsWith('prepara') && !ultimoEstadoVisible.startsWith('prepara') && navigator.vibrate) navigator.vibrate(60);
  ultimoEstadoVisible = marca;
}

// ---------------------------------------------------------------- Antonio
function pintarAntonio() {
  const paso = PASOS[estado.i];
  const notas = lineasVisibles(paso, estado.votos).filter((l) => l.tipo === 'nota');
  let html = '';

  if (paso.votacion && puedeControlar) {
    const voto = estado.votos[paso.votacion];
    const ops = OPCIONES[paso.votacion].opciones;
    html += `<p class="etiqueta">${voto ? `Ganó ${ops[voto].personaje ? ops[voto].titulo : voto}` : 'Cuenta manos y elige'}</p>
      <div class="votar">${Object.entries(ops).map(([k, o]) =>
        `<button data-voto="${k}" class="${voto === k ? 'activo' : ''}">${o.personaje ? o.titulo : k}</button>`).join('')}</div>`;
  }

  let filas;
  if (paso.cronometro) {
    filas = paso.cronometro.secciones.map((s, k) => ({
      quien: `${paso.cronometro.etiqueta} ${k + 1}`,
      texto: `${paso.overlay?.actitud ? 'Abogados' : 'Sección'} de ${nombre(s.quien)}` + (paso.overlay?.actitud && estado.votos['a' + s.quien] ? ` · ${opcionesActitud(s.quien).find((o) => o.clave === estado.votos['a' + s.quien]).titulo}` : ''),
      actitud: paso.overlay?.actitud && k === estado.sub ? s.quien : null,
      pk: s.quien,
      extra: k === estado.sub && s.pista ? s.pista : '',
      mia: true,
    }));
  } else {
    filas = turnos(paso, estado.votos).map((t) => ({
      quien: t.quien === 'ANTONIO' ? 'Tú' : nombre(t.quien) + (t.tipo === 'mimica' ? ' · mímica' : t.tipo === 'llamada' ? ' · llamada (la maneja él)' : ''),
      pk: t.quien,
      texto: textoTurno(t),
      parrafos: t.tipo === 'llamada' ? [textoTurno(t)] : t.parrafos,
      acot: [...(t.acotaciones || []), ...(t.despues || [])],
      mia: t.quien === 'ANTONIO',
    }));
  }

  html += `<ol class="turnos">${filas.map((f, k) => {
    const clase = [k < estado.sub ? 'dicha' : '', k === estado.sub ? 'actual' : '', f.mia ? 'mia' : ''].join(' ');
    return `<li class="${clase}" style="--t:${tinta(f.pk)}">
      <span class="marca">${nombre(f.pk)[0]}</span>
      <div><span class="quien">${esc(f.quien)}</span>${(f.parrafos || [f.texto]).map((x) => `<p>${esc(x)}</p>`).join('')}
      ${(f.acot || []).map((x) => `<p class="acotacion">(${esc(x)})</p>`).join('')}
      ${f.extra ? `<p class="nota">${esc(f.extra)}</p>` : ''}
      ${f.actitud ? `<div class="actitud-botones">${opcionesActitud(f.actitud).map((o) =>
        `<button data-actitud="${o.clave}" data-quien="${f.actitud}" class="${estado.votos['a' + f.actitud] === o.clave ? 'activo' : ''}"><b>${o.letra}</b> ${esc(o.titulo)}</button>`).join('')}</div>` : ''}</div>
      ${f.actitud ? '' : `<button class="check" data-k="${k}" aria-label="Palomear">${k < estado.sub ? '✓' : ''}</button>`}
    </li>`;
  }).join('')}</ol>`;

  html += notas.map((n) => `<p class="nota">${esc(n.texto)}</p>`).join('');
  $('#lineas').innerHTML = html;
  document.querySelector('.turnos li.actual')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function pintar() {
  $('#escena').textContent = PASOS[estado.i].titulo;
  if (esAntonio) return pintarAntonio();
  pintarActor();
  actualizarTecleo();
}

// ---------------------------------------------------------------- controles (solo Antonio)
document.addEventListener('click', (ev) => {
  const boton = ev.target.closest('[data-llamada]');
  if (boton) return socket.emit('control', { accion: boton.dataset.llamada });
  if (!puedeControlar) return;
  const check = ev.target.closest('.check');
  if (check) return socket.emit('control', { clave, accion: 'palomear', k: Number(check.dataset.k) });
  const act = ev.target.closest('[data-actitud]');
  if (act) return socket.emit('control', { clave, accion: 'actitud', quien: act.dataset.quien, opcion: act.dataset.actitud });
  const voto = ev.target.closest('[data-voto]');
  if (voto) return socket.emit('control', { clave, accion: 'votar', votacion: PASOS[estado.i].votacion, opcion: voto.dataset.voto });
  const accion = ev.target.closest('[data-accion]');
  if (accion) socket.emit('control', { clave, accion: accion.dataset.accion });
});

// ---------------------------------------------------------------- pantalla encendida, sin avisos (solo funciona con https)
let candado = null;
async function mantenerEncendida() {
  try {
    candado = await navigator.wakeLock.request('screen');
  } catch {
    candado = null;
  }
}
if ('wakeLock' in navigator) {
  mantenerEncendida();
  window.addEventListener('pointerdown', () => { if (!candado) mantenerEncendida(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && candado) mantenerEncendida();
  });
}
