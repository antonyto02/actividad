// Capas animadas que se ponen encima de la oficina 3D.
// Cada tipo devuelve { el, actualizar(estado), destruir() }.
import { PERSONAJES, OPCIONES, lineasVisibles, opcionesActitud } from '../guion.js';
import * as audio from './audio.js';

const h = (tag, clase = '', html = '') => {
  const el = document.createElement(tag);
  if (clase) el.className = clase;
  if (html) el.innerHTML = html;
  return el;
};

const CLIENTE = { nombre: 'Comercial Altavista', iniciales: 'CA' };

// ---------------------------------------------------------------- llamada (se usa sola o dentro de otras)
// Entrante: suena hasta que Idaly contesta en su celular. Saliente: aparece cuando Idaly llama.
function crearLlamada({ saliente = false } = {}) {
  const el = h('div', 'llamada' + (saliente ? ' saliente oculta' : ''));
  el.innerHTML = `
    <div class="llamada-avatar"><span>${CLIENTE.iniciales}</span><i></i><i></i></div>
    <div class="llamada-texto">
      <small>${saliente ? 'Llamando…' : 'Llamada entrante'}</small>
      <strong>${CLIENTE.nombre}</strong>
      <span>Cliente</span>
    </div>
    <div class="llamada-botones"><b class="rechazar"></b><b class="aceptar"></b></div>`;
  const estadoTxt = el.querySelector('small');
  let detenerTimbre = saliente ? () => {} : audio.timbre();
  let fase = 'sonando';
  let reloj = 0;
  let espera = 0;

  const enCurso = () => {
    el.classList.remove('oculta');
    el.classList.add('en-curso');
    const inicio = Date.now();
    const tic = () => {
      const s = Math.floor((Date.now() - inicio) / 1000);
      estadoTxt.textContent = `En llamada · ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    };
    tic();
    reloj = setInterval(tic, 500);
  };

  return {
    el,
    actualizar(estado) {
      if (estado.llamada === 'en-curso' && fase === 'sonando') {
        fase = 'en-curso';
        detenerTimbre();
        if (saliente) {
          el.classList.remove('oculta');
          detenerTimbre = audio.tonoLlamando();
          espera = setTimeout(() => { detenerTimbre(); audio.pop(); enCurso(); }, 3000);
        } else {
          audio.pop();
          enCurso();
        }
      } else if (estado.llamada === 'terminada' && fase !== 'terminada') {
        fase = 'terminada';
        detenerTimbre();
        clearTimeout(espera);
        clearInterval(reloj);
        el.classList.remove('oculta', 'en-curso');
        el.classList.add('terminada');
        estadoTxt.textContent = 'Llamada finalizada';
        audio.colgar();
      }
    },
    destruir() {
      detenerTimbre();
      clearTimeout(espera);
      clearInterval(reloj);
    },
  };
}

// ---------------------------------------------------------------- tipos
const TIPOS = {
  titulo() {
    const el = h('div', 'ov ov-titulo', `
      <p class="sobre">Sociodrama</p>
      <h1>El deploy del viernes</h1>
      <p class="bajo">Técnicas de manejo de grupos</p>`);
    audio.amplio(0.3);
    return { el };
  },

  reparto() {
    const el = h('div', 'ov ov-reparto');
    el.innerHTML = ['IDALY', 'JOSE', 'REYES'].map((k, n) => {
      const p = PERSONAJES[k];
      return `<div class="persona" style="--c:${p.color}; --n:${n}"><strong>${p.nombre}</strong><span>${p.rol}</span></div>`;
    }).join('');
    [0, 1, 2].forEach((n) => audio.nota(n, 0.15 + n * 0.15));
    return { el };
  },

  chat(paso) {
    const el = h('div', 'ov ov-chat');
    el.innerHTML = `
      <div class="chat-cabecera">
        <div class="chat-icono">ED</div>
        <div><strong>${paso.overlay.grupo}</strong><small>Idaly, Jose, Reyes</small></div>
      </div>
      <div class="chat-lista"></div>`;
    const lista = el.querySelector('.chat-lista');
    let mostrados = -1;
    let espera = null;

    const burbuja = (l) => {
      const p = PERSONAJES[l.quien];
      const b = h('div', 'msg');
      b.style.setProperty('--c', p.color);
      b.innerHTML = `<b>${p.nombre}</b><p>${l.texto}</p><time>${l.hora || ''}</time>`;
      return b;
    };

    return {
      el,
      actualizar(estado) {
        const msgs = lineasVisibles(paso, estado.votos).filter((l) => l.tipo === 'linea');
        const objetivo = Math.min(estado.sub, msgs.length - 1);
        if (objetivo < mostrados) {
          lista.innerHTML = '';
          mostrados = -1;
        }
        clearTimeout(espera);
        lista.querySelector('.escribiendo')?.remove();
        while (mostrados < objetivo - 1) lista.append(burbuja(msgs[++mostrados]));
        if (mostrados < objetivo) {
          const l = msgs[++mostrados];
          const esc = h('div', 'msg escribiendo', `<b>${PERSONAJES[l.quien].nombre}</b><p><i></i><i></i><i></i></p>`);
          esc.style.setProperty('--c', PERSONAJES[l.quien].color);
          lista.append(esc);
          espera = setTimeout(() => {
            esc.replaceWith(Object.assign(burbuja(l), { className: 'msg nuevo' }));
            audio.pop();
            lista.scrollTop = lista.scrollHeight;
          }, 650);
        }
        lista.scrollTop = lista.scrollHeight;
      },
      destruir: () => clearTimeout(espera),
    };
  },

  terminal(paso) {
    const ok = paso.overlay.variante === 'ok';
    const guion = ok
      ? [
          { cmd: 'npm test' },
          { out: '✓ 86 pruebas pasaron · 0 omitidas', c: 'ok' },
          { cmd: 'git log -1 --format="%an · revisado por %cn"' },
          { out: 'Reyes · revisado por Jose', c: 'tenue' },
          { cmd: './deploy.sh produccion' },
          { out: '→ subiendo módulo de cupones…', c: 'tenue', espera: 1300 },
          { out: '✓ Desplegado en producción · sin errores', c: 'ok grande' },
        ]
      : [
          { cmd: 'git pull origin main' },
          { out: 'Ya está actualizado.', c: 'tenue' },
          { cmd: 'npm run build' },
          { out: '✓ 214 módulos compilados (3.2 s)', c: 'ok' },
          { cmd: 'npm test' },
          { out: '✓ 74 pruebas pasaron', c: 'ok' },
          { out: '⚠ 12 pruebas omitidas: módulo de pagos', c: 'aviso' },
          { cmd: './deploy.sh produccion' },
          { out: '→ subiendo módulo de descuentos…', c: 'tenue', espera: 1300 },
          { out: '✓ Desplegado en producción · viernes 17:30', c: 'ok grande' },
        ];
    const el = h('div', 'ov ov-terminal', `
      <div class="term-ventana">
        <div class="term-barra"><i></i><i></i><i></i><span>deploy — produccion</span></div>
        <pre class="term-cuerpo"></pre>
      </div>`);
    const cuerpo = el.querySelector('.term-cuerpo');
    const timers = [];
    let llamada = null;
    let ultimo = null;
    let t = 500;
    const prog = (fn, ms) => timers.push(setTimeout(fn, ms));

    for (const paso2 of guion) {
      if (paso2.cmd) {
        const linea = h('div', 'cmd');
        prog(() => cuerpo.append(linea), t);
        for (let k = 0; k <= paso2.cmd.length; k++) {
          const texto = paso2.cmd.slice(0, k);
          prog(() => {
            linea.innerHTML = `<span class="prompt">$</span> ${texto}<span class="cursor"></span>`;
            if (k > 0) audio.tecla();
          }, t + k * 32);
        }
        t += paso2.cmd.length * 32 + 380;
        prog(() => { linea.querySelector('.cursor')?.remove(); }, t);
      } else {
        t += paso2.espera || 260;
        prog(() => {
          cuerpo.append(h('div', 'out ' + paso2.c, paso2.out));
          paso2.c.includes('grande') ? audio.exito() : paso2.c === 'aviso' ? audio.alerta() : audio.linea();
        }, t);
      }
    }
    if (paso.overlay.llamada) {
      prog(() => {
        llamada = crearLlamada();
        el.append(llamada.el);
        el.classList.add('con-llamada');
        if (ultimo) llamada.actualizar(ultimo);
      }, paso.overlay.llamadaEn ?? t + 2200);
    }
    return {
      el,
      actualizar(estado) { ultimo = estado; llamada?.actualizar(estado); },
      destruir: () => { timers.forEach(clearTimeout); llamada?.destruir(); },
    };
  },

  alertas(paso) {
    const resuelto = paso.overlay.variante === 'resuelto';
    // Hora en que quedó corregido (cambia según el caso) y si hubo pruebas o no.
    const [hh, mm] = (paso.overlay.hora || '3:00').split(':').map(Number);
    const horaEvento = (k) => `${hh}:${String(mm + k).padStart(2, '0')}`;
    const conPruebas = paso.overlay.pruebas !== false;
    const el = h('div', 'ov ov-alertas' + (resuelto ? ' resuelto' : ''), `
      <div class="panel">
        <div class="panel-cabecera">
          <span>Monitoreo · Pagos</span>
          <em><i></i>${resuelto ? `Resuelto · sábado ${horaEvento(0)} a. m.` : 'Incidente activo'}</em>
        </div>
        <div class="panel-cuerpo">
          <div class="metrica">
            <small>Cobros duplicados</small>
            <strong>0</strong>
            <canvas width="1100" height="380"></canvas>
          </div>
          <ul class="eventos"></ul>
        </div>
      </div>`);
    const num = el.querySelector('strong');
    const lista = el.querySelector('.eventos');
    const cv = el.querySelector('canvas');
    const g = cv.getContext('2d');
    const timers = [];
    let raf = 0;
    let llamada = null;
    let ultimo = null;
    const t0 = performance.now();
    const total = 1284;

    const serie = (x) => {
      // x de 0 a 1; antes de 0.35 todo tranquilo, luego se dispara
      if (resuelto) return x < 0.4 ? 0.85 - x * 0.4 : Math.max(0.03, 0.7 * Math.exp(-(x - 0.4) * 9));
      return x < 0.35 ? 0.04 + Math.sin(x * 40) * 0.01 : Math.min(0.95, 0.04 + (x - 0.35) * 2.6 + Math.sin(x * 60) * 0.04);
    };

    const dibujar = (ahora) => {
      const p = Math.min((ahora - t0) / 7000, 1);
      const W = cv.width;
      const H = cv.height;
      g.clearRect(0, 0, W, H);
      g.strokeStyle = 'rgba(43,40,36,0.08)';
      g.lineWidth = 1;
      for (let y = 0; y < H; y += 76) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      const color = resuelto ? '#3f7f58' : '#a9483f';
      const pasos = 120;
      g.beginPath();
      for (let k = 0; k <= pasos * p; k++) {
        const x = k / pasos;
        const y = H - serie(x) * H * 0.92 - 6;
        k === 0 ? g.moveTo(x * W, y) : g.lineTo(x * W, y);
      }
      g.strokeStyle = color;
      g.lineWidth = 5;
      g.stroke();
      g.lineTo(p * W, H);
      g.lineTo(0, H);
      g.closePath();
      const grad = g.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, resuelto ? 'rgba(63,127,88,0.14)' : 'rgba(169,72,63,0.14)');
      grad.addColorStop(1, 'rgba(232,227,218,0)');
      g.fillStyle = grad;
      g.fill();
      const n = resuelto ? Math.round(total * (1 - Math.min(p * 1.6, 1))) : Math.round(total * Math.max(0, (p - 0.35) / 0.65) ** 1.4);
      num.textContent = n.toLocaleString('es-MX');
      if (p < 1) raf = requestAnimationFrame(dibujar);
    };
    raf = requestAnimationFrame(dibujar);
    timers.push(setTimeout(() => (resuelto ? audio.exito() : audio.subida()), resuelto ? 600 : 2300));

    const eventos = resuelto
      ? ['✓ Corrección desplegada', '✓ 1,284 cobros reembolsados', conPruebas ? '✓ Pruebas de pagos completas' : '⚠ Pagos sin pruebas', '✓ Cliente notificado']
      : Array.from({ length: 9 }, (_, k) => `<b>ERROR</b> pago #${48213 + k * 37} cobrado 2×`);
    eventos.forEach((txt, k) => {
      timers.push(setTimeout(() => {
        const clase = !resuelto ? 'error' : txt.startsWith('⚠') ? 'aviso' : 'ok';
        const li = h('li', clase, `<time>${resuelto ? horaEvento(k) : '18:1' + (4 + Math.floor(k / 4)) + ':' + String(12 + k * 5).padStart(2, '0')}</time>${txt}`);
        lista.prepend(li);
        if (lista.children.length > 6) lista.lastChild.remove();
        resuelto ? audio.nota(k) : audio.alerta();
      }, (resuelto ? 900 : 2600) + k * (resuelto ? 900 : 520)));
    });

    if (paso.overlay.llamada) {
      timers.push(setTimeout(() => {
        llamada = crearLlamada();
        el.append(llamada.el);
        el.classList.add('con-llamada');
        if (ultimo) llamada.actualizar(ultimo);
      }, paso.overlay.llamadaEn ?? 6500));
    }
    return {
      el,
      actualizar(estado) { ultimo = estado; llamada?.actualizar(estado); },
      destruir: () => { timers.forEach(clearTimeout); cancelAnimationFrame(raf); llamada?.destruir(); },
    };
  },

  llamada(paso) {
    const el = h('div', 'ov ov-llamada');
    const l = crearLlamada({ saliente: paso.overlay.saliente });
    el.append(l.el);
    return { el, actualizar: l.actualizar, destruir: l.destruir };
  },

  congelados() {
    const el = h('div', 'ov ov-congelados', '<div class="bp"><strong>Breakpoint</strong></div>');
    audio.congelar();
    return { el };
  },

  cronometro(paso, _estado, ctx) {
    const c = paso.cronometro;
    const act = paso.overlay.actitud ? OPCIONES.actitud : null;
    const el = h('div', 'ov ov-crono' + (act ? ' con-actitud' : ''), `
      <small class="etiqueta">${c.etiqueta}</small>
      <h2></h2>
      <p class="rol"></p>
      ${act ? `<p class="pregunta-actitud">${act.pregunta}</p><div class="actitudes"></div>` : ''}
      <ol class="turnos">${c.secciones.map((s) => `<li style="--c:${PERSONAJES[s.quien].color}">${PERSONAJES[s.quien].nombre}</li>`).join('')}</ol>`);
    const cajaActitudes = el.querySelector('.actitudes');
    let cajas = [];
    const titulo = el.querySelector('h2');
    const rol = el.querySelector('.rol');
    const dig = el.querySelector('.digitos');
    const barra = el.querySelector('.barra i');
    const turnos = [...el.querySelectorAll('.turnos li')];
    let raf = 0;
    let inicio = 0;
    let seccion = -1;
    let ultimoSegundo = null;

    const tic = (ahora) => {
      const resta = Math.max(0, c.segundos - (ahora - inicio) / 1000);
      const s = Math.ceil(resta);
      dig.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      barra.style.transform = `scaleX(${resta / c.segundos})`;
      el.classList.toggle('poco', resta <= 5 && resta > 0);
      if (s !== ultimoSegundo) {
        if (s <= 5 && s > 0) audio.tic();
        if (s === 0) { audio.fin(); el.classList.add('fin'); }
        ultimoSegundo = s;
      }
      if (resta > 0) raf = requestAnimationFrame(tic);
    };

    return {
      el,
      actualizar(estado) {
        if (act && estado.sub !== seccion) {
          const quien = c.secciones[estado.sub].quien;
          cajaActitudes.innerHTML = opcionesActitud(quien)
            .map((o, n) => `<div data-k="${o.clave}" style="--n:${n}"><span>${o.letra}</span><strong>${o.titulo}</strong></div>`).join('');
          cajas = [...cajaActitudes.children];
          if (ctx.puedeControlar) {
            cajaActitudes.classList.add('controlable');
            cajas.forEach((d) => d.addEventListener('click', () => ctx.control('actitud', { quien, opcion: d.dataset.k })));
          }
        }
        if (act) {
          const elegida = estado.votos['a' + c.secciones[estado.sub]?.quien];
          if (estado.sub === seccion && elegida && !el.classList.contains('elegida')) audio.elegir();
          el.classList.toggle('elegida', !!elegida && estado.sub === seccion);
          cajas.forEach((d) => d.classList.toggle('activa', d.dataset.k === elegida));
        }
        if (estado.sub === seccion) return;
        seccion = estado.sub;
        el.classList.remove('elegida');
        const s = c.secciones[seccion];
        const p = PERSONAJES[s.quien];
        el.style.setProperty('--c', p.color);
        // En las defensas son abogados; en las propuestas ya son el equipo.
        titulo.textContent = `${act ? 'Abogados' : 'Sección'} de ${p.nombre}`;
        rol.textContent = p.rol;
        turnos.forEach((li, k) => { li.className = k < seccion ? 'hecho' : k === seccion ? 'actual' : ''; });
        el.classList.remove('fin', 'poco');
        titulo.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: 'ease-out' });
        audio.nota(seccion);
        cancelAnimationFrame(raf);
        inicio = performance.now();
        ultimoSegundo = null;
      },
      destruir: () => cancelAnimationFrame(raf),
    };
  },

  votacion(paso, _estado, ctx) {
    const v = OPCIONES[paso.votacion];
    const antes = paso.overlay.antes; // frase que sale sola 3 segundos antes de las cartas
    const el = h('div', `ov ov-votacion${antes ? ' con-antes' : ''}`, `
      ${antes ? `<h2 class="antes">${antes}</h2>` : ''}
      <h2>${v.pregunta}</h2>
      <div class="opciones">${Object.entries(v.opciones).map(([letra, o], n) => `
        <button class="opcion" data-letra="${letra}" style="--n:${n}${o.personaje ? `; --pc:${PERSONAJES[o.personaje].color}` : ''}">
          <span class="letra">${letra}</span>
          <strong${o.personaje ? ' class="personaje"' : ''}>${o.titulo}</strong>
          ${paso.votacion === 'v3' ? '<em class="sello">✓ Culpable</em>' : ''}
          <p>${o.texto}</p>
        </button>`).join('')}</div>`);
    const botones = [...el.querySelectorAll('.opcion')];
    const sonarCartas = () => [0, 1, 2].forEach((n) => audio.nota(n + 1, 0.2 + n * 0.15));
    let espera = 0;
    if (antes) {
      audio.amplio(0.2);
      espera = setTimeout(() => { el.classList.remove('con-antes'); sonarCartas(); }, 3000);
    } else {
      sonarCartas();
    }
    if (ctx.puedeControlar) {
      el.classList.add('controlable');
      botones.forEach((b) => b.addEventListener('click', () => ctx.control('votar', { votacion: paso.votacion, opcion: b.dataset.letra })));
    }
    let elegida = null;
    return {
      el,
      actualizar(estado) {
        const voto = estado.votos[paso.votacion];
        if (voto === elegida) return;
        elegida = voto;
        el.classList.toggle('resuelta', !!voto);
        botones.forEach((b) => b.classList.toggle('elegida', b.dataset.letra === voto));
        if (voto) audio.elegir();
      },
      destruir: () => clearTimeout(espera),
    };
  },

  pregunta(paso) {
    const el = h('div', 'ov ov-pregunta', `<h2>${paso.overlay.texto}</h2>
      <div class="nombres">${['IDALY', 'JOSE', 'REYES'].map((k, n) => `<span style="--c:${PERSONAJES[k].color}; --n:${n}">${PERSONAJES[k].nombre}</span>`).join('')}</div>`);
    audio.amplio(0.2);
    [0, 1, 2].forEach((n) => audio.nota(n, 1 + n * 0.2));
    return { el };
  },

  cierre(_paso, estado) {
    const culpado = OPCIONES.v3.opciones[estado?.votos?.v3]?.personaje;
    const el = h('div', 'ov ov-cierre', `
      <h2><span>No había un culpable.</span><span>Había tres perspectivas.</span></h2>
      <ul>
        <li style="--c:${PERSONAJES.IDALY.color}"><b>Idaly</b> protegió los trabajos</li>
        <li style="--c:${PERSONAJES.REYES.color}"><b>Reyes</b> hizo lo que pudo con lo que le dieron</li>
        <li style="--c:${PERSONAJES.JOSE.color}"><b>Jose</b> cuidó sus límites y avisó a tiempo</li>
      </ul>`);
    audio.amplio(0.2);
    audio.amplio(2.2);
    [0, 1, 2].forEach((n) => audio.nota(n, 4 + n * 0.3));
    return { el };
  },

  pasos() {
    const el = h('div', 'ov ov-pasos', `
      <p class="sobre">Sociodrama</p>
      <div class="tres">
        <div><span>1</span><strong>Planeación</strong><p>Preparar una situación real.</p></div>
        <div><span>2</span><strong>Ejecución</strong><p>Representarla frente al grupo.</p></div>
        <div><span>3</span><strong>Evaluación</strong><p>Analizarla y decidir juntos qué hacer.</p></div>
      </div>
    `);
    [0, 1, 2].forEach((n) => audio.nota(n * 2, n * 0.5));
    return { el };
  },

  gracias() {
    const el = h('div', 'ov ov-gracias', '<h2>Gracias</h2>');
    audio.amplio(0.2);
    return { el };
  },
};

export function crearOverlay(paso, estado, ctx) {
  const tipo = paso.overlay?.tipo;
  if (!tipo || !TIPOS[tipo]) return null;
  const o = TIPOS[tipo](paso, estado, ctx);
  return { actualizar: () => {}, destruir: () => {}, ...o };
}
