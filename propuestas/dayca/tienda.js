const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const eur = c => (c / 100).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' }) + ' €';
const plano = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const [productos, tor] = await Promise.all(['datos/productos.json', 'datos/tornillos.json'].map(u => fetch(u).then(r => r.json())));

/* ---------- Tornillos ---------- */
const NORMAL = { 4: .7, 5: .8, 6: 1, 7: 1, 8: 1.25, 9: 1.25, 10: 1.5, 11: 1.5, 12: 1.75, 14: 2, 16: 2, 18: 2.5, 20: 2.5, 22: 2.5, 24: 3, 27: 3, 30: 3.5, 33: 3.5, 36: 4, 39: 4, 42: 4.5, 45: 4.5, 48: 5, 52: 5 };
const LLAVE = { 4: 7, 5: 8, 6: 10, 7: 11, 8: 13, 10: 17, 12: 19, 14: 22, 16: 24, 18: 27, 20: 30, 22: 32, 24: 36, 27: 41, 30: 46, 33: 50, 36: 55, 39: 60, 42: 65, 45: 70, 48: 75, 52: 80 };
const ALTO = { 4: 2.8, 5: 3.5, 6: 4, 7: 4.8, 8: 5.3, 10: 6.4, 12: 7.5, 14: 8.8, 16: 10, 18: 11.5, 20: 12.5, 22: 14, 24: 15, 27: 17, 30: 18.7, 33: 21, 36: 22.5, 39: 25, 42: 26, 45: 28, 48: 30, 52: 33 };
const HILOS = { '3/16': 24, '1/4': 20, '5/16': 18, '3/8': 16, '7/16': 14, '1/2': 12, '9/16': 12, '5/8': 11, '3/4': 10, '7/8': 9, '1': 8, '1-1/8': 7, '1-1/4': 7, '1-1/2': 6 };
const pulg = s => s.split('-').reduce((t, x) => { const [a, b] = x.split('/'); return t + (b ? a / b : +a); }, 0);
const ORDEN = ['8.8', '10.9', '12.9', 'A2', 'A4'], CAL = { A2: 'Inox A2', A4: 'Inox A4' };
const coma = (n, d) => n.toLocaleString('es-ES', d ? { minimumFractionDigits: 2 } : {});

const filas = tor.medidas.map(([f, d, p, L, u, c, r]) => {
  const F = tor.familias[f], m = F.k === 'M' || F.k === 'F'; d = d.replace(/[″"]/g, '');
  const t = { F, sys: m ? 'm' : 'p', d, mm: m ? +d : pulg(d) * 25.4, L, u, c, r, g: F.g, din: F.din, fin: F.fin };
  t.pt = m ? (p || NORMAL[d]) : F.k; t.fino = m && t.pt < NORMAL[d]; t.paso = m ? t.pt : 25.4 / HILOS[d];
  return t;
});
const rosca = t => t.sys === 'm' ? `M${t.d}${t.fino ? ' × ' + coma(t.pt, 1) : ''}` : `${t.d}″ ${t.pt === 'W' ? 'Whitworth' : 'UNC'}`;
const nombre = t => `Tornillo DIN ${t.din} ${CAL[t.g] || t.g}${t.fin && t.g[0] !== 'A' ? ' ' + t.fin.toLowerCase() : ''}, ${rosca(t)} × ${coma(t.L)} mm`;
let act = filas.find(t => t.d === '12' && t.L === 80 && t.g === '8.8' && t.din === 931 && t.fin === 'Zincado'), visor = null;

const cerca = (cands, ref = act) => cands.reduce((b, t) => {
  const s = (t.d === ref.d) * 1000 + (t.sys === 'm' ? t.fino === ref.fino : t.pt === ref.pt) * 200 + (t.pt === ref.pt) * 150 + (t.g === ref.g) * 120 + (t.din === ref.din) * 70 - Math.min(300, Math.abs(t.L - ref.L)) / 2;
  return !b || s > b.s ? { s, t } : b;
}, null)?.t;
const unicos = (a, k) => [...new Map(a.map(t => [t[k], t])).values()];
const boton = (on, val, h, cl = '') => `<button type="button" aria-pressed="${on}" data-v="${esc(val)}"${cl && ` class="${cl}"`}>${h}</button>`;

function pintaTornillo(nuevo) {
  if (nuevo) { act = nuevo; $('aviso-medida').textContent = ''; }
  const t = act, S = filas.filter(x => x.sys === t.sys), D = S.filter(x => x.d === t.d), Q = D.filter(x => x.pt === t.pt);
  document.querySelectorAll('[data-sis]').forEach(b => b.setAttribute('aria-pressed', b.dataset.sis === t.sys));
  const foco = document.activeElement?.closest?.('#cajones,.ops')?.id;
  $('cajones').innerHTML = unicos(S, 'd').sort((a, b) => a.mm - b.mm).map(x => boton(x.d === t.d, x.d, `<i>${t.sys === 'm' ? 'M' : ''}${esc(x.d)}${t.sys === 'p' ? '″' : ''}</i>`)).join('');
  $('cajones').style.setProperty('--n', t.sys === 'm' ? 12 : 14);
  { const c = $('cajones'), b = c.querySelector('[aria-pressed=true]'); if (c.scrollWidth > c.clientWidth) c.scrollLeft = b.offsetLeft - c.offsetLeft - c.clientWidth / 2 + 39; }
  $('pasos').innerHTML = unicos(D, 'pt').sort((a, b) => a.pt > b.pt ? -1 : 1).map(x => boton(x.pt === t.pt, x.pt, t.sys === 'm' ? `${coma(x.pt, 1)} mm<small>${x.fino ? 'Fino' : 'Normal'}</small>` : x.pt === 'W' ? 'Whitworth' : 'UNC')).join('');
  $('calidades').innerHTML = unicos(Q, 'g').sort((a, b) => ORDEN.indexOf(a.g) - ORDEN.indexOf(b.g)).map(x => {
    const m = Q.filter(y => y.g === x.g && y.L === t.L), y = m.find(y => y.din === t.din) || m[0];
    return boton(x.g === t.g, x.g, `${CAL[x.g] || x.g}<small>${y ? eur(y.c) : 'En otros largos'}</small>`, y ? '' : 'no');
  }).join('');
  $('dines').innerHTML = [933, 931].filter(d => Q.some(x => x.g === t.g && x.din === d)).map(d => boton(d === t.din, d, `${d === 933 ? 'Hasta la cabeza' : 'Con caña lisa'}<small>DIN ${d}</small>`, Q.some(x => x.g === t.g && x.din === d && x.L === t.L) ? '' : 'no')).join('');
  if (foco) $(foco).querySelector('[aria-pressed=true]')?.focus({ preventScroll: true });
  const Ls = largos(), i = Ls.findIndex(x => x.L === t.L);
  Object.assign($('largo'), { max: Ls.length - 1, value: i }); $('largo').setAttribute('aria-valuetext', `${coma(t.L)} milímetros`);
  $('menos').disabled = i <= 0; $('mas').disabled = i >= Ls.length - 1; $('v-largo').textContent = `${coma(t.L)} mm`;
  $('f-nombre').textContent = nombre(t); $('f-precio').textContent = eur(t.c);
  $('f-unidad').textContent = t.u > 1 ? `La caja de ${t.u}. Sale a ${eur(Math.round(t.c / t.u))} por tornillo, IVA incluido.` : 'Una unidad, IVA incluido.';
  $('f-ref').textContent = `Ref. ${t.r}`;
  $('c-largo').textContent = `${coma(t.L)} mm`; $('c-llave').textContent = LLAVE[t.d] && t.sys === 'm' ? `Llave de ${LLAVE[t.d]}` : '';
  const b = t.din === 933 ? t.L : Math.min(t.L, 2 * t.mm + (t.L <= 125 ? 6 : t.L <= 200 ? 12 : 25));
  visor?.poner({ d: t.mm, paso: t.paso, L: t.L, b, s: (t.sys === 'm' && LLAVE[t.d]) || t.mm * 1.55, k: (t.sys === 'm' && ALTO[t.d]) || t.mm * .65, calidad: t.g === 'A2' ? 'A2-70' : t.g === 'A4' ? 'A4' : t.g, acabado: t.fin });
}
const largos = () => filas.filter(x => x.sys === act.sys && x.d === act.d && x.pt === act.pt && x.g === act.g && x.din === act.din).sort((a, b) => a.L - b.L || (b.fin === act.fin) - (a.fin === act.fin)).filter((x, i, a) => !i || a[i - 1].L !== x.L);
const elige = (id, f) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (b) pintaTornillo(cerca(f(b.dataset.v))); });
elige('cajones', v => filas.filter(x => x.sys === act.sys && x.d === v));
elige('pasos', v => filas.filter(x => x.sys === act.sys && x.d === act.d && String(x.pt) === v));
elige('calidades', v => filas.filter(x => x.sys === act.sys && x.d === act.d && x.pt === act.pt && x.g === v));
elige('dines', v => filas.filter(x => x.sys === act.sys && x.d === act.d && x.pt === act.pt && x.g === act.g && x.din === +v));
document.querySelectorAll('[data-sis]').forEach(b => b.onclick = () => { if (b.dataset.sis !== act.sys) pintaTornillo(b.dataset.sis === 'm' ? filas.find(t => t.d === '12' && t.L === 80 && t.fin === 'Zincado') : filas.find(t => t.d === '1/2' && t.L === 80 && t.pt === 'W')); });
$('largo').oninput = e => pintaTornillo(largos()[+e.target.value]);
$('menos').onclick = () => pintaTornillo(largos()[+$('largo').value - 1]);
$('mas').onclick = () => pintaTornillo(largos()[+$('largo').value + 1]);

function leeMedida(s) { // «M10x1x60 12.9», «m8 x 40 inox», «3/8 x 80»
  s = plano(s).replace(/,/g, '.').replace(/×|\*| por /g, 'x').replace(/["″]/g, '');
  const m = s.match(/\bm\s?(\d+)(?:\s*[x-]\s*([\d.]+))?(?:\s*x\s*([\d.]+))?/), p = !m && s.match(/(\d+-\d+\/\d+|\d+\/\d+)\s*(?:w|unc)?\s*(?:x\s*([\d.]+))?/);
  if (!m && !p) return null;
  const g = /\ba4\b|316/.test(s) ? 'A4' : /\ba2\b|304|inox/.test(s) ? 'A2' : (s.match(/\b(12\.9|10\.9|8\.8)\b/) || [])[1];
  const din = +(s.match(/93[13]/) || [])[0] || 0;
  let pt = null, L = null;
  if (m) { if (m[3]) { pt = +m[2]; L = +m[3]; } else if (m[2]) L = +m[2]; } else { L = p[2] ? +p[2] : null; if (/unc/.test(s)) pt = 'U'; }
  return { sys: m ? 'm' : 'p', d: m ? m[1] : p[1], pt, L, g, din };
}
function buscaMedida(q) {
  const d = filas.filter(t => t.sys === q.sys && t.d === q.d); if (!d.length) return null;
  const exige = [q.pt && (t => t.pt === q.pt), q.g && (t => t.g === q.g), q.L && (t => t.L === q.L), q.din && (t => t.din === q.din)].filter(Boolean);
  const ref = { ...act, d: q.d, pt: q.pt ?? (q.sys === 'm' ? NORMAL[q.d] : 'W'), fino: q.sys === 'm' && !!q.pt && q.pt < NORMAL[q.d], g: q.g || act.g, L: q.L || act.L, din: q.din || act.din };
  const ex = d.filter(t => exige.every(f => f(t)) && (q.pt || t.pt === ref.pt || q.sys === 'p'));
  return ex.length ? { t: cerca(ex, ref), exacto: true } : { t: cerca(d, ref), exacto: false };
}
$('f-medida').onsubmit = e => {
  e.preventDefault(); const q = leeMedida($('medida').value), r = q && buscaMedida(q);
  if (r) pintaTornillo(r.t);
  $('aviso-medida').textContent = !q ? 'Escríbela así: M12x60, M10x1x60 o 3/8x80.' : !r ? 'Ese diámetro no está en la web. Pregúntanos por WhatsApp.' : r.exacto ? 'Aquí lo tienes.' : 'Esa medida justa no está en la web. Te enseño la más parecida.';
};

const punto = (e, x, y) => e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
let cotas = null;
function acota({ largo: [a, b, c], cabeza, moneda }) {
  const W = $('tornillo').clientWidth, dy = 26, A = [a[0], a[1] - dy], B = [b[0], b[1] - dy], v = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...v) || 1, ux = v[0] / l * 8, uy = v[1] / l * 8, sg = 1;
  const f = (p, s) => `M${p[0] + s * (ux - uy * .5)} ${p[1] + s * (uy + ux * .5)}L${p[0]} ${p[1]}L${p[0] + s * (ux + uy * .5)} ${p[1] + s * (uy - ux * .5)}`;
  $('cotas').innerHTML = `<path d="M${a} L${A[0]} ${A[1] - 6}M${c} L${B[0]} ${B[1] - 6}M${A} L${B}${f(A, 1)}${f(B, -1)}"/>`;
  cotas ??= ['c-largo', 'c-llave', 'c-moneda'].map($);
  const an = cotas.map(e => e.offsetWidth), pon = (i, x, y) => punto(cotas[i], Math.max(6, Math.min(W - an[i] - 6, x)), Math.max(2, y));
  pon(0, (A[0] + B[0]) / 2 - an[0] / 2, (A[1] + B[1]) / 2 - 40); pon(1, cabeza[0] + 16, A[1] - 34); pon(2, moneda[0] - an[2] / 2, moneda[1] + 8);
}
pintaTornillo();
import('./tornillo3d.js').then(async m => { await document.fonts.load('800 40px Archivo').catch(() => {}); visor = m.crearVisor($('tornillo'), acota); pintaTornillo(); window.__listo = 1; })
  .catch(() => { document.querySelector('.visor').innerHTML = '<img src="img/tienda2.webp" alt="Pared de herramienta en la tienda" style="width:100%;height:100%;object-fit:cover">'; });

/* ---------- Catálogo ---------- */
const PORTADA = { 'Abrasivos': 21, 'Adhesivos y cintas': 81, 'Almacenaje': 163, 'Amarre': 210, 'Anclaje': 218, 'Cerrajería': 230, 'EPIs y vestuario': 239, 'Electricidad': 296, 'Elevación': 323, 'Herramienta eléctrica': 334, 'Herramienta manual': 340, 'Limpieza': 525, 'Lubricantes': 534, 'Maquinaria': 535, 'Medición': 545, 'Neumática': 564, 'Perforación': 577, 'Pintura y sprays': 603, 'Señalización': 615, 'Soldadura': 619, 'Tornillería': 623 };
const foto = i => `background-image:url(img/p${i / 25 | 0}.webp);background-size:500% 500%;background-position:${i % 5 * 25}% ${(i % 25 / 5 | 0) * 25}%`;
const precio = p => { const x = p.v.map(v => v[1]); return x.length && Math.min(...x) !== Math.max(...x) ? `<small>desde</small> ${eur(Math.min(...x))}` : eur(p.p); };
for (const p of productos) p.t = plano([p.n, p.b, p.c, p.s, p.r, ...p.v.map(v => v[2])].join(' '));
const cuentas = {}; for (const p of productos) cuentas[p.c] = (cuentas[p.c] || 0) + 1;
const fam = Object.keys(cuentas).sort((a, b) => cuentas[b] - cuentas[a]);
const PAG = innerWidth < 760 ? 10 : 20, E = { c: '', n: PAG };
const opciones = (id, txt, a) => { const v = $(id).value; $(id).innerHTML = `<option value="">${txt}</option>` + [...new Set(a.filter(Boolean))].sort((x, y) => x.localeCompare(y, 'es')).map(x => `<option>${esc(x)}</option>`).join(''); $(id).value = v; if ($(id).selectedIndex < 0) $(id).value = ''; };
function pintaCatalogo(reinicia = true) {
  if (reinicia) E.n = PAG;
  const enFam = productos.filter(p => !E.c || p.c === E.c);
  opciones('sub', 'Todos', enFam.map(p => p.s)); opciones('marca', 'Todas', enFam.map(p => p.b));
  const q = plano($('busca').value).split(/\s+/).filter(Boolean), s = $('sub').value, m = $('marca').value, o = $('orden').value;
  const r = enFam.filter(p => (!s || p.s === s) && (!m || p.b === m) && q.every(w => p.t.includes(w)));
  if (o) r.sort((a, b) => (a.p - b.p) * (o === 'asc' ? 1 : -1)); else if (!E.c && !q.length && !s && !m) r.sort((a, b) => a.i % 31 - b.i % 31 || a.i - b.i);
  $('familias').innerHTML = fam.map(f => `<button type="button" aria-pressed="${f === E.c}" data-v="${esc(f)}"><span class="foto" style="padding:0"><b style="${foto(PORTADA[f])}"></b></span><span>${esc(f)}<small>${cuentas[f]}</small></span></button>`).join('');
  const med = leeMedida($('busca').value), bm = med && med.L && buscaMedida(med);
  $('resumen').innerHTML = (r.length ? `${r.length} ${r.length === 1 ? 'producto' : 'productos'}${E.c ? ' en ' + esc(E.c.toLowerCase()) : ''}.` : bm ? 'Eso es una medida de tornillo.' : 'No hay nada con esa búsqueda en la web. Llama al 965 10 63 78 y te lo miran.') + (bm ? ` <button type="button" id="va-tor">Ver el tornillo ${esc(rosca(bm.t))} × ${coma(bm.t.L)}</button>` : '') + (E.c || q.length || s || m ? ' <button type="button" id="limpia">Quitar filtros</button>' : '');
  if (bm) $('va-tor').onclick = () => { pintaTornillo(bm.t); $('tornillos').scrollIntoView(); };
  if ($('limpia')) $('limpia').onclick = () => { E.c = ''; for (const i of ['busca', 'sub', 'marca', 'orden']) $(i).value = ''; pintaCatalogo(); };
  $('productos').innerHTML = r.slice(0, E.n).map(p => `<button type="button" class="prod" data-i="${p.i}"><span class="foto" style="${foto(p.i)}"></span><span class="m">${esc(p.b || p.c)}</span><span class="n">${esc(p.n)}</span><span class="p">${precio(p)}</span></button>`).join('');
  $('ver-mas').hidden = r.length <= E.n; $('ver-mas').textContent = `Ver más (quedan ${r.length - E.n})`;
}
$('familias').onclick = e => { const b = e.target.closest('button'); if (!b) return; const x = $('familias').scrollLeft; E.c = E.c === b.dataset.v ? '' : b.dataset.v; $('sub').value = $('marca').value = ''; pintaCatalogo(); $('familias').scrollLeft = x; $('familias').querySelector(`[data-v="${CSS.escape(b.dataset.v)}"]`).focus({ preventScroll: true }); };
$('busca').oninput = () => pintaCatalogo(); for (const i of ['sub', 'marca', 'orden']) $(i).onchange = () => pintaCatalogo();
$('ver-mas').onclick = () => { E.n += PAG; pintaCatalogo(false); };
pintaCatalogo();

$('productos').onclick = e => {
  const b = e.target.closest('.prod'); if (!b) return; const p = productos[+b.dataset.i], v = [...p.v].sort((a, b) => a[0].localeCompare(b[0], 'es', { numeric: true }));
  $('dp').innerHTML = `<span class="foto" style="${foto(p.i)}"></span><div class="info"><span class="ref">${esc([p.b, p.s || p.c].filter(Boolean).join(', '))}</span><h2 id="dp-n">${esc(p.n)}</h2>
    <p class="precio" id="dp-p"></p><p class="ref">IVA incluido</p>${v.length ? `<label for="dp-v">Medida o modelo</label><select id="dp-v">${v.map((x, i) => `<option value="${i}">${esc(x[0])}, ${eur(x[1])}</option>`).join('')}</select>` : ''}
    <div class="anadir"><label for="dp-c">Cantidad</label><input id="dp-c" type="number" min="1" max="999" value="1" inputmode="numeric"><button type="button" class="meter" id="dp-m">Añadir a mi lista</button></div>${p.d ? `<p class="d">${esc(p.d)}</p>` : ''}<p class="ref" id="dp-r"></p></div>`;
  const sel = () => v.length ? v[+$('dp-v').value] : ['', p.p, p.r], pon = () => { $('dp-p').textContent = eur(sel()[1]); $('dp-r').textContent = sel()[2] ? `Ref. ${sel()[2]}` : ''; };
  pon(); if (v.length) $('dp-v').onchange = pon;
  $('dp-m').onclick = () => { const s = sel(); mete({ k: p.id + '|' + s[2] + s[0], n: p.n + (s[0] ? `, ${s[0]}` : ''), r: s[2], c: s[1], q: cant($('dp-c')) }); $('d-producto').close(); };
  $('d-producto').showModal();
};

/* ---------- Mi lista ---------- */
let lista = [], nota = '';
try { const g = JSON.parse(localStorage.getItem('dayca-lista') || '{}'); lista = Array.isArray(g.lista) ? g.lista : []; nota = g.nota || ''; } catch {}
$('nota').value = nota;
const cant = e => Math.max(1, Math.min(999, Math.round(+e.value) || 1));
const guarda = () => { try { localStorage.setItem('dayca-lista', JSON.stringify({ lista, nota })); } catch {} };
let reloj; const di = t => { $('aviso').textContent = t; $('aviso').classList.add('va'); clearTimeout(reloj); reloj = setTimeout(() => $('aviso').classList.remove('va'), 2200); };
function mete(x) { const y = lista.find(i => i.k === x.k); y ? y.q = Math.min(999, y.q + x.q) : lista.push(x); pintaLista(); di('Añadido a tu lista'); }
$('mete').onclick = () => { mete({ k: act.r, n: nombre(act), x: `caja de ${act.u}`, r: act.r, c: act.c, q: cant($('cajas')) }); $('cajas').value = 1; };
function texto() { return ['Hola, quiero pedir este material:', ...lista.map(i => `- ${i.q} x ${i.n}${i.x ? ` (${i.x})` : ''}${i.r ? `. Ref. ${i.r}` : ''}`), ...(nota.trim() ? ['También necesito: ' + nota.trim()] : []), ...(lista.length ? [`Total según la web: ${eur(lista.reduce((t, i) => t + i.c * i.q, 0))}`] : [])].join('\n'); }
function pintaLista() {
  guarda(); const tot = lista.reduce((t, i) => t + i.c * i.q, 0); $('cuenta').textContent = lista.length;
  $('items').innerHTML = lista.length ? lista.map((i, n) => `<div class="item"><b>${esc(i.n)}<small>${esc([i.x, i.r && 'Ref. ' + i.r].filter(Boolean).join(', '))}</small></b><span>${eur(i.c * i.q)}</span><div><input type="number" id="q${n}" data-n="${n}" min="1" max="999" value="${+i.q}" aria-label="Cantidad" inputmode="numeric"><button type="button" data-x="${n}">Quitar</button></div></div>`).join('') : '<p>Todavía está vacía. Añade tornillos o productos y mándala de una vez: en la tienda te confirman precio y plazo.</p>';
  $('total').innerHTML = `<span>Total</span><span>${eur(tot)}</span>`;
  $('envio').textContent = !tot ? '' : tot >= 10000 ? 'IVA incluido. Pasas de 100 €: envío gratis en la península en productos del catálogo general.' : `IVA incluido. Te faltan ${eur(10000 - tot)} para el envío gratis en la península.`;
  enlace();
}
const enlace = () => { const v = !lista.length && !nota.trim(); $('wa').href = 'https://wa.me/34618269938?text=' + encodeURIComponent(texto()); $('wa').hidden = $('copia').hidden = v; };
$('items').onchange = e => { if (e.target.dataset.n) { lista[+e.target.dataset.n].q = cant(e.target); pintaLista(); } };
$('items').onclick = e => { if (e.target.dataset.x) { lista.splice(+e.target.dataset.x, 1); pintaLista(); } };
$('nota').oninput = e => { nota = e.target.value; guarda(); enlace(); };
$('copia').onclick = () => navigator.clipboard.writeText(texto()).then(() => di('Lista copiada'), () => di('No se ha podido copiar'));
$('abre-lista').onclick = () => $('d-lista').showModal();
document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.closest('.cierra')) d.close(); }));
pintaLista();

/* ---------- Horario y marcas ---------- */
{
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value]));
  const d = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), h = +p.hour + p.minute / 60, T = [[], ...Array(5).fill([[8, 14], [16, 19]]), [[9, 13]]], DIA = ['el domingo', 'el lunes', 'el martes', 'el miércoles', 'el jueves', 'el viernes', 'el sábado'];
  const ya = T[d].find(([a, b]) => h >= a && h < b); let s;
  if (ya) s = `Ahora es hora de tienda, hasta las ${ya[1]}:00.`;
  else { const l = T[d].find(([a]) => h < a); if (l) s = `Cerrado ahora. Abre hoy a las ${l[0]}:00.`; else { let n = (d + 1) % 7; while (!T[n].length) n = (n + 1) % 7; s = `Cerrado ahora. Abre ${DIA[n]} a las ${T[n][0][0]}:00.`; } }
  $('estado').textContent = s + ' En festivos, llama antes.';
}
const MARCAS = 'Format,SKF,WD-40,Festo,Tecnitem,Dofman,Knipex,Tayg,3M,Loctite,Stayer,Quilosa,Miarco,Marca,Kärcher,Bosch,Index,Bralo,Bollé Safety,Coplasva,Irega,FAL Seguridad,Jaz,Ambro-Sol,Ifam,Sika,Ponsa,Metabo,Krafft,Leatherman'.split(',');
$('muro').innerHTML = MARCAS.map((m, i) => `<b role="img" aria-label="${esc(m)}" style="background-position:${i % 6 * 20}% ${(i / 6 | 0) * 25}%"></b>`).join('');
