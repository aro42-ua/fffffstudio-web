// Tornillo hexagonal DIN 931/933 generado a partir de sus medidas reales (en mm).
import * as T from './lib/three-0.170.0.module.min.js';

const ACABADO = {
  Zincado: [0xd3d9e0, .24], Pavonado: [0x50535c, .4], Inoxidable: [0xe6e2da, .13], '': [0x7d8188, .34], '12.9': [0x5a5d66, .38],
};

function mallaRosca(radio, paso, z0, z1) {
  const prof = paso * .6134, largo = z1 - z0, porPaso = Math.min(10, Math.max(5, 9000 / (largo / paso) / 10 | 0));
  const filas = Math.ceil(largo / paso * porPaso), S = 40, pos = [], nor = [], idx = [];
  for (let i = 0; i <= filas; i++) {
    const z = z0 + largo * i / filas, punta = Math.min(1, (z1 - z) / (prof * 1.1));
    for (let j = 0; j <= S; j++) {
      const a = j / S * Math.PI * 2, f = (((z / paso - j / S) % 1) + 1) % 1, tri = Math.abs(f * 2 - 1);
      const tope = radio - prof * (1 - punta), rr = Math.min(radio - prof * tri, tope);
      const s = rr === tope && punta < 1 ? -1 : (f < .06 || f > .94 || Math.abs(f - .5) < .06) ? 0 : f < .5 ? 1 : -1;
      const rz = s * 2 * prof / paso, ra = -rz * paso / (Math.PI * 2);
      const c = Math.cos(a), n = Math.sin(a);
      pos.push(rr * c, rr * n, z);
      const v = new T.Vector3(c + ra / rr * n, n - ra / rr * c, -rz).normalize();
      nor.push(v.x, v.y, v.z);
      if (i < filas && j < S) { const p = i * (S + 1) + j, q = p + S + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

function mallaCabeza(s, k) { // de z=0 (asiento) a z=-k (cara superior), con el bisel de 30°
  const pos = [], nor = [], rc = s / 2 * .95, t30 = Math.tan(Math.PI / 6), N = 16;
  const tri = (a, b, c, na, nb, nc) => { pos.push(...a, ...b, ...c); nor.push(...na, ...(nb || na), ...(nc || na)); };
  for (let h = 0; h < 6; h++) {
    const m = h * Math.PI / 3, cara = [Math.cos(m), Math.sin(m), 0];
    for (let i = 0; i < N; i++) {
      const p = [i, i + 1].map(x => {
        const d = (x / N - .5) * Math.PI / 3, a = m + d, r = s / 2 / Math.cos(d), c = Math.cos(a), n = Math.sin(a);
        return { b: [r * c, r * n, 0], t: [r * c, r * n, -(k - (r - rc) * t30)], c: [rc * c, rc * n, -k], n: [c * .5, n * .5, -.866] };
      });
      const [A, B] = p;
      tri(A.b, A.t, B.b, cara); tri(B.b, A.t, B.t, cara);
      tri(A.t, A.c, B.t, A.n, A.n, B.n); tri(B.t, A.c, B.c, B.n, A.n, B.n);
      tri([0, 0, -k], B.c, A.c, [0, 0, -1]); tri([0, 0, 0], A.b, B.b, [0, 0, 1]);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  return g;
}

function dibujo(tam, pinta) {
  const c = document.createElement('canvas'); c.width = c.height = tam;
  pinta(c.getContext('2d'), tam);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}

function entorno(render) {
  const e = new T.Scene(), caja = (c, i, x, y, z, a, b, d) => {
    const m = new T.Mesh(new T.BoxGeometry(a, b, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i) }));
    m.position.set(x, y, z); e.add(m);
  };
  const sala = new T.Mesh(new T.BoxGeometry(40, 24, 40), new T.MeshBasicMaterial({ color: 0x4a4650, side: T.BackSide })); e.add(sala);
  caja(0xc9502f, .75, 0, -11.5, 0, 40, .6, 40);
  caja(0xffffff, 9, 0, 11, 2, 22, .3, 3); caja(0xffffff, 6, 0, 11, -7, 22, .3, 2);
  caja(0xffffff, 5, -18, 4, 6, .3, 9, 5); caja(0xbfd0ff, 3, 18, 3, -4, .3, 10, 8); caja(0xffffff, 2.5, 4, 5, 19, 16, 5, .3); caja(0xdfe6ff, 1.6, 19, 6, 9, .3, 8, 12);
  const g = new T.PMREMGenerator(render), t = g.fromScene(e, .03).texture; g.dispose(); return t;
}

export function crearVisor(lienzo, alProyectar) {
  const render = new T.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
  render.toneMapping = T.ACESFilmicToneMapping; render.toneMappingExposure = 1.05;
  render.shadowMap.enabled = true; render.shadowMap.type = T.PCFSoftShadowMap;
  const escena = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, 1, 6000);
  escena.environment = entorno(render);
  const sol = new T.DirectionalLight(0xffffff, 1.6); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.radius = 7; escena.add(sol, sol.target);
  const mesa = new T.Group(), tornillo = new T.Group(); mesa.add(tornillo); escena.add(mesa);
  const suelo = new T.Mesh(new T.PlaneGeometry(4000, 4000), new T.ShadowMaterial({ color: 0x3a0c02, opacity: .42 }));
  suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; escena.add(suelo);

  // Moneda de 1 €: 23,25 mm de diámetro y 2,33 mm de canto
  const moneda = new T.Group(), oro = new T.MeshStandardMaterial({ color: 0xd9b25a, metalness: 1, roughness: .3 });
  const aro = new T.Mesh(new T.CylinderGeometry(11.625, 11.625, 2.33, 72), oro); aro.position.y = 1.165;
  const faz = new T.Mesh(new T.CircleGeometry(11.3, 72), new T.MeshStandardMaterial({ metalness: .85, roughness: .34, map: dibujo(512, (x, n) => {
    const o = n / 2; x.fillStyle = '#d9b25a'; x.fillRect(0, 0, n, n);
    x.fillStyle = '#d5d6d6'; x.beginPath(); x.arc(o, o, n * .355, 0, 7); x.fill(); x.strokeStyle = '#8d8a80'; x.lineWidth = 4; x.stroke();
    x.fillStyle = '#77767a'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 250px Archivo, sans-serif'; x.fillText('1', o - 62, o + 12);
    x.font = '700 78px Archivo, sans-serif'; x.fillText('EURO', o + 62, o + 14);
  }) }));
  faz.rotation.x = -Math.PI / 2; faz.position.y = 2.36; moneda.add(aro, faz); moneda.traverse(o => o.castShadow = o.receiveShadow = true);
  moneda.rotation.y = .35; mesa.add(moneda);

  let med = null, giro = 0, meta = 0, guinada = .5, visible = true, quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, pend = false, antes = 0;
  const vacia = g => { for (const o of [...g.children]) { g.remove(o); o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } };

  function poner(m) { // {d, paso, L, s, k, b, calidad, acabado}
    med = m; vacia(tornillo);
    const [color, rug] = ACABADO[m.acabado || (m.calidad === '12.9' ? '12.9' : '')];
    const mat = new T.MeshStandardMaterial({ color, metalness: 1, roughness: rug });
    const R = m.d / 2, zr = Math.max(0, m.L - m.b);
    const cana = new T.Mesh(new T.CylinderGeometry(R * (zr ? 1 : .9), R * (zr ? 1 : .9), Math.max(zr, m.paso) + .01, 56), mat);
    cana.rotation.x = Math.PI / 2; cana.position.z = Math.max(zr, m.paso) / 2;
    const rosca = new T.Mesh(mallaRosca(R, m.paso, zr || m.paso * .6, m.L), mat);
    const fin = new T.Mesh(new T.CircleGeometry(R - m.paso * .6134 * .98, 48), mat); fin.position.z = m.L - .02;
    const cab = new T.Mesh(mallaCabeza(m.s, m.k), mat);
    const sello = new T.Mesh(new T.CircleGeometry(m.s * .44, 40), new T.MeshStandardMaterial({ transparent: true, metalness: .6, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2, map: dibujo(256, (x, n) => {
      x.fillStyle = m.acabado === 'Zincado' || m.acabado === 'Inoxidable' ? '#50555e' : '#b9bcc4'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = '800 84px Archivo, sans-serif'; x.fillText(m.calidad, n / 2, n / 2 + 4);
    }) }));
    sello.rotation.y = Math.PI; sello.position.z = -m.k - .03;
    const todo = [cana, rosca, fin, cab, sello]; todo.forEach(o => { o.castShadow = o !== sello; o.receiveShadow = true; });
    tornillo.add(...todo);
    const alto = m.s / 2 / Math.cos(Math.PI / 6);
    tornillo.position.set(0, alto, 0); tornillo.userData.alto = alto;
    moneda.position.set(alto + 17, 0, Math.max(0, m.L * .5 + 2) - (m.L + m.k) / 2 + m.L * .18);
    tornillo.position.z = -m.L / 2 + m.k / 2;
    if (!quieto) giro = meta - 2.6;
    encuadrar(); pedir();
  }

  function encuadrar() {
    const w = lienzo.clientWidth, h = lienzo.clientHeight; if (!w || !med) return;
    render.setPixelRatio(Math.min(devicePixelRatio, 2)); render.setSize(w, h, false); cam.aspect = w / h;
    const largo = med.L + med.k, alto = tornillo.userData.alto, ancho = Math.max(largo * 1.02, 34) + alto + 14;
    const dist = Math.max(ancho / cam.aspect, (alto * 2 + 26 + largo * .34)) / 2 / Math.tan(cam.fov * Math.PI / 360) * 1.12 + largo * .25;
    cam.position.set(dist * .84, dist * .5, 0); cam.lookAt(0, alto * .55, 0); cam.near = dist / 20; cam.far = dist * 6; cam.updateProjectionMatrix();
    const q = Math.max(largo, 50); sol.position.set(q * .5, q * 1.7, -q * .5);
    Object.assign(sol.shadow.camera, { left: -q, right: q, top: q, bottom: -q, near: 1, far: q * 5 }); sol.shadow.camera.updateProjectionMatrix(); sol.shadow.normalBias = q / 900;
    escena.updateMatrixWorld();
  }

  const P = new T.Vector3(), aPantalla = (x, y, z) => { P.set(x, y, z).applyMatrix4(mesa.matrixWorld).project(cam); return [(P.x + 1) / 2 * lienzo.clientWidth, (1 - P.y) / 2 * lienzo.clientHeight]; };
  function pintar(t) {
    pend = false; if (!med) return;
    const dt = Math.min(.05, (t - antes) / 1000 || 0); antes = t;
    if (!quieto) meta += dt * .16;
    giro += (meta - giro) * Math.min(1, dt * 3.4); if (quieto) giro = meta;
    tornillo.rotation.z = giro; mesa.rotation.y = guinada; mesa.updateMatrixWorld();
    render.render(escena, cam);
    const z0 = tornillo.position.z, a = tornillo.userData.alto, x = -a - Math.max(3, med.L * .05), y = a * 2;
    alProyectar?.({ largo: [aPantalla(0, y * 1.02, z0), aPantalla(0, y * 1.02, z0 + med.L), aPantalla(0, a + med.d / 2, z0 + med.L)], cabeza: aPantalla(0, y, z0 - med.k / 2), moneda: aPantalla(moneda.position.x + 11.6, 0, moneda.position.z) });
    if (visible && !quieto) pedir();
  }
  const pedir = () => { if (!pend) { pend = true; requestAnimationFrame(pintar); } };

  let x0 = null;
  lienzo.addEventListener('pointerdown', e => { x0 = e.clientX; lienzo.setPointerCapture(e.pointerId); });
  lienzo.addEventListener('pointermove', e => { if (x0 === null) return; guinada = Math.max(-1.1, Math.min(1.3, guinada + (e.clientX - x0) * .006)); x0 = e.clientX; pedir(); });
  for (const n of ['pointerup', 'pointercancel']) lienzo.addEventListener(n, () => x0 = null);
  const oTam = new ResizeObserver(() => { encuadrar(); pedir(); }); oTam.observe(lienzo);
  const oVis = new IntersectionObserver(e => { visible = e[0].isIntersecting; if (visible) pedir(); }); oVis.observe(lienzo);
  return { poner };
}
