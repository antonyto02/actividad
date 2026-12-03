// Sonidos sintetizados con Web Audio. No usa archivos.
let ctx = null;
let maestro = null;

export function activarAudio() {
  if (ctx) return;
  ctx = new AudioContext();
  maestro = ctx.createGain();
  maestro.gain.value = 0.6;
  maestro.connect(ctx.destination);
  ambiente();
}

function tono({ frecuencia, tipo = 'sine', inicio = 0, duracion = 0.2, volumen = 0.3, hasta = null }) {
  if (!ctx) return;
  const t0 = ctx.currentTime + inicio;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = tipo;
  osc.frequency.setValueAtTime(frecuencia, t0);
  if (hasta) osc.frequency.exponentialRampToValueAtTime(hasta, t0 + duracion);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(volumen, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duracion);
  osc.connect(g).connect(maestro);
  osc.start(t0);
  osc.stop(t0 + duracion + 0.05);
}

// Mensaje de chat
export const pop = () => tono({ frecuencia: 880, hasta: 1320, duracion: 0.09, volumen: 0.12 });

// Congelados: golpe grave
export function congelar() {
  tono({ frecuencia: 160, hasta: 40, tipo: 'sine', duracion: 0.7, volumen: 0.55 });
  tono({ frecuencia: 1200, hasta: 200, tipo: 'triangle', duracion: 0.35, volumen: 0.06 });
}

// Fin de cronómetro
export function fin() {
  tono({ frecuencia: 660, duracion: 0.18, volumen: 0.25 });
  tono({ frecuencia: 440, inicio: 0.2, duracion: 0.35, volumen: 0.25 });
}

// Últimos segundos
export const tic = () => tono({ frecuencia: 1000, tipo: 'square', duracion: 0.03, volumen: 0.05 });

// Opción elegida
export function elegir() {
  tono({ frecuencia: 523, duracion: 0.15, volumen: 0.2 });
  tono({ frecuencia: 784, inicio: 0.1, duracion: 0.3, volumen: 0.2 });
}

// Alerta de error
export const alerta = () => tono({ frecuencia: 740, tipo: 'triangle', duracion: 0.14, volumen: 0.12 });

// Teléfono sonando. Devuelve una función para detenerlo.
export function timbre() {
  if (!ctx) return () => {};
  let activo = true;
  const sonar = () => {
    if (!activo) return;
    for (let k = 0; k < 2; k++) {
      for (let r = 0; r < 10; r++) {
        tono({ frecuencia: 1300, tipo: 'sine', inicio: k * 0.5 + r * 0.04, duracion: 0.035, volumen: 0.09 });
        tono({ frecuencia: 1650, tipo: 'sine', inicio: k * 0.5 + r * 0.04 + 0.02, duracion: 0.035, volumen: 0.07 });
      }
    }
    setTimeout(sonar, 2600);
  };
  sonar();
  return () => { activo = false; };
}

// ---------------------------------------------------------------- ruido (teclas, whoosh, ambiente)
let ruidoBuf = null;
function ruido() {
  if (!ruidoBuf) {
    ruidoBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = ruidoBuf.getChannelData(0);
    let ultimo = 0;
    for (let i = 0; i < d.length; i++) {
      const blanco = Math.random() * 2 - 1;
      ultimo = (ultimo + 0.02 * blanco) / 1.02; // ruido café, más suave
      d[i] = ultimo * 3.5;
    }
  }
  return ruidoBuf;
}

function rafaga({ inicio = 0, duracion = 0.05, volumen = 0.1, filtro = 'bandpass', frecuencia = 2000, q = 1, hasta = null }) {
  if (!ctx) return;
  const t0 = ctx.currentTime + inicio;
  const src = ctx.createBufferSource();
  src.buffer = ruido();
  src.playbackRate.value = 1 + Math.random() * 0.4;
  const f = ctx.createBiquadFilter();
  f.type = filtro;
  f.frequency.setValueAtTime(frecuencia, t0);
  if (hasta) f.frequency.exponentialRampToValueAtTime(hasta, t0 + duracion);
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(volumen, t0 + Math.min(0.01, duracion / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duracion);
  src.connect(f).connect(g).connect(maestro);
  src.start(t0, Math.random());
  src.stop(t0 + duracion + 0.05);
}

// Tecla de teclado mecánico suave
export const tecla = () => rafaga({ duracion: 0.035, volumen: 0.22, frecuencia: 2600 + Math.random() * 1400, q: 2.5 });

// Línea de salida en la terminal
export const linea = () => tono({ frecuencia: 1760, tipo: 'sine', duracion: 0.05, volumen: 0.05 });

// Éxito: acorde corto
export function exito() {
  tono({ frecuencia: 659, duracion: 0.35, volumen: 0.16 });
  tono({ frecuencia: 988, inicio: 0.09, duracion: 0.5, volumen: 0.14 });
}

// Cambio de escena: soplido suave
export const transicion = () => rafaga({ duracion: 1.1, volumen: 0.35, filtro: 'lowpass', frecuencia: 300, hasta: 3200, q: 0.8 });

// Aparece la hora: campana grave
export function campana() {
  tono({ frecuencia: 196, duracion: 2.4, volumen: 0.18 });
  tono({ frecuencia: 392, duracion: 1.8, volumen: 0.07 });
  tono({ frecuencia: 587, inicio: 0.02, duracion: 1.2, volumen: 0.03 });
}

// Entrada de un elemento (nombres, opciones, pasos)
const NOTAS = [523, 587, 659, 784, 880];
export const nota = (n = 0, inicio = 0) => tono({ frecuencia: NOTAS[n % NOTAS.length], inicio, duracion: 0.5, volumen: 0.09 });

// Pantallas grandes (título, pregunta, cierre): acorde que crece
export function amplio(inicio = 0) {
  if (!ctx) return;
  for (const [f, v] of [[220, 0.08], [330, 0.05], [440, 0.04], [554, 0.025]]) {
    const t0 = ctx.currentTime + inicio;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = f;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(v, t0 + 0.8);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 3.2);
    osc.connect(g).connect(maestro);
    osc.start(t0);
    osc.stop(t0 + 3.3);
  }
}

// Alarma que sube cuando se disparan los errores
export function subida() {
  tono({ frecuencia: 180, hasta: 520, tipo: 'sawtooth', duracion: 2.2, volumen: 0.05 });
  tono({ frecuencia: 90, hasta: 260, tipo: 'sine', duracion: 2.2, volumen: 0.12 });
}

// Ambiente de oficina muy bajito, siempre de fondo
let ambienteGain = null;
export function ambiente() {
  if (!ctx || ambienteGain) return;
  const src = ctx.createBufferSource();
  src.buffer = ruido();
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 420;
  ambienteGain = ctx.createGain();
  ambienteGain.gain.setValueAtTime(0, ctx.currentTime);
  ambienteGain.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 3);
  src.connect(f).connect(ambienteGain).connect(maestro);
  src.start();
  // zumbido eléctrico leve
  const hum = ctx.createOscillator();
  const hg = ctx.createGain();
  hum.frequency.value = 60;
  hg.gain.value = 0.006;
  hum.connect(hg).connect(maestro);
  hum.start();
}

// Tono de "llamando" (saliente). Devuelve una función para detenerlo.
export function tonoLlamando() {
  if (!ctx) return () => {};
  let activo = true;
  const sonar = () => {
    if (!activo) return;
    tono({ frecuencia: 425, duracion: 1.0, volumen: 0.07 });
    setTimeout(sonar, 2000);
  };
  sonar();
  return () => { activo = false; };
}

// Colgar
export function colgar() {
  tono({ frecuencia: 480, duracion: 0.12, volumen: 0.1 });
  tono({ frecuencia: 380, inicio: 0.15, duracion: 0.2, volumen: 0.1 });
}
