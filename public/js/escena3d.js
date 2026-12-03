// Oficina en 3D que sirve de fondo. Cambia de luz (día, tarde, noche, crisis) y de cámara según el paso.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// ---------------------------------------------------------------- utilidades
let semilla = 7;
const azar = () => ((semilla = (semilla * 16807) % 2147483647) - 1) / 2147483646;

const mat = (color, roughness = 0.8, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

function caja(w, h, d, material, radio = 0.02) {
  const geo = radio > 0 ? new RoundedBoxGeometry(w, h, d, 3, Math.min(radio, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(geo, material);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function lienzo(w, h, dibujar) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  dibujar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------------------------------------------------------------- texturas
function texturaPiso() {
  const t = lienzo(1024, 1024, (g, w, h) => {
    g.fillStyle = '#a88d6c';
    g.fillRect(0, 0, w, h);
    const ancho = 128;
    for (let x = 0; x < w; x += ancho) {
      let y = -azar() * 400;
      while (y < h) {
        const largo = 300 + azar() * 400;
        const tono = 150 + azar() * 30;
        g.fillStyle = `rgb(${tono + 18}, ${tono - 4}, ${tono - 40})`;
        g.fillRect(x + 1, y + 1, ancho - 2, largo - 2);
        for (let k = 0; k < 14; k++) {
          g.strokeStyle = `rgba(90,60,30,${0.04 + azar() * 0.05})`;
          g.beginPath();
          const xx = x + 6 + azar() * (ancho - 12);
          g.moveTo(xx, y);
          g.bezierCurveTo(xx + 6, y + largo * 0.3, xx - 6, y + largo * 0.6, xx + 2, y + largo);
          g.stroke();
        }
        y += largo;
      }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 4);
  return t;
}

function texturaCodigo() {
  return lienzo(512, 320, (g, w, h) => {
    g.fillStyle = '#161a21';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#232934';
    g.fillRect(0, 0, w, 22);
    g.fillStyle = '#1b2029';
    g.fillRect(0, 22, 92, h);
    const colores = ['#7aa2f7', '#9ece6a', '#e0af68', '#bb9af7', '#7dcfff', '#a9b1d6', '#565f89'];
    for (let y = 36; y < h - 8; y += 15) {
      let x = 106 + Math.floor(azar() * 3) * 18;
      g.fillStyle = '#3b4252';
      g.fillRect(70, y, 12, 6);
      const piezas = 1 + Math.floor(azar() * 4);
      for (let k = 0; k < piezas && x < w - 20; k++) {
        const largo = 20 + azar() * 90;
        g.fillStyle = colores[Math.floor(azar() * colores.length)];
        g.fillRect(x, y, largo, 7);
        x += largo + 8;
      }
    }
  });
}

function texturaError() {
  return lienzo(512, 320, (g, w, h) => {
    g.fillStyle = '#2a0b0e';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#c62f36';
    g.fillRect(0, 0, w, 54);
    g.fillStyle = '#fff';
    g.font = 'bold 30px sans-serif';
    g.fillText('ERROR', 22, 38);
    g.font = '20px monospace';
    for (let y = 92, k = 0; y < h - 10; y += 30, k++) {
      g.fillStyle = k % 2 ? '#ff8a8f' : '#ffb3b6';
      g.fillText(`cobro duplicado #${48210 + k * 7}`, 22, y);
    }
  });
}

function texturaOk() {
  return lienzo(512, 320, (g, w, h) => {
    g.fillStyle = '#0d1d15';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#3ecf7a';
    g.lineWidth = 4;
    g.beginPath();
    for (let x = 20; x < w - 20; x += 8) g.lineTo(x, 230 + Math.sin(x * 0.05) * 8 - x * 0.12);
    g.stroke();
    g.fillStyle = '#3ecf7a';
    g.font = 'bold 34px sans-serif';
    g.fillText('0 errores', 22, 60);
  });
}

function texturaKanban() {
  return lienzo(1024, 512, (g, w, h) => {
    g.fillStyle = '#f4f2ee';
    g.fillRect(0, 0, w, h);
    const columnas = ['Pendiente', 'En curso', 'Pruebas', 'Listo'];
    const colores = ['#f3d36b', '#f2a7b4', '#9ec9f0', '#a8dba0'];
    const anchoCol = w / 4;
    columnas.forEach((nombre, c) => {
      g.fillStyle = '#2b2f36';
      g.font = 'bold 34px sans-serif';
      g.fillText(nombre, c * anchoCol + 24, 52);
      if (c > 0) {
        g.fillStyle = '#c9c5bd';
        g.fillRect(c * anchoCol, 16, 3, h - 32);
      }
      const n = 2 + Math.floor(azar() * 4);
      for (let k = 0; k < n; k++) {
        const x = c * anchoCol + 22 + (k % 2) * 116;
        const y = 84 + Math.floor(k / 2) * 128;
        g.save();
        g.translate(x + 50, y + 50);
        g.rotate((azar() - 0.5) * 0.12);
        g.fillStyle = colores[Math.floor(azar() * colores.length)];
        g.fillRect(-50, -50, 100, 100);
        g.fillStyle = 'rgba(0,0,0,0.35)';
        for (let r = 0; r < 3; r++) g.fillRect(-38, -30 + r * 18, 40 + azar() * 30, 6);
        g.restore();
      }
    });
  });
}

function texturaVentanasEdificio() {
  const t = lienzo(256, 512, (g, w, h) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
    for (let y = 8; y < h - 8; y += 22) {
      for (let x = 8; x < w - 8; x += 20) {
        if (azar() < 0.42) {
          const c = azar() < 0.8 ? '#ffd9a0' : '#cfe3ff';
          g.fillStyle = c;
          g.globalAlpha = 0.5 + azar() * 0.5;
          g.fillRect(x, y, 12, 13);
        }
      }
    }
    g.globalAlpha = 1;
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// ---------------------------------------------------------------- muebles
function escritorio(conLampara = false) {
  const g = new THREE.Group();
  const madera = mat('#d9cbb4', 0.55);
  const metal = mat('#3a3d42', 0.4, 0.6);
  const top = caja(1.5, 0.045, 0.75, madera, 0.015);
  top.position.y = 0.74;
  g.add(top);
  for (const [x, z] of [[-0.7, -0.33], [0.7, -0.33], [-0.7, 0.33], [0.7, 0.33]]) {
    const pata = caja(0.04, 0.72, 0.04, metal, 0.01);
    pata.position.set(x, 0.36, z);
    g.add(pata);
  }
  // monitor
  const base = caja(0.22, 0.015, 0.16, metal, 0.006);
  base.position.set(0, 0.77, -0.2);
  const brazo = caja(0.04, 0.24, 0.03, metal, 0.01);
  brazo.position.set(0, 0.89, -0.24);
  const marco = caja(0.66, 0.4, 0.03, mat('#1b1d21', 0.5, 0.2), 0.012);
  marco.position.set(0, 1.07, -0.22);
  const pantalla = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.36),
    new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffffff', emissiveIntensity: 1, roughness: 0.3 }),
  );
  pantalla.position.set(0, 1.07, -0.204);
  g.add(base, brazo, marco, pantalla);
  // teclado y taza
  const teclado = caja(0.42, 0.015, 0.13, mat('#e9e9ea', 0.6), 0.005);
  teclado.position.set(-0.02, 0.77, 0.08);
  const taza = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.09, 20), mat(azar() < 0.5 ? '#2f5d8a' : '#c9563c', 0.5));
  taza.position.set(0.48, 0.81, 0.05);
  taza.castShadow = true;
  g.add(teclado, taza);
  // papeles
  const hoja = caja(0.21, 0.004, 0.29, mat('#f7f7f5', 0.9), 0);
  hoja.position.set(-0.5, 0.765, 0.05);
  hoja.rotation.y = 0.25;
  g.add(hoja);

  let luzLampara = null;
  if (conLampara) {
    const l = new THREE.Group();
    const negro = mat('#222', 0.5, 0.3);
    const pie = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.02, 24), negro);
    const vara = caja(0.02, 0.36, 0.02, negro, 0.005);
    vara.position.y = 0.18;
    vara.rotation.z = 0.25;
    const pantallaL = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.12, 24, 1, true), mat('#2b2b2b', 0.4, 0.3));
    pantallaL.position.set(-0.08, 0.36, 0);
    pantallaL.rotation.z = -0.6;
    const foco = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 12), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffcf8a', emissiveIntensity: 0 }));
    foco.position.set(-0.1, 0.33, 0);
    l.add(pie, vara, pantallaL, foco);
    l.traverse((o) => { o.castShadow = true; });
    l.position.set(-0.55, 0.77, -0.22);
    g.add(l);
    luzLampara = new THREE.PointLight('#ffbf7a', 0, 4, 2);
    luzLampara.position.set(-0.68, 1.05, -0.15);
    g.add(luzLampara);
    luzLampara.userData.foco = foco;
  }
  return { grupo: g, pantalla, luzLampara };
}

function silla(color = '#2d3138') {
  const g = new THREE.Group();
  const tela = mat(color, 0.9);
  const metal = mat('#55595f', 0.35, 0.7);
  const asiento = caja(0.48, 0.07, 0.46, tela, 0.03);
  asiento.position.y = 0.47;
  const respaldo = caja(0.46, 0.5, 0.06, tela, 0.03);
  respaldo.position.set(0, 0.8, 0.22);
  respaldo.rotation.x = -0.08;
  const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.36, 12), metal);
  poste.position.y = 0.26;
  g.add(asiento, respaldo, poste);
  for (let k = 0; k < 5; k++) {
    const pata = caja(0.3, 0.025, 0.035, metal, 0.008);
    const a = (k / 5) * Math.PI * 2;
    pata.position.set(Math.cos(a) * 0.15, 0.06, Math.sin(a) * 0.15);
    pata.rotation.y = -a;
    g.add(pata);
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

function planta(escala = 1) {
  const g = new THREE.Group();
  const maceta = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.42, 24), mat('#d8d2c7', 0.7));
  maceta.position.y = 0.21;
  g.add(maceta);
  const verdes = ['#3f6b3a', '#4d7d45', '#5b8a4f', '#35602f'];
  for (let k = 0; k < 9; k++) {
    const hoja = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17 + azar() * 0.12, 1), mat(verdes[k % 4], 0.85));
    hoja.position.set((azar() - 0.5) * 0.4, 0.55 + azar() * 0.6, (azar() - 0.5) * 0.4);
    hoja.scale.y = 1.3;
    g.add(hoja);
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.scale.setScalar(escala);
  return g;
}

// ---------------------------------------------------------------- estados de luz
const MODOS = {
  dia: {
    cieloArriba: '#6d9fd4', cieloAbajo: '#dbe7f0', sol: '#fff0d8', solInt: 3.2, solPos: [3, 9, -16],
    hemi: 1.15, interior: 0.25, ciudad: 0, lampara: 0, exposicion: 1.0, rojo: 0, pantalla: 'codigo',
  },
  tarde: {
    cieloArriba: '#27305e', cieloAbajo: '#f28a4a', sol: '#ff9450', solInt: 1.6, solPos: [-12, 2.6, -16],
    hemi: 0.4, interior: 1.0, ciudad: 1, lampara: 1, exposicion: 1.05, rojo: 0, pantalla: 'codigo',
  },
  noche: {
    cieloArriba: '#070b18', cieloAbajo: '#1a2238', sol: '#8fa6d6', solInt: 0.35, solPos: [-6, 10, -16],
    hemi: 0.22, interior: 1.0, ciudad: 1, lampara: 1, exposicion: 1.0, rojo: 0, pantalla: 'codigo',
  },
  crisis: {
    cieloArriba: '#7d93ab', cieloAbajo: '#d3d9de', sol: '#f3f0ea', solInt: 2.4, solPos: [3, 9, -16],
    hemi: 0.95, interior: 0.3, ciudad: 0, lampara: 0, exposicion: 0.95, rojo: 1, pantalla: 'error',
  },
};

const CAMARAS = {
  general: { pos: [0.6, 2.35, 9.2], mira: [0, 1.25, -2.4] },
  escritorio: { pos: [-1.75, 1.42, 1.65], mira: [-3.05, 1.02, -0.75] },
  juntas: { pos: [6.2, 2.05, 3.9], mira: [3.4, 0.9, -0.9] },
  ventana: { pos: [0.4, 1.65, 4.2], mira: [0, 1.75, -9] },
};

// ---------------------------------------------------------------- escena
export function crearOficina(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 200);

  // cielo
  const cieloMat = new THREE.ShaderMaterial({
    uniforms: { arriba: { value: new THREE.Color() }, abajo: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position,1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP,1.0); }',
    fragmentShader: 'uniform vec3 arriba; uniform vec3 abajo; varying vec3 vP; void main(){ float h = clamp((vP.y + 2.0) / 26.0, 0.0, 1.0); gl_FragColor = vec4(mix(abajo, arriba, pow(h, 0.7)), 1.0); }',
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const cielo = new THREE.Mesh(new THREE.PlaneGeometry(160, 60), cieloMat);
  cielo.position.set(0, 18, -40);
  escena.add(cielo);
  escena.fog = new THREE.Fog('#dbe7f0', 16, 46);

  // ciudad
  const ventanasTex = texturaVentanasEdificio();
  const edificios = [];
  for (let k = 0; k < 22; k++) {
    const w = 2.5 + azar() * 4;
    const h = 5 + azar() * 16;
    const d = 2.5 + azar() * 3;
    const tex = ventanasTex.clone();
    tex.needsUpdate = true;
    tex.repeat.set(w / 4, h / 8);
    tex.offset.set(azar(), azar());
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color: '#8f99a6', roughness: 0.9, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0 }),
    );
    m.position.set(-26 + k * 2.5 + azar() * 2, h / 2 - 3, -14 - azar() * 12);
    escena.add(m);
    edificios.push(m);
  }

  // cuarto
  const pared = mat('#e8e4dd', 0.92);
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), new THREE.MeshStandardMaterial({ map: texturaPiso(), roughness: 0.62 }));
  piso.rotation.x = -Math.PI / 2;
  piso.receiveShadow = true;
  escena.add(piso);
  const techo = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), mat('#f1efea', 0.95));
  techo.rotation.x = Math.PI / 2;
  techo.position.y = 3.2;
  escena.add(techo);

  const muro = (w, h, d, x, y, z) => {
    const m = caja(w, h, d, pared, 0);
    m.position.set(x, y, z);
    escena.add(m);
    return m;
  };
  // pared del fondo con tres ventanales
  muro(16, 0.8, 0.2, 0, 0.4, -6);
  muro(16, 0.5, 0.2, 0, 2.95, -6);
  muro(1, 1.9, 0.2, -7.5, 1.75, -6);
  muro(0.5, 1.9, 0.2, -2.5, 1.75, -6);
  muro(0.5, 1.9, 0.2, 2.5, 1.75, -6);
  muro(1, 1.9, 0.2, 7.5, 1.75, -6);
  const marcoMat = mat('#2d3137', 0.45, 0.5);
  for (const cx of [-4.625, 0, 4.625]) {
    const ancho = cx === 0 ? 4.5 : 4.25;
    for (const dx of [-ancho / 2, 0, ancho / 2]) {
      const v = caja(0.05, 1.9, 0.08, marcoMat, 0);
      v.position.set(cx + dx, 1.75, -5.95);
      escena.add(v);
    }
    for (const y of [0.82, 2.68]) {
      const hz = caja(ancho, 0.05, 0.08, marcoMat, 0);
      hz.position.set(cx, y, -5.95);
      escena.add(hz);
    }
  }
  // paredes laterales
  muro(0.2, 3.2, 12, -8, 1.6, 0);
  muro(0.2, 3.2, 12, 8, 1.6, 0);
  // zoclo
  const zoclo = mat('#cfc8bc', 0.8);
  for (const [w, x, z, ry] of [[16, 0, -5.88, 0], [12, -7.88, 0, Math.PI / 2], [12, 7.88, 0, Math.PI / 2]]) {
    const zz = caja(w, 0.1, 0.03, zoclo, 0);
    zz.position.set(x, 0.05, z);
    zz.rotation.y = ry;
    escena.add(zz);
  }

  // muebles bajos bajo las ventanas
  const credenza = mat('#cbbba2', 0.6);
  for (const x of [-4.6, 4.6]) {
    const c = caja(3.2, 0.62, 0.45, credenza, 0.02);
    c.position.set(x, 0.31, -5.6);
    escena.add(c);
    for (let k = 0; k < 5; k++) {
      const libro = caja(0.05, 0.22 + azar() * 0.08, 0.17, mat(['#8a3b2f', '#2f4f6f', '#c2a14a', '#3e5e45'][k % 4], 0.8), 0.004);
      libro.position.set(x - 1.2 + k * 0.07, 0.74, -5.6);
      escena.add(libro);
    }
  }

  // escritorios (dos filas de tres)
  const pantallas = [];
  let lampara = null;
  for (const [fila, z] of [[0, -2.35], [1, -0.55]]) {
    for (const [col, x] of [[0, -4.6], [1, -3.05], [2, -1.5]]) {
      const conLampara = fila === 1 && col === 1;
      const e = escritorio(conLampara);
      e.grupo.position.set(x, 0, z);
      escena.add(e.grupo);
      pantallas.push(e.pantalla);
      if (e.luzLampara) lampara = e.luzLampara;
      const s = silla();
      s.position.set(x + (azar() - 0.5) * 0.2, 0, z + 0.65);
      s.rotation.y = (azar() - 0.5) * 0.5;
      escena.add(s);
    }
  }

  // sala de juntas
  const mesa = caja(2.8, 0.06, 1.2, mat('#5b4636', 0.45), 0.02);
  mesa.position.set(3.5, 0.74, -0.8);
  escena.add(mesa);
  for (const x of [2.6, 4.4]) {
    const pata = caja(0.08, 0.72, 0.9, mat('#2c2e31', 0.4, 0.6), 0.01);
    pata.position.set(x, 0.36, -0.8);
    escena.add(pata);
  }
  for (const [dx, dz, ry] of [[-0.85, -0.95, Math.PI], [0, -0.95, Math.PI], [0.85, -0.95, Math.PI], [-0.85, 0.95, 0], [0, 0.95, 0], [0.85, 0.95, 0]]) {
    const s = silla('#4a4f57');
    s.position.set(3.5 + dx, 0, -0.8 + dz);
    s.rotation.y = ry + (azar() - 0.5) * 0.25;
    escena.add(s);
  }
  const laptop = caja(0.34, 0.015, 0.24, mat('#b9bcc1', 0.3, 0.8), 0.006);
  laptop.position.set(3.0, 0.78, -0.6);
  escena.add(laptop);
  const tapa = caja(0.34, 0.22, 0.012, mat('#b9bcc1', 0.3, 0.8), 0.006);
  tapa.position.set(3.0, 0.89, -0.72);
  tapa.rotation.x = -0.25;
  escena.add(tapa);

  // pizarrón y kanban
  const pizarron = caja(0.03, 1.2, 2.4, mat('#fafafa', 0.35), 0.01);
  pizarron.position.set(7.88, 1.6, -1.2);
  escena.add(pizarron);
  const kanban = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.7), new THREE.MeshStandardMaterial({ map: texturaKanban(), roughness: 0.85 }));
  kanban.position.set(-7.88, 1.65, -1.5);
  kanban.rotation.y = Math.PI / 2;
  kanban.receiveShadow = true;
  escena.add(kanban);

  // plantas
  for (const [x, z, s] of [[-7.2, -5.2, 1.1], [7.2, -5.2, 1.2], [7.1, 2.6, 1], [-0.3, -5.5, 0.7], [1.9, 1.6, 0.9]]) {
    const p = planta(s);
    p.position.set(x, 0, z);
    escena.add(p);
  }

  // lámparas del techo
  const panelMat = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff4e2', emissiveIntensity: 0.5 });
  const lucesTecho = [];
  for (const [x, z] of [[-3.05, -1.4], [3.5, -0.8], [-3.05, 2.4], [3.5, 2.6], [0, -3.8]]) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.5), panelMat);
    panel.rotation.x = Math.PI / 2;
    panel.position.set(x, 3.19, z);
    escena.add(panel);
    const luz = new THREE.PointLight('#ffe7c4', 0, 10, 2);
    luz.position.set(x, 2.9, z);
    escena.add(luz);
    lucesTecho.push(luz);
  }

  // luces
  const hemi = new THREE.HemisphereLight('#dfeaff', '#9c8b74', 1);
  escena.add(hemi);
  const relleno = new THREE.DirectionalLight('#ffffff', 0.35);
  relleno.position.set(2, 4, 10);
  escena.add(relleno);
  const sol = new THREE.DirectionalLight('#ffffff', 3);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  sol.shadow.camera.left = -12;
  sol.shadow.camera.right = 12;
  sol.shadow.camera.top = 12;
  sol.shadow.camera.bottom = -12;
  sol.shadow.camera.near = 1;
  sol.shadow.camera.far = 50;
  sol.shadow.bias = -0.0004;
  sol.shadow.normalBias = 0.03;
  sol.target.position.set(0, 0, -1);
  escena.add(sol, sol.target);
  const alarma = new THREE.PointLight('#ff2a2a', 0, 9, 2);
  alarma.position.set(-3, 2.3, -1.2);
  escena.add(alarma);

  // texturas de pantallas
  const texPantalla = { codigo: texturaCodigo(), error: texturaError(), ok: texturaOk() };
  let pantallaActual = null;
  function ponerPantallas(tipo) {
    if (tipo === pantallaActual) return;
    pantallaActual = tipo;
    for (const p of pantallas) {
      p.material.emissiveMap = texPantalla[tipo];
      p.material.needsUpdate = true;
    }
  }

  // posprocesado
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(escena, camara));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1024, 576), 0.32, 0.55, 0.86);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // estado interpolado
  const actual = {
    cieloArriba: new THREE.Color(), cieloAbajo: new THREE.Color(), sol: new THREE.Color(),
    solInt: 0, solPos: new THREE.Vector3(), hemi: 0, interior: 0, ciudad: 0, lampara: 0, exposicion: 1, rojo: 0,
  };
  const destino = { ...actual, cieloArriba: new THREE.Color(), cieloAbajo: new THREE.Color(), sol: new THREE.Color(), solPos: new THREE.Vector3() };
  const camPos = new THREE.Vector3();
  const camMira = new THREE.Vector3();
  const camPosDestino = new THREE.Vector3();
  const camMiraDestino = new THREE.Vector3();

  function aplicarModo(nombre, inmediato = false) {
    const m = MODOS[nombre] || MODOS.dia;
    destino.cieloArriba.set(m.cieloArriba);
    destino.cieloAbajo.set(m.cieloAbajo);
    destino.sol.set(m.sol);
    destino.solPos.set(...m.solPos);
    Object.assign(destino, { solInt: m.solInt, hemi: m.hemi, interior: m.interior, ciudad: m.ciudad, lampara: m.lampara, exposicion: m.exposicion, rojo: m.rojo });
    ponerPantallas(m.pantalla);
    if (inmediato) {
      actual.cieloArriba.copy(destino.cieloArriba);
      actual.cieloAbajo.copy(destino.cieloAbajo);
      actual.sol.copy(destino.sol);
      actual.solPos.copy(destino.solPos);
      Object.assign(actual, { solInt: m.solInt, hemi: m.hemi, interior: m.interior, ciudad: m.ciudad, lampara: m.lampara, exposicion: m.exposicion, rojo: m.rojo });
    }
  }

  function aplicarCamara(nombre, inmediato = false) {
    const c = CAMARAS[nombre] || CAMARAS.general;
    camPosDestino.set(...c.pos);
    camMiraDestino.set(...c.mira);
    if (inmediato) {
      camPos.copy(camPosDestino);
      camMira.copy(camMiraDestino);
    }
  }

  aplicarModo('dia', true);
  aplicarCamara('general', true);

  let congelado = false;
  let tiempo = 0;
  let ultimo = performance.now();

  function redimensionar() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    bloom.setSize(w / 2, h / 2);
    camara.aspect = w / h;
    camara.updateProjectionMatrix();
  }
  window.addEventListener('resize', redimensionar);
  redimensionar();

  function cuadro(ahora) {
    const dt = Math.min((ahora - ultimo) / 1000, 0.1);
    ultimo = ahora;
    if (!congelado) tiempo += dt;

    const k = 1 - Math.exp(-dt * 0.9); // transición suave de luz (~3 s)
    actual.cieloArriba.lerp(destino.cieloArriba, k);
    actual.cieloAbajo.lerp(destino.cieloAbajo, k);
    actual.sol.lerp(destino.sol, k);
    actual.solPos.lerp(destino.solPos, k);
    for (const p of ['solInt', 'hemi', 'interior', 'ciudad', 'lampara', 'exposicion', 'rojo']) actual[p] += (destino[p] - actual[p]) * k;

    cieloMat.uniforms.arriba.value.copy(actual.cieloArriba);
    cieloMat.uniforms.abajo.value.copy(actual.cieloAbajo);
    escena.fog.color.copy(actual.cieloAbajo);
    sol.color.copy(actual.sol);
    sol.intensity = actual.solInt;
    sol.position.copy(actual.solPos);
    hemi.intensity = actual.hemi;
    for (const l of lucesTecho) l.intensity = actual.interior * 16;
    panelMat.emissiveIntensity = 0.4 + actual.interior * 1.8;
    for (const e of edificios) e.material.emissiveIntensity = actual.ciudad * 1.4;
    if (lampara) {
      lampara.intensity = actual.lampara * 2.5;
      lampara.userData.foco.material.emissiveIntensity = actual.lampara * 6;
    }
    alarma.intensity = actual.rojo * (0.55 + 0.45 * Math.sin(tiempo * 4)) * 5;
    renderer.toneMappingExposure = actual.exposicion;

    // cámara: transición suave + respiración lenta
    const kc = 1 - Math.exp(-dt * 0.8);
    camPos.lerp(camPosDestino, kc);
    camMira.lerp(camMiraDestino, kc);
    camara.position.set(
      camPos.x + Math.sin(tiempo * 0.13) * 0.22,
      camPos.y + Math.sin(tiempo * 0.09) * 0.06,
      camPos.z + Math.cos(tiempo * 0.11) * 0.16,
    );
    camara.lookAt(camMira.x + Math.sin(tiempo * 0.07) * 0.1, camMira.y, camMira.z);

    composer.render(dt);
    requestAnimationFrame(cuadro);
  }
  requestAnimationFrame(cuadro);

  return {
    modo: (m) => aplicarModo(m),
    camara: (c) => aplicarCamara(c),
    congelar: (v) => { congelado = v; },
  };
}
