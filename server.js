import express from 'express';
import { createServer } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import { PASOS, estadoInicial, avanzar, retroceder, votar, palomear, accionLlamada, elegirActitud } from './public/guion.js';

// Railway pone el puerto solo; en tu laptop es el 3000. No hay nada que configurar.
const PORT = process.env.PORT || 3000;
// Sin clave: quien abra /antonio controla la presentación.
const claveValida = () => true;
const ROLES = ['idaly', 'jose', 'reyes', 'antonio'];
const DIR = dirname(fileURLToPath(import.meta.url));

const app = express();
const http = createServer(app);
const io = new Server(http);

app.get('/', (_req, res) => res.sendFile(join(DIR, 'public/proyector.html')));
app.use(express.static(join(DIR, 'public'), { index: false }));
app.use('/vendor/three', express.static(join(DIR, 'node_modules/three')));
app.get('/guion', (_req, res) => res.sendFile(join(DIR, 'public/elegir.html')));
app.get('/offline', (_req, res) => res.sendFile(join(DIR, 'public/offline.html')));
app.get('/imprimir', (_req, res) => res.redirect('/offline'));
for (const rol of ROLES) app.get(`/${rol}`, (_req, res) => res.sendFile(join(DIR, 'public/actor.html')));

let estado = estadoInicial();
let avanceProgramado = null;
const conectados = new Map(); // socket.id -> rol

function emitirEstado() {
  io.emit('estado', estado);
}

function emitirConectados() {
  io.emit('conectados', [...conectados.values()]);
}

io.on('connection', (socket) => {
  const rol = String(socket.handshake.query.p || 'anonimo').toUpperCase();
  conectados.set(socket.id, rol);
  socket.emit('estado', estado);
  emitirConectados();

  socket.on('disconnect', () => {
    conectados.delete(socket.id);
    emitirConectados();
  });

  socket.on('verificar', (clave, responder) => responder?.(claveValida(clave)));

  socket.on('control', (msg = {}, responder) => {
    const antes = estado.i;
    // Contestar / colgar: lo hace el actor de la llamada desde su celular, sin clave.
    if (msg.accion === 'contestar' || msg.accion === 'colgar') {
      estado = accionLlamada(estado, rol, msg.accion);
      if (estado.i !== antes) estado = { ...estado, llamada: null };
      emitirEstado();
      return responder?.({ ok: true });
    }
    if (!claveValida(msg.clave)) return responder?.({ ok: false, error: 'clave' });
    clearTimeout(avanceProgramado);

    switch (msg.accion) {
      case 'siguiente':
        estado = avanzar(estado);
        break;
      case 'anterior':
        estado = retroceder(estado);
        break;
      case 'palomear':
        estado = palomear(estado, msg.k);
        break;
      case 'parte-anterior': {
        // regresa al inicio de la parte anterior
        let e = { ...estado, sub: 0 };
        e = retroceder(e);
        estado = { ...e, sub: 0, t: Date.now() };
        break;
      }
      case 'votar': {
        const antes = estado;
        estado = votar(estado, msg.votacion, msg.opcion);
        // Deja ver la opción elegida en el proyector y luego avanza solo.
        if (estado !== antes) {
          const i = estado.i;
          avanceProgramado = setTimeout(() => {
            if (estado.i === i) {
              estado = { ...avanzar(estado), llamada: null };
              emitirEstado();
            }
          }, 2200);
        }
        break;
      }
      case 'actitud': {
        const previo = estado;
        estado = elegirActitud(estado, msg.quien, msg.opcion);
        // Deja ver la actitud elegida en el proyector y luego pasa a la siguiente sección.
        if (estado !== previo) {
          const { i, sub } = estado;
          avanceProgramado = setTimeout(() => {
            if (estado.i === i && estado.sub === sub) {
              estado = palomear(estado, sub);
              if (estado.i !== i) estado = { ...estado, llamada: null };
              emitirEstado();
            }
          }, 2600);
        }
        break;
      }
      case 'ir':
        if (Number.isInteger(msg.i) && PASOS[msg.i]) estado = { ...estado, i: msg.i, sub: 0, t: Date.now() };
        break;
      case 'reiniciar':
        estado = estadoInicial();
        break;
      default:
        return responder?.({ ok: false, error: 'accion' });
    }
    if (estado.i !== antes) estado = { ...estado, llamada: null };
    emitirEstado();
    responder?.({ ok: true });
  });
});

http.listen(PORT, () => {
  console.log(`Sociodrama listo en http://localhost:${PORT}`);
  console.log(`Proyector:  http://localhost:${PORT}/`);
  console.log(`Celulares:  http://localhost:${PORT}/antonio  (idaly, jose, reyes)`);
  console.log('Control: quien abra /antonio controla la presentación.');
});
