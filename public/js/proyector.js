import { PASOS, opcionesActitud } from '../guion.js';
import { crearOficina } from './escena3d.js';
import { crearOverlay } from './overlays.js';
import { activarAudio, transicion, campana } from './audio.js';

// La clave se pasa una sola vez por ?clave= y se guarda; luego la ruta queda limpia.
const params = new URLSearchParams(location.search);
if (params.has('clave')) {
  localStorage.setItem('clave', params.get('clave'));
  history.replaceState(null, '', location.pathname);
}
const clave = localStorage.getItem('clave') || '';
const socket = io({ query: { p: 'proyector' } });
const oficina = crearOficina(document.getElementById('escena'));
const capa = document.getElementById('capa');
const horaEl = document.getElementById('hora');

let puedeControlar = false;
let estado = null;
let pasoId = null;
let overlay = null;

const control = (accion, extra = {}) => {
  if (!puedeControlar) return;
  socket.emit('control', { clave, accion, ...extra });
};
const ctx = {
  control,
  get puedeControlar() { return puedeControlar; },
};

socket.on('connect', () => {
  socket.emit('verificar', clave, (ok) => { puedeControlar = ok; });
});

socket.on('estado', (e) => {
  estado = e;
  pintar();
});

// ---------------------------------------------------------------- pintar
function pintar() {
  const paso = PASOS[estado.i];
  oficina.modo(paso.escena.modo);
  oficina.camara(paso.escena.camara);
  oficina.congelar(!!paso.congelado);
  document.body.classList.toggle('congelado', !!paso.congelado);
  document.body.dataset.overlay = paso.overlay?.tipo || 'ninguno';

  // hora tipo subtítulo de película
  const textoHora = paso.hora || '';
  if (horaEl.dataset.texto !== textoHora) {
    horaEl.dataset.texto = textoHora;
    horaEl.classList.remove('visible');
    if (textoHora) {
      setTimeout(() => {
        horaEl.textContent = textoHora;
        horaEl.classList.add('visible');
        campana();
      }, 350);
    }
  }

  if (paso.id !== pasoId) {
    if (pasoId && paso.overlay?.tipo !== 'congelados') transicion();
    pasoId = paso.id;
    if (overlay) {
      const viejo = overlay;
      viejo.destruir();
      viejo.el.classList.add('saliendo');
      setTimeout(() => viejo.el.remove(), 600);
    }
    overlay = crearOverlay(paso, estado, ctx);
    if (overlay) capa.append(overlay.el);
  }
  overlay?.actualizar(estado);
}

// El audio del navegador se activa con la primera tecla o clic.
window.addEventListener('pointerdown', activarAudio);

// ---------------------------------------------------------------- teclado
let reiniciarArmado = 0;
window.addEventListener('keydown', (ev) => {
  activarAudio();
  if (!estado) return;
  const paso = PASOS[estado.i];
  const k = ev.key.toLowerCase();
  if (['arrowright', ' ', 'pagedown', 'enter'].includes(k)) {
    ev.preventDefault();
    control('siguiente');
  } else if (['arrowleft', 'pageup', 'backspace'].includes(k)) {
    ev.preventDefault();
    control('anterior');
  } else if (['a', 'b', 'c'].includes(k) && paso.overlay?.actitud) {
    const quien = paso.cronometro.secciones[estado.sub].quien;
    const o = opcionesActitud(quien)['abc'.indexOf(k)];
    if (o) control('actitud', { quien, opcion: o.clave });
  } else if (['a', 'b', 'c', 'd'].includes(k) && paso.votacion) {
    control('votar', { votacion: paso.votacion, opcion: k.toUpperCase() });
  } else if (k === 'f') {
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  } else if (k === 'r') {
    // R dos veces seguidas para reiniciar
    if (Date.now() - reiniciarArmado < 1500) control('reiniciar');
    reiniciarArmado = Date.now();
  }
});
