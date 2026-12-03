/* ==========================================================================
   School HR SaaS — Prototipo (Bootstrap 5.3 + design_system.md)
   SPA con rutas por hash. Datos simulados en memoria.
   ========================================================================== */
(() => {
'use strict';

/* ---------- Utilidades ---------- */
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem('shr.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('shr.' + k, JSON.stringify(v)); } catch {} }
};
const money = n => 'S/ ' + n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pad = n => String(n).padStart(2, '0');
const hhmm = d => pad(d.getHours()) + ':' + pad(d.getMinutes());
const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const initials = n => n.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const TODAY = new Date();
const fmtDateLong = d => d.toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const fmtDate = d => pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear();
/* Fecha local AAAA-MM-DD para inputs date (toISOString usa UTC y de noche daba el día siguiente) · v2 */
const isoD = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

/* ---------- Estados (§18) ---------- */
const ST = {
  puntual:      { ico: '✓', txt: 'Puntual' },
  tardanza:     { ico: '▲', txt: 'Tardanza' },
  inasistencia: { ico: '✕', txt: 'Inasistencia' },
  justificada:  { ico: '◆', txt: 'Justificada' },
  salida:       { ico: '◀', txt: 'Salida anticipada' },
  pendiente:    { ico: '○', txt: 'Pendiente' }
};
const badge = (st, extra = '', solid = false) =>
  `<span class="status-badge status-badge--${st}${solid ? ' solid' : ''}"><span class="sb-ico" aria-hidden="true">${ST[st].ico}</span>${ST[st].txt}${extra ? ' · ' + esc(extra) : ''}</span>`;

/* Estados de una solicitud de justificación (§18.1) — mismos badges en Admin y Docente */
const JST = {
  pendiente: { cls: 'pendiente',    ico: '○', txt: 'Pendiente de revisión' },
  aprobada:  { cls: 'justificada',  ico: '◆', txt: 'Aprobada' },
  rechazada: { cls: 'inasistencia', ico: '✕', txt: 'Rechazada' }
};
const justifBadge = estado => { const s = JST[estado];
  return `<span class="status-badge status-badge--${s.cls}"><span class="sb-ico" aria-hidden="true">${s.ico}</span>${s.txt}</span>`; };
/* Tipo de registro que se justifica → estado de asistencia */
const JTIPO = { tardanza: 'Tardanza', inasistencia: 'Inasistencia', salida: 'Salida anticipada' };
const tipoBadge = tipo => badge(Object.keys(JTIPO).find(k => JTIPO[k] === tipo) || 'inasistencia');

/* ---------- Datos simulados ---------- */
const PEOPLE = [
  ['María Torres Vega',       '41235678', 'Matemática',        'Sede Central', 'Docente',        'puntual',      '07:38', '14:35'],
  ['Jorge Huamán Ríos',       '42567812', 'Comunicación',      'Sede Central', 'Docente',        'tardanza',     '08:07', '14:40'],
  ['Rosa Chávez Paredes',     '43678123', 'Ciencia y Tecnología','Sede Norte', 'Docente',        'puntual',      '07:41', '14:31'],
  ['Luis Quispe Mamani',      '40891234', 'Historia',          'Sede Central', 'Docente',        'puntual',      '07:44', '14:30'],
  ['Carmen Flores Díaz',      '44912345', 'Inglés',            'Sede Norte',   'Docente',        'inasistencia', '',      ''],
  ['Marco Salazar Núñez',     '70112233', 'Matemática',        'Sede Norte',   'Docente',        'puntual',      '07:36', '14:32'],
  ['Ana Gutiérrez León',      '45123456', 'Arte y Cultura',    'Sede Central', 'Docente',        'justificada',  '',      ''],
  ['Pedro Mendoza Salas',     '46234567', 'Educación Física',  'Sede Central', 'Docente',        'puntual',      '07:30', '14:35'],
  ['Lucía Vargas Soto',       '47345678', 'Comunicación',      'Sede Norte',   'Docente',        'tardanza',     '08:12', '14:30'],
  ['Raúl Castillo Pérez',     '48456789', 'Ciencia y Tecnología','Sede Central','Docente',       'salida',       '07:40', '12:10'],
  ['Silvia Rojas Campos',     '49567890', 'Religión',          'Sede Central', 'Docente',        'puntual',      '07:42', '14:33'],
  ['Diego Ramírez Cruz',      '41678901', 'Computación',       'Sede Norte',   'Docente',        'puntual',      '07:39', '14:31'],
  ['Elena Paredes Ruiz',      '42789012', 'Matemática',        'Sede Central', 'Docente',        'puntual',      '07:35', '14:36'],
  ['Patricia Ramos Aguilar',  '45781234', 'Recursos Humanos',  'Sede Central', 'Administrativo', 'puntual',      '07:50', ''],
  ['Óscar Medina Luna',       '43890123', 'Secretaría',        'Sede Central', 'Administrativo', 'puntual',      '07:52', ''],
  ['Julia Espinoza Vera',     '44901234', 'Contabilidad',      'Sede Norte',   'Administrativo', 'tardanza',     '08:15', '']
];
const DB = {
  people: PEOPLE.map((p, i) => ({
    id: 'D-' + String(i + 1).padStart(3, '0'), n: p[0], dni: p[1], area: p[2], sede: p[3], tipo: p[4], st: p[5], in: p[6], out: p[7],
    email: p[0].split(' ')[0][0].toLowerCase() + p[0].split(' ')[1].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') + '@sanjose.edu.pe',
    tel: '9' + String(10000000 + i * 734219).slice(0, 8),
    ingreso: fmtDate(addDays(TODAY, -(300 + i * 211))),
    basico: [2400, 2200, 2350, 2500, 2100, 2300, 2150, 2250, 2200, 2400, 2100, 2300, 2450, 3200, 1900, 2600][i]
  })),
  contracts: [],
  replacements: [
    { id: 'R-031', ausente: 'Carmen Flores Díaz', curso: 'Inglés · 3.° B', fecha: fmtDate(TODAY), hora: '08:00 – 09:30', sede: 'Sede Norte', estado: 'pendiente', asignado: '' },
    { id: 'R-032', ausente: 'Carmen Flores Díaz', curso: 'Inglés · 4.° A', fecha: fmtDate(TODAY), hora: '10:00 – 11:30', sede: 'Sede Norte', estado: 'pendiente', asignado: '' },
    { id: 'R-033', ausente: 'Ana Gutiérrez León', curso: 'Arte y Cultura · 1.° C', fecha: fmtDate(TODAY), hora: '11:30 – 13:00', sede: 'Sede Central', estado: 'pendiente', asignado: '' },
    { id: 'R-029', ausente: 'Raúl Castillo Pérez', curso: 'Ciencia y Tecnología · 5.° A', fecha: fmtDate(addDays(TODAY, -1)), hora: '12:30 – 14:00', sede: 'Sede Central', estado: 'asignado', asignado: 'Rosa Chávez Paredes' }
  ],
  justifs: [
    { id: 'J-118', n: 'Ana Gutiérrez León', fecha: fmtDate(TODAY), tipo: 'Inasistencia', motivo: 'Cita médica (EsSalud)', adj: 'constancia_cita.pdf', estado: 'pendiente' },
    { id: 'J-117', n: 'Jorge Huamán Ríos', fecha: fmtDate(TODAY), tipo: 'Tardanza', motivo: 'Paro de transporte en Av. Arequipa', adj: '', estado: 'pendiente' },
    { id: 'J-115', n: 'Lucía Vargas Soto', fecha: fmtDate(addDays(TODAY, -2)), tipo: 'Tardanza', motivo: 'Trámite en UGEL', adj: 'cargo_ugel.jpg', estado: 'aprobada' },
    { id: 'J-116', n: 'Diego Ramírez Cruz', fecha: fmtDate(addDays(TODAY, -6)), tipo: 'Inasistencia', motivo: 'Duelo por familiar directo', adj: 'acta_defuncion.pdf', estado: 'aprobada' },
    { id: 'J-113', n: 'Rosa Chávez Paredes', fecha: fmtDate(addDays(TODAY, -9)), tipo: 'Tardanza', motivo: 'Tráfico en la Panamericana', adj: '', estado: 'rechazada' },
    { id: 'J-112', n: 'Carmen Flores Díaz', fecha: fmtDate(addDays(TODAY, -12)), tipo: 'Inasistencia', motivo: 'Descanso médico de 1 día', adj: 'certificado_medico.pdf', estado: 'aprobada' },
    { id: 'J-109', n: 'Marco Salazar Núñez', fecha: fmtDate(addDays(TODAY, -45)), tipo: 'Tardanza', motivo: 'Transporte / fuerza mayor', adj: '', estado: 'aprobada' }
  ],
  audit: [
    ['Patricia Ramos', addDays(TODAY, 0), '09:12', 'Aprobó justificación', 'J-116 · Silvia Rojas Campos', true],
    ['Patricia Ramos', addDays(TODAY, -1), '17:40', 'Modificó contrato', 'C-0207 · Diego Ramírez Cruz — fin 31/12/2026', true],
    ['Óscar Medina', addDays(TODAY, -1), '11:05', 'Registró docente', 'D-013 · Elena Paredes Ruiz', false],
    ['Patricia Ramos', addDays(TODAY, -2), '16:22', 'Asignó reemplazo', 'R-029 · Rosa Chávez → 5.° A', false],
    ['Julia Espinoza', addDays(TODAY, -3), '12:48', 'Registró pago', 'Planilla agosto · 13 docentes', true],
    ['Sistema', addDays(TODAY, -3), '00:05', 'Cálculo automático', 'Tardanzas del día: 3', false]
  ]
};
DB.people.forEach((p, i) => {
  const tipos = ['Plazo fijo', 'Indeterminado', 'Por horas'];
  const ini = addDays(TODAY, -(120 + i * 37));
  const fin = [12, 25, 180, 360, 8, 200, 95, 400, 28, 150, 60, 310, 250, 500, 45, 330][i];
  DB.contracts.push({ id: 'C-02' + String(i + 1).padStart(2, '0'), pid: p.id, n: p.n, tipo: tipos[i % 3], ini, fin: addDays(TODAY, fin), anulado: false });
});
/* v3 · Asistencia inteligente: cada marcación guarda cómo se verificó (innovacion/asistencia_inteligente.md) */
const SIG_UBI = (ok, d) => ({ ok, txt: ok ? `Ubicación (a ${d} m)` : 'Ubicación fuera de la zona' });
const SIG_RED = ok => ({ ok, txt: ok ? 'Red del colegio' : 'Red del colegio no detectada' });
DB.people.forEach((p, i) => {
  if (!p.in) return;
  p.verif = { estado: 'verificada', metodo: 'aviso', senales: [SIG_UBI(true, 20 + (i * 17) % 80), SIG_RED(true)] };
  if (p.n === 'Jorge Huamán Ríos') p.verif = { estado: 'pendiente', metodo: 'aviso', senales: [SIG_UBI(true, 64), SIG_RED(false)], detalle: 'Solo se confirmó la ubicación: no se detectó la red del colegio.' };
  if (p.n === 'Rosa Chávez Paredes') p.verif = { estado: 'verificada', metodo: 'qr', senales: [{ ok: true, txt: 'Código QR de la entrada' }] };
});
const findPerson = n => DB.people.find(p => p.n === n);
/* Búsqueda de personas: parcial, sin mayúsculas ni tildes, por nombre, DNI o código (Personal, Historial · MV-05) */
const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
const matchPerson = (p, q) => { q = norm(q); return !q || norm(p.n).includes(q) || p.dni.includes(q) || norm(p.id).includes(q); };
const contractState = c => {
  if (c.anulado) return { k: 'anulado', ico: '✕', txt: 'Anulado', cls: 'status-badge--pendiente' };
  const d = Math.round((c.fin - TODAY) / 864e5);
  if (d < 0) return { k: 'vencido', ico: '✕', txt: 'Vencido', cls: 'status-badge--inasistencia' };
  if (d <= 30) return { k: 'porvencer', ico: '▲', txt: `Vence en ${d} días`, cls: 'status-badge--tardanza' };
  return { k: 'vigente', ico: '✓', txt: 'Vigente', cls: 'status-badge--puntual' };
};
/* MV-06 · P04: badge de contrato = calendario + glifo de atención (▲ / ✕ / ✓) + texto, forma rectangular */
const contractBadge = (c, extra = "") => { const s = contractState(c); return `<span class="status-badge is-contract ${s.cls}${extra}"><i class="bi bi-calendar3 sb-cal" aria-hidden="true"></i><span class="sb-ico" aria-hidden="true">${s.ico}</span>${s.txt}</span>`; };
const lateMin = p => p.in ? Math.max(0, toMin(p.in) - toMin(SCHEDULE_START) - 0) : 0;
const SCHEDULE_START = '07:45';
const SCHEDULE_END = '14:30';

/* ---------- Apariencia: temas y modo (§39–§41) ---------- */
const THEMES = {
  bosque:  { label: 'Bosque',  desc: 'Verde petróleo · por defecto', s: { 50: '#ECF6F3', 100: '#D3EBE4', 200: '#A7DCCB', 300: '#6FC2AA', 500: '#2A8C72', 700: '#1D6B57', 800: '#175545', 900: '#0F3B30' } },
  indigo:  { label: 'Índigo',  desc: 'Violeta azulado, tecnológico', s: { 50: '#EEF0FE', 100: '#DEE1FC', 200: '#C7CBFA', 300: '#A3A9F7', 500: '#5B5FE0', 700: '#4338CA', 800: '#3730A3', 900: '#262073' } },
  ciruela: { label: 'Ciruela', desc: 'Morado cálido, editorial', s: { 50: '#F8EFF7', 100: '#EFDDEE', 200: '#E6C6E4', 300: '#D19BCE', 500: '#9E4C9B', 700: '#7A3478', 800: '#62295F', 900: '#421B40' } },
  grafito: { label: 'Grafito', desc: 'Neutro sobrio, máxima calma', s: { 50: '#F1F3F6', 100: '#E3E7EC', 200: '#CDD5E0', 300: '#AEBACB', 500: '#66758A', 700: '#3D4A57', 800: '#2E3843', 900: '#1E252D' } },
  oceano:  { label: 'Océano',  desc: 'Azul institucional clásico', s: { 50: '#EAF3F9', 100: '#D5E6F2', 200: '#B5D3EA', 300: '#86B7DA', 500: '#3A78A6', 700: '#24557A', 800: '#1D4563', 900: '#17324D' } }
};
const hexToRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const rgbToHex = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
const mix = (a, b, t) => { const x = hexToRgb(a), y = hexToRgb(b); return rgbToHex(x.map((v, i) => v + (y[i] - v) * t)); };
function contrast(hex, other = '#FFFFFF') {
  const L = h => { const c = hexToRgb(h).map(v => v / 255).map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  const a = L(hex), b = L(other); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
}
/* Genera una escala accesible desde el color del colegio (§40.3):
   700 se oscurece hasta 4.5:1 con blanco; 300 se aclara hasta 4.5:1 con 900 y con la superficie oscura. */
function generateScale(hex) {
  let c700 = hex.toUpperCase(), steps = 0;
  while (contrast(c700) < 4.5 && steps < 30) { c700 = mix(c700, '#000000', .06); steps++; }
  const s = { 700: c700, 800: mix(c700, '#000000', .2), 900: mix(c700, '#000000', .45), 500: mix(c700, '#FFFFFF', .22) };
  let t = .45; s[300] = mix(c700, '#FFFFFF', t);
  while ((contrast(s[300], s[900]) < 4.5 || contrast(s[300], '#161B22') < 4.5) && t < .9) { t += .05; s[300] = mix(c700, '#FFFFFF', t); }
  s[200] = mix(c700, '#FFFFFF', Math.min(.95, t + .2)); s[100] = mix(c700, '#FFFFFF', .86); s[50] = mix(c700, '#FFFFFF', .93);
  return { scale: s, adjusted: c700 !== hex.toUpperCase() };
}
const scaleOf = key => key === 'institucional' ? generateScale(S.school.color).scale : THEMES[key].s;
const themeLabel = k => k === 'institucional' ? 'Institucional' : THEMES[k].label;
const themeKeys = () => [...Object.keys(THEMES), 'institucional'];
const mql = window.matchMedia('(prefers-color-scheme: dark)');
const isDark = () => S.look.mode === 'dark' || (S.look.mode === 'system' && mql.matches);

function applyAppearance(animate = true) {
  const r = document.documentElement;
  if (animate && !S.a11y?.motion && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    r.classList.add('theme-anim'); clearTimeout(applyAppearance.t); applyAppearance.t = setTimeout(() => r.classList.remove('theme-anim'), 320);
  }
  r.setAttribute('data-bs-theme', isDark() ? 'dark' : 'light');
  r.setAttribute('data-theme-color', S.look.theme);
  r.setAttribute('data-sidebar', S.look.sidebar);
  const custom = S.look.theme === 'institucional' ? scaleOf('institucional') : null;
  [50, 100, 200, 300, 500, 700, 800, 900].forEach(k => custom ? r.style.setProperty('--p-' + k, custom[k]) : r.style.removeProperty('--p-' + k));
  store.set('customScale', custom);
  $$('[data-mode-toggle]').forEach(b => { b.setAttribute('aria-label', isDark() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'); $('i', b).className = 'bi bi-' + (isDark() ? 'sun' : 'moon-stars'); });
  $$('[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === S.look.mode)));
  $$('[data-theme]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.theme === S.look.theme)));
  $$('[data-sb-style]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.sbStyle === S.look.sidebar)));
}
function setLook(key, val, silent = false) {
  const prev = S.look[key];
  if (prev === val) return;
  S.look[key] = val; store.set(key, val); applyAppearance();
  if (!silent && key === 'theme') toast('info', `Tema ${themeLabel(val)} aplicado`, 'Los colores de estado no cambian con el tema.', { undo: () => setLook('theme', prev, true) });
}
function renderAppearanceMenu() {
  $('#appearanceMenu').innerHTML = `
    <h3>Modo</h3>
    <div class="segmented w-100" role="group" aria-label="Modo de color">
      <button data-mode="light"><i class="bi bi-sun"></i> Claro</button>
      <button data-mode="dark"><i class="bi bi-moon-stars"></i> Oscuro</button>
      <button data-mode="system"><i class="bi bi-circle-half"></i> Sistema</button>
    </div>
    <h3 class="mt-3">Tema</h3>
    <div class="theme-dots" role="group" aria-label="Tema de color">
      ${themeKeys().map(k => `<button class="theme-dot" data-theme="${k}" style="background:${scaleOf(k)[700]}" aria-label="Tema ${themeLabel(k)}" title="${themeLabel(k)}"></button>`).join('')}
    </div>
    <h3 class="mt-3">Sidebar</h3>
    <div class="segmented w-100" role="group" aria-label="Estilo del sidebar">
      <button data-sb-style="claro"><i class="bi bi-layout-sidebar"></i> Claro</button>
      <button data-sb-style="color"><i class="bi bi-layout-sidebar-inset"></i> De color</button>
    </div>
    <h3 class="mt-3">Tamaño del texto <span class="text-muted fw-normal tnum" data-a11y-scale-label></span></h3>
    <div class="segmented w-100" role="group" aria-label="Tamaño del texto">
      <button data-a11y-step="-1" aria-label="Texto más pequeño"><span aria-hidden="true" style="font-size:.8rem">A−</span></button>
      <button data-a11y-scale="100"><span aria-hidden="true">A</span><span class="visually-hidden">Tamaño normal</span></button>
      <button data-a11y-step="1" aria-label="Texto más grande"><span aria-hidden="true" style="font-size:1.1rem">A+</span></button>
    </div>
    <a href="#/apariencia" class="btn btn-outline-secondary btn-sm w-100 mt-3" data-close-appearance><i class="bi bi-universal-access" aria-hidden="true"></i> Accesibilidad y más opciones</a>`;
  if (typeof applyA11y === 'function' && S.a11y) applyA11y();
  applyAppearance(false);
}

/* ---------- Estado global ---------- */
const S = {
  user: null,
  collapsed: store.get('collapsed', false),
  groups: store.get('groups', {}),
  online: navigator.onLine,
  forceOffline: false,
  simSkew: false,   // v4.7 · demo: hora del celular cambiada
  school: (() => {
    const def = { name: 'I.E.P. San José', short: 'I.E.P. San José', motto: 'Educar en valores', color: '#B4532A', tol: 10, logo: '',
      ruc: '20481234567', razon: 'Asociación Educativa San José', gestion: 'Privada', ugel: 'UGEL 03 Breña',
      dir: 'Av. Arequipa 1450', distrito: 'Lince', provincia: 'Lima', region: 'Lima', tel: '01 471 2345', email: 'contacto@sanjose.edu.pe', web: 'sanjose.edu.pe',
      director: 'Lic. Ana María Quiroz Peña', rrhh: 'Patricia Ramos Aguilar',
      niveles: { inicial: { on: false, cod: '' }, primaria: { on: true, cod: '0612345' }, secundaria: { on: true, cod: '0612352' } },
      sedes: [{ n: 'Sede Central', dir: 'Av. Arequipa 1450, Lince', lat: '-12.0853', lng: '-77.0364', radio: 120, wifi: 'SanJose-Docentes' }, { n: 'Sede Norte', dir: 'Av. Túpac Amaru 820, Independencia', lat: '-11.9932', lng: '-77.0617', radio: 100, wifi: 'SanJose-Norte' }],
      anio: { ini: '2026-03-09', fin: '2026-12-18' } };
    const st = store.get('school', {});
    return { ...def, ...st, niveles: { ...def.niveles, ...(st.niveles || {}) }, anio: { ...def.anio, ...(st.anio || {}) }, sedes: (st.sedes || def.sedes).map(s => ({ lat: '', lng: '', radio: 100, wifi: '', ...(def.sedes.find(d => d.n === s.n) || {}), ...s })) };
  })(),
  look: { mode: store.get('mode', 'system'), theme: store.get('theme', 'bosque'), sidebar: store.get('sidebar', 'claro') },
  punch: { in: null, out: null, st: null, queued: false },
  simTime: 'now',
  geo: { zona: 'dentro', dist: 35, wifi: true },          // v3 · ubicación simulada del docente
  loc: store.get('loc', { consent: null, auto: false }),   // v3 · preferencias de ubicación del docente
  early: { resp: null },                                   // v3 · respuesta a la alerta temprana (docente con sesión)
  alerts: {},                                              // alertas tempranas recibidas por RR. HH., por DNI
  sort: { key: 'n', dir: 1 },
  filters: { q: '', area: '', contrato: '' },
  sel: {}
};
/* Cuentas demo: RR. HH. + todos los docentes de DB.people (cada uno entra con su DNI).
   Las marcaciones y alertas se sincronizan por DNI en Firebase, así varios docentes pueden probar a la vez desde sus celulares. */
const DEFAULT_DOCENTE = '70112233';
const USERS = {
  admin: { role: 'admin', name: 'Patricia Ramos', short: 'RR. HH.', roleLabel: 'Administración / RR. HH.', dni: '45781234' }
};
const docentes = () => DB.people.filter(p => p.tipo === 'Docente');
/* key: 'admin', 'docente' (alias del docente por defecto) o el DNI de un docente */
function userOf(key) {
  if (key === 'admin' || key === USERS.admin.dni) return USERS.admin;
  const p = docentes().find(x => x.dni === (key === 'docente' ? DEFAULT_DOCENTE : key));
  if (!p) return null;
  const [nom, ap] = p.n.split(' ');
  return { role: 'docente', name: `${nom} ${ap}`, short: 'Docente', roleLabel: `Docente · ${p.sede}`, dni: p.dni };
}

/* ---------- Navegación por rol (§26) ---------- */
const NAV = {
  admin: [
    { n: '00', ico: 'grid-1x2', label: 'Inicio', href: '#/inicio' },
    { section: 'Gestión' },
    { n: '01', ico: 'people', label: 'Personal', id: 'personal', children: [
      { label: 'Docentes', href: '#/personal/docentes' },
      { label: 'Administrativos', href: '#/personal/administrativos' } ] },
    { n: '02', ico: 'clock-history', label: 'Asistencia', id: 'asistencia', children: [
      { label: 'Registro diario', href: '#/asistencia/diario' },
      { label: 'Historial', href: '#/asistencia/historial' },
      { label: 'Justificaciones', href: '#/asistencia/justificaciones' },
      { label: 'QR de la entrada', href: '#/asistencia/qr' } ] },
    { n: '03', ico: 'calendar-week', label: 'Horarios', href: '#/horarios' },
    { n: '04', ico: 'file-earmark-text', label: 'Contratos', href: '#/contratos' },
    { n: '05', ico: 'arrow-left-right', label: 'Reemplazos', href: '#/reemplazos' },
    { n: '06', ico: 'cash-stack', label: 'Planillas', href: '#/planillas' },
    { n: '07', ico: 'bar-chart-line', label: 'Reportes', href: '#/reportes' },
    { section: 'Sistema' },
    { n: '08', ico: 'shield-check', label: 'Auditoría', href: '#/auditoria' },
    { n: '09', ico: 'gear', label: 'Configuración', href: '#/configuracion' }
  ],
  docente: [
    { n: '00', ico: 'grid-1x2', label: 'Mi panel', href: '#/inicio' },
    { section: 'Mi información' },
    { n: '01', ico: 'clock-history', label: 'Mi asistencia', href: '#/mi-asistencia' },
    { n: '02', ico: 'calendar-week', label: 'Mi horario', href: '#/mi-horario' },
    { n: '03', ico: 'cash-stack', label: 'Mis pagos', href: '#/mis-pagos' },
    { section: 'Sistema' },
    { n: '04', ico: 'gear', label: 'Configuración', href: '#/apariencia' }
  ]
};
const allowedHrefs = role => NAV[role].flatMap(i => i.children ? i.children.map(c => c.href) : i.href ? [i.href] : []).concat('#/perfil', '#/apariencia');

function renderNav() {
  const html = NAV[S.user.role].map(item => {
    if (item.section) return `<div class="sb-section">${item.section}</div>`;
    if (item.children) {
      const open = !!S.groups[item.id];
      return `<div class="sb-group">
        <button class="sb-item" data-group="${item.id}" aria-expanded="${open}" aria-controls="grp-${item.id}" data-tip="${item.label}">
          <i class="bi bi-${item.ico}" aria-hidden="true"></i><span class="sb-num">${item.n}</span><span class="sb-label">${item.label}</span><i class="bi bi-chevron-right sb-chev sb-label" aria-hidden="true"></i>
        </button>
        <ul class="sb-sub collapse${open ? ' show' : ''}" id="grp-${item.id}">
          ${item.children.map(c => `<li><a href="${c.href}">${c.label}</a></li>`).join('')}
        </ul></div>`;
    }
    return `<a class="sb-item" href="${item.href}" data-tip="${item.label}"><i class="bi bi-${item.ico}" aria-hidden="true"></i><span class="sb-num">${item.n}</span><span class="sb-label">${item.label}</span></a>`;
  }).join('');
  $('#sbNav').innerHTML = html;

  $$('#sbNav [data-group]').forEach(btn => {
    const id = btn.dataset.group;
    const el = $('#grp-' + id);
    const col = bootstrap.Collapse.getOrCreateInstance(el, { toggle: false });
    el.addEventListener('show.bs.collapse', () => { btn.setAttribute('aria-expanded', 'true'); S.groups[id] = true; store.set('groups', S.groups); });
    el.addEventListener('hide.bs.collapse', () => { btn.setAttribute('aria-expanded', 'false'); S.groups[id] = false; store.set('groups', S.groups); });
    btn.addEventListener('click', e => {
      // MV-02: en modo íconos el clic abre el submenú flotante (antes saltaba directo al primer submódulo)
      if (isCompact()) { if (flyBtn === btn && e.detail === 0) closeFlyout(); else openFlyout(btn, e.detail === 0); return; }
      col.toggle();
    });
  });
}
function markActiveNav() {
  const h = location.hash;
  $$('#sbNav .active').forEach(e => e.classList.remove('active'));
  $$('#sbNav [aria-current]').forEach(e => e.removeAttribute('aria-current'));
  const link = $$('#sbNav a').filter(a => !a.closest('#sbFlyout')).find(a => h === a.getAttribute('href'));
  if (!link) return;
  link.classList.add('active'); link.setAttribute('aria-current', 'page');
  const sub = link.closest('.sb-sub');
  if (sub) {
    const btn = $(`[data-group="${sub.id.replace('grp-', '')}"]`);
    btn.classList.add('active');
    if (!sub.classList.contains('show')) bootstrap.Collapse.getOrCreateInstance(sub, { toggle: false }).show();
  }
}

/* ---------- Sidebar plegable (§11) ---------- */
const isDesktop = () => window.matchMedia('(min-width: 992px)').matches;
const isRail = () => window.matchMedia('(min-width: 768px) and (max-width: 991.98px)').matches;
/* Menú en modo íconos: plegado por el usuario en escritorio, o riel en 768–991 px sin desplegar */
const isCompact = () => (S.collapsed && isDesktop()) || (isRail() && !$('#app').classList.contains('sb-open'));

/* ---------- Submenú flotante (MV-02 · §11.1) ---------- */
let flyBtn = null, flyTimer = null;
function openFlyout(btn, focusFirst = false) {
  clearTimeout(flyTimer);
  const item = NAV[S.user.role].find(i => i.id === btn.dataset.group);
  let fly = $('#sbFlyout');
  if (!fly) { fly = document.createElement('div'); fly.id = 'sbFlyout'; fly.className = 'sb-flyout'; fly.hidden = true; }
  if (flyBtn && flyBtn !== btn) flyBtn.setAttribute('aria-expanded', 'false');
  fly.innerHTML = `<p class="sb-fly-title" id="flyTitle">${item.label}</p>
    <ul aria-labelledby="flyTitle">${item.children.map(c => `<li><a href="${c.href}"${location.hash === c.href ? ' class="active" aria-current="page"' : ''}>${c.label}</a></li>`).join('')}</ul>`;
  btn.after(fly); // justo después del botón: el orden de tabulación sigue siendo natural
  const r = btn.getBoundingClientRect();
  fly.hidden = false;
  fly.style.left = (r.right + 8) + 'px';
  fly.style.top = Math.min(r.top, window.innerHeight - fly.offsetHeight - 8) + 'px';
  flyBtn = btn; btn.setAttribute('aria-expanded', 'true');
  const tip = $('.sb-tip'); if (tip) tip.hidden = true;
  if (focusFirst) $('a', fly).focus();
}
function closeFlyout(returnFocus = false) {
  clearTimeout(flyTimer);
  const fly = $('#sbFlyout');
  if (!fly || fly.hidden) return;
  fly.hidden = true;
  if (flyBtn) { flyBtn.setAttribute('aria-expanded', 'false'); if (returnFocus) flyBtn.focus(); }
  flyBtn = null;
}
function applyCollapsed() {
  $('#app').classList.toggle('sb-collapsed', S.collapsed);
  const b = $('#collapseBtn');
  b.setAttribute('aria-expanded', String(!S.collapsed));
  // AC-03: desplegado, el nombre sale del texto visible ("Plegar menú Ctrl B"); plegado no hay texto visible
  if (S.collapsed) b.setAttribute('aria-label', 'Expandir menú'); else b.removeAttribute('aria-label');
}
function toggleCollapsed() { S.collapsed = !S.collapsed; store.set('collapsed', S.collapsed); applyCollapsed(); }
function setMobileOpen(open) {
  $('#app').classList.toggle('sb-open', open);
  $('#menuBtn').setAttribute('aria-expanded', String(open));
  if (open) setTimeout(() => $('#sbNav a, #sbNav button')?.focus(), 50);
}

/* ---------- Toasts v2 (§19) ----------
   toast(type, title, msg, { undo, action:{label,run}, persistent, duration })
   type: success | error | warning | info | loading
   Devuelve { update(type,title,msg,opts), close() } — útil para "cargando → resultado". */
const TOAST_ICO = { success: '✓', error: '✕', warning: '▲', info: 'i' };
const TOAST_DUR = { success: 4500, info: 4500, warning: 6500, error: 8000, loading: 0 };
function toast(type, title, msg = '', opts = {}) {
  const box = $('#toasts');
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('aria-atomic', 'true');
  let timer = null, remaining = 0, startedAt = 0, closed = false;
  const inst = new bootstrap.Toast(el, { autohide: false });

  const close = () => { if (closed) return; closed = true; el.dataset.closing = 1; clearTimeout(timer); inst.hide(); };
  const pause = () => { if (!timer) return; clearTimeout(timer); timer = null; remaining -= Date.now() - startedAt; };
  const resume = () => { if (timer || remaining <= 0 || closed) return; startedAt = Date.now(); timer = setTimeout(close, remaining); };

  function render(t, ti, m, o) {
    clearTimeout(timer); timer = null;
    const dur = o.persistent ? 0 : (o.duration ?? TOAST_DUR[t]);
    el.dataset.type = t;
    el.setAttribute('role', t === 'error' ? 'alert' : 'status');
    el.setAttribute('aria-live', t === 'error' ? 'assertive' : 'polite');
    const actions = [];
    if (o.undo) actions.push('<button class="btn btn-ghost btn-sm" data-t-undo>Deshacer</button>');
    if (o.action) actions.push(`<button class="btn btn-ghost btn-sm" data-t-action>${esc(o.action.label)}</button>`);
    el.innerHTML = `<div class="toast-body">
        <span class="t-ico" aria-hidden="true">${t === 'loading' ? '<span class="spinner-border t-spin"></span>' : TOAST_ICO[t]}</span>
        <div class="flex-grow-1" style="min-width:0"><p class="t-title">${esc(ti)}</p>${m ? `<p class="t-msg">${esc(m)}</p>` : ''}
          ${actions.length ? `<div class="t-actions">${actions.join('')}</div>` : ''}</div>
        ${t === 'loading' ? '' : '<button type="button" class="btn-close btn-sm" aria-label="Cerrar notificación"></button>'}
      </div>${dur ? `<span class="t-progress" style="--t-dur:${dur}ms" aria-hidden="true"></span>` : ''}`;
    $('.btn-close', el)?.addEventListener('click', close);
    if (o.undo) $('[data-t-undo]', el).onclick = () => { o.undo(); close(); };
    if (o.action) $('[data-t-action]', el).onclick = () => { o.action.run(); close(); };
    remaining = dur;
    if (dur && !el.matches(':hover')) resume();
  }

  render(type, title, msg, opts);
  el.addEventListener('mouseenter', pause); el.addEventListener('mouseleave', resume);
  el.addEventListener('focusin', pause);    el.addEventListener('focusout', resume);
  el.addEventListener('hidden.bs.toast', () => el.remove());

  // Máximo 3 visibles: se descarta el más antiguo
  const live = $$('.toast', box).filter(t => !t.dataset.closing);
  if (live.length >= 3) { live[0].dataset.closing = 1; bootstrap.Toast.getInstance(live[0])?.hide(); }
  box.appendChild(el);
  inst.show();
  return { close, update: (t, ti, m = '', o = {}) => { if (!closed) render(t, ti, m, o); } };
}

/* ---------- Auditoría ---------- */
function audit(action, detail, sensitive = false) {
  DB.audit.unshift([S.user.name, new Date(), hhmm(new Date()), action, detail, sensitive]);
}

/* ---------- Confirmación / formularios ---------- */
/* tone: 'danger' (destructiva, por defecto) | estado de asistencia ('salida', 'tardanza'…) para advertencias (§19.6)
   list: elementos afectados (texto) · alt: { label, run } acción secundaria destructiva (§19.6, MV-04) */
function confirmAction({ title, msg, ok = 'Confirmar', cancel = 'Cancelar', onOk, tone = 'danger', audit = true, list = null, alt = null }) {
  $('#confirmCancel').textContent = cancel;   // MV-11: evita "Cancelar" junto a "Cancelar asignación"
  $('#confirmTitle').textContent = title;
  $('#confirmMsg').textContent = msg;
  const ul = $('#confirmList');
  ul.hidden = !list; ul.innerHTML = list ? list.map(t => `<li>${esc(t)}</li>`).join('') : '';
  $('#confirmModal .modal-dialog').style.maxWidth = list || alt ? '600px' : '440px';
  const altBtn = $('#confirmAlt');
  altBtn.hidden = !alt;
  if (alt) {
    altBtn.textContent = alt.label;
    altBtn.onclick = () => { $('#confirmModal').addEventListener('hidden.bs.modal', () => alt.run(), { once: true }); bootstrap.Modal.getInstance('#confirmModal').hide(); };
  }
  const sem = tone === 'danger' ? 'danger' : ({ salida: 'early', tardanza: 'warning' }[tone] || 'warning');
  const ico = $('#confirmIco');
  ico.textContent = tone === 'danger' ? '✕' : (ST[tone]?.ico || '▲');
  ico.style.background = `var(--color-${sem}-soft)`; ico.style.color = `var(--color-${sem}-text)`;
  $('#confirmAudit').hidden = !audit;
  const btn = $('#confirmOk');
  btn.className = 'btn ' + (tone === 'danger' ? 'btn-danger' : 'btn-primary');
  btn.textContent = ok;
  const m = bootstrap.Modal.getOrCreateInstance('#confirmModal');
  btn.onclick = () => { m.hide(); onOk(); };
  m.show();
}
function openForm({ title, body, submit = 'Guardar', auditNote = true, onSubmit }) {
  $('#formTitle').textContent = title;
  $('#formBody').innerHTML = body;
  $('#formSubmit').textContent = submit;
  $('#formAudit').hidden = !auditNote;
  const form = $('#formModalForm');
  const m = bootstrap.Modal.getOrCreateInstance('#formModal');
  form.onsubmit = e => {
    e.preventDefault();
    const invalid = validateForm(form);
    if (invalid.length) { invalid[0].focus(); return; }
    const btn = $('#formSubmit');
    const label = btn.textContent;
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner-border spinner-border-sm" aria-hidden="true"></span> Guardando…`;
    setTimeout(() => {
      btn.disabled = false; btn.textContent = label;
      m.hide();
      onSubmit(Object.fromEntries(new FormData(form)));
    }, 650);
  };
  $$('input, select, textarea', form).forEach(el => el.addEventListener('blur', () => { if (el.dataset.touched || el.value) { el.dataset.touched = 1; validateField(el); } }));
  m.show();
  $('#formModal').addEventListener('shown.bs.modal', () => $('input, select, textarea', form)?.focus(), { once: true });
}
function validateField(el) {
  // Un campo deshabilitado no se envía ni se valida (p. ej., el código modular de un nivel que no se atiende)
  if (el.disabled) { el.classList.remove('is-invalid'); el.removeAttribute('aria-invalid'); return true; }
  let ok = el.checkValidity();
  if (ok && el.dataset.pattern) ok = new RegExp(el.dataset.pattern).test(el.value);
  el.classList.toggle('is-invalid', !ok);
  el.setAttribute('aria-invalid', String(!ok));
  return ok;
}
function validateForm(form) { return $$('[required], [data-pattern]', form).filter(el => !validateField(el)); }
const field = (id, label, input, err = '', help = '') => `
  <div class="mb-3">
    <label class="form-label" for="${id}">${label}</label>
    ${input}
    ${help ? `<div class="form-text" id="${id}Help">${help}</div>` : ''}
    ${err ? `<div class="invalid-feedback" id="${id}Err">${err}</div>` : ''}
  </div>`;
const REQ = ' <span class="req" aria-hidden="true">*</span>';

/* ---------- Componentes de vista ---------- */
const pageHeader = ({ crumbs, title, desc, actions = '' }) => `
  <nav aria-label="Ruta"><ol class="breadcrumb">${crumbs.map((c, i) => i === crumbs.length - 1
    ? `<li class="breadcrumb-item active" aria-current="page">${c[0]}</li>`
    : `<li class="breadcrumb-item"><a href="${c[1]}">${c[0]}</a></li>`).join('')}</ol></nav>
  <div class="page-header">
    <div><h1 tabindex="-1">${title}</h1>${desc ? `<p>${desc}</p>` : ''}</div>
    ${actions ? `<div class="page-actions">${actions}</div>` : ''}
  </div>`;
/* ---------- Ayuda contextual "?" (v2 · MV-10 ← P10 · design_system §19.9) ----------
   Patrón disclosure: botón con aria-expanded + panel .help-pop flotante (position:fixed, no se recorta).
   Abre con clic, Enter/Espacio o pasando el puntero; Esc o clic fuera lo cierran y el foco queda en el botón. */
const HELP = {
  tol: () => {
    const lim = hhmm(new Date(0, 0, 0, 7, 45 + S.school.tol)), late = hhmm(new Date(0, 0, 0, 7, 46 + S.school.tol));
    return { t: 'Tolerancia', b: `Minutos de gracia después de la hora de ingreso. Con ingreso ${SCHEDULE_START} y ${S.school.tol} min de tolerancia: hasta las <strong>${lim}</strong> es <strong>✓ Puntual</strong>; desde las ${late} es <strong>▲ Tardanza</strong>.`,
      link: S.user?.role === 'admin' && location.hash !== '#/configuracion' ? ['Cambiar en Configuración', '#/configuracion'] : null };
  },
  desc: () => ({ t: 'Cómo se calculan los descuentos', b: `<ul class="mb-0 ps-3"><li><strong>▲ Tardanza:</strong> ${money(DESC_TARD)} por cada una.</li><li><strong>✕ Inasistencia:</strong> 1/30 de la remuneración básica (un día).</li><li><strong>◆ Justificada:</strong> no descuenta.</li></ul><p class="mb-0 mt-2">El monto es estimado hasta el cierre de planilla. Una justificación aprobada antes del cierre anula el descuento.</p>`,
    link: S.user?.role === 'docente' ? ['Solicitar una justificación', '#/mi-asistencia'] : null })
};
const helpTip = (k, label) => `<button type="button" class="help-tip" data-help="${k}" aria-expanded="false" aria-label="Ayuda: ${label}"><i class="bi bi-question-lg" aria-hidden="true"></i></button>`;
let helpOpen = null;
function closeHelp(returnFocus = false) {
  if (!helpOpen) return;
  const { btn, pop } = helpOpen; helpOpen = null;
  btn.setAttribute('aria-expanded', 'false'); pop.remove();
  if (returnFocus) btn.focus();
}
function openHelp(btn, byHover = false) {
  if (helpOpen?.btn === btn) return;
  closeHelp();
  const h = HELP[btn.dataset.help](); const id = 'help-' + btn.dataset.help;
  const pop = document.createElement('div');
  pop.className = 'help-pop'; pop.id = id; pop.setAttribute('role', 'note');
  pop.innerHTML = `<strong class="d-block mb-1">${h.t}</strong><div>${h.b}</div>${h.link ? `<a class="help-link" href="${h.link[1]}">${h.link[0]} →</a>` : ''}`;
  btn.after(pop); btn.setAttribute('aria-expanded', 'true'); btn.setAttribute('aria-controls', id);
  helpOpen = { btn, pop, byHover }; placeHelp();
}
/* Coloca el panel junto al botón; si el botón sale de la pantalla al desplazarse, se cierra */
function placeHelp() {
  if (!helpOpen) return;
  const { btn, pop } = helpOpen, r = btn.getBoundingClientRect(), w = Math.min(320, innerWidth - 16);
  if (r.bottom < 0 || r.top > innerHeight) return closeHelp();
  pop.style.width = w + 'px';
  pop.style.left = Math.max(8, Math.min(r.left + r.width / 2 - 24, innerWidth - w - 8)) + 'px';
  const below = r.bottom + 8, ph = pop.offsetHeight;
  pop.style.top = (below + ph > innerHeight - 8 && r.top - ph - 8 > 8 ? r.top - ph - 8 : below) + 'px';
}
function initHelp() {
  document.addEventListener('click', e => {
    const b = e.target.closest('.help-tip');
    if (b) { e.preventDefault(); e.stopPropagation(); if (helpOpen?.btn === b && !helpOpen.byHover) closeHelp(); else { closeHelp(); openHelp(b); } return; }
    if (helpOpen && !e.target.closest('.help-pop')) closeHelp();
    if (e.target.closest('.help-link')) closeHelp();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && helpOpen) { e.stopPropagation(); closeHelp(true); } }, true);
  document.addEventListener('mouseover', e => { const b = e.target.closest('.help-tip'); if (b && !helpOpen) openHelp(b, true); });
  document.addEventListener('mouseout', e => {
    if (!helpOpen?.byHover) return;
    const to = e.relatedTarget;
    if (to && (to.closest('.help-pop') || to.closest('.help-tip') === helpOpen.btn)) return;
    if (e.target.closest('.help-tip, .help-pop')) closeHelp();
  });
  document.addEventListener('focusout', e => { if (helpOpen && e.relatedTarget && !e.relatedTarget.closest('.help-pop, .help-tip')) closeHelp(); });
  addEventListener('resize', placeHelp); addEventListener('scroll', placeHelp, true);
  addEventListener('hashchange', () => closeHelp());
}
/* Descarga CSV real (separador ; y BOM UTF-8 para que Excel muestre bien las tildes) · MV-09, N03, N04 */
function downloadCSV(name, header, rows, what) {
  const cell = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const blob = new Blob(['\ufeff' + [header, ...rows].map(l => l.map(cell).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('success', 'Archivo exportado', `${name} · ${what}.`);
}
const stampToday = () => isoD(TODAY);
const attendanceRows = list => list.map(p => [p.id, p.n, p.dni, p.tipo, p.area, p.sede, p.in || '', p.out || '', ST[p.st]?.txt || p.st, p.st === 'tardanza' ? lateMin(p) : '']);
const ATT_HEADER = ['Código', 'Nombre', 'DNI', 'Tipo', 'Área', 'Sede', 'Entrada', 'Salida', 'Estado', 'Minutos de tardanza'];
/* ---------- v3 · Asistencia inteligente: verificación, QR y alerta temprana ---------- */
const VERIF = {
  verificada: { ico: 'shield-check', cls: 'ok', txt: 'Verificada' },
  pendiente: { ico: 'shield-exclamation', cls: 'pend', txt: 'Pendiente de verificación' },
  rechazada: { ico: 'shield-x', cls: 'bad', txt: 'No válida' }
};
const verifBadge = v => v && VERIF[v.estado] ? `<span class="verif-badge verif-${VERIF[v.estado].cls}"><i class="bi bi-${VERIF[v.estado].ico}" aria-hidden="true"></i>${VERIF[v.estado].txt}</span>` : '<span class="small text-muted">—</span>';
const offLag = m => m == null || m < 1 ? 'llegó al reconectar' : `llegó ${m} min después`;   // v4.7 · demora de una marcación sin conexión
const verifSignals = v => (v?.senales || []).map(s => `<span class="vs ${s.ok ? 'vs-ok' : 'vs-no'}"><span aria-hidden="true">${s.ok ? '✓' : '✕'}</span> ${esc(s.txt)}</span>`).join('');
const mySede = () => S.school.sedes.find(s => s.n === ME()?.sede) || S.school.sedes[0];
const fmtDist = m => m >= 1000 ? `${(m / 1000).toFixed(1).replace('.', ',')} km` : `${m} m`;
/* Resultado de la verificación según las señales disponibles (ubicación + red, o QR) */
function verifyNow(metodo) {
  if (metodo === 'qr') { const q = S.qrScan || {}; return { estado: 'verificada', metodo: 'qr', senales: [{ ok: true, txt: `Código QR de ${q.sede || 'la entrada'}${q.how === 'manual' ? ' (código escrito)' : q.how === 'simulado' ? ' (simulado)' : q.how === 'enlace' ? ' (cámara del celular)' : ''}` }] }; }
  const g = S.geo, ubi = g.zona === 'dentro';
  const sinUbi = g.zona === 'sin_senal' || g.zona === 'buscando';
  const senales = [sinUbi ? { ok: false, txt: g.err === 'impreciso' ? `Ubicación imprecisa (±${accTxt(g.acc || 0)})` : g.err === 'denegado' ? 'Sin permiso de ubicación' : g.err === 'sinzona' ? 'Sede sin zona configurada' : 'Ubicación sin señal' } : g.poly && ubi ? { ok: true, txt: 'Ubicación (dentro del contorno)' } : SIG_UBI(ubi, g.dist), SIG_RED(g.wifi)];
  const ok = senales.filter(s => s.ok).length;
  const estado = ok === 2 ? 'verificada' : ok === 1 ? 'pendiente' : 'rechazada';
  return { estado, metodo, senales, detalle: estado === 'pendiente' ? (ubi ? 'Solo se confirmó la ubicación: no se detectó la red del colegio.' : 'Solo se detectó la red del colegio: la ubicación no está disponible.') : '' };
}
/* QR simulado (patrón determinista con los tres marcadores de posición) */
function fakeQR(seed = 7) {
  const n = 21, cells = [];
  const finder = (x, y) => [[0, 0], [n - 7, 0], [0, n - 7]].some(([a, b]) => x >= a && x < a + 7 && y >= b && y < b + 7);
  const finderOn = (x, y) => { for (const [a, b] of [[0, 0], [n - 7, 0], [0, n - 7]]) if (x >= a && x < a + 7 && y >= b && y < b + 7) { const i = x - a, j = y - b; return i === 0 || i === 6 || j === 0 || j === 6 || (i > 1 && i < 5 && j > 1 && j < 5); } return false; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const on = finder(x, y) ? finderOn(x, y) : ((x * 7 + y * 13 + seed * (x ^ y)) % 5) < 2;
    if (on) cells.push(`<rect x="${x}" y="${y}" width="1" height="1"/>`);
  }
  return `<svg viewBox="-2 -2 25 25" width="168" height="168" role="img" aria-label="Código QR de ejemplo de la entrada"><rect x="-2" y="-2" width="25" height="25" fill="#fff"/><g fill="#17202A">${cells.join('')}</g></svg>`;
}
/* ---------- v4.1 · Sensores reales: GPS del dispositivo y QR dinámico con cámara (§45.4) ---------- */
const loadScript = (() => { const c = {}; return src => c[src] || (c[src] = new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { delete c[src]; ko(new Error('No se pudo cargar ' + src)); }; document.head.appendChild(s); })); })();
const QR_LIB = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js';
const JSQR_LIB = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js';

/* GPS real */
const GEO_MAX_ACC = 150;   // con más de ±150 m de error no se afirma que está dentro (evita falsos positivos)
S.geoMode = store.get('geoMode', navigator.geolocation ? 'real' : 'sim');
if (S.geoMode === 'real') S.geo = { zona: 'buscando', dist: 0, wifi: true, src: 'real' };
const haversine = (a, b, c, d) => { const r = x => x * Math.PI / 180, h = Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2; return 2 * 6371000 * Math.asin(Math.sqrt(h)); };
let geoBusy = false;
function locateReal(then, fresh = false) {
  if (!navigator.geolocation) { S.geo = { ...S.geo, zona: 'sin_senal', err: 'nosoporta', src: 'real', at: Date.now() }; then?.(); return; }
  if (geoBusy) return;
  geoBusy = true; S.geo = { ...S.geo, zona: 'buscando', src: 'real' };
  navigator.geolocation.getCurrentPosition(pos => {
    geoBusy = false;
    const sede = mySede(), { latitude: la, longitude: lo, accuracy } = pos.coords, acc = Math.round(accuracy);
    const g = { ...S.geo, src: 'real', acc, at: Date.now(), err: null, here: { lat: la, lng: lo } };
    const usePoly = hasPoly(sede);
    if (!usePoly && (!sede.lat || !sede.lng)) Object.assign(g, { zona: 'sin_senal', err: 'sinzona', dist: 0 });
    else {
      const dist = usePoly ? (inPoly(la, lo, sede.poly) ? 0 : distToPoly(la, lo, sede.poly)) : Math.round(haversine(la, lo, +sede.lat, +sede.lng));
      const radio = usePoly ? POLY_MARGIN : (+sede.radio || 100);
      g.dist = dist; g.poly = usePoly;
      if (acc <= GEO_MAX_ACC) g.zona = dist <= radio ? 'dentro' : 'fuera';
      else if (dist - acc > radio) g.zona = 'fuera';           // aun con el error, seguro está lejos
      else Object.assign(g, { zona: 'sin_senal', err: 'impreciso' });
      g.wifi = dist > 400 ? false : S.wifiSim !== false;       // lejos del colegio no puede estar en su red (la red sigue simulada)
    }
    S.geo = g; then?.();
  }, err => {
    geoBusy = false;
    S.geo = { ...S.geo, zona: 'sin_senal', src: 'real', err: { 1: 'denegado', 2: 'nodisponible', 3: 'tiempo' }[err.code] || 'nodisponible', at: Date.now() };
    then?.();
  }, { enableHighAccuracy: true, timeout: 12000, maximumAge: fresh ? 0 : 10000 });
}
const geoStale = (ms = 30000) => S.geoMode === 'real' && S.loc.consent && !geoBusy && (!S.geo.at || Date.now() - S.geo.at > ms || S.geo.zona === 'buscando');
const GEO_ERR = {
  denegado: ['No diste permiso de ubicación', 'Actívalo en el candado de la barra de direcciones y vuelve a intentarlo, o marca con el código QR.'],
  impreciso: ['Tu ubicación es imprecisa', 'El dispositivo la calcula con un margen de ±{acc}. Activa el GPS (o sal del edificio un momento) y vuelve a intentarlo, o usa el QR.'],
  sinzona: ['Tu sede aún no tiene zona de asistencia', 'RR. HH. debe configurarla en Configuración → Sedes. Mientras tanto, marca con el código QR.'],
  tiempo: ['La ubicación tardó demasiado', 'Vuelve a intentarlo o marca con el código QR.'],
  nodisponible: ['No pudimos obtener tu ubicación', 'Dentro del edificio el GPS a veces falla.'],
  nosoporta: ['Este navegador no da la ubicación', 'Marca con el código QR de la entrada.']
};
const accTxt = a => a >= 1000 ? `${(a / 1000).toFixed(1).replace('.', ',')} km` : `${a} m`;
function geoSourceLine() {
  if (S.geoMode !== 'real' || !S.geo.at) return '';
  return `<span class="geo-src"><i class="bi bi-crosshair" aria-hidden="true"></i> GPS real · precisión ±${accTxt(S.geo.acc || 0)}</span>`;
}

/* QR dinámico: token firmado que cambia cada 30 s + código manual de 6 caracteres */
const QR_SECRET = 'SHR·San José·2026', QR_WIN = 30000;
const fnv = s => { let h = 0x811c9dc5; for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36).toUpperCase().padStart(7, '0'); };
const qrWin = (t = Date.now()) => Math.floor(t / QR_WIN);
const qrSig = (sede, w) => fnv(`${QR_SECRET}|${sede}|${w}`) + fnv(`${w}|${sede}|${QR_SECRET}`).slice(0, 3);
const qrToken = (sede, w = qrWin()) => `SHR1|${sede}|${w}|${qrSig(sede, w)}`;
const qrUrl = (sede, w = qrWin()) => `${location.origin}${location.pathname}?qr=${encodeURIComponent(qrToken(sede, w))}`;
const qrFromText = t => { t = String(t || '').trim(); try { const u = new URL(t); const q = u.searchParams.get('qr'); if (q) return q; } catch (_) { /* no es enlace */ } return t; };
const qrManual = (sede, w = qrWin()) => { const s = qrSig(sede, w).replace(/[^A-Z0-9]/g, ''); return s.slice(-6, -3) + '-' + s.slice(-3); };
function validateQR(text, manual = false, at = Date.now()) {
  const now = qrWin(at), mine = mySede().n, sedes = S.school.sedes.map(s => s.n);
  if (manual) {
    const code = text.toUpperCase().replace(/[^A-Z0-9]/g, '');
    for (const sede of sedes) for (const w of [now, now - 1, now - 2]) if (qrManual(sede, w).replace('-', '') === code)
      return sede === mine ? { ok: true, sede, w } : { ok: false, msg: `Ese código es de ${sede}, pero tú marcas en ${mine}.` };
    return { ok: false, msg: 'El código no coincide o ya venció. Escribe el código que se ve ahora en la pantalla de la entrada.' };
  }
  const m = /^SHR1\|(.+)\|(\d+)\|([A-Z0-9]+)$/.exec(qrFromText(text));
  if (!m) return { ok: false, msg: 'Ese código QR no es de School HR. Apunta al código de la pantalla de la entrada.' };
  const [, sede, ws, sig] = m, w = +ws;
  if (!sedes.includes(sede) || qrSig(sede, w) !== sig) return { ok: false, msg: 'Código QR no válido.' };
  if (w > now + 1) return { ok: false, msg: 'La hora de tu dispositivo no coincide con la del colegio. Revisa la hora del celular.' };
  if (now - w > 2) return { ok: false, msg: 'Ese código ya venció (cambia cada 30 s). Escanea el que se ve ahora en la pantalla.' };
  if (sede !== mine) return { ok: false, msg: `Ese código es de ${sede}, pero tú marcas en ${mine}.` };
  return { ok: true, sede, w };
}

/* Escáner del docente: cámara trasera + BarcodeDetector nativo o jsQR como respaldo */
function openQR() {
  const sede = mySede();
  let stream = null, timer = null, detector = null, lastMsg = '', lastAt = 0, done = false;
  openForm({ title: 'Escanear el código QR de la entrada', submit: 'Validar código escrito', auditNote: false, body: `
    <p class="mb-3">Apunta la cámara al código de la pantalla de la entrada de <b>${esc(sede.n)}</b>. El código cambia cada 30 segundos.</p>
    <div class="qr-cam" id="qrCam"><video id="qrVideo" playsinline muted aria-hidden="true"></video><span class="qr-cam-frame" aria-hidden="true"></span><span class="qr-scan" aria-hidden="true"></span>
      <p class="qr-cam-msg" id="qrCamMsg"><span class="spinner-border spinner-border-sm" aria-hidden="true"></span> Encendiendo la cámara…</p></div>
    <p class="small mt-2 mb-3" id="qrStatus" role="status" aria-live="polite"></p>
    <details id="qrManualBox"><summary class="fw-semibold">¿Sin cámara? Escribe el código de 6 caracteres</summary>
      <div class="mt-2">${field('qrManual', 'Código que se ve debajo del QR', '<input id="qrManual" name="code" class="form-control tnum text-uppercase" maxlength="7" autocomplete="off" inputmode="text" placeholder="Ej.: 4F7-2K9" aria-describedby="qrManualHelp qrManualErr">', 'Escribe el código de 6 caracteres de la pantalla.', 'Sirve si la cámara no funciona o usas un lector de pantalla.')}</div></details>
    <button type="button" class="btn btn-link btn-sm px-0 mt-2" id="qrSim"><i class="bi bi-magic" aria-hidden="true"></i> Simular escaneo (solo demostración)</button>`,
    onSubmit() {} });
  const status = (msg, tone = '') => { const s = $('#qrStatus'); if (!s) return; s.className = `small mt-2 mb-3 ${tone === 'bad' ? 'text-danger-sys' : tone === 'ok' ? 'text-success-sys fw-semibold' : 'text-muted'}`; s.textContent = msg; };
  const stop = () => { clearInterval(timer); timer = null; stream?.getTracks().forEach(t => t.stop()); stream = null; };
  const success = (r, how) => {
    if (done) return; done = true; stop();
    $('#qrCam')?.classList.add('is-ok'); status(`✓ Código válido · ${r.sede}. Registrando tu entrada…`, 'ok');
    S.qrScan = { sede: r.sede, how, w: r.w ?? qrWin() };   // v4.7 · la ventana del QR rotativo es parte de la prueba sin conexión
    setTimeout(() => { bootstrap.Modal.getInstance('#formModal')?.hide(); registerPunch('qr'); }, 700);
  };
  $('#formModal').addEventListener('hidden.bs.modal', stop, { once: true });
  // Código escrito: se valida sin cerrar el diálogo si es incorrecto
  const form = $('#formModalForm'), inp = $('#qrManual');
  form.onsubmit = e => {
    e.preventDefault();
    const box = $('#qrManualBox'); if (!box.open) { box.open = true; inp.focus(); return; }
    const r = validateQR(inp.value, true);
    inp.classList.toggle('is-invalid', !r.ok); inp.setAttribute('aria-invalid', String(!r.ok));
    if (!r.ok) { $('#qrManualErr').textContent = r.msg; inp.focus(); return; }
    success(r, 'manual');
  };
  $('#qrSim').onclick = () => success({ sede: sede.n }, 'simulado');
  const camFail = msg => { const c = $('#qrCamMsg'); if (c) c.innerHTML = `<i class="bi bi-camera-video-off" aria-hidden="true"></i> ${esc(msg)}`; $('#qrCam')?.classList.add('is-off'); status(msg, 'bad'); const b = $('#qrManualBox'); if (b) b.open = true; };
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) { camFail('La cámara solo funciona si el sistema se abre con https (por ejemplo, GitHub Pages). Escribe el código de la pantalla.'); return; }
  (async () => {
    try {
      if ('BarcodeDetector' in window) { try { const f = await BarcodeDetector.getSupportedFormats(); if (f.includes('qr_code')) detector = new BarcodeDetector({ formats: ['qr_code'] }); } catch (_) { /* sin soporte */ } }
      if (!detector) await loadScript(JSQR_LIB);
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false });
      if (!$('#qrVideo') || !bootstrap.Modal.getInstance('#formModal')?._isShown) { stop(); return; }
      const v = $('#qrVideo'); v.srcObject = stream; await v.play();
      $('#qrCamMsg').hidden = true; status('Buscando el código… acércate hasta que el QR llene el recuadro.');
      const cv = document.createElement('canvas'), ctx = cv.getContext('2d', { willReadFrequently: true });
      timer = setInterval(async () => {
        if (done || v.readyState < 2) return;
        let text = null;
        if (detector) { try { const c = await detector.detect(v); text = c[0]?.rawValue || null; } catch (_) { /* cuadro vacío */ } }
        else { const k = Math.min(1, 640 / v.videoWidth); cv.width = v.videoWidth * k; cv.height = v.videoHeight * k; ctx.drawImage(v, 0, 0, cv.width, cv.height); text = window.jsQR(ctx.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: 'dontInvert' })?.data || null; }
        if (!text) return;
        const r = validateQR(text);
        if (r.ok) success(r, 'camara');
        else if (r.msg !== lastMsg || Date.now() - lastAt > 3000) { lastMsg = r.msg; lastAt = Date.now(); status(r.msg, 'bad'); }
      }, 220);
    } catch (e) {
      camFail(e.name === 'NotAllowedError' ? 'No diste permiso para usar la cámara. Actívalo en el candado de la barra de direcciones, o escribe el código de la pantalla.'
        : e.name === 'NotFoundError' || e.name === 'OverconstrainedError' ? 'No encontramos una cámara en este dispositivo. Escribe el código de la pantalla.'
        : e.name === 'NotReadableError' ? 'La cámara está en uso por otra aplicación. Ciérrala o escribe el código.'
        : 'No se pudo abrir la cámara. Escribe el código de la pantalla.');
    }
  })();
}

/* Pantalla de la entrada (RR. HH.): QR dinámico + código manual + cuenta regresiva */
const kioskView = () => {
  const sedes = S.school.sedes;
  const cur = sedes.some(s => s.n === S.kioskSede) ? S.kioskSede : sedes[0].n;
  return {
    html: pageHeader({ crumbs: [['Inicio', '#/inicio'], ['Asistencia'], ['QR de la entrada']], title: 'QR de la entrada', desc: 'Muestra esta pantalla en una tablet o monitor junto a la puerta. Los docentes la escanean desde Mi panel. El código cambia cada 30 segundos: una foto no sirve después.',
      actions: `<label class="visually-hidden" for="kSede">Sede</label><select id="kSede" class="form-select" style="width:auto">${sedes.map(s => `<option ${s.n === cur ? 'selected' : ''}>${esc(s.n)}</option>`).join('')}</select><button class="btn btn-primary" id="kFull"><i class="bi bi-arrows-fullscreen" aria-hidden="true"></i> Pantalla completa</button>` }) + `
      <div class="row g-4">
        <div class="col-xl-7"><div class="card qr-kiosk" id="kiosk"><div class="card-body text-center">
          <p class="overline mb-1">Marca tu entrada</p>
          <h2 class="kiosk-sede mb-3" id="kName">${esc(cur)}</h2>
          <div class="kiosk-qr" id="kQR" role="img" aria-label="Código QR de asistencia de ${esc(cur)}"><span class="spinner-border" aria-hidden="true"></span></div>
          <div class="kiosk-timer mt-3" aria-hidden="true"><span id="kBar"></span></div>
          <p class="small text-muted mt-2 mb-3"><span id="kLeft">30</span> s para el próximo código</p>
          <p class="mb-1 small text-muted">¿Sin cámara? Escribe este código en School HR</p>
          <p class="kiosk-code tnum mb-0" id="kCode" aria-live="off">— — —</p>
        </div></div></div>
        <div class="col-xl-5"><div class="card h-100"><div class="card-header"><h2>Cómo marcan los docentes</h2></div><div class="card-body">
          <ol class="kiosk-steps mb-4">
            <li>Abren School HR en su celular y entran a <b>Mi panel</b>.</li>
            <li>Apuntan la <b>cámara del celular</b> a este código y abren el enlace (o tocan <b>Escanear QR</b> en Mi panel).</li>
            <li>La entrada queda <b>verificada</b> con la sede y la hora, sin usar su ubicación.</li></ol>
          <h3 class="h3">Por qué es seguro</h3>
          <ul class="small mb-0">
            <li>El código está <b>firmado</b> y cambia cada 30 s: una foto enviada por WhatsApp vence en menos de un minuto.</li>
            <li>Cada código es de <b>una sede</b>: no sirve para marcar en otra.</li>
            <li>El código escrito tiene las mismas reglas que el QR (accesible para quien no puede usar la cámara).</li>
            <li class="text-muted">En el prototipo la firma se valida en el navegador; en producción la valida el servidor.</li></ul>
        </div></div></div>
      </div>`,
    async bind() {
      $('#kSede').onchange = e => { S.kioskSede = e.target.value; route(); };
      $('#kFull').onclick = () => { const k = $('#kiosk'); (document.fullscreenElement ? document.exitFullscreen() : k.requestFullscreen?.())?.catch?.(() => toast('warning', 'El navegador no permitió la pantalla completa')); };
      try { await loadScript(QR_LIB); } catch (_) { $('#kQR').innerHTML = '<p class="text-danger-sys small mb-0">No se pudo cargar el generador de QR (sin internet). Usa el código escrito.</p>'; }
      let w = -1;
      const tick = () => {
        if (!$('#kQR')) { clearInterval(t); return; }
        const now = Date.now(), nw = qrWin(now), left = Math.ceil((QR_WIN - (now % QR_WIN)) / 1000);
        $('#kLeft').textContent = left; $('#kBar').style.transform = `scaleX(${left / 30})`;
        if (nw === w) return; w = nw;
        $('#kCode').textContent = qrManual(cur, nw);
        if (window.qrcode) { const q = qrcode(0, 'M'); q.addData(qrUrl(cur, nw)); q.make(); $('#kQR').innerHTML = q.createSvgTag({ cellSize: 8, margin: 2, scalable: true }); }
      };
      const t = setInterval(tick, 500); tick();
    }
  };
};

/* ---------- v4.2 · Zona de la sede en mapa (OpenStreetMap + Leaflet): círculo o contorno (§45.5) ---------- */
const LEAFLET_JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js', LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
const loadLeaflet = () => { if (!$('#leafletCss')) { const l = document.createElement('link'); l.id = 'leafletCss'; l.rel = 'stylesheet'; l.href = LEAFLET_CSS; document.head.appendChild(l); } return loadScript(LEAFLET_JS); };
const POLY_MARGIN = 15;   // metros de tolerancia en el borde del contorno (error típico del GPS)
const LIMA = [-12.0464, -77.0428];
const parsePoly = t => String(t || '').split(/\n|;/).map(l => l.trim()).filter(Boolean)
  .map(l => l.split(/[,\s]+/).filter(Boolean).map(Number)).filter(a => a.length === 2 && a.every(Number.isFinite) && Math.abs(a[0]) <= 90 && Math.abs(a[1]) <= 180);
const polyText = pts => pts.map(p => `${(+p[0]).toFixed(6)}, ${(+p[1]).toFixed(6)}`).join('\n');
const polyCenter = pts => [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length];
const hasPoly = s => s?.tipo === 'poligono' && (s.poly || []).length >= 3;
/* Punto dentro del polígono (ray casting) y distancia al borde en metros (proyección local, suficiente a escala de un colegio) */
function inPoly(lat, lng, pts) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [yi, xi] = pts[i], [yj, xj] = pts[j]; if ((yi > lat) !== (yj > lat) && lng < (xj - xi) * (lat - yi) / (yj - yi) + xi) c = !c; }
  return c;
}
function distToPoly(lat, lng, pts) {
  const ky = 111320, kx = ky * Math.cos(lat * Math.PI / 180), P = ([a, b]) => [(b - lng) * kx, (a - lat) * ky];
  let best = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = P(pts[i]), [x2, y2] = P(pts[(i + 1) % pts.length]), dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy;
    const t = L ? Math.max(0, Math.min(1, -(x1 * dx + y1 * dy) / L)) : 0;
    best = Math.min(best, Math.hypot(x1 + t * dx, y1 + t * dy));
  }
  return Math.round(best);
}
const polyAreaM2 = pts => { const lat0 = polyCenter(pts)[0], ky = 111320, kx = ky * Math.cos(lat0 * Math.PI / 180); let a = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; a += p[1] * kx * q[0] * ky - q[1] * kx * p[0] * ky; }); return Math.round(Math.abs(a / 2)); };

function sedeZoneHTML(s) {
  const tipo = hasPoly(s) || s.tipo === 'poligono' ? 'poligono' : 'circulo';
  return `
    <fieldset class="mb-2"><legend class="visually-hidden">Forma de la zona</legend>
      <div class="zone-type" role="radiogroup" aria-label="Forma de la zona">
        <label class="zt-opt"><input type="radio" name="tipo" value="circulo" ${tipo === 'circulo' ? 'checked' : ''}><span><i class="bi bi-circle" aria-hidden="true"></i> Círculo<small>Entrada + radio. Simple y suficiente para la mayoría.</small></span></label>
        <label class="zt-opt"><input type="radio" name="tipo" value="poligono" ${tipo === 'poligono' ? 'checked' : ''}><span><i class="bi bi-pentagon" aria-hidden="true"></i> Contorno del colegio<small>Dibuja el perímetro: ideal si el terreno es alargado o irregular.</small></span></label>
      </div></fieldset>
    <div class="map-search mb-2">
      <label class="visually-hidden" for="sQ">Buscar dirección en el mapa</label>
      <input id="sQ" class="form-control" placeholder="Buscar dirección: Av. Túpac Amaru 820, Independencia" autocomplete="off">
      <button type="button" class="btn btn-outline-secondary" id="sQBtn"><i class="bi bi-search" aria-hidden="true"></i> Buscar</button>
    </div>
    <ul class="map-results" id="sQRes" hidden></ul>
    <p class="small text-muted mb-1" id="sQMsg" role="status"></p>
    <div class="sede-map" id="sMap" role="application" aria-label="Mapa de la zona de asistencia. También puedes escribir las coordenadas en los campos de abajo." aria-describedby="sMapHelp"><span class="spinner-border spinner-border-sm" aria-hidden="true"></span></div>
    <p class="small text-muted mt-1 mb-2" id="sMapHelp" aria-live="polite"></p>
    <div class="poly-tools mb-2" id="sPolyTools" ${tipo === 'poligono' ? '' : 'hidden'}>
      <button type="button" class="btn btn-outline-secondary btn-sm" id="sPolyUndo"><i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i> Quitar último punto</button>
      <button type="button" class="btn btn-ghost btn-sm text-danger-sys" id="sPolyClear"><i class="bi bi-eraser" aria-hidden="true"></i> Borrar contorno</button>
      <span class="small text-muted tnum" id="sPolyInfo"></span>
    </div>
    <div id="sPolyBox" ${tipo === 'poligono' ? '' : 'hidden'}>${field('sPoly', 'Puntos del contorno (latitud, longitud · uno por línea)', `<textarea id="sPoly" name="poly" class="form-control tnum" rows="3" data-pattern="[\\s\\S]*" aria-describedby="sPolyHelp sPolyErr" spellcheck="false">${esc(polyText(s.poly || []))}</textarea>`, 'Marca al menos 3 puntos del contorno.', 'Se llena solo al tocar el mapa. También puedes escribirlos o pegarlos (útil con teclado o lector de pantalla).')}</div>`;
}

function bindSedeMap(s) {
  let map = null, pin = null, circle = null, polygon = null, verts = [], pts = (s.poly || []).map(p => [+p[0], +p[1]]);
  const tipo = () => $('input[name="tipo"]:checked')?.value || 'circulo';
  const latEl = $('#sLat'), lngEl = $('#sLng'), radEl = $('#sRad'), polyEl = $('#sPoly');
  const help = () => { const h = $('#sMapHelp'); if (!h) return;
    h.textContent = tipo() === 'poligono' ? 'Toca el mapa en cada esquina del colegio para dibujar el contorno. Arrastra los puntos para ajustarlos. El pin marca la puerta de entrada.'
      : 'Arrastra el pin hasta la puerta de entrada (o toca el mapa). El círculo muestra el radio en el que se reconoce la llegada.'; };
  const checkPoly = () => {
    const bad = tipo() === 'poligono' && pts.length < 3;
    polyEl.setCustomValidity(bad ? 'faltan puntos' : '');
    $('#sPolyInfo').textContent = pts.length >= 3 ? `${pts.length} puntos · área aprox. ${polyAreaM2(pts).toLocaleString('es-PE')} m²` : `${pts.length} de 3 puntos mínimos`;
    if (polyEl.dataset.touched || !bad) validateField(polyEl);
  };
  const pinPos = () => { const a = parseFloat(latEl.value), b = parseFloat(lngEl.value); return Number.isFinite(a) && Number.isFinite(b) ? [a, b] : null; };
  function drawPoly(fromText = false) {
    if (!map) return;
    if (!fromText) polyEl.value = polyText(pts);
    verts.forEach(v => v.remove()); verts = [];
    polygon?.remove(); polygon = null;
    if (tipo() === 'poligono') {
      if (pts.length >= 2) polygon = L.polygon(pts, { color: '#1D6B57', weight: 3, fillOpacity: .18, dashArray: pts.length < 3 ? '6 6' : null }).addTo(map);
      pts.forEach((p, i) => {
        const v = L.marker(p, { draggable: true, keyboard: false, icon: L.divIcon({ className: 'poly-vertex', html: `<span>${i + 1}</span>`, iconSize: [22, 22] }) }).addTo(map);
        v.on('drag', e => { const ll = e.target.getLatLng(); pts[i] = [ll.lat, ll.lng]; polygon?.setLatLngs(pts); });
        v.on('dragend', () => { polyEl.value = polyText(pts); checkPoly(); });
        verts.push(v);
      });
    }
    checkPoly();
  }
  function drawCircle() {
    if (!map) return;
    const p = pinPos(), r = Math.max(30, Math.min(500, +radEl.value || 100));
    if (p) { pin ? pin.setLatLng(p) : (pin = L.marker(p, { draggable: true, keyboard: false, title: 'Puerta de entrada', icon: L.divIcon({ className: 'sede-pin', html: '<i class="bi bi-geo-alt-fill"></i>', iconSize: [34, 34], iconAnchor: [17, 32] }) }).addTo(map).on('dragend', e => { const ll = e.target.getLatLng(); setPin([ll.lat, ll.lng], false); })); }
    circle?.remove(); circle = null;
    if (p && tipo() === 'circulo') circle = L.circle(p, { radius: r, color: '#1D6B57', weight: 2, fillOpacity: .15 }).addTo(map);
  }
  function setPin(p, pan = true) {
    latEl.value = p[0].toFixed(6); lngEl.value = p[1].toFixed(6); validateField(latEl); validateField(lngEl);
    drawCircle(); if (pan && map) map.setView(p, Math.max(map.getZoom(), 17));
  }
  const onType = () => {
    const poly = tipo() === 'poligono';
    $('#sPolyTools').hidden = !poly; $('#sPolyBox').hidden = !poly;
    radEl.closest('.col-6').classList.toggle('opacity-50', poly); radEl.disabled = poly;
    help(); drawCircle(); drawPoly();
  };
  $$('input[name="tipo"]').forEach(r => r.addEventListener('change', onType));
  [latEl, lngEl, radEl].forEach(el => el.addEventListener('input', () => { drawCircle(); const p = pinPos(); if (p && map && el !== radEl) map.panTo(p); }));
  polyEl.addEventListener('input', () => { pts = parsePoly(polyEl.value); polyEl.dataset.touched = 1; drawPoly(true); });
  $('#sPolyUndo').onclick = () => { pts.pop(); drawPoly(); };
  $('#sPolyClear').onclick = () => { if (!pts.length) return; const prev = pts.slice(); pts = []; drawPoly(); toast('info', 'Contorno borrado', 'Toca el mapa para dibujarlo de nuevo.', { undo: () => { pts = prev; drawPoly(); } }); };
  // Buscador de direcciones (Nominatim de OpenStreetMap: gratis, sin clave; se consulta solo al pulsar Buscar)
  const search = async () => {
    const q = $('#sQ').value.trim(), list = $('#sQRes'), msg = $('#sQMsg'); if (q.length < 4) { msg.textContent = 'Escribe la dirección con número y distrito.'; return; }
    msg.textContent = 'Buscando…'; list.hidden = true;
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=pe&accept-language=es&q=${encodeURIComponent(q)}`);
      const res = r.ok ? await r.json() : [];
      if (!res.length) { msg.textContent = 'No encontramos esa dirección. Prueba con la calle y el distrito, o mueve el pin en el mapa.'; return; }
      msg.textContent = `${res.length} resultado${res.length > 1 ? 's' : ''}. Elige uno:`;
      list.innerHTML = res.map((x, i) => `<li><button type="button" data-geo="${i}"><i class="bi bi-geo-alt" aria-hidden="true"></i> ${esc(x.display_name)}</button></li>`).join('');
      list.hidden = false;
      list.onclick = e => { const b = e.target.closest('[data-geo]'); if (!b) return; const x = res[+b.dataset.geo]; setPin([+x.lat, +x.lon]); list.hidden = true; msg.textContent = 'Listo. Ajusta el pin sobre la puerta de entrada.'; };
      $('button', list).focus();
    } catch (_) { msg.textContent = 'No se pudo buscar (sin internet). Mueve el pin en el mapa o escribe las coordenadas.'; }
  };
  $('#sQBtn').onclick = search;
  $('#sQ').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); search(); } });
  help(); checkPoly();
  loadLeaflet().then(() => {
    const box = $('#sMap'); if (!box) return; box.innerHTML = '';
    const start = pinPos() || (pts.length >= 3 ? polyCenter(pts) : LIMA);
    map = L.map(box, { zoomControl: true, attributionControl: true }).setView(start, pinPos() || pts.length ? 17 : 12);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
    map.on('click', e => { const p = [e.latlng.lat, e.latlng.lng]; if (tipo() === 'poligono') { pts.push(p); drawPoly(); } else setPin(p, false); });
    onType();
    if (pts.length >= 3 && tipo() === 'poligono') map.fitBounds(L.polygon(pts).getBounds(), { padding: [30, 30], maxZoom: 18 });
    const fix = () => map && map.invalidateSize();
    $('#formModal').addEventListener('shown.bs.modal', fix, { once: true }); setTimeout(fix, 250);
    $('#formModal').addEventListener('hidden.bs.modal', () => { map?.remove(); map = null; }, { once: true });
  }).catch(() => { const box = $('#sMap'); if (box) box.innerHTML = '<p class="small text-muted p-3 mb-0">No se pudo cargar el mapa (sin internet). Escribe las coordenadas en los campos de abajo.</p>'; });
}

function locInfo() {
  confirmAction({ title: 'Cómo usamos tu ubicación', tone: 'justificada', audit: false, ok: S.loc.consent ? 'Entendido' : 'Activar ubicación', cancel: 'Cerrar',
    msg: 'Solo la consultamos al momento de marcar tu entrada y tu salida, nunca de forma continua. RR. HH. solo ve si estabas dentro o fuera de la sede, no un mapa de dónde estuviste. Guardamos el resultado de la verificación, no tus coordenadas. Puedes desactivarla cuando quieras en Mi perfil y marcar con el código QR de la entrada, sin ninguna desventaja.',
    onOk() { if (!S.loc.consent) { S.loc.consent = true; store.set('loc', S.loc); toast('success', 'Ubicación activada', 'Te avisaremos cuando llegues a la sede.'); route(); } } });
}
/* Alertas tempranas de RR. HH.: docentes que no llegaron y tienen clase pronto */
function earlyAlerts() {
  const out = [];
  const carmen = findPerson('Carmen Flores Díaz');
  const r1 = DB.replacements.find(r => r.id === 'R-031');
  if (carmen && !carmen.in && r1) out.push({ id: 'ea-carmen', p: carmen, clase: r1.curso, hora: r1.hora.split(' ')[0], resp: 'Sin respuesta', r: r1, sug: 'Elena Paredes Ruiz' });
  Object.entries(S.alerts).forEach(([dni, a]) => {
    const p = DB.people.find(x => x.dni === dni); if (!p || !a.resp) return;
    const sug = docentes().find(x => x.dni !== dni && x.sede === p.sede && x.st === 'puntual') || docentes().find(x => x.dni !== dni);
    out.push({ id: 'ea-' + dni, p, clase: a.clase || firstClass(p), hora: a.hora || '08:00', resp: a.resp === 'no' ? 'No podrá asistir' : `Llega en ${a.resp} min`, r: DB.replacements.find(r => r.id === alertReplId(dni)), sug: sug?.n || '' });
  });
  return out;
}
const emptyState = (ico, title, msg, action = '') => `
  <div class="empty-state"><div class="es-ico"><i class="bi bi-${ico}" aria-hidden="true"></i></div>
    <h3>${title}</h3><p>${msg}</p>${action}</div>`;
const personCell = p => `<div class="person"><span class="avatar avatar-sm">${initials(p.n)}</span><div class="min-w-0"><strong>${esc(p.n)}</strong><span>${esc(p.area)} · ${esc(p.id)}</span></div></div>`;
const kpi = ({ label, value, sub = '', context = '', ico, tone, bar = '' }) => `
  <div class="card h-100"><div class="kpi">
    <div class="kpi-top"><span class="overline">${label}</span>${ico ? `<span class="kpi-ico" style="background:var(--color-${tone}-soft);color:var(--color-${tone}-text)" aria-hidden="true">${ico}</span>` : ''}</div>
    <div class="kpi-value">${value}${sub ? ` <small>${sub}</small>` : ''}</div>
    ${bar}
    <div class="kpi-context">${context}</div>
  </div></div>`;
const skeleton = () => `
  <div class="skeleton mb-2" style="width:180px;height:14px"></div>
  <div class="skeleton mb-5" style="width:320px;height:32px"></div>
  <div class="row g-3 mb-4">${'<div class="col-6 col-xl-3"><div class="skeleton" style="height:128px"></div></div>'.repeat(4)}</div>
  <div class="skeleton" style="height:360px"></div>`;
const counts = list => list.reduce((a, p) => (a[p.st] = (a[p.st] || 0) + 1, a), {});

/* ==========================================================================
   VISTAS — ADMINISTRACIÓN
   ========================================================================== */
const V = {};

V['#/inicio'] = () => S.user.role === 'admin' ? adminHome() : docenteHome();

function adminHome() {
  const docentes = DB.people.filter(p => p.tipo === 'Docente');
  const c = counts(docentes);
  const presentes = (c.puntual || 0) + (c.tardanza || 0) + (c.salida || 0);
  const pend = DB.replacements.filter(r => r.estado === 'pendiente').length;
  const porVencer = DB.contracts.filter(k => contractState(k).k === 'porvencer');
  const justPend = DB.justifs.filter(j => j.estado === 'pendiente').length;
  const h = TODAY.getHours();
  const greet = h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
  const segs = [['puntual', c.puntual], ['tardanza', c.tardanza], ['salida', c.salida], ['justificada', c.justificada], ['inasistencia', c.inasistencia]].filter(s => s[1]);
  const colorOf = { puntual: 'success', tardanza: 'warning', salida: 'early', justificada: 'info', inasistencia: 'danger' };

  return {
    html: pageHeader({
      crumbs: [['Inicio']],
      title: `${greet}, Patricia`,
      desc: `Resumen de la jornada del ${fmtDateLong(TODAY)}. Hora de ingreso programada ${SCHEDULE_START} · tolerancia ${S.school.tol} min ${helpTip('tol', '¿qué es la tolerancia?')}`,
      actions: `<button class="btn btn-outline-secondary" id="expDay"><i class="bi bi-download" aria-hidden="true"></i> Exportar día</button><a class="btn btn-primary" href="#/asistencia/diario"><i class="bi bi-clock-history"></i> Ver registro diario</a>`
    }) + `
    <div class="row g-3 mb-4">
      <div class="col-6 col-xl-3">${kpi({ label: 'Presentes', value: presentes, sub: `/ ${docentes.length}`, ico: '✓', tone: 'success', context: `${Math.round(presentes / docentes.length * 100)} % del personal docente`,
        bar: `<div class="kpi-bar" aria-hidden="true"><span style="width:${presentes / docentes.length * 100}%;background:var(--color-success)"></span></div>` })}</div>
      <div class="col-6 col-xl-3">${kpi({ label: 'Tardanzas', value: c.tardanza || 0, ico: '▲', tone: 'warning', context: '<span class="text-warning-sys fw-semibold">+1</span> respecto a ayer' })}</div>
      <div class="col-6 col-xl-3">${kpi({ label: 'Inasistencias', value: (c.inasistencia || 0) + (c.justificada || 0), ico: '✕', tone: 'danger', context: `${c.justificada || 0} justificada · ${c.inasistencia || 0} sin justificar` })}</div>
      <div class="col-6 col-xl-3">${kpi({ label: 'Reemplazos pendientes', value: pend, ico: '⇄', tone: 'info', context: pend ? '<a href="#/reemplazos">Asignar ahora →</a>' : 'Todo cubierto' })}</div>
    </div>

    <div class="row g-4">
      <div class="col-xl-8">
        <div class="card">
          <div class="card-header flex-wrap">
            <h2>Asistencia del día</h2>
            <div class="btn-group btn-group-sm" role="group" aria-label="Filtrar por estado" id="dayFilter">
              <button class="btn btn-outline-secondary active" data-f="" aria-pressed="true">Todos</button>
              <button class="btn btn-outline-secondary" data-f="tardanza" aria-pressed="false">▲ Tardanzas</button>
              <button class="btn btn-outline-secondary" data-f="inasistencia" aria-pressed="false">✕ Ausentes</button>
            </div>
          </div>
          <div class="table-scroll" style="max-height:440px">
            <table class="table table-stack"><thead><tr><th scope="col">Docente</th><th scope="col">Sede</th><th scope="col" class="num">Entrada</th><th scope="col">Estado</th></tr></thead>
            <tbody id="dayBody"></tbody></table>
          </div>
          <div class="table-footer"><span id="dayCount"></span><a href="#/asistencia/diario">Ver registro completo →</a></div>
        </div>
      </div>
      <div class="col-xl-4 d-flex flex-column gap-4">
        ${earlyAlerts().length ? `<div class="card early-card" id="alertaTemprana" tabindex="-1">
          <div class="card-header"><h2><i class="bi bi-alarm" aria-hidden="true"></i> Alerta temprana</h2><span class="tag">${earlyAlerts().filter(a => a.r && a.r.estado === 'pendiente').length} por cubrir</span></div>
          <div>${earlyAlerts().map(a => `
            <div class="early-item">
              <div class="d-flex justify-content-between gap-2"><p class="ac-title mb-0">${esc(a.p.n)}</p><span class="small text-muted tnum">${a.hora}</span></div>
              <p class="small text-muted mb-1">No ha llegado · ${esc(a.clase)} · ${esc(a.p.sede)}</p>
              <p class="small mb-2"><b>Respuesta:</b> ${esc(a.resp)}</p>
              ${!a.r ? '<p class="small text-muted mb-0">Sin acción: llegará con retraso.</p>'
                : a.r.estado === 'asignado' ? `<p class="small mb-0"><span class="verif-badge verif-ok"><i class="bi bi-check2" aria-hidden="true"></i>Cubierta por ${esc(a.r.asignado)}</span></p>`
                : `<div class="d-flex flex-wrap align-items-center gap-2"><span class="small">Sugerido: <b>${esc(a.sug)}</b></span><button class="btn btn-sm btn-primary" data-early-assign="${a.r.id}" data-sug="${esc(a.sug)}">Asignar</button><a class="btn btn-sm btn-ghost" href="#/reemplazos" data-goto-early="${a.r.id}">Ver opciones</a></div>`}
            </div>`).join('')}</div>
        </div>` : ''}
        <div class="card">
          <div class="card-header"><h2>Alertas operativas</h2><span class="tag">${porVencer.length + pend + justPend}</span></div>
          <div>
            ${porVencer.slice(0, 3).map(k => `
              <div class="alert-card" style="--ac:var(--color-warning)">
                <span class="ac-ico" style="background:var(--color-warning-soft);color:var(--color-warning-text)" aria-hidden="true">▲</span>
                <div><p class="ac-title">Contrato por vencer</p><p class="small text-muted">${esc(k.n)} · ${contractState(k).txt.toLowerCase()}</p><a class="small" href="#/contratos">Revisar contrato</a></div>
              </div>`).join('')}
            ${pend ? `<div class="alert-card" style="--ac:var(--color-info)">
                <span class="ac-ico" style="background:var(--color-info-soft);color:var(--color-info-text)" aria-hidden="true">i</span>
                <div><p class="ac-title">${pend} clases sin reemplazo</p><p class="small text-muted">Hoy · Sede Norte y Central</p><a class="small" href="#/reemplazos">Asignar reemplazos</a></div></div>` : ''}
            ${justPend ? `<div class="alert-card" style="--ac:var(--color-early)">
                <span class="ac-ico" style="background:var(--color-early-soft);color:var(--color-early-text)" aria-hidden="true">◆</span>
                <div><p class="ac-title">${justPend} justificaciones por revisar</p><p class="small text-muted">Afectan el cálculo de planilla</p><a class="small" href="#/asistencia/justificaciones">Revisar</a></div></div>` : ''}
          </div>
        </div>
        <div class="card"><div class="card-body">
          <h2 class="h3 mb-1">Distribución de hoy</h2>
          <p class="small text-muted mb-3">${docentes.length} docentes programados</p>
          <div class="stack-bar" role="img" aria-label="${segs.map(s => `${ST[s[0]].txt}: ${s[1]}`).join(', ')}">
            ${segs.map(s => `<span style="flex:${s[1]};background:var(--color-${colorOf[s[0]]});color:var(--color-on-${colorOf[s[0]]})">${ST[s[0]].ico}</span>`).join('')}
          </div>
          <div class="legend">${segs.map(s => `<span>${ST[s[0]].ico} ${ST[s[0]].txt} <b class="tnum">${s[1]}</b></span>`).join('')}</div>
        </div></div>
        <div class="card"><div class="card-body">
          <h2 class="h3 mb-3">Accesos rápidos</h2>
          <div class="d-grid gap-2">
            <a class="btn btn-outline-secondary justify-content-start" href="#/planillas"><i class="bi bi-cash-stack"></i> Cierre de planilla de ${TODAY.toLocaleDateString('es-PE', { month: 'long' })}</a>
            <a class="btn btn-outline-secondary justify-content-start" href="#/reportes"><i class="bi bi-bar-chart-line"></i> Reporte de asistencia mensual</a>
            <button class="btn btn-outline-secondary justify-content-start" data-action="new-person"><i class="bi bi-person-plus"></i> Registrar docente</button>
          </div>
        </div></div>
      </div>
    </div>`,
    bind() {
      $('#main').addEventListener('click', e => {
        const b = e.target.closest('[data-early-assign]');
        if (b) { const r = DB.replacements.find(x => x.id === b.dataset.earlyAssign); r.estado = 'asignado'; r.asignado = b.dataset.sug; r.at = Date.now();
          audit('Asignó reemplazo (alerta temprana)', `${r.id} · ${r.asignado} → ${r.curso}`, false);
          toast('success', 'Clase cubierta', `${r.asignado} cubrirá ${r.curso}. Se le notificó.`, { undo: () => { r.estado = 'pendiente'; r.asignado = ''; delete r.at; if (location.hash === '#/inicio' || !location.hash) route(); toast('info', 'Asignación deshecha', `${r.curso} vuelve a estar sin docente.`); } });
          S.flash = '#alertaTemprana'; route(); }
        const g = e.target.closest('[data-goto-early]'); if (g) S.flash = '#rc-' + g.dataset.gotoEarly;
      });
      $('#expDay').onclick = () => downloadCSV(`asistencia_${stampToday()}.csv`, ATT_HEADER, attendanceRows(DB.people), `${DB.people.length} registros del día`);   // N04
      const draw = f => {
        const rows = docentes.filter(p => !f || p.st === f || (f === 'inasistencia' && p.st === 'justificada'));
        $('#dayBody').innerHTML = rows.map(p => `<tr>
          <td class="td-main" data-label="Docente">${personCell(p)}</td>
          <td data-label="Sede">${esc(p.sede)}</td>
          <td data-label="Entrada" class="num">${p.in || '—'}</td>
          <td data-label="Estado">${badge(p.st, p.st === 'tardanza' ? `${lateMin(p)} min` : '')}</td></tr>`).join('');
        $('#dayCount').textContent = `Mostrando ${rows.length} de ${docentes.length}`;
      };
      draw('');
      $$('#dayFilter button').forEach(b => b.onclick = () => {
        $$('#dayFilter button').forEach(x => { x.classList.remove('active'); x.setAttribute('aria-pressed', 'false'); });
        b.classList.add('active'); b.setAttribute('aria-pressed', 'true');
        draw(b.dataset.f);
      });
    }
  };
}

/* ---------- Personal ---------- */
function personList(tipo) {
  const isDoc = tipo === 'Docente';
  const title = isDoc ? 'Docentes' : 'Administrativos';
  const areas = [...new Set(DB.people.filter(p => p.tipo === tipo).map(p => p.area))].sort();
  return {
    html: pageHeader({
      crumbs: [['Inicio', '#/inicio'], ['Personal', '#/personal/docentes'], [title]],
      title, desc: isDoc ? 'Información laboral, contratos y asistencia del personal docente.' : 'Personal administrativo de la institución.',
      actions: `<button class="btn btn-outline-secondary" id="plExport"><i class="bi bi-download" aria-hidden="true"></i> Exportar lista</button><button class="btn btn-primary" data-action="new-person"><i class="bi bi-person-plus"></i> Nuevo ${isDoc ? 'docente' : 'administrativo'}</button>`
    }) + `
    <div class="filter-bar" role="search">
      <div class="grow"><label class="form-label" for="fq">Buscar</label>
        <div class="input-icon"><i class="bi bi-search"></i><input id="fq" class="form-control" placeholder="Nombre, DNI o código" value="${esc(S.filters.q)}"></div></div>
      <div class="fb-item"><label class="form-label" for="farea">Área</label>
        <select id="farea" class="form-select"><option value="">Todas</option>${areas.map(a => `<option ${S.filters.area === a ? 'selected' : ''}>${a}</option>`).join('')}</select></div>
      <div class="fb-item"><label class="form-label" for="fcon">Contrato</label>
        <select id="fcon" class="form-select"><option value="">Todos</option><option value="vigente">✓ Vigente</option><option value="porvencer">▲ Por vencer</option></select></div>
    </div>
    <div class="active-filters" id="chips"></div>
    <div class="table-card">
      <div class="bulk-bar" id="bulkBar" role="region" aria-label="Acciones para la selección" hidden>
        <span class="bulk-count" id="bulkCount" aria-live="polite"></span>
        <div class="bulk-actions">
          <button class="btn btn-sm btn-outline-secondary" data-bulk="export"><i class="bi bi-filetype-csv" aria-hidden="true"></i> Exportar selección</button>
          <button class="btn btn-sm btn-outline-secondary" data-bulk="notify"><i class="bi bi-send" aria-hidden="true"></i> Enviar comunicado</button>
          <button class="btn btn-sm btn-ghost" data-bulk="clear"><i class="bi bi-x-lg" aria-hidden="true"></i> Limpiar selección</button>
        </div>
      </div>
      <div class="table-scroll">
        <table class="table table-stack">
          <thead><tr>
            <th scope="col" class="td-select" style="width:44px"><input class="form-check-input" type="checkbox" id="selAll" aria-label="Seleccionar todos los visibles"></th>
            <th scope="col" aria-sort="${S.sort.key === 'n' ? (S.sort.dir > 0 ? 'ascending' : 'descending') : 'none'}"><button class="th-sort" data-sort="n">Nombre <i class="bi bi-arrow-${S.sort.key === 'n' && S.sort.dir < 0 ? 'up' : 'down'}"></i></button></th>
            <th scope="col">DNI</th>
            <th scope="col" aria-sort="${S.sort.key === 'sede' ? (S.sort.dir > 0 ? 'ascending' : 'descending') : 'none'}"><button class="th-sort" data-sort="sede">Sede <i class="bi bi-arrow-${S.sort.key === 'sede' && S.sort.dir < 0 ? 'up' : 'down'}"></i></button></th>
            <th scope="col">Contrato</th>
            <th scope="col">Hoy</th>
            <th scope="col" style="width:56px"><span class="visually-hidden">Acciones</span></th>
          </tr></thead>
          <tbody id="plBody"></tbody>
        </table>
      </div>
      <div id="plEmpty"></div>
      <div class="table-footer"><span id="plCount"></span>
        <nav aria-label="Paginación"><ul class="pagination pagination-sm"><li class="page-item disabled"><span class="page-link">‹</span></li><li class="page-item active"><span class="page-link">1</span></li><li class="page-item disabled"><span class="page-link">›</span></li></ul></nav>
      </div>
    </div>`,
    bind() {
      /* MV-09 · P06: la selección se guarda por id y sobrevive a filtros y orden; la barra aparece con ≥ 1 fila */
      const sel = S.sel[tipo] = S.sel[tipo] || new Set(); let visible = [];
      const plural = n => `${n} ${tipo === 'Docente' ? (n === 1 ? 'docente' : 'docentes') : (n === 1 ? 'persona' : 'personas')}`;
      const syncSel = () => {
        const vis = visible.filter(p => sel.has(p.id)).length, hidden = sel.size - vis;
        const all = $('#selAll'); all.checked = visible.length > 0 && vis === visible.length; all.indeterminate = vis > 0 && vis < visible.length;
        $('#bulkBar').hidden = !sel.size;
        $('#bulkCount').innerHTML = sel.size ? `<strong>${sel.size}</strong> ${sel.size === 1 ? 'seleccionado' : 'seleccionados'}${hidden ? ` <span class="text-muted">· ${hidden} oculto${hidden > 1 ? 's' : ''} por los filtros</span>` : ''}` : '';
      };
      const csv = (list, name) => downloadCSV(name, ['Código', 'Nombre', 'DNI', 'Área', 'Sede', 'Contrato', 'Estado hoy'],
        list.map(p => { const k = DB.contracts.find(x => x.pid === p.id); return [p.id, p.n, p.dni, p.area, p.sede, k ? contractState(k).txt : '', ST[p.st]?.txt || p.st]; }), plural(list.length));
      const stamp = fmtDate(TODAY).split('/').reverse().join('-');
      const draw = () => {
        let rows = DB.people.filter(p => p.tipo === tipo)
          .filter(p => matchPerson(p, S.filters.q))
          .filter(p => !S.filters.area || p.area === S.filters.area)
          .filter(p => { if (!S.filters.contrato) return true; const k = DB.contracts.find(c => c.pid === p.id); return contractState(k).k === S.filters.contrato; });
        rows.sort((a, b) => a[S.sort.key].localeCompare(b[S.sort.key]) * S.sort.dir);
        visible = rows;
        $('#plBody').innerHTML = rows.map(p => {
          const k = DB.contracts.find(c => c.pid === p.id);
          const on = sel.has(p.id);
          return `<tr data-id="${p.id}"${on ? ' class="selected"' : ''}>
            <td class="td-select"><input class="form-check-input row-sel" type="checkbox" value="${p.id}" aria-label="Seleccionar ${esc(p.n)}"${on ? ' checked' : ''}></td>
            <td class="td-main" data-label="Nombre"><a href="#" class="text-reset text-decoration-none" data-open="${p.id}">${personCell(p)}</a></td>
            <td data-label="DNI" class="tnum">${p.dni}</td>
            <td data-label="Sede">${esc(p.sede)}</td>
            <td data-label="Contrato">${contractBadge(k)}</td>
            <td data-label="Hoy">${badge(p.st)}</td>
            <td class="td-actions text-end">
              <div class="dropdown"><button class="btn btn-ghost btn-icon btn-sm" data-bs-toggle="dropdown" data-bs-popper-config='{"strategy":"fixed"}' aria-label="Acciones para ${esc(p.n)}"><i class="bi bi-three-dots"></i></button>
                <ul class="dropdown-menu dropdown-menu-end">
                  <li><button class="dropdown-item" data-open="${p.id}"><i class="bi bi-person-vcard"></i> Ver ficha</button></li>
                  <li><a class="dropdown-item" href="#/horarios"><i class="bi bi-calendar-week"></i> Ver horario</a></li>
                  <li><a class="dropdown-item" href="#/contratos"><i class="bi bi-file-earmark-text"></i> Ver contrato</a></li>
                </ul></div>
            </td></tr>`;
        }).join('');
        const total = DB.people.filter(p => p.tipo === tipo).length;
        $('#plCount').textContent = `Mostrando ${rows.length} de ${total}`;
        $('#plEmpty').innerHTML = rows.length ? '' : emptyState('search', 'No hay resultados para estos filtros', 'Revisa la búsqueda o limpia los filtros para ver a todo el personal.', '<button class="btn btn-outline-secondary" data-clear>Limpiar filtros</button>');
        const chips = [];
        if (S.filters.q) chips.push(['q', `Búsqueda: "${S.filters.q}"`]);
        if (S.filters.area) chips.push(['area', `Área: ${S.filters.area}`]);
        if (S.filters.contrato) chips.push(['contrato', `Contrato: ${S.filters.contrato === 'vigente' ? 'Vigente' : 'Por vencer'}`]);
        $('#chips').innerHTML = chips.map(c => `<span class="chip">${esc(c[1])}<button aria-label="Quitar filtro ${esc(c[1])}" data-rm="${c[0]}"><i class="bi bi-x"></i></button></span>`).join('')
          + (chips.length ? '<button class="btn btn-ghost btn-sm" data-clear>Limpiar filtros</button>' : '');
        syncSel();
      };
      $('#fcon').value = S.filters.contrato;
      $('#fq').oninput = e => { S.filters.q = e.target.value; draw(); };
      $('#farea').onchange = e => { S.filters.area = e.target.value; draw(); };
      $('#fcon').onchange = e => { S.filters.contrato = e.target.value; draw(); };
      $$('[data-sort]').forEach(b => b.onclick = () => {
        const k = b.dataset.sort; S.sort = { key: k, dir: S.sort.key === k ? -S.sort.dir : 1 }; route();
      });
      $('#main').addEventListener('click', e => {
        const o = e.target.closest('[data-open]'); if (o) { e.preventDefault(); openPerson(o.dataset.open); }
        const rm = e.target.closest('[data-rm]'); if (rm) { S.filters[rm.dataset.rm] = ''; if (rm.dataset.rm === 'q') $('#fq').value = ''; if (rm.dataset.rm === 'area') $('#farea').value = ''; if (rm.dataset.rm === 'contrato') $('#fcon').value = ''; draw(); }
        if (e.target.closest('[data-clear]')) { S.filters = { q: '', area: '', contrato: '' }; $('#fq').value = ''; $('#farea').value = ''; $('#fcon').value = ''; draw(); }
      });
      $('#main').addEventListener('change', e => {
        if (e.target.id === 'selAll') $$('.row-sel').forEach(c => { c.checked = e.target.checked; sel[c.checked ? 'add' : 'delete'](c.value); c.closest('tr').classList.toggle('selected', c.checked); });
        if (e.target.classList.contains('row-sel')) { sel[e.target.checked ? 'add' : 'delete'](e.target.value); e.target.closest('tr').classList.toggle('selected', e.target.checked); }
        if (e.target.id === 'selAll' || e.target.classList.contains('row-sel')) syncSel();
      });
      $('#plExport').onclick = () => csv(visible, `personal_${tipo === 'Docente' ? 'docentes' : 'administrativos'}_${stamp}.csv`);
      $('#bulkBar').addEventListener('click', e => {
        const b = e.target.closest('[data-bulk]'); if (!b) return;
        const list = DB.people.filter(p => sel.has(p.id));
        if (b.dataset.bulk === 'export') csv(list, `seleccion_${list.length}_${stamp}.csv`);
        if (b.dataset.bulk === 'notify') openForm({ title: `Enviar comunicado · ${plural(list.length)}`, submit: 'Enviar comunicado',
          body: `<p class="small text-muted mb-3">Para: ${list.slice(0, 3).map(p => esc(p.n.split(' ').slice(0, 2).join(' '))).join(', ')}${list.length > 3 ? ` y ${list.length - 3} más` : ''}</p>
            ${field('bnAsunto', 'Asunto' + REQ, '<input id="bnAsunto" name="asunto" class="form-control" required maxlength="80" aria-describedby="bnAsuntoErr">', 'Escribe un asunto.')}
            ${field('bnMsg', 'Mensaje' + REQ, '<textarea id="bnMsg" name="msg" class="form-control" rows="4" required aria-describedby="bnMsgErr"></textarea>', 'Escribe el mensaje.')}`,
          onSubmit(d) { audit('Envió comunicado', `${d.asunto} · ${plural(list.length)}`); toast('success', 'Comunicado enviado', `"${d.asunto}" llegará a ${plural(list.length)} por correo y en su panel.`); } });
        if (b.dataset.bulk === 'clear') { sel.clear(); draw(); $('#selAll').focus(); }
      });
      draw();
    }
  };
}
V['#/personal/docentes'] = () => personList('Docente');
V['#/personal/administrativos'] = () => personList('Administrativo');

function openPerson(id) {
  const p = DB.people.find(x => x.id === id);
  const k = DB.contracts.find(c => c.pid === id);
  $('#drawerTitle').textContent = 'Ficha del personal';
  $('#drawerBody').innerHTML = `
    <div class="d-flex gap-3 align-items-center mb-4">
      <span class="avatar avatar-lg">${initials(p.n)}</span>
      <div><h3 class="h2 mb-1">${esc(p.n)}</h3><p class="text-muted mb-2">${esc(p.tipo)} · ${esc(p.area)}</p>${badge(p.st, p.st === 'tardanza' ? `${lateMin(p)} min` : '')}</div>
    </div>
    <ul class="nav nav-tabs mb-4" role="tablist">
      <li class="nav-item" role="presentation"><button class="nav-link active" data-bs-toggle="tab" data-bs-target="#tab-datos" role="tab">Datos</button></li>
      <li class="nav-item" role="presentation"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#tab-asis" role="tab">Asistencia</button></li>
      <li class="nav-item" role="presentation"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#tab-hist" role="tab">Historial</button></li>
    </ul>
    <div class="tab-content">
      <div class="tab-pane fade show active" id="tab-datos" role="tabpanel">
        <dl class="detail-list">
          <dt>Código</dt><dd class="tnum">${p.id}</dd>
          <dt>DNI</dt><dd class="tnum">${p.dni}</dd>
          <dt>Correo</dt><dd>${p.email}</dd>
          <dt>Teléfono</dt><dd class="tnum">${p.tel}</dd>
          <dt>Sede</dt><dd>${esc(p.sede)}</dd>
          <dt>Fecha de ingreso</dt><dd class="tnum">${p.ingreso}</dd>
          <dt>Contrato</dt><dd>${k.id} · ${k.tipo}<br>${contractBadge(k, " mt-1")}</dd>
          <dt>Remuneración</dt><dd class="tnum">${money(p.basico)}</dd>
        </dl>
      </div>
      <div class="tab-pane fade" id="tab-asis" role="tabpanel">
        <ul class="list-plain">${historyFor(p, 7).map(r => `<li class="row-line"><span class="tnum small">${r.fecha}</span><span class="tnum small text-muted">${r.in || '—'}</span>${badge(r.st)}</li>`).join('')}</ul>
      </div>
      <div class="tab-pane fade" id="tab-hist" role="tabpanel">
        <ul class="list-plain">${DB.audit.filter(a => a[4].includes(p.n) || a[4].includes(p.id)).map(a => `<li class="row-line"><div><strong class="small d-block">${a[3]}</strong><span class="small text-muted">${a[0]} · ${fmtDate(a[1])} ${a[2]}</span></div>${a[5] ? '<span title="Acción sensible"><i class="bi bi-shield-lock text-muted" aria-hidden="true"></i><span class="visually-hidden">Acción sensible</span></span>' : ''}</li>`).join('') || '<p class="text-muted small">Sin acciones registradas para esta persona.</p>'}</ul>
      </div>
    </div>
    <div class="d-flex gap-2 mt-4 pt-3 border-top">
      <button class="btn btn-primary flex-grow-1" id="editPerson"><i class="bi bi-pencil"></i> Editar datos</button>
      <a class="btn btn-outline-secondary" href="#/contratos" data-bs-dismiss="offcanvas">Contrato</a>
    </div>`;
  const dr = bootstrap.Offcanvas.getOrCreateInstance('#drawer');
  $('#editPerson').onclick = () => { dr.hide(); personForm(p); };
  dr.show();
}

function personForm(p = null) {
  const areas = [...new Set(DB.people.map(x => x.area))].sort();
  const [nom, ...ap] = p ? p.n.split(' ') : ['', ''];
  openForm({
    title: p ? `Editar · ${p.n}` : 'Registrar personal',
    submit: p ? 'Guardar cambios' : 'Registrar',
    body: `
      <p class="small text-muted">Los campos con <span class="text-danger-sys">*</span> son obligatorios.</p>
      <fieldset class="mb-2"><legend>Datos personales</legend>
        <div class="row g-3">
          <div class="col-sm-6">${field('fNom', 'Nombres' + REQ, `<input id="fNom" name="nom" class="form-control" required value="${esc(nom)}" aria-describedby="fNomErr">`, 'Ingresa los nombres.')}</div>
          <div class="col-sm-6">${field('fAp', 'Apellidos' + REQ, `<input id="fAp" name="ap" class="form-control" required value="${esc(ap.join(' '))}" aria-describedby="fApErr">`, 'Ingresa los apellidos.')}</div>
          <div class="col-sm-6">${field('fDni', 'DNI' + REQ, `<input id="fDni" name="dni" class="form-control" inputmode="numeric" maxlength="8" required data-pattern="^\\d{8}$" value="${p ? p.dni : ''}" placeholder="8 dígitos" aria-describedby="fDniErr">`, 'Ingresa un DNI de 8 dígitos numéricos.')}</div>
          <div class="col-sm-6">${field('fMail', 'Correo institucional' + REQ, `<input id="fMail" name="mail" type="email" class="form-control" required value="${p ? p.email : ''}" placeholder="nombre@sanjose.edu.pe" aria-describedby="fMailErr">`, 'Ingresa un correo válido, p. ej. nombre@sanjose.edu.pe')}</div>
        </div>
      </fieldset>
      <fieldset><legend>Datos laborales</legend>
        <div class="row g-3">
          <div class="col-sm-6">${field('fTipo', 'Tipo' + REQ, `<select id="fTipo" name="tipo" class="form-select" required><option ${!p || p.tipo === 'Docente' ? 'selected' : ''}>Docente</option><option ${p && p.tipo === 'Administrativo' ? 'selected' : ''}>Administrativo</option></select>`)}</div>
          <div class="col-sm-6">${field('fArea', 'Área' + REQ, `<select id="fArea" name="area" class="form-select" required aria-describedby="fAreaErr"><option value="">Selecciona…</option>${areas.map(a => `<option ${p && p.area === a ? 'selected' : ''}>${a}</option>`).join('')}</select>`, 'Selecciona un área.')}</div>
          <div class="col-sm-6">${field('fSede', 'Sede' + REQ, `<select id="fSede" name="sede" class="form-select" required>${sedeOptions(p ? p.sede : S.school.sedes[0]?.n)}</select>`)}</div>
          <div class="col-sm-6">${field('fBas', 'Remuneración básica (S/)' + REQ, `<input id="fBas" name="bas" type="number" min="1025" step="0.01" class="form-control" required value="${p ? p.basico : ''}" aria-describedby="fBasErr">`, 'Debe ser igual o mayor a la RMV (S/ 1 025.00).')}</div>
        </div>
      </fieldset>`,
    onSubmit(d) {
      const n = `${d.nom.trim()} ${d.ap.trim()}`;
      if (p) {
        const prev = { ...p };
        Object.assign(p, { n, dni: d.dni, email: d.mail, tipo: d.tipo, area: d.area, sede: d.sede, basico: +d.bas });
        audit('Modificó datos de personal', `${p.id} · ${n}`, true);
        toast('success', 'Cambios guardados', `${n} se actualizó correctamente.`, { undo: () => { Object.assign(p, prev); route(); toast('info', 'Cambios revertidos'); } });
      } else {
        const id = 'D-' + String(DB.people.length + 1).padStart(3, '0');
        DB.people.push({ id, n, dni: d.dni, email: d.mail, tipo: d.tipo, area: d.area, sede: d.sede, st: 'pendiente', in: '', out: '', tel: '—', ingreso: fmtDate(TODAY), basico: +d.bas });
        DB.contracts.push({ id: 'C-02' + (DB.contracts.length + 1), pid: id, n, tipo: 'Plazo fijo', ini: TODAY, fin: addDays(TODAY, 365), anulado: false });
        audit('Registró personal', `${id} · ${n}`, false);
        toast('success', 'Personal registrado', `${n} (${id}) ya aparece en la lista.`);
      }
      route();
    }
  });
}

/* ---------- Asistencia ---------- */
function historyFor(p, days) {
  const out = []; let d = TODAY; let seed = p.dni.split('').reduce((a, c) => a + +c, 0);
  while (out.length < days) {
    d = addDays(d, -1);
    if (d.getDay() === 0 || d.getDay() === 6) continue;
    seed = (seed * 9301 + 49297) % 233280; const r = seed / 233280;
    const st = r < .76 ? 'puntual' : r < .88 ? 'tardanza' : r < .93 ? 'justificada' : r < .97 ? 'salida' : 'inasistencia';
    const inT = st === 'puntual' ? `07:${pad(30 + Math.floor(r * 100) % 15)}` : st === 'tardanza' ? `07:${pad(56 + Math.floor(r * 100) % 4)}` : st === 'salida' ? '07:40' : '';
    out.push({ fecha: fmtDate(d), d, st, in: st === 'tardanza' ? '08:0' + (Math.floor(r * 10) % 9 + 1) : inT, out: st === 'salida' ? '12:15' : inT ? '14:3' + Math.floor(r * 10) % 9 : '' });
  }
  return out;
}

V['#/asistencia/diario'] = () => {
  const list = DB.people;
  return {
    html: pageHeader({
      crumbs: [['Inicio', '#/inicio'], ['Asistencia', '#/asistencia/diario'], ['Registro diario']],
      title: 'Registro diario',
      desc: `El estado se calcula automáticamente: ingreso programado ${SCHEDULE_START} + tolerancia de ${S.school.tol} min ${helpTip('tol', '¿qué es la tolerancia?')}`,
      actions: `<button class="btn btn-outline-secondary" id="adExport"><i class="bi bi-download" aria-hidden="true"></i> Exportar</button>`
    }) + `
    <div class="filter-bar">
      <div class="fb-item"><label class="form-label" for="dDate">Fecha</label><input id="dDate" type="date" class="form-control" value="${isoD(TODAY)}"></div>
      <div class="fb-item"><label class="form-label" for="dSt">Estado</label>
        <select id="dSt" class="form-select"><option value="">Todos</option>${Object.keys(ST).map(k => `<option value="${k}">${ST[k].ico} ${ST[k].txt}</option>`).join('')}</select></div>
      <div class="fb-item"><label class="form-label" for="dSede">Sede</label><select id="dSede" class="form-select"><option value="">Todas</option>${sedeOptions()}</select></div>
      <div class="fb-item fb-item-wide"><label class="form-label" for="dVer">Verificación</label><select id="dVer" class="form-select"><option value="">Todas</option><option value="verificada">Verificada</option><option value="pendiente">Pendiente de verificación</option><option value="rechazada">No válida</option></select></div>
    </div>
    <div class="table-card">
      <div class="table-scroll"><table class="table table-stack">
        <thead><tr><th scope="col">Personal</th><th scope="col">Sede</th><th scope="col" class="num">Entrada</th><th scope="col" class="num">Salida</th><th scope="col">Estado</th><th scope="col">Verificación</th><th scope="col" style="width:56px"><span class="visually-hidden">Acciones</span></th></tr></thead>
        <tbody id="adBody"></tbody></table></div>
      <div id="adEmpty"></div>
      <div class="table-footer"><span id="adCount"></span><span class="audit-note"><i class="bi bi-shield-lock"></i> Las correcciones manuales quedan en auditoría</span></div>
    </div>`,
    bind() {
      /* MV-11 · M-09: desde una inasistencia se llega directo a sus clases sin reemplazo (sin mover el módulo) */
      let visibleAd = [];
      const pendOf = p => DB.replacements.filter(r => r.estado === 'pendiente' && r.ausente === p.n);
      const replLink = p => { const n = pendOf(p).length; return n ? `<a class="repl-link" href="#/reemplazos" data-goto-repl="${pendOf(p)[0].id}"><i class="bi bi-arrow-left-right" aria-hidden="true"></i> ${n} ${n === 1 ? 'clase' : 'clases'} sin reemplazo · Asignar</a>` : ''; };
      const draw = () => {
        const st = $('#dSt').value, sede = $('#dSede').value, ver = $('#dVer').value;
        const rows = list.filter(p => (!st || p.st === st) && (!sede || p.sede === sede) && (!ver || p.verif?.estado === ver)); visibleAd = rows;
        $('#adBody').innerHTML = rows.map(p => `<tr>
          <td class="td-main" data-label="Personal">${personCell(p)}</td>
          <td data-label="Sede">${esc(p.sede)}</td>
          <td data-label="Entrada" class="num">${p.in || '—'}</td>
          <td data-label="Salida" class="num">${p.out || '—'}</td>
          <td data-label="Estado">${badge(p.st, p.st === 'tardanza' ? `${lateMin(p)} min` : '')}${replLink(p)}</td>
          <td data-label="Verificación">${verifBadge(p.verif)}${p.verif?.off ? `<span class="off-tag"><i class="bi bi-cloud-slash" aria-hidden="true"></i> Marcada sin conexión${p.verif.off.in ? ` · ${offLag(p.verif.off.in.demora)}` : ''}${p.verif.off.in?.corr ? ` · hora real estimada ${p.verif.off.in.corr}` : ''}</span>` : ''}${p.verif ? `<span class="d-block small text-muted mt-1">${(p.verif.senales || []).map(s => (s.ok ? '✓ ' : '✕ ') + esc(s.txt)).join(' · ')}</span>` : ''}${p.verif?.estado === 'pendiente' ? `<span class="d-flex gap-2 mt-1"><button class="btn btn-link btn-sm p-0" data-vok="${p.id}">Confirmar</button><button class="btn btn-link btn-sm p-0 text-danger-sys" data-vno="${p.id}">No válida</button></span>` : ''}</td>
          <td class="td-actions text-end"><div class="dropdown"><button class="btn btn-ghost btn-icon btn-sm" data-bs-toggle="dropdown" data-bs-popper-config='{"strategy":"fixed"}' aria-label="Acciones para ${esc(p.n)}"><i class="bi bi-three-dots"></i></button>
            <ul class="dropdown-menu dropdown-menu-end">
              ${['tardanza', 'inasistencia'].includes(p.st) ? `<li><button class="dropdown-item" data-justify="${p.id}"><i class="bi bi-patch-check"></i> Registrar justificación</button></li>` : ''}
              ${pendOf(p).length ? `<li><a class="dropdown-item" href="#/reemplazos" data-goto-repl="${pendOf(p)[0].id}"><i class="bi bi-arrow-left-right"></i> Asignar reemplazo</a></li>` : ''}
              <li><button class="dropdown-item" data-open="${p.id}"><i class="bi bi-person-vcard"></i> Ver ficha</button></li>
            </ul></div></td></tr>`).join('');
        $('#adCount').textContent = `Mostrando ${rows.length} de ${list.length}`;
        $('#adEmpty').innerHTML = rows.length ? '' : emptyState('funnel', 'Sin registros con ese estado', 'Prueba con otro estado o sede.', '<button class="btn btn-outline-secondary" data-clear>Limpiar filtros</button>');
      };
      ['#dSt', '#dSede', '#dVer'].forEach(s => $(s).onchange = draw);
      // v3 · revisión de marcaciones pendientes de verificación
      $('#main').addEventListener('click', e => {
        const ok = e.target.closest('[data-vok]'), no = e.target.closest('[data-vno]');
        if (ok) { const p = DB.people.find(x => x.id === ok.dataset.vok), prev = { ...p.verif };
          p.verif = { ...p.verif, estado: 'verificada', detalle: 'Confirmada por RR. HH.' }; audit('Confirmó verificación de asistencia', `${p.n} · ${p.in}`, true);
          toast('success', 'Marcación confirmada', `${p.n} · entrada ${p.in}.`, { undo: () => { p.verif = prev; if ($('#adBody')) draw(); } }); draw(); }
        if (no) { const p = DB.people.find(x => x.id === no.dataset.vno);
          confirmAction({ title: 'Marcar como no válida', tone: 'tardanza', ok: 'Marcar como no válida', cancel: 'Mantener pendiente',
            msg: `La entrada de ${p.n} a las ${p.in} quedará como no válida y se le notificará para que la justifique. Esta revisión queda en auditoría.`,
            onOk() { p.verif = { ...p.verif, estado: 'rechazada', detalle: 'Marcada como no válida por RR. HH.' }; audit('Marcó asistencia como no válida', `${p.n} · ${p.in}`, true); toast('info', 'Marcación no válida', `Se notificará a ${p.n}.`); draw(); } }); }
      });
      $('#adExport').onclick = () => downloadCSV(`registro_diario_${stampToday()}${$('#dSt').value ? '_' + $('#dSt').value : ''}.csv`, ATT_HEADER, attendanceRows(visibleAd), `${visibleAd.length} registros (filtros aplicados)`);   // N03
      $('#dDate').onchange = () => toast('info', 'Vista de ejemplo', 'En el prototipo solo hay datos de la jornada actual.');
      $('#main').addEventListener('click', e => {
        const g = e.target.closest('[data-goto-repl]'); if (g) S.flash = '#rc-' + g.dataset.gotoRepl;
        const j = e.target.closest('[data-justify]'); if (j) justifyForm(DB.people.find(p => p.id === j.dataset.justify), draw);
        const o = e.target.closest('[data-open]'); if (o) openPerson(o.dataset.open);
        if (e.target.closest('[data-clear]')) { $('#dSt').value = ''; $('#dSede').value = ''; $('#dVer').value = ''; draw(); }
      });
      draw();
    }
  };
};

function justifyForm(p, after) {
  openForm({
    title: `Justificar · ${p.n}`,
    submit: 'Aprobar justificación',
    body: `
      <div class="alert alert-sys-info small mb-3"><span class="a-ico">i</span><span>Estado actual: ${badge(p.st, p.st === 'tardanza' ? `${lateMin(p)} min` : '')}. Al aprobar, cambiará a ${badge('justificada')} y no generará descuento.</span></div>
      ${field('jMot', 'Motivo' + REQ, `<select id="jMot" name="mot" class="form-select" required aria-describedby="jMotErr"><option value="">Selecciona…</option><option>Salud</option><option>Trámite oficial</option><option>Transporte / fuerza mayor</option><option>Comisión de servicio</option><option>Otro</option></select>`, 'Selecciona un motivo.')}
      ${field('jDet', 'Detalle' + REQ, `<textarea id="jDet" name="det" class="form-control" rows="3" required minlength="10" aria-describedby="jDetErr jDetHelp"></textarea>`, 'Describe el motivo en al menos 10 caracteres.', 'Este texto será visible para el docente.')}
      ${field('jAdj', 'Sustento (opcional)', `<input id="jAdj" type="file" class="form-control" accept=".pdf,.jpg,.png" aria-describedby="jAdjHelp">`, '', 'PDF, JPG o PNG. Máx. 5 MB.')}`,
    onSubmit(d) {
      const prev = p.st; p.st = 'justificada';
      audit('Aprobó justificación', `${p.id} · ${p.n} — ${d.mot}`, true);
      toast('success', 'Justificación aprobada', `${p.n}: ${ST[prev].txt.toLowerCase()} → justificada.`, { undo: () => { p.st = prev; after?.(); } });
      after?.();
    }
  });
}

/* MV-05 (M-03): buscador de docente (combobox ARIA) + 5 periodos */
V['#/asistencia/historial'] = () => {
  const doc = DB.people.filter(p => p.tipo === 'Docente');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const first = new Date(TODAY.getFullYear(), TODAY.getMonth(), 1);
  const prevFirst = new Date(TODAY.getFullYear(), TODAY.getMonth() - 1, 1);
  const POOL_DAYS = 70; // ~3 meses de registros simulados
  const minDate = historyFor(doc[0], POOL_DAYS).at(-1).d;
  return {
    html: pageHeader({
      crumbs: [['Inicio', '#/inicio'], ['Asistencia', '#/asistencia/diario'], ['Historial']],
      title: 'Historial de asistencia', desc: 'Busca a un docente por nombre o DNI y elige el periodo que quieres revisar.'
    }) + `
    <div class="filter-bar" role="search">
      <div class="grow combo">
        <label class="form-label" for="hQ">Docente</label>
        <div class="input-icon"><i class="bi bi-search" aria-hidden="true"></i>
          <input id="hQ" class="form-control" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="hList" autocomplete="off" placeholder="Escribe un nombre o DNI" value="${esc(doc[0].n)}" aria-describedby="hQHelp"></div>
        <ul id="hList" class="combo-list" role="listbox" aria-label="Docentes" hidden></ul>
        <span class="visually-hidden" id="hQHelp">Escribe para filtrar. Usa las flechas para recorrer las sugerencias y Enter para elegir.</span>
        <span class="visually-hidden" role="status" id="hQStatus"></span>
      </div>
      <div class="fb-item fb-item-wide"><label class="form-label" for="hPer">Periodo</label>
        <select id="hPer" class="form-select">
          <option value="d10">Últimos 10 días hábiles</option><option value="d20">Últimos 20 días hábiles</option>
          <option value="mes">Este mes</option><option value="mesAnt">Mes anterior</option><option value="custom">Personalizado…</option>
        </select></div>
      <div class="fb-item" id="hRange" hidden>
        <div class="d-flex gap-2">
          <div><label class="form-label" for="hDesde">Desde</label><input id="hDesde" type="date" class="form-control" min="${iso(minDate)}" max="${iso(addDays(TODAY, -1))}" value="${iso(prevFirst)}"></div>
          <div><label class="form-label" for="hHasta">Hasta</label><input id="hHasta" type="date" class="form-control" min="${iso(minDate)}" max="${iso(addDays(TODAY, -1))}" value="${iso(addDays(TODAY, -1))}"></div>
        </div></div>
    </div>
    <div class="row g-4">
      <div class="col-lg-8"><div class="table-card"><div class="table-scroll"><table class="table table-stack">
        <thead><tr><th scope="col">Fecha</th><th scope="col" class="num">Entrada</th><th scope="col" class="num">Salida</th><th scope="col">Estado</th></tr></thead>
        <tbody id="hBody"></tbody></table></div><div id="hEmpty"></div></div></div>
      <div class="col-lg-4"><div class="card"><div class="card-body" id="hSum"></div></div></div>
    </div>`,
    bind() {
      let sel = doc[0], opts = [], active = -1;
      const q = $('#hQ'), list = $('#hList');
      const rowsFor = p => {
        const pool = historyFor(p, POOL_DAYS), per = $('#hPer').value;
        if (per === 'd10') return pool.slice(0, 10);
        if (per === 'd20') return pool.slice(0, 20);
        let from, to;
        if (per === 'mes') { from = first; to = TODAY; }
        else if (per === 'mesAnt') { from = prevFirst; to = addDays(first, -1); }
        else { from = new Date($('#hDesde').value + 'T00:00'); to = new Date($('#hHasta').value + 'T23:59'); }
        return pool.filter(r => r.d >= from && r.d <= to);
      };
      const draw = () => {
        $('#hRange').hidden = $('#hPer').value !== 'custom';
        const rows = rowsFor(sel);
        $('#hBody').innerHTML = rows.map(r => `<tr>
          <td class="td-main tnum" data-label="Fecha"><strong>${r.fecha}</strong> <span class="text-muted small">${r.d.toLocaleDateString('es-PE', { weekday: 'short' })}</span></td>
          <td class="num" data-label="Entrada">${r.in || '—'}</td><td class="num" data-label="Salida">${r.out || '—'}</td><td data-label="Estado">${badge(r.st)}</td></tr>`).join('');
        $('#hEmpty').innerHTML = rows.length ? '' : emptyState('calendar-x', 'Sin registros en este periodo', 'Elige otro periodo o amplía el rango de fechas.');
        const c = counts(rows);
        $('#hSum').innerHTML = `<h2 class="h3 mb-1">Resumen del periodo</h2>
          <p class="small text-muted mb-3">${esc(sel.n)} · ${sel.id} · ${esc(sel.area)} · ${rows.length} días</p>
          <ul class="list-plain">${Object.keys(ST).filter(k => k !== 'pendiente').map(k => `<li class="row-line">${badge(k)}<b class="tnum">${c[k] || 0}</b></li>`).join('')}</ul>`;
      };
      const setActive = i => {
        active = i;
        $$('[role="option"]', list).forEach((li, j) => li.setAttribute('aria-selected', String(j === i)));
        const li = $('#hOpt-' + i);
        if (li) { q.setAttribute('aria-activedescendant', li.id); li.scrollIntoView({ block: 'nearest' }); } else q.removeAttribute('aria-activedescendant');
      };
      const open = text => {
        opts = doc.filter(p => matchPerson(p, text));
        list.innerHTML = opts.length
          ? opts.map((p, i) => `<li role="option" id="hOpt-${i}" aria-selected="false" data-i="${i}"><span class="avatar avatar-sm" aria-hidden="true">${initials(p.n)}</span><span class="min-w-0"><strong>${esc(p.n)}</strong><span class="small text-muted d-block">DNI ${p.dni} · ${esc(p.area)}</span></span></li>`).join('')
          : `<li class="combo-empty" aria-disabled="true">Sin coincidencias para “${esc(text)}”. Prueba con otro nombre o DNI.</li>`;
        list.hidden = false; q.setAttribute('aria-expanded', 'true');
        $('#hQStatus').textContent = opts.length ? `${opts.length} docente${opts.length === 1 ? '' : 's'} encontrado${opts.length === 1 ? '' : 's'}` : 'Sin coincidencias';
        setActive(opts.length && text ? 0 : -1);
      };
      const close = () => { list.hidden = true; q.setAttribute('aria-expanded', 'false'); q.removeAttribute('aria-activedescendant'); active = -1; };
      const choose = i => { const p = opts[i]; if (!p) return; sel = p; q.value = p.n; close(); draw(); };
      q.addEventListener('focus', () => { q.select(); open(''); });
      q.addEventListener('input', () => open(q.value));
      q.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown') { e.preventDefault(); if (list.hidden) open(q.value); else if (opts.length) setActive((active + 1) % opts.length); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); if (opts.length) setActive((active - 1 + opts.length) % opts.length); }
        else if (e.key === 'Enter') { if (!list.hidden && active >= 0) { e.preventDefault(); choose(active); } }
        else if (e.key === 'Escape') { if (!list.hidden) { e.preventDefault(); e.stopPropagation(); close(); q.value = sel.n; } }
      });
      q.addEventListener('blur', () => setTimeout(() => { close(); if (q.value !== sel.n) q.value = sel.n; }, 120));
      list.addEventListener('mousedown', e => { e.preventDefault(); const li = e.target.closest('[role="option"]'); if (li) choose(+li.dataset.i); });
      $('#hPer').onchange = draw; $('#hDesde').onchange = draw; $('#hHasta').onchange = draw;
      draw();
    }
  };
};

/* ---------- Vista previa de documento (v2 · MV-07; reutilizable en MV-13) ----------
   openDoc({ title, sub, viewer, meta: [[k, v]], file, actions: [{ label, ico, cls, run }] })
   "Cerrar" a la izquierda; "Descargar" si hay archivo; las acciones extra se ejecutan al cerrar el modal. */
function openDoc({ title, sub = '', viewer, meta = [], file = '', actions = [], opener = '' }) {
  const m = $('#docModal');
  // Al cerrar, el foco vuelve al botón que abrió la vista previa (o a su equivalente si la fila se redibujó)
  const from = document.activeElement;
  m.addEventListener('hidden.bs.modal', () => setTimeout(() => { const t = from?.isConnected ? from : opener && $(opener); t?.focus(); }), { once: true });
  $('#docTitle').textContent = title; $('#docSub').textContent = sub;
  $('#docViewer').innerHTML = viewer;
  $('#docMeta').innerHTML = meta.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('');
  const order = [{ label: 'Cerrar', cls: 'btn-outline-secondary', close: true },
    ...(file ? [{ label: 'Descargar', ico: 'download', cls: actions.length ? 'btn-outline-secondary' : 'btn-primary', keep: true, run: () => toast('success', 'Descarga iniciada', `${file} · se guarda en tu carpeta de descargas.`) }] : []),
    ...actions];
  $('#docFooter').innerHTML = order.map((a, i) => `<button type="button" class="btn ${a.cls}${i === 0 ? ' me-auto' : ''}" data-doc-act="${i}">${a.ico ? `<i class="bi bi-${a.ico}" aria-hidden="true"></i> ` : ''}${esc(a.label)}</button>`).join('');
  const modal = bootstrap.Modal.getOrCreateInstance(m);
  $('#docFooter').onclick = e => {
    const b = e.target.closest('[data-doc-act]'); if (!b) return;
    const a = order[+b.dataset.docAct];
    if (a.close) return modal.hide();
    if (a.keep) return a.run();
    m.addEventListener('hidden.bs.modal', () => a.run(), { once: true }); modal.hide();
  };
  modal.show();
}
/* Contenido simulado de los adjuntos de ejemplo. Un adjunto nuevo (subido en Mi asistencia) usa la plantilla genérica. */
const ADJ_DOCS = {
  'constancia_cita.pdf': { emisor: 'EsSalud · Policlínico Chincha', titulo: 'Constancia de atención', cuerpo: 'Se deja constancia de que el(la) paciente fue atendido(a) en consulta externa de Medicina General el día indicado, entre las 07:30 y 10:15 h.', firma: 'Dr. J. Palomino · CMP 45821' },
  'cargo_ugel.jpg': { emisor: 'UGEL 03 · Mesa de partes', titulo: 'Cargo de recepción de expediente', cuerpo: 'Expediente N.° 2026-118734 recibido para trámite de escalafón. Hora de recepción: 08:05 h.', firma: 'Sello de mesa de partes' },
  'acta_defuncion.pdf': { emisor: 'RENIEC', titulo: 'Acta de defunción (copia)', cuerpo: 'Copia certificada del acta de defunción de familiar directo, presentada como sustento de licencia por duelo.', firma: 'Registrador civil' },
  'certificado_medico.pdf': { emisor: 'Clínica San Gabriel', titulo: 'Certificado de incapacidad temporal', cuerpo: 'Se indica descanso médico de 1 (un) día por cuadro febril agudo.', firma: 'Dra. M. Ccori · CMP 51207' }
};
const isImg = f => /\.(jpe?g|png)$/i.test(f);
const adjViewer = j => {
  const d = ADJ_DOCS[j.adj] || { emisor: 'Documento adjuntado por el docente', titulo: j.adj, cuerpo: `Sustento de la solicitud ${j.id}: ${j.motivo}.`, firma: '' };
  return `<figure class="doc-page${isImg(j.adj) ? ' is-photo' : ''}" role="img" aria-label="Vista previa de ${esc(j.adj)}: ${esc(d.titulo)}, emitido por ${esc(d.emisor)}">
    <div class="doc-emisor">${esc(d.emisor)}</div>
    <div class="doc-titulo">${esc(d.titulo)}</div>
    <p>A nombre de: <strong>${esc(j.n)}</strong> · Fecha: <span class="tnum">${j.fecha}</span></p>
    <p>${esc(d.cuerpo)}</p>
    <div class="doc-lines" aria-hidden="true"><span></span><span></span><span style="width:70%"></span></div>
    ${d.firma ? `<div class="doc-firma">${esc(d.firma)}</div>` : ''}
  </figure>
  <p class="small text-muted mt-2 mb-0"><i class="bi bi-info-circle" aria-hidden="true"></i> Vista previa simulada del prototipo.</p>`;
};
const parseFecha = s => { const [d, m, y] = s.split('/'); return `${y}-${m}-${d}`; };

V['#/asistencia/justificaciones'] = () => {
  S.jf = S.jf || { doc: '', est: '', desde: '', hasta: '' };
  const solicitantes = [...new Set(DB.justifs.map(j => j.n))].sort((a, b) => a.localeCompare(b, 'es'));
  return {
    html: pageHeader({
      crumbs: [['Inicio', '#/inicio'], ['Asistencia', '#/asistencia/diario'], ['Justificaciones']],
      title: 'Justificaciones', desc: 'Solicitudes de justificación de tardanzas e inasistencias. Aprobar evita el descuento en planilla.'
    }) + `
    <div class="filter-bar" role="search" aria-label="Filtrar solicitudes">
      <div class="fb-item fb-item-wide"><label class="form-label" for="jDoc">Docente</label>
        <select id="jDoc" class="form-select"><option value="">Todos</option>${solicitantes.map(n => `<option>${esc(n)}</option>`).join('')}</select></div>
      <div class="fb-item"><label class="form-label" for="jEst">Estado</label>
        <select id="jEst" class="form-select"><option value="">Todos</option><option value="pendiente">○ Pendiente de revisión</option><option value="aprobada">◆ Aprobada</option><option value="rechazada">✕ Rechazada</option></select></div>
      <div class="fb-item"><label class="form-label" for="jDesde">Desde</label><input id="jDesde" type="date" class="form-control"></div>
      <div class="fb-item"><label class="form-label" for="jHasta">Hasta</label><input id="jHasta" type="date" class="form-control"></div>
    </div>
    <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
      <div class="active-filters m-0" id="jChips"></div>
      <p class="small text-muted mb-0 ms-auto" id="jCount" role="status" aria-live="polite"></p>
    </div>
    <div class="table-card"><div class="table-scroll"><table class="table table-stack">
      <thead><tr><th scope="col">Solicitante</th><th scope="col">Fecha</th><th scope="col">Tipo</th><th scope="col">Motivo y sustento</th><th scope="col">Estado</th><th scope="col" class="text-end">Acciones</th></tr></thead>
      <tbody id="jBody"></tbody></table></div><div id="jEmpty"></div></div>`,
    bind() {
      const F = S.jf;
      const approve = j => {
        const p = findPerson(j.n), prevSt = p?.st;
        j.estado = 'aprobada'; if (p && j.fecha === fmtDate(TODAY)) p.st = 'justificada';
        audit('Aprobó justificación', `${j.id} · ${j.n}`, true);
        // N01: misma salida de emergencia que en el Registro diario
        toast('success', 'Justificación aprobada', `${j.n} no tendrá descuento por este registro.`, { undo: () => {
          j.estado = 'pendiente'; if (p) p.st = prevSt; audit('Deshizo aprobación de justificación', `${j.id} · ${j.n}`, true);
          if ($('#jBody')) { draw(); $(`[data-ok="${j.id}"]`)?.focus(); }
          toast('info', 'Aprobación deshecha', `${j.id} vuelve a estar pendiente de revisión.`);
        } });
        draw();
      };
      const reject = j => confirmAction({ title: 'Rechazar justificación', msg: `Se rechazará la solicitud ${j.id} de ${j.n}. El registro mantendrá su estado original y podrá generar descuento.`, ok: 'Rechazar justificación', onOk() { j.estado = 'rechazada'; audit('Rechazó justificación', `${j.id} · ${j.n}`, true); toast('info', 'Justificación rechazada', 'Se notificará al docente.'); draw(); } });
      const preview = j => openDoc({
        title: j.adj, sub: `Sustento de ${j.id} · ${j.n}`, file: j.adj, opener: `[data-adj="${j.id}"]`, viewer: adjViewer(j),
        meta: [['Solicitud', `${j.id} · ${tipoBadge(j.tipo)}`], ['Motivo', esc(j.motivo)], ['Fecha del registro', `<span class="tnum">${j.fecha}</span>`], ['Formato', isImg(j.adj) ? 'Imagen JPG' : 'Documento PDF'], ['Estado', justifBadge(j.estado)]],
        actions: j.estado === 'pendiente' ? [{ label: 'Rechazar', cls: 'btn-outline-secondary', run: () => reject(j) }, { label: 'Aprobar', cls: 'btn-primary', run: () => approve(j) }] : []
      });
      const draw = () => {
        const rows = DB.justifs.filter(j => (!F.doc || j.n === F.doc) && (!F.est || j.estado === F.est)
          && (!F.desde || parseFecha(j.fecha) >= F.desde) && (!F.hasta || parseFecha(j.fecha) <= F.hasta));
        $('#jBody').innerHTML = rows.map(j => {
          const p = findPerson(j.n);
          return `<tr id="j-${j.id}">
          <td class="td-main" data-label="Solicitante">${personCell(p)}</td>
          <td data-label="Fecha" class="tnum">${j.fecha}</td>
          <td data-label="Tipo">${tipoBadge(j.tipo)}</td>
          <td data-label="Motivo y sustento">${esc(j.motivo)}<br>${j.adj ? `<button type="button" class="btn btn-link btn-sm adj-link" data-adj="${j.id}"><i class="bi bi-${isImg(j.adj) ? 'file-earmark-image' : 'file-earmark-pdf'}" aria-hidden="true"></i><span class="adj-name">${esc(j.adj)}</span> <span class="adj-cta">Ver</span><span class="visually-hidden"> adjunto de ${esc(j.n)}</span></button>` : '<span class="small text-muted">Sin sustento adjunto</span>'}</td>
          <td data-label="Estado">${justifBadge(j.estado)}</td>
          <td class="text-end" data-label="">${j.estado === 'pendiente' ? `<div class="d-flex gap-2 justify-content-end"><button class="btn btn-outline-secondary btn-sm" data-rej="${j.id}">Rechazar</button><button class="btn btn-primary btn-sm" data-ok="${j.id}">Aprobar</button></div>` : '<span class="small text-muted">Resuelta</span>'}</td></tr>`;
        }).join('');
        $('#jEmpty').innerHTML = rows.length ? '' : emptyState('funnel', 'Ninguna solicitud coincide con estos filtros', 'Cambia el docente, el estado o las fechas, o limpia los filtros.', '<button class="btn btn-outline-secondary" data-clear>Limpiar filtros</button>');
        const fd = s => s.split('-').reverse().join('/');
        const chips = [];
        if (F.doc) chips.push(['doc', `Docente: ${F.doc}`]);
        if (F.est) chips.push(['est', `Estado: ${JST[F.est].txt}`]);
        if (F.desde) chips.push(['desde', `Desde: ${fd(F.desde)}`]);
        if (F.hasta) chips.push(['hasta', `Hasta: ${fd(F.hasta)}`]);
        $('#jChips').innerHTML = chips.map(c => `<span class="chip">${esc(c[1])}<button aria-label="Quitar filtro ${esc(c[1])}" data-rm="${c[0]}"><i class="bi bi-x" aria-hidden="true"></i></button></span>`).join('')
          + (chips.length ? '<button class="btn btn-link btn-sm" data-clear>Limpiar filtros</button>' : '');
        const pend = rows.filter(j => j.estado === 'pendiente').length;
        $('#jCount').textContent = `${rows.length} de ${DB.justifs.length} solicitudes${pend ? ` · ${pend} pendiente${pend > 1 ? 's' : ''}` : ''}`;
      };
      const sync = () => { $('#jDoc').value = F.doc; $('#jEst').value = F.est; $('#jDesde').value = F.desde; $('#jHasta').value = F.hasta; $('#jHasta').min = F.desde; $('#jDesde').max = F.hasta; };
      [['jDoc', 'doc'], ['jEst', 'est'], ['jDesde', 'desde'], ['jHasta', 'hasta']].forEach(([id, k]) => $('#' + id).onchange = e => { F[k] = e.target.value; sync(); draw(); });
      $('#main').addEventListener('click', e => {
        const find = id => DB.justifs.find(x => x.id === id);
        const ok = e.target.closest('[data-ok]'), rej = e.target.closest('[data-rej]'), adj = e.target.closest('[data-adj]');
        if (ok) approve(find(ok.dataset.ok));
        if (rej) reject(find(rej.dataset.rej));
        if (adj) preview(find(adj.dataset.adj));
        const rm = e.target.closest('[data-rm]'); if (rm) { F[rm.dataset.rm] = ''; sync(); draw(); $('#jDoc').focus(); }
        if (e.target.closest('[data-clear]')) { Object.assign(F, { doc: '', est: '', desde: '', hasta: '' }); sync(); draw(); $('#jDoc').focus(); }
      });
      sync(); draw();
    }
  };
};

/* ---------- Horarios ---------- */
/* MV-06: cada área tiene su catálogo de cursos; el color sale de la posición del curso en el catálogo
   (c1–c5; Tutoría siempre c6), así un curso conserva siempre el mismo color, en toda la semana y en cada visita. */
const COURSES = {
  'Matemática': ['Álgebra', 'Geometría', 'Aritmética', 'Tutoría'],
  'Comunicación': ['Comprensión lectora', 'Gramática', 'Redacción', 'Tutoría'],
  'Ciencia y Tecnología': ['Biología', 'Química', 'Física', 'Tutoría'],
  'Inglés': ['Inglés básico', 'Inglés intermedio', 'Conversación', 'Tutoría'],
  'Historia': ['Historia del Perú', 'Geografía', 'Formación cívica', 'Tutoría'],
  'Arte y Cultura': ['Dibujo', 'Música', 'Teatro', 'Tutoría'],
  'Educación Física': ['Deportes', 'Psicomotricidad', 'Salud', 'Tutoría'],
  'Religión': ['Religión', 'Valores', 'Tutoría'],
  'Computación': ['Ofimática', 'Programación', 'Robótica', 'Tutoría']
};
const coursesOf = p => COURSES[p.area] || [p.area, 'Taller', 'Tutoría'];
/* Tutoría es común a todas las áreas: color fijo c6 en toda la institución. Los cursos del área usan c1–c5. */
const courseClass = (p, nm) => nm === 'Tutoría' ? 'c6' : 'c' + (coursesOf(p).indexOf(nm) % 5 + 1);
function weekGrid(p, highlightRepl = false) {
  const hours = ['07:45', '08:30', '09:15', '10:00', '10:45', '11:30', '12:15', '13:00', '13:45'];
  const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
  const seed = +p.dni.slice(-3);
  const names = coursesOf(p);
  const used = new Set(); let hasRepl = false;
  let cells = '<div class="wg-h"></div>' + days.map(d => `<div class="wg-h">${d}</div>`).join('');
  hours.forEach((h, hi) => {
    cells += `<div class="wg-t">${h}</div>`;
    days.forEach((d, di) => {
      const v = (seed + hi * 7 + di * 13) % 10;
      if (hi === 4) { cells += `<div class="wg-c"><div class="class-block break"><strong>Recreo</strong></div></div>`; return; }
      if (v < 6) {
        const nm = names[(v + di) % names.length], sec = `${(v % 5) + 1}.° ${'ABC'[v % 3]}`;
        const repl = highlightRepl && di === 2 && hi === 2;
        if (repl) hasRepl = true; else used.add(nm);
        cells += `<div class="wg-c"><div class="class-block ${repl ? 'repl' : courseClass(p, nm)}"><strong>${repl ? '⇄ Reemplazo · ' : ''}${esc(nm)}</strong><span>${sec} · Aula ${100 + v * 3 + di}</span></div></div>`;
      } else cells += '<div class="wg-c"></div>';
    });
  });
  const legend = names.filter(n => used.has(n)).map(n => `<li><span class="legend-swatch ${courseClass(p, n)}" aria-hidden="true"></span>${esc(n)}</li>`).join('')
    + (hasRepl ? '<li><span class="legend-swatch is-repl" aria-hidden="true"></span>⇄ Reemplazo (rayado)</li>' : '')
    + '<li><span class="legend-swatch is-break" aria-hidden="true"></span>Recreo</li>';
  return `<div class="table-card"><ul class="legend wg-legend" aria-label="Leyenda de cursos">${legend}</ul><div class="wg-scroll" style="overflow:auto"><div class="week-grid">${cells}</div></div></div>`;
}
V['#/horarios'] = () => {
  const doc = DB.people.filter(p => p.tipo === 'Docente');
  return {
    html: pageHeader({
      crumbs: [['Inicio', '#/inicio'], ['Horarios']], title: 'Horarios', desc: 'Horario semanal por docente. Las horas de ingreso definen el cálculo de tardanzas.',
      actions: `<button class="btn btn-primary" id="editSched"><i class="bi bi-pencil"></i> Editar horario</button>`
    }) + `
    <div class="filter-bar"><div class="grow" style="max-width:360px"><label class="form-label" for="sDoc">Docente</label><select id="sDoc" class="form-select">${doc.map(p => `<option value="${p.id}">${esc(p.n)}</option>`).join('')}</select></div></div>
    <div id="sGrid"></div>`,
    bind() {
      const draw = () => $('#sGrid').innerHTML = weekGrid(DB.people.find(p => p.id === $('#sDoc').value), true);
      $('#sDoc').onchange = draw; draw();
      $('#editSched').onclick = () => toast('info', 'Editor de horario', 'En el prototipo, el editor se simula. Arrastrar y soltar bloques estaría disponible aquí.');
    }
  };
};

/* ---------- Contratos ---------- */
V['#/contratos'] = () => {
  const cs = DB.contracts.map(contractState);
  const n = k => cs.filter(c => c.k === k).length;
  return {
    html: pageHeader({
      crumbs: [['Inicio', '#/inicio'], ['Contratos']], title: 'Contratos', desc: 'Vigencia y condiciones laborales. Toda modificación queda registrada en auditoría.',
      actions: `<button class="btn btn-primary" id="newC"><i class="bi bi-file-earmark-plus"></i> Nuevo contrato</button>`
    }) + `
    <div class="row g-3 mb-4">
      <div class="col-6 col-lg-3">${kpi({ label: 'Vigentes', value: n('vigente'), ico: '✓', tone: 'success', context: 'Más de 30 días de vigencia' })}</div>
      <div class="col-6 col-lg-3">${kpi({ label: 'Por vencer', value: n('porvencer'), ico: '▲', tone: 'warning', context: 'En los próximos 30 días' })}</div>
    </div>
    <div class="table-card"><div class="table-scroll"><table class="table table-stack">
      <thead><tr><th scope="col">Código</th><th scope="col">Titular</th><th scope="col">Tipo</th><th scope="col">Vigencia</th><th scope="col">Estado</th><th scope="col" style="width:56px"><span class="visually-hidden">Acciones</span></th></tr></thead>
      <tbody id="cBody"></tbody></table></div></div>`,
    bind() {
      const draw = () => {
        const rows = [...DB.contracts].sort((a, b) => a.fin - b.fin);
        $('#cBody').innerHTML = rows.map(k => {
          const s = contractState(k);
          const pct = Math.min(100, Math.max(0, (TODAY - k.ini) / (k.fin - k.ini) * 100));
          return `<tr id="c-${k.id}"${k.anulado ? ' class="text-muted"' : ''}>
            <td data-label="Código" class="tnum hide-mobile">${k.id}</td>
            <td class="td-main" data-label="Titular">${personCell(DB.people.find(p => p.id === k.pid))}</td>
            <td data-label="Tipo">${k.tipo}</td>
            <td data-label="Vigencia" style="min-width:180px"><div class="small tnum mb-1">${fmtDate(k.ini)} – ${fmtDate(k.fin)}</div><div class="progress" role="progressbar" aria-label="Avance de vigencia" aria-valuenow="${Math.round(pct)}" aria-valuemin="0" aria-valuemax="100"><div class="progress-bar" style="width:${pct}%${s.k === 'porvencer' ? ';background:var(--color-warning)' : ''}"></div></div></td>
            <td data-label="Estado">${contractBadge(k)}</td>
            <td class="td-actions text-end">${k.anulado ? '' : `<div class="dropdown"><button class="btn btn-ghost btn-icon btn-sm" data-bs-toggle="dropdown" data-bs-popper-config='{"strategy":"fixed"}' aria-label="Acciones contrato ${k.id}"><i class="bi bi-three-dots"></i></button>
              <ul class="dropdown-menu dropdown-menu-end">
                <li><button class="dropdown-item" data-renew="${k.id}"><i class="bi bi-arrow-clockwise"></i> Renovar</button></li>
                <li><hr class="dropdown-divider"></li>
                <li><button class="dropdown-item text-danger-sys" data-void="${k.id}"><i class="bi bi-x-octagon"></i> Anular contrato</button></li>
              </ul></div>`}</td></tr>`;
        }).join('');
      };
      $('#main').addEventListener('click', e => {
        const v = e.target.closest('[data-void]'), r = e.target.closest('[data-renew]');
        if (v) { const k = DB.contracts.find(c => c.id === v.dataset.void);
          confirmAction({ title: 'Anular contrato', msg: `Se anulará el contrato ${k.id} de ${k.n}. La persona dejará de figurar en planilla desde el próximo periodo. Esta acción no se puede deshacer.`, ok: 'Anular contrato',
            onOk() { k.anulado = true; audit('Anuló contrato', `${k.id} · ${k.n}`, true); toast('success', 'Contrato anulado', `${k.id} · ${k.n}. Registrado en auditoría.`); draw(); } }); }
        if (r) { const k = DB.contracts.find(c => c.id === r.dataset.renew);
          openForm({ title: `Renovar · ${k.id}`, submit: 'Renovar contrato', body: `
            <p class="text-muted">${esc(k.n)} · vigente hasta <b class="tnum">${fmtDate(k.fin)}</b></p>
            ${field('rFin', 'Nueva fecha de término' + REQ, `<input id="rFin" name="fin" type="date" class="form-control" required min="${isoD(k.fin)}" aria-describedby="rFinErr">`, 'Elige una fecha posterior al término actual.')}
            ${field('rTipo', 'Tipo', `<select id="rTipo" name="tipo" class="form-select"><option>${k.tipo}</option><option>Plazo fijo</option><option>Indeterminado</option><option>Por horas</option></select>`)}`,
            onSubmit(d) { const prev = k.fin; k.fin = new Date(d.fin + 'T12:00'); k.tipo = d.tipo; audit('Modificó contrato', `${k.id} · ${k.n} — fin ${fmtDate(k.fin)}`, true); toast('success', 'Contrato renovado', `${k.id} vigente hasta ${fmtDate(k.fin)}.`, { undo: () => { k.fin = prev; draw(); } }); draw(); } }); }
      });
      $('#newC').onclick = () => toast('info', 'Nuevo contrato', 'Registra primero a la persona en Personal → Docentes; el contrato se crea con su ficha.');
      draw();
    }
  };
};

/* ---------- Reemplazos ---------- */
V['#/reemplazos'] = () => ({
  html: pageHeader({
    crumbs: [['Inicio', '#/inicio'], ['Reemplazos']], title: 'Reemplazos', desc: 'Clases sin docente por inasistencia. El sistema sugiere docentes del mismo turno sin clase en ese horario.'
  }) + `<div class="row g-4"><div class="col-xl-8"><div class="section-title"><h2>Pendientes de hoy</h2></div><div id="rPend" class="d-grid gap-3"></div></div>
    <div class="col-xl-4"><div class="section-title"><h2>Asignados recientemente</h2></div><div class="card"><div class="card-body py-2" id="rDone"></div></div></div></div>`,
  bind() {
    const avail = ['Rosa Chávez Paredes', 'Elena Paredes Ruiz', 'Diego Ramírez Cruz', 'Silvia Rojas Campos'];
    let lastId = null;
    const unassign = (r, how) => {
      const who = r.asignado; r.estado = 'pendiente'; r.asignado = ''; delete r.at; lastId = null;
      audit(how === 'undo' ? 'Deshizo asignación de reemplazo' : 'Canceló reemplazo', `${r.id} · ${who} → ${r.curso}`, true);
      if ($('#rPend')) { draw(); const card = $('#rc-' + r.id); card?.classList.add('flash-target'); $('#sel-' + r.id)?.focus(); setTimeout(() => card?.classList.remove('flash-target'), 2600); }
      return who;
    };
    const draw = () => {
      const pend = DB.replacements.filter(r => r.estado === 'pendiente');
      $('#rPend').innerHTML = pend.length ? pend.map(r => `
        <div class="card" id="rc-${r.id}"><div class="card-body">
          <div class="d-flex flex-wrap justify-content-between gap-2 mb-3">
            <div><span class="overline">${r.id} · ${r.fecha} · ${r.hora}</span>${r.origen === 'alerta' ? ' <span class="tag ms-1"><i class="bi bi-alarm" aria-hidden="true"></i> Alerta temprana</span>' : ''}<h3 class="mt-1 mb-1">${esc(r.curso)}</h3><p class="small text-muted mb-0">Titular: ${esc(r.ausente)} · ${r.sede}</p></div>
            <div>${badge('inasistencia', 'titular')}</div>
          </div>
          <div class="row g-2 align-items-end">
            <div class="col-sm"><label class="form-label" for="sel-${r.id}">Docente de reemplazo</label>
              <select class="form-select" id="sel-${r.id}" data-rsel="${r.id}"><option value="">Selecciona…</option>${avail.map((a, i) => `<option value="${a}">${a}${i < 2 ? ' — sugerido' : ''}</option>`).join('')}</select></div>
            <div class="col-sm-auto d-flex gap-2"><button class="btn btn-ghost" data-rclear="${r.id}" disabled>Limpiar</button><button class="btn btn-primary flex-grow-1" data-assign="${r.id}">Asignar</button></div>
          </div>
          <div class="invalid-feedback d-none" id="err-${r.id}">Selecciona un docente antes de asignar.</div>
        </div></div>`).join('')
        : `<div class="card">${emptyState('check2-circle', 'Todo cubierto', 'No hay clases pendientes de reemplazo para hoy.')}</div>`;
      /* MV-11: lo recién asignado primero; las asignaciones de hoy se pueden cancelar (las pasadas ya se dictaron) */
      const done = DB.replacements.filter(r => r.estado === 'asignado').sort((a, b) => (b.at || 0) - (a.at || 0));
      $('#rDone').innerHTML = done.length ? done.map(r => `
        <div class="row-line repl-done${r.id === lastId ? ' is-new' : ''}" id="rd-${r.id}" tabindex="-1"><div class="min-w-0"><strong class="small d-block">${esc(r.curso)}</strong><span class="small text-muted">${r.fecha} · ${r.hora} · ⇄ ${esc(r.asignado)}</span>
          ${r.fecha === fmtDate(TODAY) ? `<button class="btn btn-link btn-sm p-0 d-block text-danger-sys" data-rcancel="${r.id}" aria-label="Cancelar asignación de ${esc(r.asignado)} en ${esc(r.curso)}">Cancelar asignación</button>` : '<span class="small text-muted d-block">Clase dictada</span>'}</div>
          <span class="status-badge status-badge--puntual"><span class="sb-ico" aria-hidden="true">✓</span>Asignado</span></div>`).join('')
        : '<p class="small text-muted py-3 mb-0">Aún no hay asignaciones.</p>';
    };
    $('#main').addEventListener('change', e => {
      const s = e.target.closest('[data-rsel]'); if (!s) return;
      $(`[data-rclear="${s.dataset.rsel}"]`).disabled = !s.value;
      if (s.value) { s.classList.remove('is-invalid'); $('#err-' + s.dataset.rsel).classList.replace('d-block', 'd-none'); }
    });
    $('#main').addEventListener('click', e => {
      const cl = e.target.closest('[data-rclear]');
      if (cl) { const s = $('#sel-' + cl.dataset.rclear); s.value = ''; s.classList.remove('is-invalid'); $('#err-' + cl.dataset.rclear).classList.replace('d-block', 'd-none'); cl.disabled = true; s.focus(); return; }
      const cx = e.target.closest('[data-rcancel]');
      if (cx) { const r = DB.replacements.find(x => x.id === cx.dataset.rcancel);
        confirmAction({ title: 'Cancelar asignación', tone: 'tardanza', ok: 'Cancelar asignación', cancel: 'Mantener asignación', msg: `${r.asignado} ya no cubrirá ${r.curso} (${r.hora}). La clase volverá a "Pendientes de hoy" sin docente y se le avisará del cambio.`,
          onOk() { const who = unassign(r, 'cancel'); toast('info', 'Asignación cancelada', `${r.curso} vuelve a estar pendiente. Se avisó a ${who}.`); } });
        return; }
      const b = e.target.closest('[data-assign]'); if (!b) return;
      const r = DB.replacements.find(x => x.id === b.dataset.assign);
      const sel = $('#sel-' + r.id), err = $('#err-' + r.id);
      if (!sel.value) { sel.classList.add('is-invalid'); sel.setAttribute('aria-describedby', 'err-' + r.id); err.classList.remove('d-none'); err.classList.add('d-block'); sel.focus(); return; }
      b.disabled = true; b.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Asignando…';
      setTimeout(() => {
        r.estado = 'asignado'; r.asignado = sel.value; r.at = Date.now(); lastId = r.id;
        audit('Asignó reemplazo', `${r.id} · ${r.asignado} → ${r.curso}`, false);
        toast('success', 'Reemplazo asignado', `${r.asignado} cubrirá ${r.curso}. Se le notificó.`, { undo: () => { unassign(r, 'undo'); toast('info', 'Asignación deshecha', `${r.curso} vuelve a estar pendiente.`); } });
        draw(); $('#rd-' + r.id)?.focus();
      }, 600);
    });
    draw();
  }
});

/* ---------- Planillas ---------- */
const DESC_TARD = 15, DESC_FALTA_PCT = 1 / 30;
function payroll(p) {
  const h = historyFor(p, 20); const c = counts(h);
  const tard = (c.tardanza || 0) * DESC_TARD;
  const falt = Math.round((c.inasistencia || 0) * p.basico * DESC_FALTA_PCT * 100) / 100;
  const afp = Math.round(p.basico * .13 * 100) / 100;
  return { c, tard, falt, afp, neto: p.basico - tard - falt - afp };
}
V['#/planillas'] = () => {
  const rows = DB.people.map(p => ({ p, ...payroll(p) }));
  const tot = rows.reduce((a, r) => ({ b: a.b + r.p.basico, t: a.t + r.tard + r.falt, n: a.n + r.neto }), { b: 0, t: 0, n: 0 });
  const mes = TODAY.toLocaleDateString('es-PE', { month: 'long', year: 'numeric' });
  return {
    html: pageHeader({
      crumbs: [['Inicio', '#/inicio'], ['Planillas']], title: `Planilla de ${mes}`,
      desc: `Descuentos calculados automáticamente desde asistencia: tardanza ${money(DESC_TARD)} c/u · inasistencia = 1/30 de la remuneración ${helpTip('desc', '¿cómo se calculan los descuentos?')}`,
      actions: `<button class="btn btn-outline-secondary" id="expP"><i class="bi bi-file-earmark-spreadsheet"></i> Exportar Excel</button><button class="btn btn-primary" id="closeP"><i class="bi bi-lock"></i> Cerrar planilla</button>`
    }) + `
    <div class="alert alert-sys-warning mb-4"><span class="a-ico">▲</span><div><b>${DB.justifs.filter(j => j.estado === 'pendiente').length} justificaciones pendientes</b> pueden modificar los descuentos. <a href="#/asistencia/justificaciones">Revísalas antes de cerrar.</a></div></div>
    <div class="row g-3 mb-4">
      <div class="col-sm-4">${kpi({ label: 'Remuneraciones', value: money(tot.b).replace('S/ ', '<small>S/</small> '), context: `${rows.length} trabajadores` })}</div>
      <div class="col-sm-4">${kpi({ label: 'Descuentos por asistencia', value: money(tot.t).replace('S/ ', '<small>S/</small> '), context: 'Tardanzas e inasistencias' })}</div>
      <div class="col-sm-4">${kpi({ label: 'Neto a pagar', value: money(tot.n).replace('S/ ', '<small>S/</small> '), context: 'Después de AFP/ONP (13 %)' })}</div>
    </div>
    <div class="table-card"><div class="table-scroll"><table class="table table-stack">
      <thead><tr><th scope="col">Trabajador</th><th scope="col" class="num">Básico</th><th scope="col" class="num">▲ Tardanzas</th><th scope="col" class="num">✕ Inasist.</th><th scope="col" class="num">AFP/ONP</th><th scope="col" class="num">Neto</th></tr></thead>
      <tbody>${rows.map(r => `<tr>
        <td class="td-main" data-label="Trabajador">${personCell(r.p)}</td>
        <td class="num" data-label="Básico">${money(r.p.basico)}</td>
        <td class="num" data-label="Tardanzas">${r.tard ? `<span class="text-warning-sys">− ${money(r.tard)}</span> <span class="small text-muted">(${r.c.tardanza})</span>` : '—'}</td>
        <td class="num" data-label="Inasistencias">${r.falt ? `<span class="text-danger-sys">− ${money(r.falt)}</span> <span class="small text-muted">(${r.c.inasistencia})</span>` : '—'}</td>
        <td class="num" data-label="AFP/ONP">− ${money(r.afp)}</td>
        <td class="num fw-semibold" data-label="Neto">${money(r.neto)}</td></tr>`).join('')}</tbody>
    </table></div>
    <div class="table-footer"><span>${rows.length} trabajadores</span><span class="fw-semibold text-body tnum">Total neto: ${money(tot.n)}</span></div></div>`,
    bind() {
      $('#expP').onclick = () => toast('success', 'Exportación lista', `planilla_${mes.replace(' ', '_')}.xlsx se descargó.`);
      const closeFinal = () => confirmAction({ title: 'Cerrar planilla', msg: `Se cerrará la planilla de ${mes}. Después del cierre no se podrán modificar asistencias ni descuentos de este periodo.`, ok: 'Cerrar planilla',
        onOk() { audit('Cerró planilla', `${mes} · ${money(tot.n)}`, true); toast('success', 'Planilla cerrada', `Periodo ${mes} cerrado. Los docentes ya pueden ver su boleta.`); } });
      // MV-04 (P05): si hay justificaciones pendientes, el modal las nombra y la acción principal es revisarlas
      $('#closeP').onclick = () => {
        const pend = DB.justifs.filter(j => j.estado === 'pendiente');
        if (!pend.length) return closeFinal();
        confirmAction({ tone: 'tardanza', audit: false,
          title: `Hay ${pend.length} justificaci${pend.length === 1 ? 'ón pendiente' : 'ones pendientes'}`,
          msg: `Si cierras la planilla de ${mes} ahora, estos descuentos quedarán aplicados aunque luego se aprueben las justificaciones:`,
          list: pend.map(j => `${j.id} · ${j.n} — ${j.tipo} del ${j.fecha}`),
          ok: 'Revisar justificaciones', onOk() { location.hash = '#/asistencia/justificaciones'; },
          alt: { label: 'Cerrar de todos modos', run: closeFinal } });
      };
    }
  };
};

/* ---------- Reportes ---------- */
V['#/reportes'] = () => ({
  html: pageHeader({ crumbs: [['Inicio', '#/inicio'], ['Reportes']], title: 'Reportes', desc: 'Elige el tipo y periodo, previsualiza y exporta.' }) + `
    <div class="row g-4">
      <div class="col-lg-4"><form class="card" id="repForm" novalidate><div class="card-body">
        ${field('rT', 'Tipo de reporte', `<select id="rT" class="form-select"><option>Asistencia mensual</option><option>Tardanzas por docente</option><option>Cumplimiento por área</option><option>Personal y contratos</option></select>`)}
        <div class="row g-2">
          <div class="col-6">${field('rDe', 'Desde' + REQ, `<input id="rDe" type="date" class="form-control" required value="${isoD(addDays(TODAY, -30))}" aria-describedby="rDeErr">`, 'Indica la fecha de inicio.')}</div>
          <div class="col-6">${field('rHa', 'Hasta' + REQ, `<input id="rHa" type="date" class="form-control" required value="${isoD(TODAY)}" aria-describedby="rHaErr">`, 'Indica la fecha de fin.')}</div>
        </div>
        ${field('rA', 'Área', `<select id="rA" class="form-select"><option>Todas</option>${[...new Set(DB.people.map(p => p.area))].sort().map(a => `<option>${a}</option>`).join('')}</select>`)}
        <button class="btn btn-primary w-100" type="submit"><i class="bi bi-eye"></i> Previsualizar</button>
      </div></form></div>
      <div class="col-lg-8"><div class="card h-100" id="repOut">${emptyState('bar-chart-line', 'Aún no hay vista previa', 'Configura los filtros y pulsa “Previsualizar” para ver el reporte antes de exportarlo.')}</div></div>
    </div>`,
  bind() {
    $('#repForm').onsubmit = e => {
      e.preventDefault();
      if (validateForm(e.target).length) return;
      if ($('#rDe').value > $('#rHa').value) { $('#rHa').classList.add('is-invalid'); $('#rHaErr').textContent = 'La fecha “Hasta” debe ser posterior a “Desde”.'; $('#rHa').focus(); return; }
      $('#repOut').innerHTML = `<div class="card-body"><div class="skeleton mb-3" style="height:20px;width:40%"></div><div class="skeleton mb-4" style="height:180px"></div><div class="skeleton" style="height:120px"></div></div>`;
      setTimeout(() => {
        const weeks = ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4'];
        const data = [[86, 8, 4, 2], [82, 11, 5, 2], [88, 7, 3, 2], [84, 9, 5, 2]];
        const cols = ['success', 'warning', 'danger', 'info'];
        $('#repOut').innerHTML = `<div class="card-header"><h2>${$('#rT').value}</h2>
          <div class="d-flex gap-2"><button class="btn btn-outline-secondary btn-sm" data-exp="PDF"><i class="bi bi-file-earmark-pdf"></i> PDF</button><button class="btn btn-outline-secondary btn-sm" data-exp="Excel"><i class="bi bi-file-earmark-spreadsheet"></i> Excel</button></div></div>
          <div class="card-body">
            <p class="small text-muted mb-1">${fmtDate(new Date($('#rDe').value + 'T12:00'))} – ${fmtDate(new Date($('#rHa').value + 'T12:00'))} · Área: ${esc($('#rA').value)}</p>
            <div class="bars" role="img" aria-label="Porcentaje de registros por semana: ${weeks.map((w, i) => `${w}: ${data[i][0]} % puntual, ${data[i][1]} % tardanza, ${data[i][2]} % inasistencia, ${data[i][3]} % justificada`).join('; ')}">
              ${weeks.map((w, i) => `<div class="bar-col"><span class="small fw-semibold tnum">${data[i][0]} %</span><div class="bar-stack" style="height:100%">${data[i].map((v, j) => `<span style="height:${v}%;background:var(--color-${cols[j]})"></span>`).join('')}</div><span class="bar-lbl">${w}</span></div>`).join('')}
            </div>
            <div class="legend">${['puntual', 'tardanza', 'inasistencia', 'justificada'].map(k => `<span>${ST[k].ico} ${ST[k].txt}</span>`).join('')}</div>
            <table class="table table-sm mt-4"><thead><tr><th>Semana</th>${['puntual', 'tardanza', 'inasistencia', 'justificada'].map(k => `<th class="num">${ST[k].ico} ${ST[k].txt}</th>`).join('')}</tr></thead>
              <tbody>${weeks.map((w, i) => `<tr><td>${w}</td>${data[i].map(v => `<td class="num">${v} %</td>`).join('')}</tr>`).join('')}</tbody></table>
          </div>`;
        $$('[data-exp]').forEach(b => b.onclick = () => { audit('Exportó reporte', `${$('#rT').value} (${b.dataset.exp})`); toast('success', `Reporte exportado en ${b.dataset.exp}`, 'El archivo se guardó en tu carpeta de descargas.'); });
      }, 700);
    };
  }
});

/* ---------- Auditoría ---------- */
V['#/auditoria'] = () => ({
  html: pageHeader({ crumbs: [['Inicio', '#/inicio'], ['Auditoría']], title: 'Auditoría', desc: 'Registro de acciones realizadas en el sistema. Las acciones sensibles se marcan con 🔒.' }) + `
    <div class="filter-bar"><div class="fb-item"><label class="form-label" for="aSens">Tipo de acción</label><select id="aSens" class="form-select"><option value="">Todas</option><option value="1">Solo sensibles</option></select></div></div>
    <div class="table-card"><div class="table-scroll"><table class="table table-stack">
      <thead><tr><th scope="col">Fecha y hora</th><th scope="col">Usuario</th><th scope="col">Acción</th><th scope="col">Detalle</th></tr></thead>
      <tbody id="aBody"></tbody></table></div></div>`,
  bind() {
    const draw = () => {
      const only = $('#aSens').value === '1';
      $('#aBody').innerHTML = DB.audit.filter(a => !only || a[5]).map(a => `<tr>
        <td class="tnum" data-label="Fecha">${fmtDate(a[1])} · ${a[2]}</td>
        <td class="td-main" data-label="Usuario"><div class="person"><span class="avatar avatar-sm">${initials(a[0])}</span><strong>${esc(a[0])}</strong></div></td>
        <td data-label="Acción">${a[5] ? '<i class="bi bi-shield-lock me-1" aria-hidden="true" style="color:var(--color-accent-text)"></i><span class="visually-hidden">Acción sensible: </span>' : ''}<span class="fw-semibold">${esc(a[3])}</span></td>
        <td data-label="Detalle" class="text-muted">${esc(a[4])}</td></tr>`).join('');
    };
    $('#aSens').onchange = draw; draw();
  }
});

/* ---------- Configuración de la institución (§4.3, §40.3 · v2.1: datos institucionales completos) ---------- */
const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp'], LOGO_MAX = 1024 * 1024;
const NIVELES = [['inicial', 'Inicial'], ['primaria', 'Primaria'], ['secundaria', 'Secundaria']];
const schoolShort = () => S.school.short || S.school.name;
const schoolInitials = () => initials(schoolShort().replace(/^I\.E\.P\.\s*|^I\.E\.\s*/i, '')) || 'IE';
const logoHTML = (cls = '') => S.school.logo ? `<img src="${S.school.logo}" alt="" class="sb-logo-img ${cls}">` : esc(schoolInitials());
function applySchool() {
  $$('[data-school-name]').forEach(e => e.textContent = schoolShort());
  $$('[data-school-initials]').forEach(e => { e.innerHTML = logoHTML(); e.classList.toggle('has-img', !!S.school.logo); });
}
const sedeOptions = (sel = '') => S.school.sedes.map(s => `<option ${s.n === sel ? 'selected' : ''}>${esc(s.n)}</option>`).join('');

V['#/configuracion'] = () => {
  const sc = S.school;
  const nav = [['cfg-identidad', 'Identidad'], ['cfg-legal', 'Datos legales'], ['cfg-contacto', 'Contacto y autoridades'], ['cfg-niveles', 'Niveles y sedes'], ['cfg-asistencia', 'Asistencia']];
  return {
  html: pageHeader({ crumbs: [['Inicio', '#/inicio'], ['Configuración']], title: 'Configuración', desc: 'Datos oficiales del colegio y tus preferencias de apariencia y accesibilidad.' }) + cfgTabs('inst') + `
    <nav class="cfg-nav mb-4" aria-label="Secciones de la configuración">${nav.map(n => `<a href="#${n[0]}" data-cfg-jump="${n[0]}">${n[1]}</a>`).join('')}</nav>
    <div class="row g-4"><div class="col-xl-8">
    <form id="cfgForm" novalidate>
      <section class="card mb-4 cfg-sec" id="cfg-identidad" aria-labelledby="h-identidad"><div class="card-body">
        <h2 class="h3 mb-3" id="h-identidad">Identidad</h2>
        <div class="logo-up mb-4" id="logoDrop">
          <div class="logo-up-preview" id="logoPrev" aria-hidden="true"></div>
          <div class="flex-grow-1 min-w-0">
            <label class="form-label" for="cLogo">Logo del colegio</label>
            <input id="cLogo" type="file" class="form-control" accept=".png,.jpg,.jpeg,.svg,.webp" aria-describedby="cLogoHelp cLogoErr">
            <div class="form-text" id="cLogoHelp">PNG, JPG, SVG o WEBP · máx. 1 MB · de preferencia cuadrado (256 × 256 px). También puedes arrastrarlo aquí.</div>
            <div class="invalid-feedback" id="cLogoErr"></div>
            <button type="button" class="btn btn-link btn-sm p-0 mt-1 text-danger-sys" id="cLogoDel" hidden>Quitar logo (se usarán las iniciales)</button>
          </div>
        </div>
        <div class="row g-3">
          <div class="col-md-8">${field('cName', 'Nombre oficial' + REQ, `<input id="cName" name="name" class="form-control" required maxlength="90" value="${esc(sc.name)}" aria-describedby="cNameErr">`, 'Ingresa el nombre oficial de la institución.')}</div>
          <div class="col-md-4">${field('cShort', 'Nombre corto' + REQ, `<input id="cShort" name="short" class="form-control" required maxlength="24" value="${esc(sc.short)}" aria-describedby="cShortHelp cShortErr">`, 'Ingresa un nombre corto.', 'Se ve en el menú. Máx. 24 caracteres.')}</div>
          <div class="col-12">${field('cMotto', 'Lema (opcional)', `<input id="cMotto" name="motto" class="form-control" maxlength="80" value="${esc(sc.motto)}">`)}</div>
        </div>
        <label class="form-label" for="cColor">Color del colegio</label>
        <div class="d-flex gap-3 align-items-center mb-2"><input id="cColor" name="color" type="color" class="form-control form-control-color" value="${sc.color}" style="width:56px;height:40px"><code id="cHex" class="tnum">${sc.color}</code></div>
        <div id="cCheck" class="small mb-2" aria-live="polite"></div>
        <div class="form-check"><input class="form-check-input" type="checkbox" id="cUse" ${S.look.theme === 'institucional' ? 'checked' : ''}><label class="form-check-label" for="cUse">Usar el color del colegio como tema de la plataforma</label></div>
      </div></section>

      <section class="card mb-4 cfg-sec" id="cfg-legal" aria-labelledby="h-legal"><div class="card-body">
        <h2 class="h3 mb-3" id="h-legal">Datos legales</h2>
        <div class="row g-3">
          <div class="col-md-5">${field('cRuc', 'RUC' + REQ, `<input id="cRuc" name="ruc" class="form-control tnum" inputmode="numeric" maxlength="11" required data-pattern="^(10|15|17|20)\\d{9}$" value="${esc(sc.ruc)}" aria-describedby="cRucHelp cRucErr">`, 'El RUC tiene 11 dígitos y empieza con 10, 15, 17 o 20.', 'Aparece en boletas y reportes.')}</div>
          <div class="col-md-7">${field('cRazon', 'Razón social (opcional)', `<input id="cRazon" name="razon" class="form-control" maxlength="120" value="${esc(sc.razon)}" aria-describedby="cRazonHelp">`, '', 'Si es distinta del nombre oficial (p. ej., la asociación promotora).')}</div>
          <div class="col-md-5">${field('cGestion', 'Tipo de gestión' + REQ, `<select id="cGestion" name="gestion" class="form-select" required>${['Privada', 'Pública', 'Pública de gestión privada (convenio)'].map(g => `<option ${sc.gestion === g ? 'selected' : ''}>${g}</option>`).join('')}</select>`)}</div>
          <div class="col-md-7">${field('cUgel', 'UGEL / DRE' + REQ, `<input id="cUgel" name="ugel" class="form-control" required list="ugelList" value="${esc(sc.ugel)}" aria-describedby="cUgelHelp cUgelErr"><datalist id="ugelList">${['UGEL 01 San Juan de Miraflores', 'UGEL 02 Rímac', 'UGEL 03 Breña', 'UGEL 04 Comas', 'UGEL 05 San Juan de Lurigancho', 'UGEL 06 Ate', 'UGEL 07 San Borja'].map(u => `<option value="${u}">`).join('')}</datalist>`, 'Indica la UGEL o DRE a la que pertenece.', 'Elige de la lista o escribe la tuya.')}</div>
        </div>
      </div></section>

      <section class="card mb-4 cfg-sec" id="cfg-contacto" aria-labelledby="h-contacto"><div class="card-body">
        <h2 class="h3 mb-3" id="h-contacto">Contacto y autoridades</h2>
        <div class="row g-3">
          <div class="col-12">${field('cDir', 'Dirección' + REQ, `<input id="cDir" name="dir" class="form-control" required maxlength="120" value="${esc(sc.dir)}" aria-describedby="cDirErr">`, 'Ingresa la dirección de la sede principal.')}</div>
          <div class="col-md-4">${field('cDist', 'Distrito' + REQ, `<input id="cDist" name="distrito" class="form-control" required value="${esc(sc.distrito)}" aria-describedby="cDistErr">`, 'Ingresa el distrito.')}</div>
          <div class="col-md-4">${field('cProv', 'Provincia', `<input id="cProv" name="provincia" class="form-control" value="${esc(sc.provincia)}">`)}</div>
          <div class="col-md-4">${field('cReg', 'Región', `<input id="cReg" name="region" class="form-control" value="${esc(sc.region)}">`)}</div>
          <div class="col-md-4">${field('cTel', 'Teléfono', `<input id="cTel" name="tel" type="tel" class="form-control tnum" inputmode="tel" data-pattern="^([0-9 ()+-]{6,15})?$" value="${esc(sc.tel)}" aria-describedby="cTelErr">`, 'Usa solo números, espacios, + o guiones.')}</div>
          <div class="col-md-4">${field('cMail', 'Correo institucional', `<input id="cMail" name="email" type="email" class="form-control" value="${esc(sc.email)}" aria-describedby="cMailErr">`, 'Escribe un correo válido (nombre@colegio.edu.pe).')}</div>
          <div class="col-md-4">${field('cWeb', 'Sitio web', `<input id="cWeb" name="web" class="form-control" data-pattern="^(https?:\\/\\/)?([\\w-]+\\.)+[a-z]{2,}(\\/\\S*)?$|^$" value="${esc(sc.web)}" aria-describedby="cWebErr">`, 'Escribe una dirección web válida (colegio.edu.pe).')}</div>
          <div class="col-md-6">${field('cDirector', 'Director(a)' + REQ, `<input id="cDirector" name="director" class="form-control" required value="${esc(sc.director)}" aria-describedby="cDirectorHelp cDirectorErr">`, 'Ingresa el nombre del director o directora.', 'Firma las constancias y reportes oficiales.')}</div>
          <div class="col-md-6">${field('cRrhh', 'Responsable de RR. HH.' + REQ, `<input id="cRrhh" name="rrhh" class="form-control" required value="${esc(sc.rrhh)}" aria-describedby="cRrhhHelp cRrhhErr">`, 'Ingresa el nombre del responsable de RR. HH.', 'Firma las boletas de pago.')}</div>
        </div>
      </div></section>

      <section class="card mb-4 cfg-sec" id="cfg-niveles" aria-labelledby="h-niveles"><div class="card-body">
        <h2 class="h3 mb-1" id="h-niveles">Niveles y sedes</h2>
        <p class="small text-muted mb-3">Cada nivel tiene su propio código modular (MINEDU).</p>
        <fieldset class="mb-4"><legend class="form-label fw-semibold">Niveles que atiende ${REQ}</legend>
          <div class="row g-3" id="cNiveles">${NIVELES.map(([k, l]) => `
            <div class="col-md-4"><div class="nivel-box">
              <div class="form-check mb-2"><input class="form-check-input" type="checkbox" id="nv-${k}" data-nivel="${k}" ${sc.niveles[k].on ? 'checked' : ''}><label class="form-check-label fw-semibold" for="nv-${k}">${l}</label></div>
              <label class="form-label small" for="cm-${k}">Código modular</label>
              <input id="cm-${k}" class="form-control form-control-sm tnum" inputmode="numeric" maxlength="7" data-pattern="^\\d{7}$" value="${esc(sc.niveles[k].cod)}" ${sc.niveles[k].on ? 'required' : 'disabled'} aria-describedby="cm-${k}Err">
              <div class="invalid-feedback" id="cm-${k}Err">7 dígitos.</div>
            </div></div>`).join('')}
          </div>
          <div class="invalid-feedback" id="cNivelesErr">Marca al menos un nivel.</div>
        </fieldset>
        <div class="d-flex align-items-center justify-content-between mb-2"><h3 class="h6 mb-0">Sedes</h3><button type="button" class="btn btn-outline-secondary btn-sm" id="sedeAdd"><i class="bi bi-plus-lg" aria-hidden="true"></i> Agregar sede</button></div>
        <div class="table-card mb-4"><table class="table table-stack mb-0"><thead><tr><th scope="col">Sede</th><th scope="col">Dirección</th><th scope="col">Zona de asistencia</th><th scope="col" class="num">Personal</th><th scope="col" class="text-end"><span class="visually-hidden">Acciones</span></th></tr></thead><tbody id="sedeBody"></tbody></table></div>
        <div class="row g-3">
          <div class="col-sm-6">${field('cIni', 'Inicio del año escolar' + REQ, `<input id="cIni" name="ini" type="date" class="form-control" required value="${sc.anio.ini}" aria-describedby="cIniErr">`, 'Indica la fecha de inicio.')}</div>
          <div class="col-sm-6">${field('cFin', 'Fin del año escolar' + REQ, `<input id="cFin" name="fin" type="date" class="form-control" required value="${sc.anio.fin}" aria-describedby="cFinErr">`, 'Debe ser posterior al inicio.')}</div>
        </div>
      </div></section>

      <section class="card mb-4 cfg-sec" id="cfg-asistencia" aria-labelledby="h-asistencia"><div class="card-body">
        <h2 class="h3 mb-3" id="h-asistencia">Reglas de asistencia ${helpTip('tol', '¿qué es la tolerancia?')}</h2>
        <div class="row g-3"><div class="col-sm-6">${field('cIn', 'Hora de ingreso', `<input id="cIn" type="time" class="form-control" value="${SCHEDULE_START}" readonly aria-describedby="cInHelp">`, '', 'Se define por horario de cada docente.')}</div>
        <div class="col-sm-6">${field('cTol', 'Tolerancia (minutos)' + REQ, `<input id="cTol" name="tol" type="number" min="0" max="30" class="form-control" required value="${sc.tol}" aria-describedby="cTolErr cTolHelp">`, 'Ingresa un valor entre 0 y 30 minutos.', 'Minutos de gracia después de la hora de ingreso antes de contar tardanza.')}</div></div>
      </div></section>

      <div class="save-bar" id="saveBar">
        <span class="save-state" id="saveState" role="status" aria-live="polite">Sin cambios</span>
        <span class="audit-note"><i class="bi bi-shield-lock" aria-hidden="true"></i> Quedará en auditoría</span>
        <button type="button" class="btn btn-ghost" id="cfgReset" disabled>Descartar cambios</button>
        <button class="btn btn-primary" type="submit">Guardar configuración</button>
      </div>
    </form></div>

    <div class="col-xl-4"><div class="cfg-aside">
      <div class="card mb-4"><div class="card-body">
        <h2 class="h3 mb-1">Vista previa</h2>
        <p class="small text-muted mb-3">Así se verá con los datos del formulario (aún sin guardar).</p>
        <p class="overline mb-2">Menú lateral</p>
        <div class="pv-brand mb-4" id="pvBrand"></div>
        <p class="overline mb-2">Encabezado de boleta</p>
        <div class="pv-doc" id="pvDoc"></div>
      </div></div>
      <div class="card"><div class="card-body">
        <h2 class="h3 mb-3">Escala generada</h2>
        <div class="swatches mb-2" id="pvScale" aria-hidden="true"></div>
        <div class="d-flex small text-muted tnum mb-4 text-center">${[50, 100, 200, 300, 500, 700, 800, 900].map(k => `<span class="flex-fill">${k}</span>`).join('')}</div>
        <p class="small text-muted mb-2">Los estados no cambian con la marca:</p>
        <div class="d-flex flex-wrap gap-2">${['puntual', 'tardanza', 'inasistencia', 'justificada', 'salida'].map(k => badge(k)).join('')}</div>
      </div></div>
    </div></div></div>`,
  bind() {
    const form = $('#cfgForm');
    // Borrador: copia de trabajo; solo se aplica al guardar
    const clone = o => JSON.parse(JSON.stringify(o));
    let draft = clone(S.school); let saved = JSON.stringify(draft);
    const dirty = () => JSON.stringify(draft) !== saved;
    const read = () => {
      Object.assign(draft, { name: $('#cName').value.trim(), short: $('#cShort').value.trim(), motto: $('#cMotto').value.trim(), color: $('#cColor').value.toUpperCase(),
        ruc: $('#cRuc').value.trim(), razon: $('#cRazon').value.trim(), gestion: $('#cGestion').value, ugel: $('#cUgel').value.trim(),
        dir: $('#cDir').value.trim(), distrito: $('#cDist').value.trim(), provincia: $('#cProv').value.trim(), region: $('#cReg').value.trim(),
        tel: $('#cTel').value.trim(), email: $('#cMail').value.trim(), web: $('#cWeb').value.trim(), director: $('#cDirector').value.trim(), rrhh: $('#cRrhh').value.trim(),
        anio: { ini: $('#cIni').value, fin: $('#cFin').value }, tol: +$('#cTol').value });
      NIVELES.forEach(([k]) => { draft.niveles[k] = { on: $('#nv-' + k).checked, cod: $('#cm-' + k).value.trim() }; });
    };
    const logoBox = (logo, name, cls) => logo ? `<img src="${logo}" alt="" class="${cls}">` : `<span class="${cls} is-initials">${esc(initials((name || 'IE').replace(/^I\.E\.P\.\s*|^I\.E\.\s*/i, '')) || 'IE')}</span>`;
    const preview = () => {
      const c = draft.color;
      $('#cHex').textContent = c;
      const { scale, adjusted } = generateScale(c);
      $('#pvScale').innerHTML = [50, 100, 200, 300, 500, 700, 800, 900].map(k => `<i style="background:${scale[k]}"></i>`).join('');
      $('#cCheck').innerHTML = adjusted
        ? `<span class="text-warning-sys fw-semibold">▲ ${c} tiene contraste ${contrast(c).toFixed(2)}:1 con blanco (mín. 4.5:1).</span> Para botones y enlaces se usará <b class="tnum">${scale[700]}</b> (${contrast(scale[700]).toFixed(2)}:1).`
        : `<span class="text-success-sys fw-semibold">✓ Contraste ${contrast(c).toFixed(2)}:1 con blanco.</span> Se usa tal cual en botones y enlaces.`;
      $('#logoPrev').innerHTML = logoBox(draft.logo, draft.short || draft.name, 'logo-up-img');
      $('#cLogoDel').hidden = !draft.logo;
      $('#pvBrand').innerHTML = `${logoBox(draft.logo, draft.short || draft.name, 'pv-logo')}<div class="min-w-0"><strong class="d-block text-truncate">${esc(draft.short || draft.name || 'Nombre corto')}</strong><span class="small text-muted">Administración</span></div>`;
      const niv = NIVELES.filter(([k]) => draft.niveles[k].on).map(([k, l]) => `${l}${draft.niveles[k].cod ? ' ' + esc(draft.niveles[k].cod) : ''}`).join(' · ');
      $('#pvDoc').innerHTML = `<div class="d-flex gap-3 align-items-center">${logoBox(draft.logo, draft.short || draft.name, 'pv-doc-logo')}<div class="min-w-0">
        <strong class="d-block">${esc(draft.name || 'Nombre oficial')}</strong>
        ${draft.motto ? `<em class="d-block small">${esc(draft.motto)}</em>` : ''}
        <span class="d-block small">RUC ${esc(draft.ruc || '—')} · ${esc(draft.ugel || 'UGEL')}</span>
        <span class="d-block small">${esc([draft.dir, draft.distrito].filter(Boolean).join(', ') || 'Dirección')}</span>
        ${niv ? `<span class="d-block small">Cód. modular: ${niv}</span>` : ''}</div></div>`;
      $('#saveState').innerHTML = dirty() ? '<span class="save-dot" aria-hidden="true"></span> Tienes cambios sin guardar' : 'Sin cambios';
      $('#saveBar').classList.toggle('is-dirty', dirty()); $('#cfgReset').disabled = !dirty();
    };
    const drawSedes = () => {
      $('#sedeBody').innerHTML = draft.sedes.map((s, i) => { const n = DB.people.filter(p => p.sede === (s.was || s.n)).length;   // si se renombró sin guardar, cuenta con el nombre anterior
        return `<tr><td class="td-main" data-label="Sede"><strong>${esc(s.n)}</strong></td><td data-label="Dirección">${esc(s.dir || '—')}</td><td data-label="Zona de asistencia"><span class="d-block">${hasPoly(s) ? `Contorno de ${s.poly.length} puntos` : s.lat && s.lng ? `Círculo · radio ${s.radio} m` : '<span class="text-muted">Sin ubicación</span>'}</span><span class="small text-muted">Wi-Fi: ${esc(s.wifi || '—')}</span></td><td class="num" data-label="Personal">${n}</td>
          <td class="text-end" data-label=""><div class="d-flex gap-1 justify-content-end"><button type="button" class="btn btn-ghost btn-sm" data-sede-edit="${i}" aria-label="Editar ${esc(s.n)}"><i class="bi bi-pencil" aria-hidden="true"></i></button>
          <button type="button" class="btn btn-ghost btn-sm text-danger-sys" data-sede-del="${i}" ${n ? `disabled title="Tiene ${n} personas asignadas"` : ''} aria-label="Eliminar ${esc(s.n)}${n ? ` (no disponible: tiene ${n} personas asignadas)` : ''}"><i class="bi bi-trash" aria-hidden="true"></i></button></div></td></tr>`; }).join('');
    };
    const sedeForm = i => { const s = i == null ? { n: '', dir: '' } : draft.sedes[i];
      openForm({ title: i == null ? 'Agregar sede' : `Editar · ${s.n}`, submit: i == null ? 'Agregar sede' : 'Guardar sede', auditNote: false, body: `
        ${field('sN', 'Nombre de la sede' + REQ, `<input id="sN" name="n" class="form-control" required maxlength="40" value="${esc(s.n)}" aria-describedby="sNErr">`, 'Ingresa un nombre que no se repita con otra sede.')}
        ${field('sD', 'Dirección', `<input id="sD" name="dir" class="form-control" maxlength="120" value="${esc(s.dir)}">`)}
        <fieldset class="mb-1"><legend class="form-label fw-semibold mb-1">Zona de asistencia inteligente</legend>
          <p class="small text-muted mb-2">Dónde se reconoce la llegada del docente: un círculo alrededor de la entrada o el contorno del colegio.</p>
          ${sedeZoneHTML(s)}
          <button type="button" class="btn btn-outline-secondary btn-sm mb-2" id="sHere"><i class="bi bi-crosshair" aria-hidden="true"></i> Usar mi ubicación actual</button>
          <p class="small mb-2" id="sHereMsg" role="status"></p>
          <div class="row g-2">
            <div class="col-6">${field('sLat', 'Latitud', `<input id="sLat" name="lat" class="form-control tnum" inputmode="decimal" data-pattern="^(-?\\d{1,2}(\\.\\d+)?)?$" value="${esc(s.lat || '')}" aria-describedby="sLatErr">`, 'Ejemplo: -12.0853')}</div>
            <div class="col-6">${field('sLng', 'Longitud', `<input id="sLng" name="lng" class="form-control tnum" inputmode="decimal" data-pattern="^(-?\\d{1,3}(\\.\\d+)?)?$" value="${esc(s.lng || '')}" aria-describedby="sLngErr">`, 'Ejemplo: -77.0364')}</div>
            <div class="col-6">${field('sRad', 'Radio (metros)', `<input id="sRad" name="radio" type="number" min="30" max="500" class="form-control tnum" value="${s.radio || 100}" aria-describedby="sRadHelp sRadErr">`, 'Entre 30 y 500 m.', 'Recomendado: 80–150 m.')}</div>
            <div class="col-6">${field('sWifi', 'Red Wi-Fi del colegio', `<input id="sWifi" name="wifi" class="form-control" maxlength="40" value="${esc(s.wifi || '')}" aria-describedby="sWifiHelp">`, '', 'Segunda señal para verificar.')}</div>
          </div></fieldset>
        ${i != null && DB.people.some(p => p.sede === (s.was || s.n)) ? '<p class="small text-muted mb-0"><i class="bi bi-info-circle" aria-hidden="true"></i> Si cambias el nombre, se actualizará en la ficha de todo el personal de esta sede al guardar la configuración.</p>' : ''}`,
        onSubmit(d) {
          const name = d.n.trim();
          const tipo = d.tipo === 'poligono' ? 'poligono' : 'circulo';
          const zona = { lat: d.lat.trim(), lng: d.lng.trim(), radio: +d.radio || s.radio || 100, wifi: d.wifi.trim(), tipo, poly: tipo === 'poligono' ? parsePoly(d.poly) : (s.poly || []) };
          if (i == null) draft.sedes.push({ n: name, dir: d.dir.trim(), ...zona }); else { draft.sedes[i] = { n: name, dir: d.dir.trim(), ...zona, was: s.was || (s.n !== name ? s.n : undefined) }; }
          drawSedes(); preview();
          toast('info', `«${name}» lista para guardar`, 'Falta guardar la configuración para que el cambio se aplique en todos los dispositivos.', { persistent: true, action: { label: 'Guardar ahora', run: () => $('#cfgForm')?.requestSubmit() } });
        } });
      // H5: el nombre no puede repetir el de otra sede; se marca en el campo antes de enviar
      const sN = $('#sN'), dup = () => draft.sedes.some((x, j) => j !== i && x.n.trim().toLowerCase() === sN.value.trim().toLowerCase());
      const chk = () => { sN.setCustomValidity(dup() ? 'repetida' : ''); $('#sNErr').textContent = dup() ? `Ya existe una sede llamada "${sN.value.trim()}".` : 'Ingresa un nombre que no se repita con otra sede.'; };
      sN.addEventListener('input', () => { chk(); validateField(sN); }); chk();
      $('#sHere').onclick = () => {
        const msg = $('#sHereMsg'), b = $('#sHere');
        if (!navigator.geolocation) { msg.textContent = 'Este navegador no da la ubicación.'; return; }
        b.disabled = true; msg.className = 'small mb-2 text-muted'; msg.textContent = 'Obteniendo tu ubicación… (párate en la puerta de la sede)';
        navigator.geolocation.getCurrentPosition(pos => {
          b.disabled = false; const { latitude, longitude, accuracy } = pos.coords;
          $('#sLat').value = latitude.toFixed(6); $('#sLng').value = longitude.toFixed(6); validateField($('#sLat')); validateField($('#sLng')); $('#sLat').dispatchEvent(new Event('input'));
          const bad = accuracy > 60;
          msg.className = 'small mb-2 ' + (bad ? 'text-warning-sys' : 'text-success-sys');
          msg.textContent = `${bad ? '▲' : '✓'} Ubicación tomada con precisión de ±${accTxt(Math.round(accuracy))}.${bad ? ' Es poco precisa: hazlo desde un celular con GPS en la puerta de la sede.' : ''}`;
        }, err => { b.disabled = false; msg.className = 'small mb-2 text-danger-sys'; msg.textContent = err.code === 1 ? 'No diste permiso de ubicación. Actívalo en el candado de la barra de direcciones.' : 'No se pudo obtener la ubicación. Inténtalo de nuevo.'; },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
      };
      bindSedeMap(s); };
    const setLogoErr = msg => { const el = $('#cLogo'); el.classList.toggle('is-invalid', !!msg); el.setAttribute('aria-invalid', String(!!msg)); $('#cLogoErr').textContent = msg || ''; };
    const takeFile = file => {
      if (!file) return;
      if (!LOGO_TYPES.includes(file.type)) { setLogoErr(`"${file.name}" no es una imagen válida. Usa PNG, JPG, SVG o WEBP.`); return; }
      if (file.size > LOGO_MAX) { setLogoErr(`El archivo pesa ${(file.size / 1048576).toFixed(1)} MB. El máximo es 1 MB.`); return; }
      setLogoErr('');
      const r = new FileReader(); r.onload = () => { draft.logo = r.result; preview(); }; r.readAsDataURL(file);
    };
    $('#cLogo').onchange = e => takeFile(e.target.files[0]);
    const drop = $('#logoDrop');
    drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('is-over'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('is-over'));
    drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('is-over'); takeFile(e.dataTransfer.files[0]); });
    $('#cLogoDel').onclick = () => { draft.logo = ''; $('#cLogo').value = ''; setLogoErr(''); preview(); $('#cLogo').focus(); };
    form.addEventListener('input', e => { read(); preview(); if (e.target.classList.contains('is-invalid')) validateField(e.target); if (e.target.id === 'cFin' || e.target.id === 'cIni') $('#cFin').classList.toggle('is-invalid', !!(draft.anio.ini && draft.anio.fin && draft.anio.fin <= draft.anio.ini)); });
    form.addEventListener('change', e => {
      const k = e.target.dataset.nivel;
      if (k) { const cm = $('#cm-' + k); cm.disabled = !e.target.checked; cm.required = e.target.checked; if (!e.target.checked) { cm.classList.remove('is-invalid'); } else cm.focus();
        $('#cNivelesErr').classList.toggle('d-block', !NIVELES.some(([n]) => $('#nv-' + n).checked)); }
      read(); preview();
    });
    form.addEventListener('click', e => {
      const ed = e.target.closest('[data-sede-edit]'); if (ed) sedeForm(+ed.dataset.sedeEdit);
      const del = e.target.closest('[data-sede-del]');
      if (del && !del.disabled) { const s = draft.sedes[+del.dataset.sedeDel];
        confirmAction({ title: 'Eliminar sede', msg: `Se eliminará "${s.n}" de la lista de sedes al guardar la configuración. No tiene personal asignado.`, ok: 'Eliminar sede', audit: false,
          onOk() { draft.sedes.splice(+del.dataset.sedeDel, 1); drawSedes(); preview(); } }); }
    });
    $('#sedeAdd').onclick = () => sedeForm(null);
    $$('[data-cfg-jump]').forEach(a => a.onclick = e => { e.preventDefault(); const t = $('#' + a.dataset.cfgJump); t.scrollIntoView({ behavior: 'smooth', block: 'start' }); t.querySelector('h2').setAttribute('tabindex', '-1'); t.querySelector('h2').focus({ preventScroll: true }); });
    $('#cfgReset').onclick = () => route();
    form.onsubmit = e => {
      e.preventDefault(); read();
      const bad = validateForm(form);
      const tol = $('#cTol'); if (+tol.value < 0 || +tol.value > 30) { tol.classList.add('is-invalid'); bad.push(tol); }
      if (draft.anio.ini && draft.anio.fin && draft.anio.fin <= draft.anio.ini) { $('#cFin').classList.add('is-invalid'); bad.push($('#cFin')); }
      const noLevel = !NIVELES.some(([k]) => draft.niveles[k].on); $('#cNivelesErr').classList.toggle('d-block', noLevel); if (noLevel) bad.push($('#nv-inicial'));
      if (bad.length) {
        $('#saveState').innerHTML = `<span class="text-danger-sys fw-semibold">✕ Revisa ${bad.length} ${bad.length === 1 ? 'campo' : 'campos'} marcado${bad.length === 1 ? '' : 's'}</span>`;
        bad[0].scrollIntoView({ block: 'center' }); bad[0].focus({ preventScroll: true }); return;
      }
      // Cambios de nombre de sede → actualizar al personal
      draft.sedes.forEach(s => { if (s.was) { DB.people.forEach(p => { if (p.sede === s.was) p.sede = s.n; }); delete s.was; } });
      const changed = Object.keys(draft).filter(k => JSON.stringify(draft[k]) !== JSON.stringify(JSON.parse(saved)[k]));
      S.school = clone(draft); saved = JSON.stringify(draft);
      cloud.pushSchool();
      try { store.set('school', S.school); } catch { toast('warning', 'Logo no guardado en este equipo', 'La imagen es demasiado grande para el almacenamiento del navegador; se usará hasta cerrar la página.'); }
      applySchool();
      if ($('#cUse').checked) setLook('theme', 'institucional', true); else if (S.look.theme === 'institucional') setLook('theme', 'bosque', true);
      renderAppearanceMenu();
      const LBL = { name: 'nombre', short: 'nombre corto', motto: 'lema', color: 'color', logo: 'logo', ruc: 'RUC', razon: 'razón social', gestion: 'gestión', ugel: 'UGEL', dir: 'dirección', distrito: 'distrito', provincia: 'provincia', region: 'región', tel: 'teléfono', email: 'correo', web: 'web', director: 'director(a)', rrhh: 'responsable RR. HH.', niveles: 'niveles', sedes: 'sedes', anio: 'año escolar', tol: 'tolerancia' };
      audit('Modificó configuración', changed.length ? 'Cambió: ' + changed.map(k => LBL[k] || k).join(', ') : 'Sin cambios en los datos', true);
      toast('success', 'Configuración guardada', changed.length ? `Se actualizó: ${changed.map(k => LBL[k] || k).join(', ')}.` : 'No había cambios en los datos.');
      drawSedes(); preview();
    };
    drawSedes(); preview();
  }
  };
};

/* ---------- Apariencia (§39–§41) ---------- */
const MODES = [
  { k: 'light', label: 'Claro', ico: 'sun', desc: 'Máxima legibilidad de día', bg: '#F6F7F8', sb: '#FFFFFF', line: '#DCE0E5' },
  { k: 'dark', label: 'Oscuro', ico: 'moon-stars', desc: 'Menos brillo, ideal de noche', bg: '#0F1318', sb: '#161B22', line: '#2A333E' },
  { k: 'system', label: 'Sistema', ico: 'circle-half', desc: 'Sigue la configuración del equipo' }
];
V['#/apariencia'] = () => ({
  html: pageHeader({ crumbs: S.user?.role === 'admin' ? [['Inicio', '#/inicio'], ['Configuración', '#/configuracion'], ['Apariencia y accesibilidad']] : [['Inicio', '#/inicio'], ['Configuración'], ['Apariencia y accesibilidad']], title: 'Apariencia y accesibilidad', desc: 'Adapta School HR a tu forma de ver, leer y usar el sistema: modo oscuro, tamaño del texto, daltonismo, lectura fácil, controles grandes y asistente de voz. Se guarda en este dispositivo.', actions: `<button class="btn btn-outline-secondary" data-read-page><i class="bi bi-volume-up" aria-hidden="true"></i> Leer esta página</button><button class="btn btn-primary" data-voice-open><i class="bi bi-mic" aria-hidden="true"></i> Asistente de voz</button>` }) + cfgTabs('pers') + `
    <nav class="cfg-nav mb-4" aria-label="Secciones">${[['a11y-modo', 'Modo claro u oscuro'], ['a11y', 'Perfiles'], ['a11y-texto', 'Tamaño del texto'], ['a11y-color', 'Daltonismo'], ['a11y-ajustes', 'Más ajustes'], ['a11y-tema', 'Tema y sidebar']].map(n => `<a href="#${n[0]}" data-cfg-jump="${n[0]}">${n[1]}</a>`).join('')}</nav>
    <section class="mb-5" id="a11y-modo">
      <div class="section-title"><h2>Modo claro u oscuro</h2></div>
      <div class="theme-grid" role="group" aria-label="Modo de color">
        ${MODES.map(m => `
          <button class="theme-card" data-mode="${m.k}">
            ${m.bg ? `<div class="mode-preview" style="background:${m.bg}"><div class="mp-sb" style="background:${m.sb}"></div><div class="mp-main"><i style="width:60%;background:${m.line}"></i><i style="width:85%;background:${m.line}"></i><i style="width:40%;background:var(--primary)"></i></div></div>`
              : `<div class="mode-preview" style="background:linear-gradient(135deg,#F6F7F8 50%,#0F1318 50%)"></div>`}
            <strong><i class="bi bi-${m.ico} me-1" aria-hidden="true"></i>${m.label}</strong><span class="desc">${m.desc}</span>
          </button>`).join('')}
      </div>
    </section>
    ${a11ySections()}
    <section class="mb-5" id="a11y-tema">
      <div class="section-title"><h2>Tema de color</h2><span class="small text-muted">Contraste del botón primario</span></div>
      <div class="theme-grid" role="group" aria-label="Tema de color">
        ${themeKeys().map(k => { const s = scaleOf(k); return `
          <button class="theme-card" data-theme="${k}">
            <div class="swatches" aria-hidden="true">${[100, 300, 500, 700, 900].map(n => `<i style="background:${s[n]}"></i>`).join('')}</div>
            <strong>${themeLabel(k)}</strong>
            <span class="desc">${k === 'institucional' ? 'Desde el color del colegio' : THEMES[k].desc} · ${contrast(s[700]).toFixed(1)}:1</span>
          </button>`; }).join('')}
      </div>
    </section>
    <section class="mb-5">
      <div class="section-title"><h2>Estilo del sidebar</h2></div>
      <div class="theme-grid" role="group" aria-label="Estilo del sidebar" style="max-width:420px">
        <button class="theme-card" data-sb-style="claro"><div class="mode-preview" style="background:var(--color-bg)"><div class="mp-sb" style="background:var(--color-surface)"></div><div class="mp-main"><i style="width:70%;background:var(--color-border)"></i><i style="width:50%;background:var(--color-border)"></i></div></div><strong>Claro</strong><span class="desc">Superficie neutra; el tema va en acentos</span></button>
        <button class="theme-card" data-sb-style="color"><div class="mode-preview" style="background:var(--color-bg)"><div class="mp-sb" style="background:var(--p-900)"></div><div class="mp-main"><i style="width:70%;background:var(--color-border)"></i><i style="width:50%;background:var(--color-border)"></i></div></div><strong>De color</strong><span class="desc">Fondo del tono 900 del tema</span></button>
      </div>
    </section>
    <div class="row g-4">
      <div class="col-xl-6"><div class="card h-100"><div class="card-header"><h2>Vista previa de componentes</h2></div><div class="card-body">
        <div class="d-flex flex-wrap gap-2 mb-3"><button class="btn btn-primary">Primario</button><button class="btn btn-outline-secondary">Secundario</button><button class="btn btn-ghost">Terciario</button><button class="btn btn-danger">Destructivo</button></div>
        <div class="d-flex flex-wrap gap-2 mb-3">${Object.keys(ST).map(k => badge(k)).join('')}</div>
        <div class="d-flex flex-wrap gap-2 mb-3">${['puntual', 'tardanza', 'inasistencia', 'justificada'].map(k => badge(k, '', true)).join('')}</div>
        ${field('pvIn', 'Campo de ejemplo', '<input id="pvIn" class="form-control" placeholder="Escribe algo…">')}
        <div class="d-flex flex-wrap gap-2 align-items-center mb-3"><span class="chip">Área: Matemática<button type="button" aria-label="Quitar filtro"><i class="bi bi-x"></i></button></span><span class="tag">Etiqueta</span><a href="#/apariencia">Enlace de texto</a></div>
        <div class="alert alert-sys-info small mb-0"><span class="a-ico" aria-hidden="true">i</span><span>Alerta informativa en línea: icono + texto + color.</span></div>
      </div></div></div>
      <div class="col-xl-6"><div class="card h-100"><div class="card-header"><h2>Toasts</h2><span class="small text-muted">Pasa el cursor para pausar</span></div><div class="card-body">
        <div class="d-grid gap-2" style="grid-template-columns:repeat(auto-fill,minmax(180px,1fr))">
          <button class="btn btn-outline-secondary justify-content-start" data-demo-toast="success"><span class="text-success-sys fw-bold" aria-hidden="true">✓</span> Éxito</button>
          <button class="btn btn-outline-secondary justify-content-start" data-demo-toast="error"><span class="text-danger-sys fw-bold" aria-hidden="true">✕</span> Error</button>
          <button class="btn btn-outline-secondary justify-content-start" data-demo-toast="warning"><span class="text-warning-sys fw-bold" aria-hidden="true">▲</span> Advertencia</button>
          <button class="btn btn-outline-secondary justify-content-start" data-demo-toast="info"><span class="text-info-sys fw-bold" aria-hidden="true">i</span> Información</button>
          <button class="btn btn-outline-secondary justify-content-start" data-demo-toast="undo"><i class="bi bi-arrow-counterclockwise"></i> Con “Deshacer”</button>
          <button class="btn btn-outline-secondary justify-content-start" data-demo-toast="loading"><i class="bi bi-hourglass-split"></i> Carga → resultado</button>
          <button class="btn btn-outline-secondary justify-content-start" data-demo-toast="action"><i class="bi bi-arrow-repeat"></i> Error con acción</button>
          <button class="btn btn-outline-secondary justify-content-start" data-demo-toast="persistent"><i class="bi bi-pin-angle"></i> Persistente</button>
        </div>
        <p class="small text-muted mt-3 mb-0">Máximo 3 visibles. Éxito e info 4,5 s · advertencia 6,5 s · error 8 s · carga y persistente sin autocierre.</p>
      </div></div></div>
    </div>`,
  bind() {
    applyAppearance(false); applyA11y();
    $('#main').addEventListener('click', e => {
      const j = e.target.closest('[data-cfg-jump]');
      if (j) { e.preventDefault(); const t = $('#' + j.dataset.cfgJump); t.setAttribute('tabindex', '-1'); t.scrollIntoView({ behavior: S.a11y.motion ? 'auto' : 'smooth', block: 'start' }); t.focus({ preventScroll: true }); return; }
      const b = e.target.closest('[data-demo-toast]'); if (!b) return;
      const k = b.dataset.demoToast;
      if (k === 'success') toast('success', 'Docente registrado', 'Elena Paredes Ruiz (D-013) ya aparece en la lista.');
      if (k === 'error') toast('error', 'No se pudo exportar el reporte', 'El servidor tardó demasiado. Inténtalo de nuevo en unos minutos.');
      if (k === 'warning') toast('warning', 'Marcación pendiente de sincronizar', 'Se enviará automáticamente al recuperar la conexión.');
      if (k === 'info') toast('info', 'Planilla abierta', 'El cierre de este periodo es el día 30.');
      if (k === 'undo') toast('success', 'Contrato renovado', 'C-0205 vigente hasta 31/12/2026.', { undo: () => toast('info', 'Cambio revertido') });
      if (k === 'action') toast('error', 'Falló la sincronización', 'Tu marcación de las 07:52 no se envió.', { action: { label: 'Reintentar', run: () => toast('success', 'Marcación sincronizada') } });
      if (k === 'persistent') toast('warning', 'Cierre de planilla mañana', 'Hay justificaciones pendientes que afectan descuentos.', { persistent: true, action: { label: 'Revisar', run: () => { location.hash = '#/asistencia/justificaciones'; } } });
      if (k === 'loading') { const t = toast('loading', 'Generando reporte…', 'Asistencia mensual · PDF'); setTimeout(() => t.update('success', 'Reporte listo', 'asistencia_mensual.pdf se descargó.'), 1800); }
    });
  }
});

/* ==========================================================================
   VISTAS — DOCENTE
   ========================================================================== */
const ME = () => DB.people.find(p => p.dni === (S.user?.role === 'docente' ? S.user.dni : (store.get('lastDocente', DEFAULT_DOCENTE))));
/* Primera clase del día según el área del docente (alerta temprana) */
const firstClass = (p = ME()) => `${coursesOf(p)[0]} · 3.° A`;
const alertReplId = dni => 'R-A' + dni.slice(-4);
function simNow() {
  if (S.simTime === 'now') return new Date();
  const [h, m] = S.simTime.split(':').map(Number); const d = new Date(); d.setHours(h, m, 0, 0); return d;
}
/* v3 · Banner de asistencia inteligente en Mi panel */
function smartBanner(state) {
  const sede = mySede(), P = S.punch;
  // Alerta temprana: no ha marcado y su primera clase (08:00) empieza en ≤ 15 min
  const now = toMin(hhmm(simNow())), clase = toMin('08:00');
  if (state === 'none' && now >= clase - 15 && now < clase) {
    const left = clase - now;
    if (!S.early.resp) return `<div class="smart-banner smart-warn mb-4" role="status">
      <span class="sm-ico" aria-hidden="true"><i class="bi bi-alarm"></i></span>
      <div class="flex-grow-1"><p class="fw-semibold mb-1">Tu clase de ${esc(firstClass())} empieza a las 08:00 (en ${left} min). ¿Llegarás?</p>
        <p class="small mb-2">Aún no registras tu entrada en ${esc(sede.n)}. Tu respuesta ayuda a RR. HH. a cubrir la clase a tiempo.</p>
        <div class="d-flex flex-wrap gap-2"><button class="btn btn-sm btn-primary" data-smart="10">Llego en 10 min</button><button class="btn btn-sm btn-outline-secondary" data-smart="20">Llego en 20 min</button><button class="btn btn-sm btn-outline-danger" data-smart="no">No podré asistir</button></div></div></div>`;
    return S.early.resp === 'no'
      ? `<div class="smart-banner smart-info mb-4" role="status"><span class="sm-ico" aria-hidden="true"><i class="bi bi-check2-circle"></i></span><div class="flex-grow-1"><p class="fw-semibold mb-1">Avisamos a RR. HH. para cubrir tu clase de las 08:00.</p><p class="small mb-2">Si tu ausencia tiene un motivo, puedes solicitar la justificación desde Mi asistencia.</p><a class="btn btn-sm btn-outline-secondary" href="#/mi-asistencia">Solicitar justificación</a></div></div>`
      : `<div class="smart-banner smart-info mb-4" role="status"><span class="sm-ico" aria-hidden="true"><i class="bi bi-check2-circle"></i></span><div><p class="fw-semibold mb-1">Gracias. Avisamos a RR. HH. que llegarás en ${S.early.resp} min.</p><p class="small mb-0">Cuando llegues a ${esc(sede.n)} te pediremos registrar tu entrada.</p></div></div>`;
  }
  if (state !== 'none') return '';
  if (S.loc.consent === null) return `<div class="smart-banner smart-intro mb-4">
      <span class="sm-ico" aria-hidden="true"><i class="bi bi-geo-alt"></i></span>
      <div class="flex-grow-1"><p class="fw-semibold mb-1">Nuevo: asistencia inteligente</p>
        <p class="small mb-2">Activa tu ubicación y reconoceremos tu llegada a ${esc(sede.n)} para que marques con un toque. Solo se consulta al marcar; RR. HH. no ve dónde estás.</p>
        <div class="d-flex flex-wrap gap-2 align-items-center"><button class="btn btn-sm btn-primary" data-smart="activar">Activar ubicación</button><button class="btn btn-sm btn-outline-secondary" data-smart="qr-only">Prefiero usar el QR</button><button class="btn btn-link btn-sm" data-smart="info">Cómo usamos tu ubicación</button></div></div></div>`;
  if (S.loc.consent === false) return `<div class="smart-banner smart-neutral mb-4"><span class="sm-ico" aria-hidden="true"><i class="bi bi-qr-code"></i></span><div class="flex-grow-1"><p class="fw-semibold mb-1">Marcas con el código QR de la entrada</p><p class="small mb-0">No usamos tu ubicación. Puedes cambiarlo en <a href="#/perfil">Mi perfil</a>.</p></div></div>`;
  if (S.geo.zona === 'buscando') return `<div class="smart-banner smart-neutral mb-4" role="status"><span class="sm-ico" aria-hidden="true"><span class="spinner-border spinner-border-sm"></span></span><div class="flex-grow-1"><p class="fw-semibold mb-1">Buscando tu ubicación…</p><p class="small mb-0">Si el navegador te pregunta, toca <b>Permitir</b>. Solo la usamos para reconocer tu llegada a ${esc(sede.n)}.</p></div></div>`;
  const v = verifyNow('aviso');
  if (S.geo.zona === 'dentro') return `<div class="smart-banner smart-ok mb-4" role="status">
      <span class="sm-ico" aria-hidden="true"><i class="bi bi-geo-alt-fill"></i></span>
      <div class="flex-grow-1"><p class="fw-semibold mb-1">Llegaste a ${esc(sede.n)} · ${S.geo.poly ? 'dentro del contorno del colegio' : `a ${fmtDist(S.geo.dist)} de la entrada`}</p>
        <p class="small mb-0">Tu entrada se verificará con: <span class="vs-list">${verifSignals(v)}</span></p>${geoSourceLine()}</div>
      <button class="btn btn-primary btn-sm align-self-center" data-smart="mark">Registrar entrada</button></div>`;
  if (S.geo.zona === 'fuera') return `<div class="smart-banner smart-warn mb-4" role="status"><span class="sm-ico" aria-hidden="true"><i class="bi bi-geo"></i></span><div class="flex-grow-1"><p class="fw-semibold mb-1">Estás a ${fmtDist(S.geo.dist)} de ${esc(sede.n)}</p><p class="small mb-0">Te avisaremos cuando llegues. ¿Ya estás en la entrada y no te reconoce? Usa el código QR.</p>${geoSourceLine()}</div>${S.geoMode === 'real' ? '<button class="btn btn-ghost btn-sm align-self-center" data-smart="relocate"><i class="bi bi-arrow-clockwise" aria-hidden="true"></i> Actualizar</button>' : ''}<button class="btn btn-outline-secondary btn-sm align-self-center" data-smart="qr"><i class="bi bi-qr-code-scan" aria-hidden="true"></i> Escanear QR</button></div>`;
  const ge = S.geoMode === 'real' && GEO_ERR[S.geo.err];
  if (ge && S.geo.err !== 'nodisponible') return `<div class="smart-banner smart-neutral mb-4" role="status"><span class="sm-ico" aria-hidden="true"><i class="bi bi-geo-alt"></i></span><div class="flex-grow-1"><p class="fw-semibold mb-1">${ge[0]}${S.geo.err === 'impreciso' ? ` (±${accTxt(S.geo.acc)})` : ''}</p><p class="small mb-0">${ge[1].replace('{acc}', accTxt(S.geo.acc || 0))}${S.geo.wifi && S.geo.err !== 'denegado' ? ' Detectamos la red del colegio: si marcas, quedará pendiente de verificación.' : ''}</p></div><button class="btn btn-ghost btn-sm align-self-center" data-smart="relocate"><i class="bi bi-arrow-clockwise" aria-hidden="true"></i> Reintentar</button><button class="btn btn-outline-secondary btn-sm align-self-center" data-smart="qr"><i class="bi bi-qr-code-scan" aria-hidden="true"></i> Escanear QR</button></div>`;
  return `<div class="smart-banner smart-neutral mb-4" role="status"><span class="sm-ico" aria-hidden="true"><i class="bi bi-geo-alt"></i></span><div class="flex-grow-1"><p class="fw-semibold mb-1">No pudimos obtener tu ubicación</p><p class="small mb-0">Dentro del edificio el GPS a veces falla. ${S.geo.wifi ? 'Detectamos la red del colegio: tu marcación quedará pendiente de verificación.' : 'Marca escaneando el código QR de la entrada.'}</p></div><button class="btn btn-outline-secondary btn-sm align-self-center" data-smart="qr"><i class="bi bi-qr-code-scan" aria-hidden="true"></i> Escanear QR</button></div>`;
}
function docenteHome() {
  const me = ME();
  const hist = historyFor(me, 20); const c = counts(hist);
  const pay = payroll(me);
  const P = S.punch;
  const state = P.out ? 'done' : P.in ? 'in' : 'none';
  const todayBadge = P.st ? badge(P.st, P.st === 'tardanza' ? `${P.late} min` : '', true) : badge('pendiente', 'sin marcar', true);
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  const cs = coursesOf(me).filter(c => c !== 'Tutoría');
  const sched = [['07:45', 'Ingreso', `${me.sede} · Puerta principal`], ['08:00', firstClass(me), 'Aula 204'], ['09:30', `${cs[1] || cs[0]} · 4.° B`, 'Aula 207'], ['11:00', 'Recreo', ''], ['11:30', `${cs[2] || cs[0]} · 2.° C`, 'Aula 110'], ['13:00', 'Tutoría · 3.° A', 'Aula 204'], ['14:30', 'Salida', '']];
  const nowIdx = sched.reduce((a, s, i) => toMin(s[0]) <= nowMin ? i : a, -1);

  return {
    html: `
    <nav aria-label="Ruta"><ol class="breadcrumb"><li class="breadcrumb-item active" aria-current="page">Mi panel</li></ol></nav>
    <div class="page-header"><div><h1 tabindex="-1">Hola, ${esc(me.n.split(' ')[0])}</h1><p>${fmtDateLong(TODAY)} · ${esc(me.sede)}</p></div></div>

    ${smartBanner(state)}
    <div class="card mb-4">
      <div class="punch-card">
        <div>
          <span class="overline">Estado de hoy</span>
          <div class="mt-2 mb-3" id="todayBadge">${todayBadge}</div>
          <div class="punch-clock" id="clock" aria-hidden="true">${hhmm(simNow())}</div>
          <div class="punch-meta">
            <span>Ingreso programado <strong class="tnum">${SCHEDULE_START}</strong></span>
            <span>Tolerancia <strong class="tnum">${S.school.tol} min</strong> ${helpTip('tol', '¿qué es la tolerancia?')}</span>
            <span>Salida <strong class="tnum">${SCHEDULE_END}</strong></span>
          </div>
        </div>
        <div class="text-lg-end">
          ${state === 'done'
            ? (P.st === 'salida'
              ? `<div class="status-badge status-badge--salida solid"><span class="sb-ico" aria-hidden="true">◀</span>Jornada cerrada · salida anticipada</div>`
              : `<div class="status-badge status-badge--puntual solid"><span class="sb-ico" aria-hidden="true">✓</span>Jornada completa</div>`)
            : (state === 'none' && S.loc.consent === false
              ? `<button class="btn btn-primary punch-btn" id="qrBtn"><i class="bi bi-qr-code-scan"></i> Escanear QR de la entrada</button>`
              : `<button class="btn btn-primary punch-btn" id="punchBtn"><i class="bi bi-${state === 'none' ? 'box-arrow-in-right' : 'box-arrow-right'}"></i> ${state === 'none' ? 'Registrar entrada' : 'Registrar salida'}</button>`)}
          <p class="small text-muted mt-2 mb-0">${state === 'none' ? (S.loc.consent && S.geo.zona === 'dentro' ? `Llegaste a ${esc(mySede().n)}. Un toque y queda registrada.` : 'Un toque. Te confirmaremos la hora y el estado.') : state === 'in' ? `Entrada registrada a las <b class="tnum">${P.in}</b>` : `Entrada ${P.in} · Salida ${P.out}`}</p>
        </div>
      </div>
      <div class="px-4 pb-4" id="punchResult" aria-live="assertive">${P.msg ? punchMsg(P) : ''}</div>
      <details class="border-top px-4 py-3 small">
        <summary class="text-muted">Herramientas de demostración</summary>
        <div class="d-flex flex-wrap gap-3 align-items-end mt-3">
          <div><label class="form-label" for="simT">Simular hora</label>
            <select id="simT" class="form-select form-select-sm" style="min-height:32px">
              <option value="now" ${S.simTime === 'now' ? 'selected' : ''}>Hora actual</option>
              <option value="07:38" ${S.simTime === '07:38' ? 'selected' : ''}>07:38 (a tiempo)</option>
              <option value="07:50" ${S.simTime === '07:50' ? 'selected' : ''}>07:50 (aún no llegas · clase 08:00)</option>
              <option value="08:03" ${S.simTime === '08:03' ? 'selected' : ''}>08:03 (tarde)</option>
              <option value="12:20" ${S.simTime === '12:20' ? 'selected' : ''}>12:20 (salida anticipada)</option>
              <option value="14:34" ${S.simTime === '14:34' ? 'selected' : ''}>14:34 (salida normal)</option>
            </select></div>
          <div class="form-check form-switch mb-1"><input class="form-check-input" type="checkbox" role="switch" id="simOff" ${S.forceOffline ? 'checked' : ''}><label class="form-check-label" for="simOff">Simular sin conexión</label></div>
          <div class="form-check form-switch mb-1"><input class="form-check-input" type="checkbox" role="switch" id="simSkew" ${S.simSkew ? 'checked' : ''} aria-describedby="simSkewHelp"><label class="form-check-label" for="simSkew">Simular hora del celular atrasada 25 min</label><span class="visually-hidden" id="simSkewHelp">Solo afecta a las marcaciones sin conexión: al reconectar se detecta.</span></div>
          <div><label class="form-label" for="simGeo">Simular ubicación</label>
            <select id="simGeo" class="form-select form-select-sm" style="min-height:32px">
              <option value="real" ${S.geoMode === 'real' ? 'selected' : ''}>GPS real del dispositivo</option>
              <option value="dentro" ${S.geoMode !== 'real' && S.geo.zona === 'dentro' ? 'selected' : ''}>Simular: dentro de la sede (35 m)</option>
              <option value="fuera" ${S.geoMode !== 'real' && S.geo.zona === 'fuera' ? 'selected' : ''}>Simular: fuera de la sede (1,2 km)</option>
              <option value="sin_senal" ${S.geoMode !== 'real' && S.geo.zona === 'sin_senal' ? 'selected' : ''}>Simular: GPS sin señal</option>
            </select></div>
          <div class="form-check form-switch mb-1"><input class="form-check-input" type="checkbox" role="switch" id="simWifi" ${S.geo.wifi ? 'checked' : ''}><label class="form-check-label" for="simWifi">Red del colegio detectada <span class="text-muted">(simulada: el navegador no puede leer el Wi-Fi)</span></label></div>
          ${S.geoMode === 'real' ? `<button class="btn btn-outline-secondary btn-sm" data-smart="pinsede" title="Para el demo en clase"><i class="bi bi-pin-map" aria-hidden="true"></i> Fijar la entrada de ${esc(mySede().n)} aquí</button>` : ''}
          <button class="btn btn-ghost btn-sm" id="resetPunch">Reiniciar marcación</button>
          <button class="btn btn-ghost btn-sm" id="resetLoc">Reiniciar asistencia inteligente</button>
        </div>
      </details>
    </div>

    <div class="row g-4">
      <div class="col-lg-5"><div class="card h-100"><div class="card-header"><h2>Horario de hoy</h2><a class="small" href="#/mi-horario">Semana →</a></div><div class="card-body">
        <ol class="timeline">${sched.map((s, i) => `<li class="${i < nowIdx ? 'done' : i === nowIdx ? 'now' : ''}"><span class="tl-time">${s[0]}</span><span class="tl-dot" aria-hidden="true"></span><div class="tl-body"><strong>${coursesOf(me).includes(s[1].split(' · ')[0]) ? `<span class="legend-swatch ${courseClass(me, s[1].split(' · ')[0])}" aria-hidden="true"></span>` : ''}${s[1]}${i === nowIdx ? ' <span class="tag ms-1">Ahora</span>' : ''}</strong>${s[2] ? `<span>${s[2]}</span>` : ''}</div></li>`).join('')}</ol>
      </div></div></div>
      <div class="col-lg-7 d-flex flex-column gap-4">
        <div class="card"><div class="card-header"><h2>Mi mes</h2><a class="small" href="#/mi-asistencia">Ver detalle →</a></div><div class="card-body">
          <div class="row g-3 text-center">${['puntual', 'tardanza', 'inasistencia', 'justificada'].map(k => `<div class="col-6 col-sm-3"><div class="kpi-value" style="font-size:2rem">${c[k] || 0}</div><div class="mt-2">${badge(k)}</div></div>`).join('')}</div>
        </div></div>
        <div class="card"><div class="card-header"><h2>Descuentos estimados ${helpTip('desc', '¿cómo se calculan los descuentos?')}</h2><span class="tag">Antes del cierre</span></div><div class="card-body">
          <div class="d-flex align-items-baseline gap-2 mb-3"><span class="kpi-value" style="font-size:2rem">${money(pay.tard + pay.falt)}</span><span class="text-muted small">este mes</span></div>
          <ul class="list-plain small">
            <li class="row-line"><span>▲ ${c.tardanza || 0} tardanza(s) × ${money(DESC_TARD)}</span><b class="tnum">${money(pay.tard)}</b></li>
            <li class="row-line"><span>✕ ${c.inasistencia || 0} inasistencia(s) × 1/30 de ${money(me.basico)}</span><b class="tnum">${money(pay.falt)}</b></li>
            <li class="row-line"><span>◆ ${c.justificada || 0} justificada(s)</span><b class="tnum">${money(0)}</b></li>
          </ul>
          <p class="small text-muted mb-0 mt-2"><i class="bi bi-info-circle"></i> ¿Algo no cuadra? Puedes solicitar una justificación desde <a href="#/mi-asistencia">Mi asistencia</a>.</p>
        </div></div>
      </div>
    </div>`,
    bind() {
      clearInterval(S.clockTimer);
      S.clockTimer = setInterval(() => { const c = $('#clock'); if (c) c.textContent = hhmm(simNow()); else clearInterval(S.clockTimer); }, 5000);
      $('#punchBtn')?.addEventListener('click', doPunch);
      bindUndoPunch();
      $('#simT').onchange = e => { S.simTime = e.target.value; $('#clock').textContent = hhmm(simNow()); };
      $('#simOff').onchange = async e => { S.forceOffline = e.target.checked; if (S.forceOffline) await cloud.setNetwork(false); else if (!S.punch.queued) await cloud.setNetwork(true); updateNet(); };   // con cola, syncOffline reconecta tras validar
      $('#simSkew').onchange = e => { S.simSkew = e.target.checked; };
      $('#resetPunch').onclick = () => { S.punch = { in: null, out: null, st: null }; ME().in = ''; ME().out = ''; ME().st = 'pendiente'; ME().verif = null; route(); cloud.pushPunch(); };
      // v3 · asistencia inteligente
      $('#simT').addEventListener('change', e => { if (e.target.value === '07:50') { S.geo.zona = 'fuera'; S.geo.dist = 1200; S.geo.wifi = false; } route(); });
      $('#simGeo').onchange = e => {
        const v = e.target.value; S.geoMode = v === 'real' ? 'real' : 'sim'; store.set('geoMode', S.geoMode);
        if (v === 'real') { S.geo = { zona: 'buscando', dist: 0, wifi: true, src: 'real' }; if (S.loc.consent) locateReal(() => location.hash === '#/inicio' && route(), true); route(); return; }
        S.geo = { zona: v, dist: v === 'fuera' ? 1200 : 35, wifi: v !== 'fuera', src: 'sim' }; route(); };   // a 1,2 km no se ve la red del colegio   // a 1,2 km no se ve la red del colegio
      $('#simWifi').onchange = e => { S.geo.wifi = S.wifiSim = e.target.checked; route(); };
      $('#resetLoc').onclick = () => { S.loc = { consent: null, auto: false }; store.set('loc', S.loc); S.early = { resp: null }; delete S.alerts[ME().dni]; cloud.pushAlert(null); DB.replacements = DB.replacements.filter(r => r.id !== alertReplId(ME().dni)); route(); };
      $('#qrBtn')?.addEventListener('click', openQR);
      $('#main').addEventListener('click', e => {
        const a = e.target.closest('[data-smart]'); if (!a) return;
        const k = a.dataset.smart;
        if (k === 'activar') { S.loc.consent = true; store.set('loc', S.loc); toast('success', 'Ubicación activada', 'Te avisaremos cuando llegues a la sede.'); if (S.geoMode === 'real') locateReal(() => location.hash === '#/inicio' && route()); route(); }
        if (k === 'relocate') { S.geo.at = 0; locateReal(() => location.hash === '#/inicio' && route(), true); route(); }
        if (k === 'pinsede') {
          const fix = () => { const h = S.geo.here; if (!h) { toast('error', 'No pudimos obtener tu ubicación', 'Da permiso de ubicación y vuelve a intentarlo.'); return; }
            const sd = mySede(), prev = { lat: sd.lat, lng: sd.lng }; sd.lat = h.lat.toFixed(6); sd.lng = h.lng.toFixed(6); prev.tipo = sd.tipo; sd.tipo = 'circulo'; store.set('school', S.school); cloud.pushSchool();
            S.geo.at = 0; locateReal(() => location.hash === '#/inicio' && route()); route();
            toast('success', `Entrada de ${sd.n} fijada aquí`, `Precisión ±${accTxt(S.geo.acc || 0)}. Solo para la demostración: en el sistema real lo configura RR. HH.`, { undo: () => { Object.assign(sd, prev); store.set('school', S.school); S.geo.at = 0; locateReal(() => location.hash === '#/inicio' && route()); route(); } }); };
          if (S.geo.here && Date.now() - (S.geo.at || 0) < 60000) fix(); else locateReal(fix, true);
        }
        if (k === 'qr-only') { S.loc.consent = false; store.set('loc', S.loc); route(); }
        if (k === 'info') locInfo();
        if (k === 'qr') openQR();
        if (k === 'mark') doPunch();
        if (['10', '20', 'no'].includes(k)) {
          S.early.resp = k; S.alerts[ME().dni] = { resp: k, clase: firstClass(), hora: '08:00' }; cloud.pushAlert(k);
          if (k === 'no' && !DB.replacements.some(r => r.id === alertReplId(ME().dni))) DB.replacements.push({ id: alertReplId(ME().dni), ausente: ME().n, curso: firstClass(), fecha: fmtDate(TODAY), hora: '08:00 – 09:30', sede: ME().sede, estado: 'pendiente', asignado: '', origen: 'alerta' });
          audit(k === 'no' ? 'Avisó que no asistirá' : 'Avisó que llegará tarde', `${ME().n} · ${firstClass()} 08:00${k !== 'no' ? ` · ${k} min` : ''}`);
          route();
        }
      });
      // Modo automático: al estar en la zona, la entrada se registra sola (con Deshacer)
      if (state === 'none' && S.loc.consent && S.loc.auto && S.geo.zona === 'dentro' && !P.autoTried) { P.autoTried = true; registerPunch('auto'); }
      // GPS real: se consulta al abrir Mi panel (y se refresca si tiene más de 30 s), nunca de forma continua
      if (state === 'none' && geoStale()) locateReal(() => location.hash === '#/inicio' && route());
    }
  };
}
const UNDO_PUNCH_MS = 10000;
function punchMsg(P) {
  const canUndo = P.undoUntil && Date.now() < P.undoUntil;
  return `<div class="punch-result"><span class="t-ico kpi-ico" style="background:var(--color-${P.tone}-soft);color:var(--color-${P.tone}-text)" aria-hidden="true">${P.ico}</span>
    <div class="flex-grow-1"><p class="fw-semibold mb-1">${P.msg}</p><p class="small text-muted mb-0">${P.detail}</p>${offNote(P)}${P.verif && !P.out ? `<p class="small mb-0 mt-2 d-flex flex-wrap align-items-center gap-2">${P.queued ? '<span class="verif-badge verif-pend"><i class="bi bi-cloud-slash" aria-hidden="true"></i>Se verificará al reconectar</span>' : verifBadge(P.verif)}<span class="vs-list">${verifSignals(P.verif)}</span>${!P.queued && P.verif.estado === 'pendiente' ? '<span class="text-muted">RR. HH. lo revisará.</span>' : ''}</p>` : ''}</div>
    ${canUndo ? `<button class="btn btn-outline-secondary btn-sm align-self-center" id="undoPunch"><i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i> Deshacer</button>` : ''}</div>`;
}
/* v4.7 · Aviso de marcación sin conexión: en cola o ya enviada (con la demora y la hora corregida si aplica) */
function offNote(P) {
  if (P.queued) return `<p class="off-note off-queued small mb-0 mt-2"><i class="bi bi-cloud-slash" aria-hidden="true"></i><span><b>Guardada en este celular, sin conexión.</b> Lleva una prueba de hora y lugar. Se enviará y verificará sola al reconectar, aunque cierres la app.</span></p>`;
  const o = P.verif?.off; if (!o) return '';
  const k = P.out && o.out ? o.out : o.in || o.out;
  return `<p class="off-note small mb-0 mt-2"><i class="bi bi-cloud-check" aria-hidden="true"></i><span>Marcaste a las <b class="tnum">${k.t}</b> sin conexión · se envió ${k.demora == null ? 'al reconectar' : k.demora < 1 ? 'al reconectar (menos de 1 min después)' : `${k.demora} min después, al reconectar`}.${k.corr ? ` <b>La hora del celular no coincidía: hora real estimada ${k.corr}.</b> RR. HH. lo revisará.` : ''}</span></p>`;
}
function bindUndoPunch() {
  const b = $('#undoPunch'); if (!b) return;
  b.onclick = () => {
    const P = S.punch, prev = P.prev; if (!prev) return;
    if (prev.auto) { S.punch = { in: null, out: null, st: null, autoTried: true }; ME().in = ''; ME().st = 'pendiente'; ME().verif = null; route(); cloud.pushPunch(); toast('info', 'Entrada anulada', 'Regístrala cuando corresponda.'); return; }
    if (P.off?.out) delete P.off.out;   // prev.queued devuelve el estado de cola previo a la salida
    Object.assign(P, prev, { out: null, prev: null, undoUntil: 0,
      msg: 'Salida anulada · Tu jornada sigue abierta', detail: `Entrada registrada a las ${P.in}. Registra tu salida cuando termines.`, tone: 'info', ico: 'i' });
    ME().out = ''; ME().st = prev.st;
    route(); cloud.pushPunch();
  };
}
/* MV-03: la salida antes de la hora programada pide confirmación (P01) */
function doPunch() {
  const P = S.punch; const t = hhmm(simNow());
  if (!P.in && geoStale(60000)) { const b = $('#punchBtn'); if (b) { b.disabled = true; b.innerHTML = '<span class="spinner-border spinner-border-sm" aria-hidden="true"></span> Confirmando tu ubicación…'; } locateReal(() => { if (b) b.disabled = false; doPunch(); }, true); return; }
  // v3 · con la ubicación activada, una entrada sin ninguna señal válida no se registra: se ofrece el QR
  if (!P.in && S.loc.consent && verifyNow('boton').estado === 'rechazada') {
    const out = S.geo.zona === 'fuera';
    $('#punchResult').innerHTML = `<div class="punch-result"><span class="t-ico kpi-ico" style="background:var(--color-warning-soft);color:var(--color-warning-text)" aria-hidden="true">▲</span>
      <div class="flex-grow-1"><p class="fw-semibold mb-1">No registramos tu entrada: ${out ? `estás a ${fmtDist(S.geo.dist)} de ${esc(mySede().n)}` : 'no pudimos confirmar que estás en la sede'}</p><p class="small text-muted mb-0">Cuando llegues, vuelve a intentarlo o escanea el código QR de la entrada.</p></div>
      <button class="btn btn-outline-secondary btn-sm align-self-center" data-smart="qr"><i class="bi bi-qr-code-scan" aria-hidden="true"></i> Escanear QR</button></div>`;
    return;
  }
  if (P.in && !P.out && toMin(t) < toMin(SCHEDULE_END)) {
    confirmAction({ title: '¿Registrar salida anticipada?',
      msg: `Tu salida programada es ${SCHEDULE_END} y son las ${t}. Si registras ahora, el día quedará como salida anticipada. Podrás deshacerlo durante 10 segundos.`,
      ok: 'Registrar salida anticipada', tone: 'salida', audit: false, onOk: registerPunch });
    return;
  }
  registerPunch();
}
function registerPunch(metodo = 'boton') {
  const btn = $('#punchBtn') || $('#qrBtn'); if (!btn) return;
  const P = S.punch; const now = simNow(); const t = hhmm(now); const nowMin = toMin(t);
  btn.disabled = true; btn.innerHTML = '<span class="spinner-border spinner-border-sm" aria-hidden="true"></span> Registrando…';
  const offline = !isOnline();
  setTimeout(() => {
    if (!P.in) {
      const late = nowMin - toMin(SCHEDULE_START);
      P.in = t; P.late = Math.max(0, late);
      P.st = late > S.school.tol ? 'tardanza' : 'puntual';
      P.tone = P.st === 'puntual' ? 'success' : 'warning'; P.ico = ST[P.st].ico;
      P.msg = `Entrada registrada a las ${t} · ${ST[P.st].txt}${P.st === 'tardanza' ? ` (${P.late} min)` : ''}`;
      P.detail = P.st === 'puntual'
        ? `Ingreso programado ${SCHEDULE_START} + ${S.school.tol} min de tolerancia = ${hhmm(new Date(0, 0, 0, 7, 45 + S.school.tol))}. Llegaste a tiempo.`
        : `Ingreso programado ${SCHEDULE_START} + ${S.school.tol} min de tolerancia. Se descontará ${money(DESC_TARD)} salvo que se apruebe una justificación.`;
      ME().st = P.st; ME().in = t;
      // v3 · verificación de la marcación
      P.verif = metodo === 'qr' ? verifyNow('qr') : S.loc.consent ? verifyNow(metodo) : null;
      ME().verif = P.verif;
      if (metodo === 'auto') { P.msg = 'Entrada registrada automáticamente a las ' + t + ' · ' + ST[P.st].txt; P.undoUntil = Date.now() + UNDO_PUNCH_MS; P.prev = { auto: true }; }
    } else {
      const early = nowMin < toMin(SCHEDULE_END);
      if (early) P.prev = { st: P.st, tone: P.tone, ico: P.ico, msg: P.msg, detail: P.detail, queued: P.queued };
      P.out = t;
      if (early) { P.st = 'salida'; P.tone = 'early'; P.ico = '◀'; P.undoUntil = Date.now() + UNDO_PUNCH_MS; }
      else { P.tone = 'success'; P.ico = '✓'; }
      P.msg = `Salida registrada a las ${t}${early ? ' · Salida anticipada' : ''}`;
      P.detail = early ? `Tu salida programada es ${SCHEDULE_END}. Si tienes un permiso, solicita la justificación en Mi asistencia.` : `Jornada completa: ${P.in} – ${t}.`;
      ME().out = t; if (early) ME().st = 'salida';
    }
    // v4.7 · sin conexión: se guarda con su prueba de hora y lugar y se valida al reconectar (§50)
    if (offline) { const kind = P.out ? 'out' : 'in'; P.queued = true; P.off = { ...(P.off || {}), [kind]: offProof(kind, kind === 'out' ? P.out : P.in, metodo, kind === 'in' ? P.verif : null) }; }
    route(); cloud.pushPunch();
    // MV-03 / P11: el resultado se muestra una sola vez, en la tarjeta (región aria-live). Sin toast duplicado.
    if (P.undoUntil) setTimeout(() => { if (S.punch === P && $('#punchResult')) { P.undoUntil = 0; $('#punchResult').innerHTML = punchMsg(P); } }, UNDO_PUNCH_MS);
  }, 500);
}

V['#/mi-asistencia'] = () => {
  const me = ME();
  /* MV-01: el estado mostrado considera la solicitud de justificación del día (aprobada → Justificada) */
  const reqOf = x => DB.justifs.find(j => j.n === me.n && j.fecha === x.fecha);
  const rows = historyFor(me, 20).map(x => ({ ...x, st: reqOf(x)?.estado === 'aprobada' ? 'justificada' : x.st }));
  const c = counts(rows);
  const segs = [['puntual', 'success'], ['tardanza', 'warning'], ['salida', 'early'], ['justificada', 'info'], ['inasistencia', 'danger']].filter(s => c[s[0]]);
  return {
    html: pageHeader({ crumbs: [['Mi panel', '#/inicio'], ['Mi asistencia']], title: 'Mi asistencia', desc: 'Tus registros de los últimos 20 días hábiles. Cada estado indica cómo se calculó.' }) + `
    <div class="card mb-4"><div class="card-body">
      <div class="stack-bar" role="img" aria-label="${segs.map(s => `${ST[s[0]].txt}: ${c[s[0]]}`).join(', ')}">${segs.map(s => `<span style="flex:${c[s[0]]};background:var(--color-${s[1]});color:var(--color-on-${s[1]})">${ST[s[0]].ico} ${c[s[0]]}</span>`).join('')}</div>
      <div class="legend">${segs.map(s => `<span>${ST[s[0]].ico} ${ST[s[0]].txt}: <b class="tnum">${c[s[0]]}</b></span>`).join('')}</div>
    </div></div>
    <div class="card mb-4" id="misSolicitudes"><div class="card-header"><h2>Mis solicitudes</h2><span class="small text-muted">RR. HH. las revisa antes del cierre de planilla</span></div>
      <div class="card-body py-2"><div id="msNotice" role="status" aria-live="polite"></div><div id="msBody"></div></div></div>
    <div class="filter-bar"><div class="fb-item"><label class="form-label" for="maSt">Estado</label><select id="maSt" class="form-select"><option value="">Todos</option>${Object.keys(ST).filter(k => k !== 'pendiente').map(k => `<option value="${k}">${ST[k].ico} ${ST[k].txt}</option>`).join('')}</select></div></div>
    <div class="table-card"><div class="table-scroll"><table class="table table-stack">
      <thead><tr><th scope="col">Fecha</th><th scope="col" class="num">Entrada</th><th scope="col" class="num">Salida</th><th scope="col">Estado</th><th scope="col" class="text-end">Justificación</th></tr></thead>
      <tbody id="maBody"></tbody></table></div><div id="maEmpty"></div></div>`,
    bind() {
      let newId = null;
      const drawReqs = () => {
        const mine = DB.justifs.filter(j => j.n === me.n);
        $('#msBody').innerHTML = mine.length ? `<ul class="list-plain">${mine.map(j => `
          <li class="row-line req-item${j.id === newId ? ' is-new' : ''}" id="req-${j.id}" tabindex="-1">
            <div class="min-w-0"><strong class="d-block">${j.id} · <span class="tnum">${j.fecha}</span> ${j.id === newId ? '<span class="tag ms-1">Nueva</span>' : ''}</strong>
              <span class="small text-muted">${esc(j.tipo)} · ${esc(j.motivo)}${j.adj ? ` · <i class="bi bi-paperclip" aria-hidden="true"></i> ${esc(j.adj)}` : ''}</span>
              ${j.estado === 'rechazada' ? '<span class="small text-muted d-block">El descuento se mantiene. Consulta a RR. HH. si tienes dudas.</span>' : ''}</div>
            <div class="d-flex flex-column align-items-end gap-1 flex-shrink-0">${justifBadge(j.estado)}${j.estado === 'pendiente' ? `<button type="button" class="btn btn-link btn-sm p-0 text-danger-sys" data-withdraw="${j.id}">Retirar solicitud</button>` : ''}</div></li>`).join('')}</ul>`
          : emptyState('inbox', 'Aún no tienes solicitudes', 'Cuando pidas una justificación, aquí verás si está pendiente, aprobada o rechazada.');
      };
      const draw = () => {
        const f = $('#maSt').value; const r = rows.filter(x => !f || x.st === f);
        $('#maBody').innerHTML = r.map(x => { const j = reqOf(x);
          return `<tr>
          <td class="td-main tnum" data-label="Fecha"><strong>${x.fecha}</strong> <span class="small text-muted">${x.d.toLocaleDateString('es-PE', { weekday: 'long' })}</span></td>
          <td class="num" data-label="Entrada">${x.in || '—'}</td><td class="num" data-label="Salida">${x.out || '—'}</td>
          <td data-label="Estado">${badge(x.st)}</td>
          <td class="text-end" data-label="Justificación">${j ? justifBadge(j.estado)
            : ['tardanza', 'inasistencia', 'salida'].includes(x.st) ? `<button class="btn btn-ghost btn-sm" data-req="${x.fecha}">Solicitar justificación</button>` : ''}</td></tr>`; }).join('');
        $('#maEmpty').innerHTML = r.length ? '' : emptyState('emoji-smile', `Sin registros de “${ST[f].txt}”`, 'No tienes registros con este estado en el periodo.');
      };
      $('#maSt').onchange = draw; draw(); drawReqs();
      $('#main').addEventListener('click', e => {
        if (e.target.closest('[data-notice-close]')) { $('#msNotice').innerHTML = ''; ($('#req-' + newId) || $('#misSolicitudes h2'))?.focus(); return; }
        const w = e.target.closest('[data-withdraw]');
        if (w) { const j = DB.justifs.find(x => x.id === w.dataset.withdraw);
          // N02: el docente puede retirar una solicitud enviada por error mientras siga pendiente
          confirmAction({ title: 'Retirar solicitud', tone: 'tardanza', audit: false, ok: 'Retirar solicitud', cancel: 'Mantener solicitud',
            msg: `Se retirará la solicitud ${j.id} del ${j.fecha}. RR. HH. ya no la verá y el registro volverá a su estado original (${j.tipo.toLowerCase()}). Podrás enviar una nueva si lo necesitas.`,
            onOk() {
              DB.justifs.splice(DB.justifs.indexOf(j), 1); if (newId === j.id) newId = null;
              draw(); drawReqs();
              $('#msNotice').innerHTML = `<div class="alert alert-sys-info submit-notice mt-2 mb-2"><span class="a-ico" aria-hidden="true">i</span><div class="flex-grow-1"><b>Solicitud ${j.id} retirada.</b> El registro del ${j.fecha} vuelve a mostrar "Solicitar justificación".</div><button type="button" class="btn-close btn-sm" aria-label="Cerrar aviso" data-notice-close></button></div>`;
              const again = $(`[data-req="${j.fecha}"]`); (again || $('#misSolicitudes h2'))?.focus();
            } });
          return; }
        const b = e.target.closest('[data-req]'); if (!b) return;
        const x = rows.find(r => r.fecha === b.dataset.req);
        if (!x || reqOf(x)) return; // ya existe una solicitud para este registro
        openForm({ title: `Solicitar justificación · ${x.fecha}`, submit: 'Enviar solicitud', auditNote: false, body: `
          <p class="mb-3">Registro: ${badge(x.st)}</p>
          ${field('sMot', 'Motivo' + REQ, `<select id="sMot" name="mot" class="form-select" required aria-describedby="sMotErr"><option value="">Selecciona…</option><option>Salud</option><option>Trámite oficial</option><option>Transporte / fuerza mayor</option><option>Otro</option></select>`, 'Selecciona un motivo.')}
          ${field('sDet', 'Explica brevemente' + REQ, `<textarea id="sDet" name="det" class="form-control" rows="3" required minlength="10" aria-describedby="sDetErr"></textarea>`, 'Escribe al menos 10 caracteres.')}
          ${field('sAdj', 'Adjuntar sustento (opcional)', `<input id="sAdj" name="adj" type="file" class="form-control" accept=".pdf,.jpg,.png" aria-describedby="sAdjHelp">`, '', 'PDF, JPG o PNG. Máx. 5 MB.')}`,
          onSubmit(d) {
            const id = 'J-' + (Math.max(...DB.justifs.map(j => +j.id.slice(2))) + 1);
            DB.justifs.unshift({ id, n: me.n, fecha: x.fecha, tipo: JTIPO[x.st], motivo: d.mot, det: d.det, adj: d.adj?.name || '', estado: 'pendiente' });
            newId = id; draw(); drawReqs();
            /* MV-12 · M-07: la confirmación queda en el área de trabajo, junto a la solicitud (no solo un toast en la esquina).
               Sin toast duplicado: misma regla que la marcación (MV-03 · P11). */
            $('#msNotice').innerHTML = `<div class="alert alert-sys-success submit-notice mt-2 mb-2"><span class="a-ico" aria-hidden="true">✓</span>
              <div class="flex-grow-1"><b>Solicitud ${id} enviada.</b> Quedó en estado <b>○ Pendiente de revisión</b>. RR. HH. la revisará antes del cierre de planilla y te avisaremos en <i class="bi bi-bell" aria-hidden="true"></i> Notificaciones.</div>
              <button type="button" class="btn-close btn-sm" aria-label="Cerrar confirmación" data-notice-close></button></div>`;
            $('#misSolicitudes').scrollIntoView({ block: 'start', behavior: 'smooth' });
            $('#req-' + id)?.focus({ preventScroll: true });
          } });
      });
    }
  };
};

V['#/mi-horario'] = () => ({
  html: pageHeader({ crumbs: [['Mi panel', '#/inicio'], ['Mi horario']], title: 'Mi horario', desc: `Semana actual · ${ME().sede}.` + ' Los bloques rayados son reemplazos asignados.' }) + weekGrid(ME(), true),
  bind() {}
});

V['#/mis-pagos'] = () => {
  const me = ME(); const p = payroll(me);
  const months = [0, 1, 2, 3].map(i => { const d = new Date(TODAY.getFullYear(), TODAY.getMonth() - i, 1); return d.toLocaleDateString('es-PE', { month: 'long', year: 'numeric' }); });
  return {
    html: pageHeader({ crumbs: [['Mi panel', '#/inicio'], ['Mis pagos']], title: 'Mis pagos', desc: 'Boletas y detalle de descuentos. Solo tú y RR. HH. pueden ver esta información.' }) + `
    <div class="row g-4">
      <div class="col-lg-5"><div class="card"><div class="card-header"><h2>${months[0].charAt(0).toUpperCase() + months[0].slice(1)}</h2><span class="tag">En curso</span></div><div class="card-body">
        <ul class="list-plain">
          <li class="row-line"><span>Remuneración básica</span><b class="tnum">${money(me.basico)}</b></li>
          <li class="row-line"><span>▲ Tardanzas (${p.c.tardanza || 0})</span><span class="tnum text-warning-sys">− ${money(p.tard)}</span></li>
          <li class="row-line"><span>✕ Inasistencias (${p.c.inasistencia || 0})</span><span class="tnum text-danger-sys">− ${money(p.falt)}</span></li>
          <li class="row-line"><span>AFP / ONP (13 %)</span><span class="tnum">− ${money(p.afp)}</span></li>
          <li class="row-line"><strong>Neto estimado</strong><strong class="tnum fs-5">${money(p.neto)}</strong></li>
        </ul>
        <p class="small text-muted mt-3 mb-0"><i class="bi bi-info-circle"></i> Monto estimado. Se confirma al cierre de planilla.</p>
      </div></div></div>
      <div class="col-lg-7"><div class="table-card"><table class="table table-stack">
        <thead><tr><th scope="col">Periodo</th><th scope="col" class="num">Neto</th><th scope="col">Estado</th><th scope="col" class="text-end"><span class="visually-hidden">Boleta</span></th></tr></thead>
        <tbody>${months.slice(1).map((m, i) => `<tr id="bol-${i}"><td class="td-main" data-label="Periodo"><strong>${m.charAt(0).toUpperCase() + m.slice(1)}</strong></td><td class="num" data-label="Neto">${money(me.basico - Math.max(0, p.tard - (i - 1) * 15) - p.falt - p.afp)}</td><td data-label="Estado"><span class="status-badge status-badge--puntual"><span class="sb-ico">✓</span>Pagado</span></td>
          <td class="text-end" data-label=""><button class="btn btn-outline-secondary btn-sm text-nowrap" data-bol="${i}" aria-label="Ver boleta de ${m}"><i class="bi bi-eye" aria-hidden="true"></i> Ver boleta</button></td></tr>`).join('')}</tbody></table></div></div>
    </div>`,
    bind() {
      /* MV-13 · M-10: la boleta se consulta en pantalla (vista previa) y se descarga solo si se necesita */
      $$('[data-bol]').forEach(b => b.onclick = () => {
        const i = +b.dataset.bol, m = months[i + 1], adj = (i - 1) * 15;
        const tard = Math.max(0, p.tard - adj), neto = me.basico - tard - p.falt - p.afp;
        const file = `boleta_${m.replace(/ de /g, '_').replace(/\s/g, '_')}.pdf`;
        const row = (k, v, cls = '') => `<tr><td>${k}</td><td class="num tnum ${cls}">${v}</td></tr>`;
        openDoc({
          title: `Boleta de ${m}`, sub: `${me.n} · ${me.id}`, file, opener: `[data-bol="${i}"]`,
          viewer: `<figure class="doc-page boleta" role="img" aria-label="Boleta de pago de ${m}: neto ${money(neto)}">
            <div class="doc-emisor doc-emisor-logo">${S.school.logo ? `<img src="${S.school.logo}" alt="">` : ""}<span>${esc(S.school.name)} · RUC ${esc(S.school.ruc)}<br><small>${esc([S.school.dir, S.school.distrito].filter(Boolean).join(", "))} · ${esc(S.school.ugel)}</small></span></div>
            <div class="doc-titulo">Boleta de pago · ${m.charAt(0).toUpperCase() + m.slice(1)}</div>
            <p class="mb-3">Trabajador: <strong>${esc(me.n)}</strong> · DNI ${me.dni}<br>Cargo: Docente de ${esc(me.area)} · ${esc(me.sede)}</p>
            <table class="boleta-tabla"><thead><tr><th>Concepto</th><th class="num">Monto</th></tr></thead><tbody>
              ${row('Remuneración básica', money(me.basico))}
              ${row('▲ Descuento por tardanzas', '− ' + money(tard))}
              ${row('✕ Descuento por inasistencias', '− ' + money(p.falt))}
              ${row('AFP / ONP (13 %)', '− ' + money(p.afp))}
            </tbody><tfoot><tr><th>Neto pagado</th><th class="num tnum">${money(neto)}</th></tr></tfoot></table>
            <div class="doc-firma">${esc(S.school.rrhh)}<br>Recursos Humanos</div>
          </figure>`,
          meta: [['Periodo', `${m.charAt(0).toUpperCase() + m.slice(1)}`], ['Estado', '<span class="status-badge status-badge--puntual"><span class="sb-ico" aria-hidden="true">✓</span>Pagado</span>'], ['Neto', `<strong class="tnum">${money(neto)}</strong>`], ['Formato', 'Documento PDF']]
        });
      });
    }
  };
};

V['#/perfil'] = () => {
  const u = S.user; const p = DB.people.find(x => x.dni === u.dni);
  return {
    html: pageHeader({ crumbs: [['Inicio', '#/inicio'], ['Mi perfil']], title: 'Mi perfil' }) + `
    <div class="card" style="max-width:640px"><div class="card-body">
      <div class="d-flex gap-3 align-items-center mb-4"><span class="avatar avatar-lg">${initials(p.n)}</span><div><h2 class="mb-1">${esc(p.n)}</h2><p class="text-muted mb-0">${u.roleLabel}</p></div></div>
      <dl class="detail-list"><dt>DNI</dt><dd class="tnum">${p.dni}</dd><dt>Correo</dt><dd>${p.email}</dd><dt>Sede</dt><dd>${p.sede}</dd><dt>Área</dt><dd>${p.area}</dd></dl>
    </div></div>
    ${u.role === 'docente' ? `<div class="card mt-4" style="max-width:640px" id="ajustesLoc"><div class="card-body">
      <h2 class="h3 mb-1">Asistencia inteligente</h2>
      <p class="small text-muted mb-3">Reconoce tu llegada a la sede para que marques con un toque.</p>
      <div class="form-check form-switch mb-2"><input class="form-check-input" type="checkbox" role="switch" id="locOn" ${S.loc.consent ? 'checked' : ''} aria-describedby="locOnHelp"><label class="form-check-label fw-semibold" for="locOn">Usar mi ubicación al marcar</label></div>
      <p class="small text-muted ms-5 mb-3" id="locOnHelp">Si la desactivas, marcas con el código QR de la entrada, sin ninguna desventaja.</p>
      <div class="form-check form-switch mb-2"><input class="form-check-input" type="checkbox" role="switch" id="locAuto" ${S.loc.auto ? 'checked' : ''} ${S.loc.consent ? '' : 'disabled'} aria-describedby="locAutoHelp"><label class="form-check-label fw-semibold" for="locAuto">Registrar mi entrada automáticamente</label></div>
      <p class="small text-muted ms-5 mb-3" id="locAutoHelp">Al abrir la app dentro de la sede, tu entrada se registra sola y podrás deshacerla durante 10 segundos. La salida siempre la registras tú.</p>
      <details class="small"><summary class="fw-semibold">Cómo usamos tu ubicación</summary>
        <ul class="mt-2 mb-0"><li>Solo la consultamos al marcar tu entrada y tu salida, nunca de forma continua.</li><li>RR. HH. ve si estabas dentro o fuera de la sede, no un mapa.</li><li>Guardamos el resultado de la verificación, no tus coordenadas.</li><li>Tus datos se tratan según la Ley 29733 de Protección de Datos Personales.</li></ul></details>
    </div></div>` : ''}`,
    bind() {
      if (u.role !== 'docente') return;
      $('#locOn').onchange = e => { S.loc.consent = e.target.checked; if (!S.loc.consent) S.loc.auto = false; store.set('loc', S.loc); $('#locAuto').disabled = !S.loc.consent; $('#locAuto').checked = S.loc.auto; toast('success', S.loc.consent ? 'Ubicación activada' : 'Ubicación desactivada', S.loc.consent ? 'Te avisaremos cuando llegues a la sede.' : 'Marcarás con el código QR de la entrada.'); };
      $('#locAuto').onchange = e => { S.loc.auto = e.target.checked; store.set('loc', S.loc); toast('success', S.loc.auto ? 'Marcación automática activada' : 'Marcación automática desactivada', S.loc.auto ? 'Al abrir la app dentro de la sede, tu entrada se registrará sola.' : 'Al llegar te pediremos confirmar tu entrada.'); };
    }
  };
};

/* ==========================================================================
   Router
   ========================================================================== */
let routeToken = 0;
function route() {
  if (!S.user) return;
  let h = location.hash || '#/inicio';
  if (!V[h]) { h = '#/inicio'; history.replaceState(null, '', h); }
  const main = $('#main');
  const allowed = allowedHrefs(S.user.role).includes(h);
  markActiveNav(); renderNotifs();   // MV-08: las notificaciones se recalculan con los datos actuales
  if (window.innerWidth < 992) setMobileOpen(false);
  bootstrap.Offcanvas.getInstance('#drawer')?.hide();

  // Clonar <main> elimina listeners delegados de la vista anterior
  const fresh = main.cloneNode(false); main.replaceWith(fresh);
  if (!allowed) {
    fresh.innerHTML = pageHeader({ crumbs: [['Inicio', '#/inicio'], ['Sin acceso']], title: 'Sin acceso' }) +
      `<div class="card">${emptyState('lock', 'Este módulo no está disponible para tu rol', 'Si necesitas acceso, solicítalo al área de RR. HH.', '<a class="btn btn-primary" href="#/inicio">Volver al inicio</a>')}</div>`;
    return;
  }
  const token = ++routeToken;
  const firstLoad = !fresh.dataset.loaded;
  fresh.innerHTML = skeleton();
  setTimeout(() => {
    if (token !== routeToken) return;
    const v = V[h]();
    fresh.innerHTML = `<div class="view-enter">${v.html}</div>`;
    fresh.dataset.loaded = 1;
    v.bind?.();
    bindGlobalActions(fresh);
    const h1 = $('h1', fresh);
    if (!firstLoad && h1) h1.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    // MV-08: al llegar desde una notificación, resaltar y enfocar el elemento al que se refiere
    const fl = S.flash && $(S.flash, fresh); S.flash = null;
    if (fl) { if (!fl.hasAttribute('tabindex')) fl.setAttribute('tabindex', '-1'); fl.classList.add('flash-target'); fl.scrollIntoView({ block: 'center', behavior: 'instant' }); fl.focus({ preventScroll: true }); setTimeout(() => fl.classList.remove('flash-target'), 2600); }
    document.title = `${h1 ? h1.textContent : 'Inicio'} · School HR`;
    if (typeof narr !== 'undefined') narr.onRoute();
  }, 220);
}
/* AC-02 · WCAG 2.1.1: un contenedor que se desplaza debe poder recorrerse con teclado.
   Solo recibe tabindex si de verdad desborda (no se agregan paradas de Tab innecesarias). */
function a11yScrollRegions() {
  $$('.table-scroll, .wg-scroll').forEach(el => {
    const over = el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1;
    if (over) {
      if (el.getAttribute('tabindex') !== '0') {
        el.setAttribute('tabindex', '0'); el.setAttribute('role', 'region');
        const card = el.closest('.card, .table-card'), col = card?.parentElement;
        const head = card?.querySelector('.card-header h2') || col?.querySelector(':scope > .section-title h2') || card?.closest('[class*="col-"]')?.querySelector('.section-title h2');
        const name = (head || $('#main h1'))?.textContent.trim() || 'Contenido';
        el.setAttribute('aria-label', `${name} (tabla con desplazamiento)`);
      }
    } else if (el.getAttribute('tabindex') === '0') { el.removeAttribute('tabindex'); el.removeAttribute('role'); el.removeAttribute('aria-label'); }
  });
}
let a11yRaf = 0;
const a11yQueue = () => { cancelAnimationFrame(a11yRaf); a11yRaf = requestAnimationFrame(a11yScrollRegions); };
function bindGlobalActions(root) {
  $$('[data-action="new-person"]', root).forEach(b => b.onclick = () => personForm());
}

/* ==========================================================================
   Command menu (§21)
   ========================================================================== */
let cmdItems = [], cmdSel = 0;
function cmdSource() {
  const role = S.user.role;
  const mods = NAV[role].flatMap(i => i.children ? i.children.map(c => ({ label: `${i.label} › ${c.label}`, href: c.href })) : i.href ? [{ label: i.label, href: i.href, ico: i.ico }] : [])
    .map(m => ({ group: 'Módulos', ico: m.ico || 'folder2-open', label: m.label, hint: '', run: () => location.hash = m.href }));
  const actions = role === 'admin'
    ? [{ group: 'Acciones', ico: 'person-plus', label: 'Registrar docente', run: () => personForm() },
       { group: 'Acciones', ico: 'cash-stack', label: 'Cerrar planilla', run: () => location.hash = '#/planillas' }]
    : [{ group: 'Acciones', ico: 'box-arrow-in-right', label: 'Registrar entrada / salida', run: () => location.hash = '#/inicio' }];
  const people = role === 'admin' ? DB.people.map(p => ({ group: 'Personas', ico: 'person', label: p.n, hint: `${p.id} · DNI ${p.dni}`, key: `${p.n} ${p.dni} ${p.id}`, run: () => { location.hash = '#/personal/' + (p.tipo === 'Docente' ? 'docentes' : 'administrativos'); setTimeout(() => openPerson(p.id), 400); } })) : [];
  return [...people, ...mods, ...actions];
}
function cmdRender() {
  const q = $('#cmdkInput').value.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const src = cmdSource();
  cmdItems = (q ? src.filter(i => (i.key || i.label).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(q)) : src.filter(i => i.group !== 'Personas').concat(src.filter(i => i.group === 'Personas').slice(0, 4))).slice(0, 12);
  cmdSel = Math.min(cmdSel, Math.max(0, cmdItems.length - 1));
  let last = '';
  $('#cmdkList').innerHTML = cmdItems.length ? cmdItems.map((it, i) => {
    const g = it.group !== last ? `<li class="cmdk-group" role="presentation">${it.group}</li>` : ''; last = it.group;
    return g + `<li class="cmdk-item" role="option" id="cmd-${i}" data-i="${i}" aria-selected="${i === cmdSel}"><i class="bi bi-${it.ico}" aria-hidden="true"></i><span>${esc(it.label)}</span>${it.hint ? `<small class="tnum">${esc(it.hint)}</small>` : ''}</li>`;
  }).join('') : `<li class="p-4 text-center text-muted">Sin resultados para “${esc(q)}”. Prueba con un nombre, DNI o módulo.</li>`;
  $('#cmdkInput').setAttribute('aria-activedescendant', cmdItems.length ? 'cmd-' + cmdSel : '');
}
function cmdOpen() { if (!S.user) return; $('#cmdkInput').value = ''; cmdSel = 0; cmdRender(); bootstrap.Modal.getOrCreateInstance('#cmdk').show(); }
function cmdRun(i) { const it = cmdItems[i]; if (!it) return; bootstrap.Modal.getInstance('#cmdk').hide(); setTimeout(it.run, 150); }

/* ==========================================================================
   Red / offline (§30)
   ========================================================================== */
const isOnline = () => S.online && !S.forceOffline;
function updateNet() {
  const on = isOnline();
  $('#offlineBanner').hidden = on;
  const n = $('#netStatus'); n.classList.toggle('offline', !on); $('.net-text', n).textContent = on ? (S.cloud === 'on' ? 'En línea · sincronizado' : S.cloud === 'connecting' ? 'Conectando…' : 'En línea') : 'Sin conexión';
  n.title = S.cloud === 'on' ? 'Los cambios se comparten con los demás dispositivos (Firebase).' : S.cloud === 'error' ? 'Sin sincronización: los cambios se guardan solo en este dispositivo.' : '';
  if (on && S.punch.queued) syncOffline();
}

/* ==========================================================================
   v4.7 · Modo sin conexión con prueba de hora y lugar (§50)
   1) La marcación se guarda en el celular (localStorage + caché de Firestore).
   2) Cada marcación sin conexión lleva una "prueba": hora del celular, reloj interno
      (performance.now, que no se puede cambiar desde Ajustes), referencia de hora del
      servidor, señales de ubicación/red, ventana del QR rotativo y una huella de los datos.
   3) Al reconectar se valida la prueba (en producción lo haría una Cloud Function).
   ========================================================================== */
const SESSION = Math.random().toString(36).slice(2, 10);
const SKEW_SIM_MS = -25 * 60000;   // demo: hora del celular atrasada 25 min (aparentar que llegó a tiempo)
const devNow = () => Date.now() + (S.simSkew ? SKEW_SIM_MS : 0);
const CLOCK_TOL_MS = 2 * 60000;
let clockRef = null;   // { srv, perf }: hora del servidor y reloj interno en ese momento
async function serverNow() {
  try {
    const t0 = performance.now();
    const r = await fetch(`manifest.webmanifest?hora=${Date.now()}`, { method: 'HEAD', cache: 'no-store' });
    const d = Date.parse(r.headers.get('date') || ''), t1 = performance.now();
    const srv = Number.isFinite(d) ? d + 500 + (t1 - t0) / 2 : Date.now();   // sin cabecera Date (servidor local): hora del equipo
    clockRef = { srv, perf: t1 };
    return srv;
  } catch (_) { return null; }   // sin conexión
}
const canon = o => JSON.stringify(Object.keys(o).sort().map(k => [k, o[k]]));
function offProof(kind, t, metodo, verif) {
  const mono = performance.now();
  const p = { kind, t, metodo, dev: devNow(), mono, ses: SESSION,
    est: clockRef ? Math.round(clockRef.srv + (mono - clockRef.perf)) : null,
    qrW: metodo === 'qr' ? (S.qrScan?.w ?? qrWin()) : null,
    sen: (verif?.senales || []).map(s => s.ok ? 1 : 0).join('') };
  p.h = fnv(canon(p));
  return p;
}
/* Validación al reconectar (simula al servidor) */
function checkProof(p, srvNow, perfNow) {
  const { h, chk, ...core } = p, senales = [];
  const intact = fnv(canon(core)) === h;
  // Hora real de la marcación: hora del servidor ahora − tiempo transcurrido en el reloj interno
  const real = p.ses === SESSION ? srvNow - (perfNow - p.mono) : p.est;
  let corr = null;
  if (real == null) senales.push({ ok: false, txt: 'No se pudo comprobar la hora (la app se cerró sin conexión)' });
  else {
    const skew = p.dev - real, min = Math.round(Math.abs(skew) / 60000);
    if (Math.abs(skew) <= CLOCK_TOL_MS) senales.push({ ok: true, txt: 'Hora del celular correcta' });
    else { senales.push({ ok: false, txt: `La hora del celular difería ${min} min de la del servidor` }); corr = hhmm(new Date(new Date(0, 0, 0, ...p.t.split(':').map(Number)).getTime() - skew)); }
    if (p.qrW != null) senales.push(Math.abs((p.qrW + 0.5) * QR_WIN - real) <= 90000 ? { ok: true, txt: 'QR de la entrada vigente a esa hora' } : { ok: false, txt: 'El QR no corresponde a esa hora' });
  }
  senales.push(intact ? { ok: true, txt: 'Datos sin alterar' } : { ok: false, txt: 'Los datos guardados se modificaron' });
  const demora = real == null ? null : Math.max(0, Math.round((srvNow - real) / 60000));
  return { ok: senales.every(s => s.ok), senales, corr, demora };
}
const ORDER = { verificada: 0, pendiente: 1, rechazada: 2 };
let syncing = false;
async function syncOffline(retry = 0) {
  const P = S.punch;
  if (syncing || !isOnline() || !P.queued) return;
  syncing = true;
  try {
    const srv = await serverNow();
    if (srv === null) {   // aún sin internet real: se reintenta; Firestore igual enviará su cola cuando vuelva
      if (retry < 6 && isOnline()) setTimeout(() => syncOffline(retry + 1), 5000); else cloud.setNetwork(true);
      return;
    }
    const perfNow = performance.now();
    const pend = Object.values(P.off || {}).filter(p => !p.chk);
    let worst = 'verificada';
    for (const p of pend) {
      p.chk = checkProof(p, srv, perfNow);
      const tag = p.kind === 'out' ? 'Salida: ' : '';
      const sen = [{ ok: true, txt: `${tag}Marcada sin conexión` }, ...p.chk.senales.map(s => ({ ...s, txt: tag + s.txt }))];
      const est = p.chk.ok ? 'verificada' : 'pendiente';
      if (ORDER[est] > ORDER[worst]) worst = est;
      const base = P.verif || { estado: 'verificada', metodo: p.metodo, senales: [] };
      P.verif = { ...base, estado: ORDER[est] > ORDER[base.estado] ? est : base.estado, senales: [...(base.senales || []), ...sen],
        off: { ...(base.off || {}), [p.kind]: { t: p.t, demora: p.chk.demora, corr: p.chk.corr, ok: p.chk.ok } } };
      ME().verif = P.verif;
    }
    P.queued = false;
    await cloud.setNetwork(true);
    cloud.pushPunch();
    if (location.hash === '#/inicio' && !document.querySelector('.modal.show')) route();
    const fix = pend.find(p => p.chk.corr);
    if (!pend.length) toast('success', 'Marcación sincronizada', 'Tu registro pendiente se envió correctamente.');
    else if (worst === 'verificada') toast('success', 'Marcación sincronizada y verificada', `Marcaste a las ${pend[0].t} sin conexión. Se envió al reconectar y la prueba de hora y lugar es correcta.`);
    else toast('warning', 'Marcación enviada · pendiente de verificación', fix ? `La hora de tu celular no coincidía con la del servidor (hora real estimada ${fix.chk.corr}). RR. HH. lo revisará.` : 'No pudimos comprobar todos los datos de la marcación. RR. HH. lo revisará.', { persistent: true });
  } finally { syncing = false; }
}
/* La marcación del día también vive en el celular: sobrevive a recargar o cerrar la app sin conexión */
function savePunchLocal() {
  const me = ME(); if (!me || S.user?.role !== 'docente') return;
  store.set('punchDay', { day: isoD(TODAY), dni: me.dni, P: { ...S.punch, undoUntil: 0, prev: null } });
}
function loadPunchLocal(dni) {
  const s = store.get('punchDay', null);
  if (!s || s.day !== isoD(TODAY) || s.dni !== dni || !s.P) return false;
  S.punch = s.P;
  const me = DB.people.find(p => p.dni === dni);
  if (me && S.punch.in) { me.in = S.punch.in; me.out = S.punch.out || ''; me.st = S.punch.st || me.st; me.verif = S.punch.verif || null; }
  return true;
}

/* ==========================================================================
   Sesión
   ========================================================================== */
/* MV-08 · P09: cada notificación es un enlace real a su pantalla, se calcula desde los datos
   (nada fijo como "15/09") y, al llegar, resalta el elemento al que se refiere (S.flash). */
const NOTIFS = {
  admin: () => {
    const k = DB.contracts.filter(c => contractState(c).k === 'porvencer').sort((a, b) => a.fin - b.fin)[0];
    const sinRepl = DB.replacements.filter(r => r.estado === 'pendiente').length;
    const j = DB.justifs.find(x => x.estado === 'pendiente');
    return [
      earlyAlerts().some(a => a.r && a.r.estado === 'pendiente') && { id: 'n-alerta', ico: '!', tone: 'warning', title: 'Alerta temprana', sub: `${earlyAlerts().filter(a => a.r && a.r.estado === 'pendiente').length} clase(s) por cubrir · docente no ha llegado`, href: '#/inicio', dest: 'Inicio', flash: '#alertaTemprana' },
      k && { id: 'n-contrato', ico: '▲', tone: 'warning', title: 'Contrato por vencer', sub: `${k.n} · ${contractState(k).txt.toLowerCase()}`, href: '#/contratos', dest: 'Contratos', flash: `#c-${k.id}` },
      sinRepl && { id: 'n-repl', ico: '⇄', tone: 'early', title: `${sinRepl} ${sinRepl === 1 ? 'clase' : 'clases'} sin reemplazo`, sub: 'Hoy · asigna un docente disponible', href: '#/reemplazos', dest: 'Reemplazos', flash: '#rPend > .card' },
      j && { id: 'n-justif', ico: '○', tone: 'neutral', title: 'Nueva justificación', sub: `${j.n} · ${j.tipo.toLowerCase()} del ${j.fecha.slice(0, 5)}`, href: '#/asistencia/justificaciones', dest: 'Justificaciones', flash: `#j-${j.id}`, pre: () => { S.jf = { doc: j.n, est: 'pendiente', desde: '', hasta: '' }; } }
    ].filter(Boolean);
  },
  docente: () => {
    const me = ME();
    const j = DB.justifs.filter(x => x.n === me.n && x.estado !== 'pendiente')[0];
    const bol = new Date(TODAY.getFullYear(), TODAY.getMonth() - 1, 1).toLocaleDateString('es-PE', { month: 'long', year: 'numeric' });
    return [
      j && { id: 'n-justif-' + j.id, ico: j.estado === 'aprobada' ? '◆' : '✕', tone: j.estado === 'aprobada' ? 'info' : 'danger', title: `Justificación ${j.estado}`, sub: `${j.id} · ${j.tipo.toLowerCase()} del ${j.fecha.slice(0, 5)}`, href: '#/mi-asistencia', dest: 'Mi asistencia', flash: `#req-${j.id}` },
      { id: 'n-boleta', ico: 'i', tone: 'info', title: 'Boleta disponible', sub: bol.charAt(0).toUpperCase() + bol.slice(1), href: '#/mis-pagos', dest: 'Mis pagos', flash: '#bol-0' },
      { id: 'n-repl', ico: '⇄', tone: 'early', title: 'Reemplazo asignado', sub: 'Miércoles 09:15 · cubres una clase', href: '#/mi-horario', dest: 'Mi horario', flash: '.class-block.repl' }
    ].filter(Boolean);
  }
};
function renderNotifs() {
  const list = NOTIFS[S.user.role](); S.notifItems = list;
  S.notifRead = S.notifRead || new Set();
  const unread = list.filter(n => !S.notifRead.has(n.id)).length;
  $('#notifList').innerHTML = list.length ? list.map(n => `<a href="${n.href}" class="notif-item${S.notifRead.has(n.id) ? '' : ' is-unread'}" data-notif="${n.id}">
      <span class="ac-ico kpi-ico notif-ico" style="background:var(--color-${n.tone}-soft);color:var(--color-${n.tone}-text)" aria-hidden="true">${n.ico}</span>
      <span class="min-w-0 flex-grow-1"><strong class="small d-block">${esc(n.title)}${S.notifRead.has(n.id) ? '' : '<span class="visually-hidden"> (nueva)</span>'}</strong><span class="small text-muted d-block">${esc(n.sub)}</span>
        <span class="notif-dest">Ir a ${esc(n.dest)} <i class="bi bi-arrow-right" aria-hidden="true"></i></span></span>
      ${S.notifRead.has(n.id) ? '' : '<span class="notif-unread" aria-hidden="true"></span>'}</a>`).join('')
    : '<p class="small text-muted px-3 py-4 mb-0 text-center">No tienes notificaciones.</p>';
  $('#notifCount').hidden = !unread; $('#notifCount').textContent = unread;
  $('#notifBtn').setAttribute('aria-label', unread ? `Notificaciones, ${unread} ${unread === 1 ? 'nueva' : 'nuevas'}` : 'Notificaciones, sin nuevas');
  $('#markRead').disabled = !unread;
}
/* Lista de docentes de la pantalla de acceso: sale de DB.people, así cada docente nuevo aparece solo */
function renderDemoRoles() {
  const box = $('#demoDocentes'); if (!box) return;
  const list = docentes();
  $('#demoDocLabel').textContent = `Docentes (${list.length})`;
  box.innerHTML = list.map(p => `<button type="button" class="demo-role" data-demo="${p.dni}">
      <span class="avatar">${initials(p.n)}</span>
      <span class="min-w-0"><strong>${esc(p.n)}</strong><span>${esc(p.area)} · ${esc(p.sede)} · DNI <span class="tnum">${p.dni}</span></span></span>
      <i class="bi bi-arrow-right ms-auto text-muted" aria-hidden="true"></i>
    </button>`).join('');
}
function login(key) {
  const u = userOf(key); if (!u) return;
  const role = u.role;
  // Otro docente en el mismo equipo: su marcación y su alerta empiezan limpias (luego se recuperan de Firebase)
  if (role === 'docente' && S.user?.dni !== u.dni) { S.punch = { in: null, out: null, st: null, queued: false }; S.early = { resp: null }; loadPunchLocal(u.dni); }   // v4.7 · la marcación guardada en el celular vuelve aunque no haya conexión
  if (role === 'docente' && S.punch.queued) setTimeout(syncOffline, 1500);
  S.user = u;
  store.set('role', role === 'admin' ? 'admin' : u.dni);
  if (role === 'docente') store.set('lastDocente', u.dni);
  $('#login').hidden = true; $('#app').hidden = false;
  $('#uName').textContent = S.user.name; $('#uRole').textContent = S.user.short; $('#uChipSr').textContent = window.innerWidth < 576 ? `${S.user.name}, ${S.user.short}: menú de usuario` : ': menú de usuario'; $('#uAvatar').textContent = initials(S.user.name);
  $('#sbRole').textContent = S.user.roleLabel;
  $('#switchRole span').textContent = role === 'admin' ? 'Cambiar a vista Docente (demo)' : 'Cambiar a vista RR. HH. (demo)';
  S.notifRead = new Set(); renderNotifs();
  renderNav(); applyCollapsed();
  cloud.onRole(role);
  renderDemoRoles();
  if (!location.hash || !allowedHrefs(role).includes(location.hash)) location.hash = '#/inicio'; else route();
  if (S.qrLink) setTimeout(qrFromLink, 400);
}
/* QR leído con la cámara del celular (fuera del sistema): el enlace trae el código firmado */
function qrFromLink() {
  const L = S.qrLink; if (!L || !S.user) return;
  if (S.user.role !== 'docente') { toast('warning', 'Este QR es para los docentes', 'Sirve para que cada docente registre su entrada. Entra con la vista Docente para probarlo.'); return; }
  S.qrLink = null;
  $('#qrLinkNote')?.remove();
  if (Date.now() - L.at > 180000) { toast('warning', 'El QR escaneado ya venció', 'Vuelve a escanear el código que se ve ahora en la pantalla de la entrada.'); return; }
  const r = validateQR(L.token, false, L.at);
  if (!r.ok) { toast('danger', 'No se registró tu entrada', r.msg); return; }
  if (S.punch.in) { toast('info', `Ya registraste tu entrada a las ${S.punch.in}`, 'El QR de la entrada no registra la salida: usa el botón de Mi panel.'); return; }
  S.qrScan = { sede: r.sede, how: 'enlace', w: r.w };
  const go = () => registerPunch('qr');
  if (location.hash !== '#/inicio') { location.hash = '#/inicio'; setTimeout(go, 400); } else go();
}
function logout() {
  S.user = null; store.set('role', null);
  $('#app').hidden = true; $('#login').hidden = false;
  history.replaceState(null, '', location.pathname);
  $('#dni').value = ''; $('#pwd').value = ''; $('#loginError').hidden = true;
  $('#dni').focus();
}

/* ==========================================================================
   v4 · Accesibilidad adaptable (§46) y asistente de voz propio (§47)
   ========================================================================== */
const A11Y_DEF = { scale: 100, cvd: 'none', contrast: false, font: false, spacing: false, motion: false, links: false, focus: false, cursor: false, targets: false, guide: false, speakReplies: true, narrator: false };
S.a11y = { ...A11Y_DEF, ...store.get('a11y', {}) };
const SCALES = [{ v: 90, l: 'Pequeño' }, { v: 100, l: 'Normal' }, { v: 115, l: 'Grande' }, { v: 130, l: 'Muy grande' }, { v: 150, l: 'Máximo' }];
/* Paletas por tipo de daltonismo: [base, texto sobre base, texto (claro), texto (oscuro)].
   Criterio: separar los estados por el eje de color que cada tipo SÍ percibe y por claridad. */
const CVD = [
  { k: 'none', label: 'Visión típica', ico: 'eye', desc: 'Paleta Okabe-Ito: ya distingue los estados para la mayoría de tipos de daltonismo.', pct: 'Predeterminado' },
  { k: 'protan', label: 'Protanopía', ico: 'circle-half', desc: 'Poca sensibilidad al rojo: el rojo se ve oscuro y se confunde con marrón o verde.', pct: '≈ 1 % de los hombres',
    pal: { success: ['#0072B2', '#FFFFFF', '#005A8C', '#5CB3EA'], warning: ['#F0E442', '#000000', '#6B6100', '#F0E442'], danger: ['#B2541A', '#FFFFFF', '#8A3A0A', '#F09A66'] } },
  { k: 'deutan', label: 'Deuteranopía', ico: 'circle-half', desc: 'Poca sensibilidad al verde (el tipo más común): verde, rojo y naranja se confunden.', pct: '≈ 5 % de los hombres',
    pal: { success: ['#0072B2', '#FFFFFF', '#005A8C', '#5CB3EA'], warning: ['#F0E442', '#000000', '#6B6100', '#F0E442'], danger: ['#8C2D04', '#FFFFFF', '#8C2D04', '#E8946A'] } },
  { k: 'tritan', label: 'Tritanopía', ico: 'circle-half', desc: 'Poca sensibilidad al azul: azul y verde se confunden, igual que amarillo y rosado.', pct: 'Menos de 1 en 10 000',
    pal: { success: ['#00838F', '#FFFFFF', '#006770', '#4FC3CD'], warning: ['#F4A582', '#000000', '#9A3F1C', '#F7B99C'], danger: ['#B2182B', '#FFFFFF', '#B2182B', '#F08A96'] } },
  { k: 'achroma', label: 'Acromatopsia', ico: 'circle', desc: 'Sin percepción del color: los estados se distinguen por claridad, borde y símbolo.', pct: '≈ 1 en 30 000',
    pal: { success: ['#6B6B6B', '#FFFFFF', '#4A4A4A', '#C4C4C4'], warning: ['#D4D4D4', '#000000', '#5E5E5E', '#E0E0E0'], danger: ['#1A1A1A', '#FFFFFF', '#1A1A1A', '#FFFFFF'], info: ['#A3A3A3', '#000000', '#555555', '#BDBDBD'], early: ['#8A8A8A', '#000000', '#4F4F4F', '#B0B0B0'] } }
];
const A11Y_TOGGLES = [
  { g: 'Visión y lectura', ico: 'eyeglasses', items: [
    ['contrast', 'Alto contraste', 'Texto negro (o blanco en modo oscuro) y bordes más marcados.'],
    ['font', 'Fuente de lectura fácil', 'Atkinson Hyperlegible: letras que no se confunden (I, l, 1 · O, 0). Ayuda con baja visión y dislexia.'],
    ['spacing', 'Más espacio en el texto', 'Separa letras, palabras y líneas (criterio WCAG 1.4.12).'],
    ['guide', 'Guía de lectura', 'Una franja que sigue al cursor para no perder la línea.'] ] },
  { g: 'Navegación y motricidad', ico: 'hand-index', items: [
    ['targets', 'Botones y controles grandes', 'Áreas de toque de al menos 44 px: menos errores con temblor o en el celular.'],
    ['focus', 'Foco reforzado', 'Contorno grueso en el elemento activo al navegar con teclado.'],
    ['links', 'Subrayar enlaces', 'Los enlaces se reconocen sin depender del color.'],
    ['cursor', 'Cursor grande', 'Puntero más grande y con borde, fácil de seguir.'] ] },
  { g: 'Movimiento y voz', ico: 'soundwave', items: [
    ['narrator', 'Lector de pantalla de School HR', 'Dice en qué sección estás, lee lo que enfocas con Tab o tocas y lee los avisos. Atajo Alt + N.'],
    ['motion', 'Reducir animaciones', 'Quita transiciones y movimientos (vértigo, epilepsia fotosensible, distracción).'],
    ['speakReplies', 'El asistente responde en voz alta', 'Las respuestas del asistente de voz también se leen.'] ] }
];
const A11Y_PRESETS = {
  baja:   { label: 'Baja visión', ico: 'eyeglasses', set: { scale: 130, contrast: true, focus: true, cursor: true, links: true }, msg: 'Texto al 130 %, alto contraste, foco reforzado, enlaces subrayados y cursor grande.' },
  dalto:  { label: 'Daltonismo', ico: 'palette2', set: { cvd: 'deutan', links: true }, msg: 'Paleta para deuteranopía (la más común) y estados con borde de patrón. Puedes elegir otro tipo abajo.' },
  dislex: { label: 'Dislexia', ico: 'book', set: { font: true, spacing: true, guide: true }, msg: 'Fuente de lectura fácil, más espacio en el texto y guía de lectura.' },
  lector: { label: 'Ceguera · lector de pantalla', ico: 'ear', set: { narrator: true, focus: true, speakReplies: true }, msg: 'Lector de pantalla propio: anuncia la sección, lee lo que enfocas y los avisos. Usa Tab para avanzar y Alt + H para saltar entre títulos.' },
  motor:  { label: 'Motricidad', ico: 'hand-index-thumb', set: { targets: true, focus: true, motion: true }, msg: 'Controles grandes, foco reforzado y sin animaciones. Prueba también el asistente de voz.' }
};
const cvdOf = k => CVD.find(c => c.k === k) || CVD[0];

/* Hoja de estilo generada con las paletas de daltonismo (claro y oscuro) */
(function cvdStyles() {
  const css = CVD.filter(c => c.pal).map(c => {
    const L = [], D = [];
    Object.entries(c.pal).forEach(([s, [base, on, tl, td]]) => {
      const soft = c.k === 'achroma' ? 28 : 13;
      L.push(`--color-${s}:${base};--color-on-${s}:${on};--color-${s}-text:${tl};--color-${s}-icon:${tl};--color-${s}-soft:color-mix(in srgb,${base} ${soft}%,#FFFFFF);--color-${s}-border:color-mix(in srgb,${base} 55%,#FFFFFF);`);
      D.push(`--color-${s}-text:${td};--color-${s}-icon:${td};--color-${s}-soft:color-mix(in srgb,${base} 22%,var(--color-surface));--color-${s}-border:color-mix(in srgb,${base} 60%,var(--color-surface));`);
    });
    const ds = c.pal.danger[2];
    return `:root[data-cvd="${c.k}"]{${L.join('')}--color-danger-solid:${ds};--color-danger-hover:color-mix(in srgb,${ds} 78%,#000);}
:root[data-cvd="${c.k}"][data-bs-theme="dark"]{${D.join('')}}`;
  }).join('\n');
  const st = document.createElement('style'); st.id = 'cvdStyles'; st.textContent = css; document.head.appendChild(st);
})();

const live = (() => { const d = document.createElement('div'); d.className = 'visually-hidden'; d.setAttribute('aria-live', 'polite'); d.id = 'srLive'; document.body.appendChild(d); return msg => { d.textContent = ''; setTimeout(() => { d.textContent = msg; }, 40); }; })();
const guideEl = (() => { const g = document.createElement('div'); g.className = 'read-guide'; g.setAttribute('aria-hidden', 'true'); g.hidden = true; document.body.appendChild(g);
  addEventListener('mousemove', e => { if (!g.hidden) g.style.top = (e.clientY - g.offsetHeight / 2) + 'px'; }, { passive: true }); return g; })();
function ensureReadableFont() {
  if ($('#fontAtkinson')) return;
  const l = document.createElement('link'); l.id = 'fontAtkinson'; l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&display=swap';
  document.head.appendChild(l);
}
function applyA11y() {
  const r = document.documentElement, a = S.a11y;
  r.style.fontSize = a.scale === 100 ? '' : a.scale + '%';
  if (a.cvd === 'none') r.removeAttribute('data-cvd'); else r.setAttribute('data-cvd', a.cvd);
  ['contrast', 'font', 'spacing', 'motion', 'links', 'focus', 'cursor', 'targets'].forEach(k => r.classList.toggle('a11y-' + k, !!a[k]));
  if (a.font) ensureReadableFont();
  guideEl.hidden = !a.guide;
  if (typeof narr !== 'undefined' && !!a.narrator !== narr.isOn()) { if (a.narrator) narr.start(); else narr.stop(); }
  $$('[data-narr-toggle]').forEach(b => { b.setAttribute('aria-pressed', String(!!a.narrator)); b.classList.toggle('is-on', !!a.narrator); });
  store.set('a11y', a);
  $$('[data-a11y-scale]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.a11yScale === a.scale)));
  $$('[data-a11y-cvd]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.a11yCvd === a.cvd)));
  $$('input[data-a11y]').forEach(i => { i.checked = !!a[i.dataset.a11y]; });
  $$('[data-a11y-scale-label]').forEach(e => { e.textContent = a.scale + ' %'; });
  const n = a11yActiveCount(); $$('[data-a11y-count]').forEach(e => { e.textContent = n ? `${n} ajuste${n > 1 ? 's' : ''} activo${n > 1 ? 's' : ''}` : 'Sin ajustes'; });
}
const a11yActiveCount = () => Object.keys(A11Y_DEF).filter(k => k !== 'speakReplies' && S.a11y[k] !== A11Y_DEF[k]).length;
function setA11y(patch, opts = {}) {
  const prev = { ...S.a11y };
  Object.assign(S.a11y, patch); applyA11y();
  if (opts.toast) toast('success', opts.toast, opts.msg || '', { undo: () => { S.a11y = prev; applyA11y(); live('Cambio deshecho'); } });
  else if (opts.say) live(opts.say);
  return prev;
}
const stepScale = dir => { const i = SCALES.findIndex(s => s.v === S.a11y.scale); const j = Math.max(0, Math.min(SCALES.length - 1, (i < 0 ? 1 : i) + dir)); setA11y({ scale: SCALES[j].v }, { say: `Tamaño del texto: ${SCALES[j].l}, ${SCALES[j].v} %` }); return SCALES[j]; };

/* Controles globales (sirven en la página, en el menú rápido y por voz) */
document.addEventListener('click', e => {
  const sc = e.target.closest('[data-a11y-scale]'); if (sc) { const s = SCALES.find(x => x.v === +sc.dataset.a11yScale); setA11y({ scale: s.v }, { say: `Tamaño del texto: ${s.l}` }); }
  const st = e.target.closest('[data-a11y-step]'); if (st) stepScale(+st.dataset.a11yStep);
  const cv = e.target.closest('[data-a11y-cvd]'); if (cv) { const c = cvdOf(cv.dataset.a11yCvd); setA11y({ cvd: c.k }, { say: `Visión del color: ${c.label}` }); }
  const pr = e.target.closest('[data-a11y-preset]');
  if (pr) {
    const k = pr.dataset.a11yPreset;
    if (k === 'reset') setA11y({ ...A11Y_DEF, speakReplies: S.a11y.speakReplies }, { toast: 'Accesibilidad restablecida', msg: 'Volviste a los valores predeterminados.' });
    else { const p = A11Y_PRESETS[k]; setA11y(p.set, { toast: `Perfil «${p.label}» activado`, msg: p.msg }); }
  }
  if (e.target.closest('[data-voice-open]')) { e.preventDefault(); voice.open(); }
  if (e.target.closest('[data-narr-toggle]')) setA11y({ narrator: !S.a11y.narrator });
  if (e.target.closest('[data-read-page]')) { e.preventDefault(); readPage(); }
});
document.addEventListener('change', e => {
  const i = e.target.closest('input[data-a11y]'); if (!i) return;
  const item = A11Y_TOGGLES.flatMap(g => g.items).find(x => x[0] === i.dataset.a11y);
  setA11y({ [i.dataset.a11y]: i.checked }, { say: `${item[1]}: ${i.checked ? 'activado' : 'desactivado'}` });
});

/* Secciones de accesibilidad dentro de "Apariencia y accesibilidad" */
function a11ySections() {
  const sw = c => (c.pal ? ['success', 'warning', 'danger'].map(s => c.pal[s][0]) : ['#0072B2', '#E69F00', '#D55E00']);
  return `
    <section class="mb-5" id="a11y" aria-labelledby="h-a11y">
      <div class="section-title"><h2 id="h-a11y">Accesibilidad</h2><span class="small text-muted" data-a11y-count></span></div>
      <p class="small text-muted mb-3">Perfiles rápidos: activan varios ajustes a la vez. Después puedes afinarlos uno por uno. También puedes pedirlos por voz: «activa el modo dislexia».</p>
      <div class="preset-grid" role="group" aria-label="Perfiles de accesibilidad">
        ${Object.entries(A11Y_PRESETS).map(([k, p]) => `<button class="preset-card" data-a11y-preset="${k}"><span class="pc-ico" aria-hidden="true"><i class="bi bi-${p.ico}"></i></span><strong>${p.label}</strong><span class="desc">${p.msg.split(/[.:]/)[0]}</span></button>`).join('')}
        <button class="preset-card is-reset" data-a11y-preset="reset"><span class="pc-ico" aria-hidden="true"><i class="bi bi-arrow-counterclockwise"></i></span><strong>Restablecer</strong><span class="desc">Volver a los valores predeterminados</span></button>
      </div>
    </section>
    <section class="mb-5" id="a11y-texto" aria-labelledby="h-texto">
      <div class="section-title"><h2 id="h-texto">Tamaño del texto</h2><span class="small text-muted tnum" data-a11y-scale-label></span></div>
      <div class="scale-picker" role="group" aria-label="Tamaño del texto">
        ${SCALES.map(s => `<button data-a11y-scale="${s.v}"><span class="sp-a" style="font-size:${s.v / 100 * 1.05}rem" aria-hidden="true">A</span><span>${s.l}</span><span class="small text-muted tnum">${s.v} %</span></button>`).join('')}
      </div>
      <p class="scale-sample mt-3 mb-0">Así se verá el texto: «Registraste tu entrada a las 07:52. Llegaste a tiempo».</p>
      <p class="small text-muted mt-2 mb-0">Atajo: <kbd class="kbd">Alt</kbd> + <kbd class="kbd">+</kbd> / <kbd class="kbd">Alt</kbd> + <kbd class="kbd">−</kbd>. Todo el sistema se adapta, sin cortar textos ni desplazar la página hacia los lados.</p>
    </section>
    <section class="mb-5" id="a11y-color" aria-labelledby="h-color">
      <div class="section-title"><h2 id="h-color">Visión del color (daltonismo)</h2></div>
      <p class="small text-muted mb-3">Los estados nunca dependen solo del color: siempre llevan símbolo y texto (✓ ▲ ✕). Elige tu tipo y adaptamos la paleta a los colores que sí distingues, y añadimos bordes con patrón.</p>
      <div class="theme-grid cvd-grid" role="radiogroup" aria-label="Tipo de visión del color">
        ${CVD.map(c => `<button class="theme-card" role="radio" data-a11y-cvd="${c.k}">
          <div class="swatches" aria-hidden="true">${sw(c).map(h => `<i style="background:${h}"></i>`).join('')}</div>
          <strong>${c.label}</strong><span class="desc">${c.desc}</span><span class="tag mt-1">${c.pct}</span></button>`).join('')}
      </div>
      <div class="cvd-preview mt-3" aria-label="Vista previa de estados"><span class="small text-muted me-1">Vista previa:</span>${['puntual', 'tardanza', 'inasistencia', 'justificada', 'salida'].map(k => badge(k)).join('')}</div>
    </section>
    <section class="mb-5" id="a11y-ajustes" aria-labelledby="h-ajustes">
      <div class="section-title"><h2 id="h-ajustes">Más ajustes</h2></div>
      <div class="row g-4">
        ${A11Y_TOGGLES.map(g => `<div class="col-lg-4"><div class="card h-100"><div class="card-header"><h3 class="h3 mb-0"><i class="bi bi-${g.ico} me-2" aria-hidden="true"></i>${g.g}</h3></div><div class="card-body">
          ${g.items.map(([k, l, d]) => `<div class="form-check form-switch a11y-switch"><input class="form-check-input" type="checkbox" role="switch" id="a11y-${k}" data-a11y="${k}" aria-describedby="a11y-${k}-d"><label class="form-check-label fw-semibold" for="a11y-${k}">${l}</label><div class="small text-muted" id="a11y-${k}-d">${d}</div></div>`).join('')}
          ${g.g === 'Movimiento y voz' ? `<div class="d-flex flex-wrap gap-2 mt-3"><button class="btn btn-primary btn-sm" data-voice-open><i class="bi bi-mic" aria-hidden="true"></i> Abrir asistente de voz</button><button class="btn btn-outline-secondary btn-sm" data-read-page><i class="bi bi-volume-up" aria-hidden="true"></i> Leer esta página</button></div><p class="small text-muted mt-2 mb-0">Atajo del asistente: <kbd class="kbd">Alt</kbd> + <kbd class="kbd">V</kbd></p>` : ''}
        </div></div></div>`).join('')}
      </div>
    </section>`;
}
const cfgTabs = active => S.user?.role !== 'admin' ? '' : `<nav class="cfg-tabs mb-4" aria-label="Tipo de configuración">
  <a href="#/configuracion" ${active === 'inst' ? 'aria-current="page"' : ''}><i class="bi bi-building" aria-hidden="true"></i> Institución</a>
  <a href="#/apariencia" ${active === 'pers' ? 'aria-current="page"' : ''}><i class="bi bi-universal-access" aria-hidden="true"></i> Apariencia y accesibilidad</a></nav>`;

/* ---------- Lectura en voz alta (síntesis del navegador, sin servicios externos) ---------- */
const TTS = 'speechSynthesis' in window;
function speak(text, force = false) {
  if (!TTS || (!force && !S.a11y.speakReplies)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const vs = speechSynthesis.getVoices();
  u.voice = vs.find(v => /es[-_](PE|419|MX|US)/i.test(v.lang)) || vs.find(v => /^es/i.test(v.lang)) || null;
  u.lang = u.voice?.lang || 'es-PE'; u.rate = 1;
  speechSynthesis.speak(u);
}
function pageSummary() {
  const main = $('#main'); const h1 = $('h1', main)?.textContent.trim() || 'Inicio';
  const desc = $('.page-header p', main)?.textContent.trim() || '';
  const parts = $$('h2, .kpi, .stat, .smart-banner p.fw-semibold, .punch-result, .card-header h2', main).map(e => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean);
  let txt = [desc, ...parts].join('. ').replace(/\.\s*\./g, '.');
  if (txt.length > 650) txt = txt.slice(0, 650).replace(/[^.]*$/, '');
  return `Estás en ${h1}. ${txt}`;
}
function readPage() {
  if (!TTS) { toast('warning', 'Tu navegador no puede leer en voz alta', 'Prueba con Chrome, Edge o Safari actualizados.'); return; }
  const sel = String(getSelection() || '').trim();
  speak(sel || pageSummary(), true);
  toast('info', sel ? 'Leyendo el texto seleccionado' : 'Leyendo la página', 'Di «detente» o pulsa Esc para parar.');
}
addEventListener('keydown', e => { if (e.key === 'Escape' && TTS && speechSynthesis.speaking) speechSynthesis.cancel(); });

/* ---------- Asistente de voz propio ---------- */
const voice = (() => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, listening = false, panel = null, lastFocus = null;
  const PAGES = [
    { w: ['inicio', 'panel', 'principal', 'home'], h: '#/inicio', l: 'Inicio' },
    { w: ['mi asistencia', 'mis marcaciones', 'mis tardanzas'], h: '#/mi-asistencia', l: 'Mi asistencia', role: 'docente' },
    { w: ['horario'], h: r => r === 'admin' ? '#/horarios' : '#/mi-horario', l: 'Horario' },
    { w: ['pagos', 'boleta', 'sueldo', 'planilla'], h: r => r === 'admin' ? '#/planillas' : '#/mis-pagos', l: r => r === 'admin' ? 'Planillas' : 'Mis pagos' },
    { w: ['docentes', 'personal', 'profesores'], h: '#/personal/docentes', l: 'Docentes', role: 'admin' },
    { w: ['administrativos'], h: '#/personal/administrativos', l: 'Administrativos', role: 'admin' },
    { w: ['registro diario', 'asistencia de hoy', 'asistencia'], h: '#/asistencia/diario', l: 'Registro diario', role: 'admin' },
    { w: ['historial'], h: '#/asistencia/historial', l: 'Historial', role: 'admin' },
    { w: ['justificaciones', 'justificacion'], h: '#/asistencia/justificaciones', l: 'Justificaciones', role: 'admin' },
    { w: ['contratos', 'contrato'], h: '#/contratos', l: 'Contratos', role: 'admin' },
    { w: ['reemplazos', 'reemplazo'], h: '#/reemplazos', l: 'Reemplazos', role: 'admin' },
    { w: ['reportes', 'reporte'], h: '#/reportes', l: 'Reportes', role: 'admin' },
    { w: ['auditoria'], h: '#/auditoria', l: 'Auditoría', role: 'admin' },
    { w: ['accesibilidad', 'apariencia', 'preferencias', 'tamano de letra'], h: '#/apariencia', l: 'Apariencia y accesibilidad' },
    { w: ['configuracion', 'ajustes'], h: r => r === 'admin' ? '#/configuracion' : '#/apariencia', l: 'Configuración' },
    { w: ['perfil', 'mis datos'], h: '#/perfil', l: 'Mi perfil' }
  ];
  const SUGG = { admin: ['¿Quién faltó hoy?', '¿Quién tiene más tardanzas?', 'Ir a justificaciones', 'Buscar Rosa', 'Modo oscuro', 'Leer la página'],
                 docente: ['Registrar mi entrada', '¿Cuántas tardanzas tengo?', '¿Cuánto voy a cobrar?', '¿Cuánto me descuentan si falto mañana?', 'Activar el lector de pantalla', 'Leer la página'] };
  const val = (x, r) => typeof x === 'function' ? x(r) : x;
  function whenView(hash, sel, fn) {
    if (location.hash !== hash) location.hash = hash;
    let n = 0; const t = setInterval(() => { const el = sel ? $(sel) : $('#main h1'); if ((el && location.hash === hash && !$('#main .skeleton')) || ++n > 40) { clearInterval(t); if (el) fn(el); } }, 60);
  }
  function say(text, html) {
    log('bot', html || esc(text)); speak(text);
  }
  function log(who, html) {
    const l = $('#vpLog'); if (!l) return;
    l.insertAdjacentHTML('beforeend', `<div class="vp-msg vp-${who}"><span class="visually-hidden">${who === 'me' ? 'Tú' : 'Asistente'}: </span>${html}</div>`);
    const b = $('.vp-body', panel); b.scrollTop = l.lastElementChild.offsetTop - b.offsetTop - 8;
  }
  function state(s, txt) {
    if (!panel) return;
    panel.dataset.state = s; $('#vpState').textContent = txt;
    const m = $('#vpMic'); m.setAttribute('aria-pressed', String(s === 'listen')); m.setAttribute('aria-label', s === 'listen' ? 'Dejar de escuchar' : 'Hablar');
    $('#voiceBtn')?.classList.toggle('is-listening', s === 'listen');
  }

  /* Intérprete híbrido (§47.1):
     1) órdenes cortas → reglas + sinónimos (instantáneo, funciona sin internet);
     2) preguntas largas, con nombres de personas o que las reglas no entienden → IA (Gemini vía /api/asistente).
     Si la IA no está disponible, se vuelve a las reglas sin que la persona note la diferencia. */
  const NOMATCH = Symbol('nomatch');
  const clean = raw => norm(raw).replace(/[¿?¡!.,;:]/g, ' ').replace(/\s+/g, ' ').trim();
  /* Persona mencionada por nombre o apellido (≥ 4 letras), tolerante a tildes */
  const personIn = t => DB.people.find(p => norm(p.n).split(' ').some(w => w.length >= 4 && new RegExp(`(^| )${w}( |$)`).test(t)));
  async function handle(raw) {
    const t = clean(raw);
    if (!t) return;
    log('me', esc(raw));
    const words = t.split(' '), pm = personIn(t);
    const bareName = pm && words.length <= 3 && words.every(w => norm(pm.n).split(' ').includes(w));
    const complex = words.length > 5 || (pm && !bareName && !/^(busca|buscar|encuentra|encontrar|abre)/.test(t));
    if (complex && ai.available()) { if (await ai.ask(raw)) return; }
    if (rules(t, raw) !== NOMATCH) return;
    if (!complex && ai.available() && await ai.ask(raw)) return;
    say(`No entendí «${raw}»${ai.failed() ? ' y el asistente con IA no responde en este momento' : ''}. Prueba con «ir a ${S.user?.role === 'admin' ? 'reemplazos' : 'mi asistencia'}», «modo oscuro» o «lee la página». Di «ayuda» para ver todo lo que puedo hacer.`);
  }
  function rules(t, raw) {
    const role = S.user?.role, has = (...w) => w.some(x => t.includes(x));
    const off = has('desactiva', 'quita', 'apaga', 'sin ');
    if (has('ayuda', 'que puedo decir', 'que puedes hacer', 'comandos')) return say('Puedo llevarte a cualquier sección, registrar tu asistencia, responder sobre tus datos, cambiar el tamaño de la letra, el modo oscuro y los ajustes de accesibilidad, y leer la página en voz alta.',
      `Puedo: <ul class="mb-0 ps-3"><li>Llevarte a una sección: «ir a ${role === 'admin' ? 'reemplazos' : 'mis pagos'}»</li>${role === 'docente' ? '<li>«Registrar mi entrada» o «registrar mi salida»</li><li>«¿Cuántas tardanzas tengo?» · «¿Cuánto voy a cobrar?» · «¿Qué clase tengo ahora?»</li>' : '<li>«¿Quién faltó hoy?» · «¿Cuántas justificaciones hay?» · «Buscar Rosa»</li>'}<li>«Letra más grande» · «Modo oscuro» · «Alto contraste»</li><li>«Activa el modo daltonismo tritanopía» · «Modo dislexia» · «Restablecer accesibilidad»</li><li>«Activa el lector de pantalla» · «¿Dónde estoy?» · «Lee la página» · «Detente»</li><li>Preguntas libres, con IA: ${role === 'admin' ? '«¿Quién tiene más tardanzas este mes?» · «¿Cuándo vence el contrato de Rosa?»' : '«¿Cuánto me descuentan si falto mañana?» · «¿Qué días llegué tarde?»'}</li></ul>`);
    if (/^(para|detente|deten|callate|silencio|stop|basta)\b/.test(t) || has('deja de leer')) { TTS && speechSynthesis.cancel(); return log('bot', 'Listo, dejé de hablar.'); }
    if (has('cerrar asistente', 'cierra el asistente', 'adios', 'chau', 'gracias')) { say('De nada. Aquí estaré cuando me necesites.'); return setTimeout(close, 900); }
    if (has('lector', 'narrador', 'modo ciego', 'ceguera', 'no puedo ver')) { setA11y(off ? { narrator: false } : { narrator: true, focus: true }); return log('bot', off ? 'Lector de pantalla desactivado.' : 'Lector de pantalla activado. Usa Tab para avanzar.'); }
    if (has('donde estoy', 'en que seccion', 'en que pagina')) return say(pageSummary().split('.')[0] + '.');
    if (has('lee', 'leer', 'leeme', 'que dice')) { const s = pageSummary(); log('bot', 'Leyendo la página…'); return speak(s, true); }
    // Apariencia
    if (has('modo oscuro', 'tema oscuro', 'oscurece', 'modo noche')) { setLook('mode', off ? 'light' : 'dark'); return say(off ? 'Modo claro activado.' : 'Modo oscuro activado.'); }
    if (has('modo claro', 'tema claro', 'aclara')) { setLook('mode', 'light'); return say('Modo claro activado.'); }
    if (has('letra', 'texto', 'fuente', 'tamano') && has('grande', 'aumenta', 'agranda', 'sube', 'mas grande', 'amplia', 'zoom')) { const s = stepScale(+1); return say(`Texto en tamaño ${s.l.toLowerCase()}, ${s.v} por ciento.`); }
    if (has('letra', 'texto', 'fuente', 'tamano') && has('pequena', 'chica', 'reduce', 'disminuye', 'baja', 'mas pequena')) { const s = stepScale(-1); return say(`Texto en tamaño ${s.l.toLowerCase()}, ${s.v} por ciento.`); }
    if (has('letra normal', 'tamano normal', 'texto normal')) { setA11y({ scale: 100 }); return say('Texto en tamaño normal.'); }
    if (has('contraste')) { setA11y({ contrast: !off }); return say(off ? 'Alto contraste desactivado.' : 'Alto contraste activado.'); }
    if (has('dalton', 'protan', 'deuteran', 'tritan', 'acromat', 'blanco y negro', 'sin color', 'no distingo')) {
      if (off) { setA11y({ cvd: 'none' }); return say('Volví a la paleta estándar.'); }
      const k = has('protan') ? 'protan' : has('tritan', 'azul') ? 'tritan' : has('acromat', 'blanco y negro', 'sin color', 'gris') ? 'achroma' : 'deutan';
      setA11y({ cvd: k, links: true }); const c = cvdOf(k);
      return say(`Paleta para ${c.label} activada.${k === 'deutan' && !has('deuteran') ? ' Es el tipo más común; si es otro, dime protanopía, tritanopía o acromatopsia.' : ''}`);
    }
    if (has('dislexia', 'lectura facil')) { setA11y(off ? { font: false, spacing: false, guide: false } : A11Y_PRESETS.dislex.set); return say(off ? 'Modo dislexia desactivado.' : 'Modo dislexia activado: fuente de lectura fácil, más espacio y guía de lectura.'); }
    if (has('baja vision', 'veo poco', 'no veo bien')) { setA11y(A11Y_PRESETS.baja.set); return say('Perfil de baja visión activado: letra más grande, alto contraste y cursor grande.'); }
    if (has('motricidad', 'botones grandes', 'temblor')) { setA11y(A11Y_PRESETS.motor.set); return say('Perfil de motricidad activado: controles grandes y sin animaciones.'); }
    if (has('animacion', 'movimiento')) { setA11y({ motion: !off }); return say(off ? 'Animaciones activadas.' : 'Animaciones reducidas.'); }
    if (has('guia de lectura')) { setA11y({ guide: !off }); return say(off ? 'Guía de lectura desactivada.' : 'Guía de lectura activada.'); }
    if (has('restablece', 'reinicia', 'por defecto', 'predeterminad')) { setA11y({ ...A11Y_DEF, speakReplies: S.a11y.speakReplies }); return say('Restablecí todos los ajustes de accesibilidad.'); }
    // Docente: marcación y preguntas
    if (has('entrada', 'salida', 'marcar', 'marca mi', 'registra mi', 'registrar mi', 'llegue', 'ya llegue')) {
      if (role !== 'docente') return say('Registrar asistencia es una acción del docente. En RR. HH. puedes ver el registro diario: di «ir a registro diario».');
      const want = has('salida', 'me voy', 'salgo') ? 'salida' : 'entrada';
      return whenView('#/inicio', null, () => {
        const b = $('#punchBtn');
        if (!b) return say(S.punch.out ? 'Ya registraste tu entrada y tu salida de hoy.' : 'No encuentro el botón de marcación en este momento.');
        const isIn = /entrada/i.test(b.textContent);
        if ((want === 'entrada') !== isIn) return say(want === 'entrada' ? 'Tu entrada de hoy ya está registrada. Si quieres, di «registrar mi salida».' : 'Primero debes registrar tu entrada.');
        b.click(); setTimeout(() => { const r = $('#punchResult'); say(r ? r.innerText.replace(/\s+/g, ' ').replace(/Deshacer/g, '').trim().slice(0, 220) : `Solicité registrar tu ${want}.`); }, 900);
      });
    }
    if (role === 'docente') {
      const me = ME(), c = counts(historyFor(me, 20));
      if (has('tardanza', 'tarde')) return say(`En los últimos 20 días hábiles tienes ${c.tardanza || 0} ${c.tardanza === 1 ? 'tardanza' : 'tardanzas'}, ${c.inasistencia || 0} ${c.inasistencia === 1 ? 'inasistencia' : 'inasistencias'} y ${c.puntual || 0} días puntuales.`);
      if (has('falta', 'inasistencia', 'falte')) return say(`Tienes ${c.inasistencia || 0} ${c.inasistencia === 1 ? 'inasistencia' : 'inasistencias'} en los últimos 20 días hábiles. Puedes justificarlas desde Mi asistencia.`);
      if (has('cobrar', 'cobro', 'sueldo', 'neto', 'cuanto gano', 'descuento')) { const p = payroll(me); return say(`Tu pago neto estimado de este mes es ${money(p.neto)}. Descuentos: ${money(p.tard)} por tardanzas, ${money(p.falt)} por faltas y ${money(p.afp)} de AFP.`); }
      if (has('clase', 'que me toca', 'que tengo')) { say('Te muestro tu horario.'); return whenView('#/mi-horario', null, () => {}); }
    }
    if (role === 'admin') {
      if (has('falto', 'faltaron', 'falta', 'ausente', 'inasistencia', 'quien no vino', 'tardanzas de hoy', 'llegaron tarde', 'llego tarde')) {
        return whenView('#/asistencia/diario', '#adBody', body => {
          const rows = $$('tr', body).map(r => ({ n: $('strong', r)?.textContent || '', t: r.innerText }));
          const aus = rows.filter(r => /Inasistencia/i.test(r.t)).map(r => r.n), tar = rows.filter(r => /Tardanza/i.test(r.t)).map(r => r.n);
          say(`Hoy hay ${aus.length} ${aus.length === 1 ? 'inasistencia' : 'inasistencias'}${aus.length ? ': ' + aus.slice(0, 4).join(', ') : ''}, y ${tar.length} ${tar.length === 1 ? 'tardanza' : 'tardanzas'}${tar.length ? ': ' + tar.slice(0, 4).join(', ') : ''}.`);
        });
      }
      if (has('justificaciones pendientes', 'cuantas justificaciones', 'por aprobar', 'pendientes')) {
        const n = DB.justifs.filter(j => j.estado === 'pendiente').length;
        say(n ? `Hay ${n} ${n === 1 ? 'justificación pendiente' : 'justificaciones pendientes'}. Te llevo a revisarlas.` : 'Te llevo a justificaciones.');
        return whenView('#/asistencia/justificaciones', null, () => {});
      }
      const m = t.match(/^(busca|buscar|encuentra|encontrar|abre la ficha de)\s+(a\s+)?(.+)$/);
      if (m) return searchPerson(m[3]);
      // Un nombre suelto («jose», «rosa chavez») → abrir su búsqueda
      const pm = personIn(t);
      if (pm && t.split(' ').length <= 3) return searchPerson(raw.replace(/[¿?¡!.,;:]/g, '').trim());
    }
    // Navegación
    const p = PAGES.find(pg => pg.w.some(w => t.includes(w)) && (!pg.role || pg.role === role));
    if (p) {
      const h = val(p.h, role);
      if (!allowedHrefs(role).includes(h)) return say('Esa sección no está disponible para tu rol.');
      say(`Abriendo ${val(p.l, role)}.`); location.hash = h; return;
    }
    if (PAGES.some(pg => pg.w.some(w => t.includes(w)))) return say('Esa sección no está disponible para tu rol.');
    return NOMATCH;
  }
  function searchPerson(q) {
    S.filters.q = q; say(`Buscando «${q}» en docentes.`);
    return whenView('#/personal/docentes', null, () => { const i = $('#fq'); if (i) { i.value = q; i.dispatchEvent(new Event('input', { bubbles: true })); } });
  }

  /* ---- Asistente con IA (Gemini). La clave vive en Vercel, no en el navegador ---- */
  const ai = (() => {
    let off = !/^https?:$/.test(location.protocol); // abierto como archivo: no hay /api
    const hist = [];
    const AJ = { modo_oscuro: ['modo oscuro', 'modo claro'], modo_claro: ['modo claro', 'modo oscuro'], letra_mas_grande: ['letra mas grande'], letra_mas_pequena: ['letra mas pequena'], letra_normal: ['letra normal'],
      alto_contraste: ['alto contraste', 'quita alto contraste'], daltonismo_protanopia: ['daltonismo protanopia', 'quita daltonismo'], daltonismo_deuteranopia: ['daltonismo deuteranopia', 'quita daltonismo'],
      daltonismo_tritanopia: ['daltonismo tritanopia', 'quita daltonismo'], acromatopsia: ['daltonismo acromatopsia', 'quita daltonismo'], modo_dislexia: ['modo dislexia', 'desactiva dislexia'],
      perfil_baja_vision: ['baja vision'], perfil_motricidad: ['motricidad'], reducir_animaciones: ['reduce animacion', 'quita animacion'],
      guia_de_lectura: ['guia de lectura', 'quita guia de lectura'], lector_de_pantalla: ['activa el lector', 'desactiva el lector'], restablecer_accesibilidad: ['restablece'] };
    const pct = (a, b) => b ? Math.round(a * 100 / b) : 0;
    const pdesc = p => { const c = counts(historyFor(p, 20)), pay = payroll(p), ct = DB.contracts.find(x => x.pid === p.id);
      return `${p.n} (${p.id}, DNI ${p.dni}, ${p.tipo}, ${p.area}, ${p.sede}) · hoy: ${p.st || 'sin marcar'}${p.in ? ', entrada ' + p.in : ''}${p.out ? ', salida ' + p.out : ''} · últimos 20 días hábiles: ${c.puntual || 0} puntuales, ${c.tardanza || 0} tardanzas, ${c.inasistencia || 0} inasistencias, ${c.justificada || 0} justificadas, ${c.salida || 0} salidas anticipadas (puntualidad ${pct(c.puntual || 0, 20)} %) · básico ${money(p.basico)}, neto estimado ${money(pay.neto)} (desc. tardanzas ${money(pay.tard)}, faltas ${money(pay.falt)}, AFP ${money(pay.afp)})${ct ? ` · contrato ${ct.tipo} hasta ${fmtDate(ct.fin)} (${contractState(ct).txt})` : ''}`; };
    function context() {
      const role = S.user.role, hoy = TODAY.toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      const head = `Hoy es ${hoy}. Horario laboral ${SCHEDULE_START}–${SCHEDULE_END}. Descuentos: tardanza ${money(DESC_TARD)} c/u, inasistencia = 1/30 del básico, AFP 13 %. Sección abierta: ${$('#main h1')?.textContent || location.hash}.`;
      if (role === 'docente') {
        const me = ME(), h = historyFor(me, 20);
        return `${head}\nUSUARIO (docente): ${pdesc(me)}\nDetalle de sus últimos 20 días: ${h.map(d => `${d.fecha} ${d.st}${d.in ? ' ' + d.in : ''}`).join('; ')}\nSus justificaciones: ${DB.justifs.filter(j => j.n === me.n).map(j => `${j.id} ${j.fecha} ${j.tipo} «${j.motivo}» ${j.estado}`).join('; ') || 'ninguna'}\nReemplazos asignados a él: ${DB.replacements.filter(r => r.asignado === me.n).map(r => `${r.curso} ${r.fecha} ${r.hora}`).join('; ') || 'ninguno'}`;
      }
      return `${head}\nUSUARIA: ${S.user.name} (RR. HH.)\nPERSONAL:\n${DB.people.map(pdesc).join('\n')}\nJUSTIFICACIONES:\n${DB.justifs.map(j => `${j.id} · ${j.n} · ${j.fecha} · ${j.tipo} · «${j.motivo}» · ${j.estado}${j.adj ? ' · adjunto ' + j.adj : ''}`).join('\n')}\nREEMPLAZOS:\n${DB.replacements.map(r => `${r.id} · falta ${r.ausente} · ${r.curso} · ${r.fecha} ${r.hora} · ${r.sede} · ${r.estado}${r.asignado ? ' → ' + r.asignado : ''}`).join('\n')}`;
    }
    function run(a) {
      const role = S.user.role, g = a.args || {};
      if (a.nombre === 'navegar' && allowedHrefs(role).includes(g.seccion)) { location.hash = g.seccion; return true; }
      if (a.nombre === 'buscar_persona' && role === 'admin' && g.nombre) { searchPerson(String(g.nombre).slice(0, 60)); return true; }
      if (a.nombre === 'registrar_marcacion' && role === 'docente') { rules(clean(`registrar mi ${g.tipo === 'salida' ? 'salida' : 'entrada'}`), ''); return true; }
      if (a.nombre === 'leer_pagina') { rules('lee la pagina', ''); return true; }
      if (a.nombre === 'ajustar_accesibilidad' && AJ[g.ajuste]) { const [on, offP] = AJ[g.ajuste]; rules(clean(g.activar === false && offP ? offP : on), ''); return true; }
      return false;
    }
    let failed = false;
    async function ask(raw) {
      failed = false;
      state('think', 'Pensando…');
      log('bot', '<span class="vp-typing" aria-label="Pensando"><i></i><i></i><i></i></span>');
      const bubble = $('#vpLog').lastElementChild;
      try {
        const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 22000);
        const r = await fetch('/api/asistente', { method: 'POST', signal: ctrl.signal, headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ texto: raw.slice(0, 300), rol: S.user.role, contexto: context().slice(0, 12000), historial: hist.slice(-8), secciones: allowedHrefs(S.user.role) }) });
        clearTimeout(timer);
        bubble.remove();
        if (r.status === 404 || r.status === 405 || r.status === 503) { off = true; return false; } // sin función desplegada o sin clave
        const d = await r.json().catch(() => ({}));
        if (!r.ok) { if (r.status === 429) { say(d.error || 'Demasiadas consultas. Espera un minuto.'); return true; } failed = true; if (d.gemini) console.warn('Asistente IA · Gemini:', d.gemini); return false; }
        const acted = (d.acciones || []).map(run).some(Boolean);
        const txt = String(d.texto || '').trim();
        if (txt) log('bot', `${esc(txt)}<span class="vp-ai-tag" aria-hidden="true"><i class="bi bi-stars"></i> IA</span>`), speak(txt);
        if (!txt && !acted) return false;
        hist.push({ r: 'user', t: raw }, { r: 'model', t: txt || '(acción realizada)' });
        return true;
      } catch (_) { bubble?.remove(); failed = true; return false; }
      finally { state('idle', 'Toca el micrófono y habla'); }
    }
    return { ask, failed: () => failed, available: () => !off && navigator.onLine !== false };
  })();

  function build() {
    panel = document.createElement('section');
    panel.className = 'voice-panel'; panel.id = 'voicePanel'; panel.hidden = true;
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'false'); panel.setAttribute('aria-labelledby', 'vpTitle');
    panel.innerHTML = `
      <div class="vp-head"><span class="vp-badge" aria-hidden="true"><i class="bi bi-stars"></i></span><div class="flex-grow-1"><h2 id="vpTitle" class="h3 mb-0">Asistente de voz</h2><span class="small text-muted">Propio de School HR · Alt + V</span></div>
        <button class="btn btn-ghost btn-icon" id="vpClose" aria-label="Cerrar asistente"><i class="bi bi-x-lg"></i></button></div>
      <div class="vp-body">
        <div class="vp-mic-wrap"><button class="vp-mic" id="vpMic" aria-pressed="false" aria-label="Hablar"><i class="bi bi-mic-fill" aria-hidden="true"></i></button>
          <p class="vp-state mb-0" id="vpState" role="status">Toca el micrófono y habla</p><p class="small text-muted mb-0 text-center" id="vpInterim" aria-hidden="true"></p></div>
        ${SR ? '' : '<div class="alert alert-sys-info small mb-2"><span class="a-ico" aria-hidden="true">i</span><span>Este navegador no reconoce la voz. Usa Chrome o Edge, o escribe la orden abajo: funciona igual.</span></div>'}
        <div class="vp-log" id="vpLog" aria-live="polite"></div>
        <div class="vp-sugg" id="vpSugg" role="group" aria-label="Sugerencias"></div>
      </div>
      <form class="vp-form" id="vpForm"><label class="visually-hidden" for="vpInput">Escribe una orden</label><input id="vpInput" class="form-control" autocomplete="off" placeholder="O escribe: «ir a mis pagos»"><button class="btn btn-primary btn-icon" aria-label="Enviar"><i class="bi bi-send"></i></button></form>`;
    document.body.appendChild(panel);
    $('#vpClose').onclick = close;
    $('#vpMic').onclick = () => listening ? stop() : listen();
    $('#vpForm').onsubmit = e => { e.preventDefault(); const v = $('#vpInput').value; $('#vpInput').value = ''; handle(v); };
    $('#vpSugg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) handle(b.textContent); });
    panel.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  }
  function listen() {
    if (!SR) { state('idle', 'Escribe tu orden abajo'); $('#vpInput').focus(); return; }
    TTS && speechSynthesis.cancel();
    rec = new SR(); rec.lang = 'es-PE'; rec.interimResults = true; rec.maxAlternatives = 1; rec.continuous = false;
    rec.onstart = () => { listening = true; state('listen', 'Escuchando… habla ahora'); };
    rec.onresult = e => {
      const r = e.results[e.results.length - 1]; const txt = r[0].transcript;
      $('#vpInterim').textContent = r.isFinal ? '' : txt;
      if (r.isFinal) { state('idle', 'Procesando…'); handle(txt); }
    };
    rec.onerror = e => {
      const M = { 'not-allowed': 'Necesito permiso para usar el micrófono. Actívalo en el candado de la barra de direcciones.', 'service-not-allowed': 'Necesito permiso para usar el micrófono.', 'no-speech': 'No te escuché. Toca el micrófono e inténtalo de nuevo.', 'audio-capture': 'No encuentro un micrófono conectado.', network: 'El reconocimiento de voz necesita internet. Mientras tanto, escribe la orden abajo.' };
      log('bot', esc(M[e.error] || 'No pude escucharte. Escribe la orden abajo.'));
    };
    rec.onend = () => { listening = false; if (panel.dataset.state !== 'think') state('idle', 'Toca el micrófono y habla'); $('#vpInterim').textContent = ''; };
    try { rec.start(); } catch (_) { /* ya estaba escuchando */ }
  }
  function stop() { rec?.stop(); }
  function open(startListening = false) {
    if (!S.user) return;
    if (!panel) build();
    lastFocus = document.activeElement;
    $('#vpSugg').innerHTML = SUGG[S.user.role].map(s => `<button type="button" class="chip">${s}</button>`).join('');
    if (!$('#vpLog').children.length) log('bot', `Hola, ${esc(S.user.name.split(' ')[0])}. ¿En qué te ayudo? Puedes hablar o escribir. Di «ayuda» para ver ejemplos.`);
    panel.hidden = false; $('#voiceBtn')?.setAttribute('aria-expanded', 'true');
    (startListening && SR ? listen() : $('#vpMic').focus());
  }
  function close() {
    if (!panel || panel.hidden) return;
    stop(); panel.hidden = true; $('#voiceBtn')?.setAttribute('aria-expanded', 'false');
    (lastFocus && document.contains(lastFocus) ? lastFocus : $('#voiceBtn'))?.focus();
  }
  return { open, close, handle, toggle: () => (panel && !panel.hidden ? close() : open(true)), supported: !!SR };
})();
addEventListener('keydown', e => {
  if (!S.user || !e.altKey || e.ctrlKey || e.metaKey) return;
  const k = e.key.toLowerCase();
  if (k === 'v') { e.preventDefault(); voice.toggle(); }
  if (k === '+' || k === '=') { e.preventDefault(); stepScale(+1); }
  if (k === '-') { e.preventDefault(); stepScale(-1); }
});


/* ---------- Lector de pantalla de School HR (§48) ----------
   Anuncia la sección al navegar, lee el elemento enfocado (nombre, tipo y estado),
   los avisos y el texto que se toca. Apagado por defecto para no hablar encima de NVDA/JAWS. */
const narr = (() => {
  let on = false, lastEl = null, lastDialog = null, cap = null, capTimer = null, routeAt = 0, tipShown = false;
  const txt = el => (el?.innerText || el?.textContent || '').replace(/\s+/g, ' ').trim();
  const visible = el => !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length));
  const textNoButtons = el => { let t = (el.innerText || '').replace(/\n+/g, '. ').replace(/\s+/g, ' '); el.querySelectorAll('button').forEach(b => { const bt = txt(b); if (bt) t = t.replace(bt, ''); }); return t.replace(/(\.\s*){2,}/g, '. ').trim(); };
  function nameOf(el) {
    const al = el.getAttribute('aria-label'); if (al) return al;
    const lb = el.getAttribute('aria-labelledby'); if (lb) return lb.split(/\s+/).map(id => txt(document.getElementById(id))).join(' ');
    if (el.id) { const l = document.querySelector(`label[for="${CSS.escape(el.id)}"]`); if (l) return txt(l).replace(/\*/g, ''); }
    const wrap = el.closest('label'); if (wrap) return txt(wrap);
    if (el.tagName === 'IMG') return el.alt || 'imagen';
    return txt(el) || el.placeholder || el.title || '';
  }
  function roleOf(el) {
    const r = el.getAttribute('role'), tag = el.tagName.toLowerCase(), type = (el.getAttribute('type') || '').toLowerCase();
    const R = { switch: 'interruptor', radio: 'opción', checkbox: 'casilla', tab: 'pestaña', menuitem: 'opción de menú', option: 'opción', link: 'enlace', button: 'botón', dialog: 'diálogo', combobox: 'cuadro combinado' };
    if (r && R[r]) return R[r];
    if (/^h[1-6]$/.test(tag)) return 'título de nivel ' + tag[1];
    if (tag === 'input') return { checkbox: 'casilla', radio: 'opción', search: 'campo de búsqueda', email: 'campo de correo', password: 'campo de contraseña', file: 'botón para subir archivo', color: 'selector de color', date: 'campo de fecha', time: 'campo de hora', number: 'campo numérico', tel: 'campo de teléfono', submit: 'botón', range: 'control deslizante' }[type] || 'campo de texto';
    return { a: 'enlace', button: 'botón', select: 'lista desplegable', textarea: 'área de texto', summary: 'botón desplegable', tr: 'fila', td: 'celda', img: 'imagen' }[tag] || '';
  }
  function stateOf(el) {
    const s = [], a = n => el.getAttribute(n), tag = el.tagName;
    if (a('aria-current') && a('aria-current') !== 'false') s.push('actual');
    if (a('aria-pressed') === 'true' || a('aria-checked') === 'true' || (el.type === 'radio' && el.checked)) s.push('seleccionado');
    if (el.type === 'checkbox') s.push(a('role') === 'switch' ? (el.checked ? 'activado' : 'desactivado') : (el.checked ? 'marcada' : 'sin marcar'));
    if (a('aria-expanded')) s.push(a('aria-expanded') === 'true' ? 'expandido' : 'contraído');
    if (tag === 'SUMMARY') s.push(el.parentElement.open ? 'expandido' : 'contraído');
    if (el.required || a('aria-required') === 'true') s.push('obligatorio');
    if (el.disabled || a('aria-disabled') === 'true') s.push('no disponible');
    if ((tag === 'INPUT' && !/checkbox|radio|file|color|submit|button|range/.test(el.type)) || tag === 'TEXTAREA') s.push(el.value ? (el.type === 'password' ? 'con contenido oculto' : 'contiene ' + el.value.slice(0, 80)) : 'vacío');
    if (tag === 'SELECT') s.push('elegido: ' + (el.selectedOptions[0]?.text || 'ninguno'));
    if (a('aria-invalid') === 'true') {
      const err = (a('aria-describedby') || '').split(/\s+/).map(id => document.getElementById(id)).find(e => e && /Err$|invalid-feedback/.test(e.id + ' ' + e.className) && visible(e));
      s.push('con error' + (err ? ': ' + txt(err) : ''));
    }
    const help = (a('aria-describedby') || '').split(/\s+/).map(id => document.getElementById(id)).find(e => e && /Help$|-d$/.test(e.id));
    if (help && txt(help).length < 140) s.push(txt(help));
    const kb = a('aria-keyshortcuts'); if (kb) s.push('atajo ' + kb.replace(/Control/g, 'Control').replace(/\+/g, ' más '));
    return s;
  }
  function rowContext(el) {
    const tr = el.closest('tbody tr'); if (!tr || el === tr) return '';
    const cells = [...tr.children].slice(0, 4).map(td => { const c = td.cloneNode(true); c.querySelectorAll('button, input, .visually-hidden').forEach(x => x.remove()); return txt(c); }).filter(Boolean);
    return cells.length ? 'en la fila: ' + cells.join(', ').slice(0, 140) : '';
  }
  const describe = el => [nameOf(el).slice(0, 180), roleOf(el), ...stateOf(el), rowContext(el)].filter(Boolean).join(', ');
  function caption(t, idle = false) {
    if (!cap) { cap = document.createElement('div'); cap.className = 'narr-caption'; cap.setAttribute('aria-hidden', 'true'); document.body.appendChild(cap); }
    cap.classList.toggle('is-idle', idle);
    cap.innerHTML = `<span class="nc-tag"><i class="bi bi-ear"></i> Lector</span><span class="nc-text">${esc(t)}</span>`;
    cap.hidden = false;
    clearTimeout(capTimer); if (!idle) capTimer = setTimeout(() => on && caption('Activo · Tab para avanzar · Alt + L dónde estoy · Alt + N apagar', true), 7000);
  }
  function say(t) { if (!on || !t) return; t = t.replace(/[✓▲✕◆◀›→]/g, ' ').replace(/\s+([,.])/g, '$1').replace(/\s+/g, ' ').replace(/^[\s.,·]+/, '').trim(); speak(t, true); caption(t); }
  function where(full = true) {
    const h1 = $('#main h1'), d = $('#main .page-header p');
    const secs = $$('#main h2').filter(visible).map(txt).filter(Boolean);
    let t = `Estás en ${h1 ? txt(h1) : 'Inicio'}.`;
    if (full && d) t += ' ' + txt(d).replace(/\.$/, '') + '.';
    if (secs.length) t += ` Tiene ${secs.length} ${secs.length === 1 ? 'sección' : 'secciones'}: ${secs.slice(0, 6).join(', ')}.`;
    return t;
  }
  let lastHash = '';
  function onRoute() {
    if (!on) return;
    routeAt = Date.now();
    const same = location.hash === lastHash; lastHash = location.hash;
    if (same) {   // misma pantalla redibujada (p. ej., tras marcar): leer solo el resultado
      setTimeout(() => { const r = $$('#main [aria-live="assertive"], #main [role="alert"]').find(x => txt(x)); if (r) say(textNoButtons(r)); }, 150);
      return;
    }
    setTimeout(() => say(where() + (tipShown ? '' : ' Usa Tab para avanzar, Alt + H para saltar entre títulos y Alt + L para saber dónde estás.')), 120);
    tipShown = true;
  }
  function headings(dir) {
    const list = $$('#main h1, #main h2, #main h3').filter(visible);
    if (!list.length) return;
    const cur = document.activeElement;
    let i;
    if (dir > 0) { i = list.findIndex(h => h !== cur && cur && (cur.compareDocumentPosition(h) & Node.DOCUMENT_POSITION_FOLLOWING)); if (i < 0) i = 0; }
    else { const prev = list.filter(h => h !== cur && cur && (cur.compareDocumentPosition(h) & Node.DOCUMENT_POSITION_PRECEDING)); i = prev.length ? list.indexOf(prev.at(-1)) : list.length - 1; }
    const h = list[i]; if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1');
    h.focus(); h.scrollIntoView({ block: 'center', behavior: S.a11y.motion ? 'auto' : 'smooth' });
  }
  document.addEventListener('focusin', e => {
    if (!on) return;
    const el = e.target; if (el === lastEl || el === document.body) return; lastEl = el;
    if (el.tagName === 'H1' && Date.now() - routeAt < 600) return;     // ya se anunció la sección
    const dlg = el.closest('[role="dialog"], .modal, .offcanvas, .dropdown-menu');
    let pre = '';
    if (dlg !== lastDialog) { lastDialog = dlg; if (dlg) { const t = dlg.getAttribute('aria-label') || txt($('.modal-title, .offcanvas-title, h2, h3', dlg)); pre = dlg.classList.contains('dropdown-menu') ? 'Menú abierto. ' : `Diálogo${t ? ': ' + t : ''}. `; } }
    say(pre + describe(el));
  });
  // Tocar o hacer clic en un texto (no interactivo) lo lee: útil en celular y para baja visión
  document.addEventListener('click', e => {
    if (!on || e.target.closest('a, button, input, select, textarea, label, summary, [role="button"], [role="switch"], .voice-panel, .narr-caption')) return;
    const b = e.target.closest('h1, h2, h3, h4, p, li, td, th, dt, dd, .status-badge, .card-header, .kpi, .stat, .tag, .chip');
    if (b && $('#app').contains(b)) say(txt(b).slice(0, 320));
  });
  new MutationObserver(ms => {
    if (!on) return;
    ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1 && n.classList.contains('toast')) setTimeout(() => { const t = textNoButtons(n); if (t) say('Aviso: ' + t); }, 60); }));
  }).observe($('#toasts'), { childList: true });
  let liveTimer = null;
  new MutationObserver(ms => {
    if (!on || Date.now() - routeAt < 900) return;
    const reg = ms.map(m => (m.target.nodeType === 1 ? m.target : m.target.parentElement)?.closest('[aria-live], [role="status"], [role="alert"]')).find(r => r && r.id !== 'toasts' && !r.closest('#toasts, #vpLog, .narr-caption'));
    if (!reg) return;
    clearTimeout(liveTimer);
    liveTimer = setTimeout(() => { const t = textNoButtons(reg); if (t && t.length > 2) say(t.slice(0, 300)); }, 250);
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
  function start() {
    if (on) return; on = true; lastEl = document.activeElement;
    say('Lector de pantalla de School HR activado. ' + (S.user ? where(false) : '') + ' Tab para avanzar, Alt + H para títulos, Alt + L para saber dónde estás, Escape para callar y Alt + N para desactivar.');
    tipShown = true; $('#narrBtn')?.setAttribute('aria-pressed', 'true');
  }
  function stop() {
    if (!on) return; speak('Lector desactivado.', true); on = false; clearTimeout(capTimer);
    if (cap) { cap.innerHTML = '<span class="nc-tag"><i class="bi bi-ear"></i> Lector</span><span class="nc-text">Desactivado</span>'; setTimeout(() => { if (!on) cap.hidden = true; }, 1600); }
  }
  return { start, stop, onRoute, headings, isOn: () => on, where: () => say(where()), readPage: () => say(pageSummary()) };
})();
addEventListener('keydown', e => {
  if (!S.user || !e.altKey || e.ctrlKey || e.metaKey) return;
  const k = e.key.toLowerCase();
  if (k === 'n') { e.preventDefault(); setA11y({ narrator: !S.a11y.narrator }); }
  if (!S.a11y.narrator) return;
  if (k === 'l') { e.preventDefault(); narr.where(); }
  if (k === 'r') { e.preventDefault(); narr.readPage(); }
  if (k === 'h') { e.preventDefault(); narr.headings(e.shiftKey ? -1 : 1); }
});

V['#/asistencia/qr'] = kioskView;   // v4.1 · pantalla del QR de la entrada (se registra cuando V ya existe)

/* ---------- v4.3 · Sincronización en la nube (Firebase Firestore) (§49) ----------
   Comparte entre dispositivos: datos del colegio (sedes y zonas), marcaciones del día y alertas tempranas.
   Si Firebase no carga, el sistema sigue funcionando solo en el dispositivo. */
const FB_CONFIG = { apiKey: 'AIzaSyAtc_PcYfi8jCken_uuQs5Pvy0RnM8GQbY', authDomain: 'school-hr-sanjose.firebaseapp.com', projectId: 'school-hr-sanjose', storageBucket: 'school-hr-sanjose.firebasestorage.app', messagingSenderId: '671708431184', appId: '1:671708431184:web:9a880b9b02e9912f3ea255' };
const FB_V = '10.14.1';
S.cloud = 'off';
const cloud = (() => {
  let db = null, ready = null, unsubs = [], first = {};
  const CLIENT = Math.random().toString(36).slice(2, 10);
  const root = () => db.collection('escuelas').doc('sanjose');
  const today = () => isoD(TODAY);
  const setState = st => { S.cloud = st; updateNet(); };
  function start() {
    if (ready) return ready;
    setState('connecting');
    ready = (async () => {
      for (const m of ['app', 'auth', 'firestore']) await loadScript(`https://www.gstatic.com/firebasejs/${FB_V}/firebase-${m}-compat.js`);
      if (!firebase.apps.length) firebase.initializeApp(FB_CONFIG);
      // v4.7 · Firestore guarda en el celular (IndexedDB) lo que no pudo enviar y lo envía solo al reconectar (§50)
      db = firebase.firestore();
      try { await db.enablePersistence({ synchronizeTabs: false }); } catch (_) { /* otra pestaña ya la usa o no hay IndexedDB: sigue sin caché (la marcación igual vive en localStorage) */ }
      if (S.forceOffline) { netOn = false; await db.disableNetwork().catch(() => {}); }
      // Sin internet se reutiliza la sesión anónima ya guardada; solo se crea una nueva si no existe
      const user = await new Promise(ok => { const off = firebase.auth().onAuthStateChanged(u => { off(); ok(u); }); });
      if (!user) await firebase.auth().signInAnonymously();
      watchSchool();
      setState('on');
      return true;
    })().catch(e => { console.warn('Nube no disponible:', e?.message || e); setState('error'); ready = null; return false; });
    return ready;
  }
  const quiet = () => !!document.querySelector('.modal.show, .offcanvas.show');
  const rerender = hashes => { if (hashes.includes(location.hash) && !quiet()) route(); };

  /* Configuración del colegio: RR. HH. guarda en un equipo y llega a todos */
  function watchSchool() {
    unsubs.push(root().onSnapshot(snap => {
      // v4.7 · con caché local llega primero la copia guardada y luego la del servidor: ninguna de las dos es "un cambio de otro equipo"
      const fromServer = !snap.metadata.fromCache;
      const isFirst = !first.school || (fromServer && !first.srv); first.school = true; if (fromServer) first.srv = true;
      const d = snap.data(); if (!d?.school || d.by === CLIENT) return;
      if (JSON.stringify({ ...d.school, logo: '' }) === JSON.stringify({ ...S.school, logo: '' })) return;
      const logo = S.school.logo;
      S.school = { ...S.school, ...d.school, logo: d.school.logo || logo };
      try { store.set('school', S.school); } catch (_) { /* almacenamiento lleno */ }
      applySchool(); S.geo.at = 0;
      if (isFirst) { if (S.user) rerender(['#/inicio']); return; }
      if (S.user) { toast('info', 'Configuración actualizada', 'RR. HH. guardó cambios del colegio desde otro dispositivo.'); rerender(['#/inicio', '#/asistencia/qr']); }
    }, () => setState('error')));
    first.school = false;
  }
  async function pushSchool() {
    if (!(await start())) return;
    const school = JSON.parse(JSON.stringify(S.school));
    if ((school.logo || '').length > 250000) school.logo = '';   // Firestore admite hasta 1 MB por documento
    await root().set({ school, updatedAt: Date.now(), by: CLIENT }).catch(() => toast('warning', 'No se pudo sincronizar la configuración', 'Se guardó en este dispositivo. Revisa tu conexión.'));
  }

  /* Marcaciones y alertas del docente → RR. HH. las ve al instante */
  async function pushPunch() {
    savePunchLocal();   // v4.7 · primero en el celular: sobrevive a cerrar la app sin conexión
    if (S.punch.queued) return;   // sin conexión: sale del celular solo después de validar su prueba (syncOffline)
    if (!(await start())) return;
    const me = ME(), P = S.punch, id = `${today()}_${me.dni}`;
    const ref = root().collection('marcaciones').doc(id);
    if (!P.in) return ref.delete().catch(() => {});
    const v = P.verif ? { estado: P.verif.estado, metodo: P.verif.metodo || '', senales: (P.verif.senales || []).map(s => ({ ok: !!s.ok, txt: String(s.txt) })), ...(P.verif.off ? { off: P.verif.off } : {}) } : null;
    return ref.set({ dni: me.dni, n: me.n, fecha: today(), in: P.in || '', out: P.out || '', st: P.st || '', late: P.late || 0, verif: v, at: Date.now() }).catch(() => {});
  }
  async function pushAlert(resp) {
    if (!(await start())) return;
    const me = ME(), ref = root().collection('alertas').doc(`${today()}_${me.dni}`);
    if (!resp) return ref.delete().catch(() => {});
    return ref.set({ dni: me.dni, n: me.n, fecha: today(), resp, clase: firstClass(me), hora: '08:00', at: Date.now() }).catch(() => {});
  }
  function watchAdmin() {
    const mk = root().collection('marcaciones').where('fecha', '==', today()).onSnapshot(qs => {
      const init = !first.mk; first.mk = true; let changed = false;
      qs.docChanges().forEach(ch => {
        const d = ch.doc.data(), p = DB.people.find(x => x.dni === d.dni); if (!p) return;
        if (ch.type === 'removed') { p.in = ''; p.out = ''; p.st = 'pendiente'; p.verif = null; changed = true; return; }
        const wasIn = p.in, wasOut = p.out;
        p.in = d.in; p.out = d.out; p.st = d.st || p.st; p.verif = d.verif; changed = true;
        if (!init && d.in && d.in !== wasIn) toast(d.st === 'tardanza' ? 'warning' : 'success', `${d.n} registró su entrada · ${d.in}`, `${ST[d.st]?.txt || ''}${d.verif ? ' · ' + VERIF[d.verif.estado]?.txt : ''} · ${d.verif?.off?.in ? `marcada sin conexión, ${offLag(d.verif.off.in.demora)}` : 'desde su celular'}`, { action: { label: 'Ver registro', run: () => { location.hash = '#/asistencia/diario'; } } });
        else if (!init && d.out && d.out !== wasOut) toast('info', `${d.n} registró su salida · ${d.out}`, ST[d.st]?.txt || '');
      });
      if (changed && !init) rerender(['#/inicio', '#/asistencia/diario']);
      else if (changed) rerender(['#/inicio', '#/asistencia/diario']);
    }, () => setState('error'));
    const al = root().collection('alertas').where('fecha', '==', today()).onSnapshot(qs => {
      const init = !first.al; first.al = true;
      qs.docChanges().forEach(ch => {
        const d = ch.doc.data(), p = DB.people.find(x => x.dni === d.dni); if (!p) return;
        const rid = alertReplId(d.dni);
        if (ch.type === 'removed') { delete S.alerts[d.dni]; DB.replacements = DB.replacements.filter(r => !(r.id === rid && r.estado === 'pendiente')); return; }
        S.alerts[d.dni] = { resp: d.resp, clase: d.clase, hora: d.hora };
        if (d.resp === 'no' && !DB.replacements.some(r => r.id === rid)) DB.replacements.push({ id: rid, ausente: d.n, curso: d.clase, fecha: fmtDate(TODAY), hora: '08:00 – 09:30', sede: p.sede, estado: 'pendiente', asignado: '', origen: 'alerta' });
        if (!init) toast(d.resp === 'no' ? 'warning' : 'info', d.resp === 'no' ? `${d.n} no podrá asistir` : `${d.n} llegará en ${d.resp} min`, `${d.clase} · ${d.hora}. ${d.resp === 'no' ? 'Se creó la solicitud de reemplazo.' : ''}`, { persistent: d.resp === 'no', action: { label: 'Ver alerta', run: () => { S.flash = '#alertaTemprana'; location.hash = '#/inicio'; if (location.hash === '#/inicio') route(); } } });
      });
      rerender(['#/inicio', '#/reemplazos']);
    }, () => setState('error'));
    unsubs.push(mk, al);
  }
  async function onRole(role) {
    if (!(await start())) return;
    unsubs.splice(1).forEach(u => u());   // conserva la escucha de configuración
    first.mk = first.al = false;
    if (role === 'admin') watchAdmin(); else restoreMine();
  }
  /* Docente: recupera su marcación y su alerta de hoy (otro equipo, recarga o cambio de docente) */
  async function restoreMine() {
    const me = ME(); if (!me) return;
    const id = `${today()}_${me.dni}`;
    const [mk, al] = await Promise.all([root().collection('marcaciones').doc(id).get(), root().collection('alertas').doc(id).get()]).catch(() => []);
    if (S.user?.dni !== me.dni) return;   // cambió de docente mientras cargaba
    let changed = false;
    const d = mk?.data();
    if (d?.in && !S.punch.in) { S.punch = { ...S.punch, in: d.in, out: d.out || null, st: d.st || null, late: d.late || 0, verif: d.verif || null }; me.in = d.in; me.out = d.out || ''; me.st = d.st || me.st; changed = true; }
    const a = al?.data();
    if (a?.resp && !S.early.resp) { S.early.resp = a.resp; S.alerts[me.dni] = { resp: a.resp, clase: a.clase, hora: a.hora }; changed = true; }
    if (changed) rerender(['#/inicio', '#/mi-asistencia']);
  }
  /* v4.7 · "Simular sin conexión" corta de verdad la conexión de Firestore: las escrituras quedan en cola */
  let netOn = true;
  async function setNetwork(on) { if (!db || on === netOn) return; netOn = on; await (on ? db.enableNetwork() : db.disableNetwork()).catch(() => {}); }
  return { start, pushSchool, pushPunch, pushAlert, onRole, setNetwork };
})();

/* ==========================================================================
   Init
   ========================================================================== */
function init() {
  applySchool();
  applyA11y();
  $('#voiceBtn').onclick = () => voice.toggle();
  renderAppearanceMenu();
  mql.addEventListener('change', () => { if (S.look.mode === 'system') applyAppearance(); });
  document.addEventListener('click', e => {
    const m = e.target.closest('[data-mode]'); if (m) setLook('mode', m.dataset.mode);
    const t = e.target.closest('[data-theme]'); if (t) setLook('theme', t.dataset.theme);
    const s = e.target.closest('[data-sb-style]'); if (s) setLook('sidebar', s.dataset.sbStyle);
    if (e.target.closest('[data-mode-toggle]')) setLook('mode', isDark() ? 'light' : 'dark');
    if (e.target.closest('[data-close-appearance]')) bootstrap.Dropdown.getInstance('#appearanceBtn')?.hide();
  });

  // Login
  $('#loginForm').addEventListener('submit', e => {
    e.preventDefault();
    const dni = $('#dni'), pwd = $('#pwd');
    const okD = /^\d{8}$/.test(dni.value), okP = !!pwd.value;
    dni.classList.toggle('is-invalid', !okD); dni.setAttribute('aria-invalid', String(!okD));
    pwd.classList.toggle('is-invalid', !okP); pwd.setAttribute('aria-invalid', String(!okP));
    $('#loginError').hidden = true;
    if (!okD) return dni.focus(); if (!okP) return pwd.focus();
    const btn = $('#loginBtn'); btn.disabled = true; btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Validando…';
    setTimeout(() => {
      btn.disabled = false; btn.textContent = 'Ingresar';
      if (!userOf(dni.value)) { $('#loginError').hidden = false; dni.focus(); return; }
      login(dni.value);
    }, 600);
  });
  $('#dni').addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, ''); });
  $('#togglePwd').onclick = () => { const p = $('#pwd'); const show = p.type === 'password'; p.type = show ? 'text' : 'password'; $('#togglePwd').setAttribute('aria-label', show ? 'Ocultar contraseña' : 'Mostrar contraseña'); $('#togglePwd i').className = 'bi bi-eye' + (show ? '-slash' : ''); };
  renderDemoRoles();
  $('#login').addEventListener('click', e => { const b = e.target.closest('[data-demo]'); if (b) login(b.dataset.demo); });

  // Shell
  initHelp();
  new MutationObserver(a11yQueue).observe(document.getElementById('app'), { childList: true, subtree: true });
  addEventListener('resize', a11yQueue);
  $('#collapseBtn').onclick = toggleCollapsed;
  $('#menuBtn').onclick = () => setMobileOpen(true);
  $('#sbOverlay').onclick = () => setMobileOpen(false);
  $('#searchBtn').onclick = cmdOpen; $('#searchBtnMobile').onclick = cmdOpen;
  $('#logout').onclick = logout;
  $('#switchRole').onclick = () => { login(S.user.role === 'admin' ? store.get('lastDocente', DEFAULT_DOCENTE) : 'admin'); location.hash = '#/inicio'; };
  $('#markRead').onclick = () => { S.notifItems.forEach(n => S.notifRead.add(n.id)); renderNotifs(); };
  $('#notifList').addEventListener('click', e => {
    const a = e.target.closest('[data-notif]'); if (!a) return;
    const n = S.notifItems.find(x => x.id === a.dataset.notif);
    S.notifRead.add(n.id); n.pre?.(); S.flash = n.flash || null;
    bootstrap.Dropdown.getOrCreateInstance('#notifBtn').hide();
    if (location.hash === n.href) { e.preventDefault(); route(); }   // misma pantalla: volver a dibujar para aplicar filtro/resaltado
    setTimeout(renderNotifs, 0);
  });
  $('#sbNav').addEventListener('click', e => { if (e.target.closest('a') && window.innerWidth < 992) setMobileOpen(false); });

  // Tooltip del sidebar en modo íconos (los grupos muestran el submenú flotante en su lugar)
  const tip = document.createElement('div');
  tip.className = 'sb-tip'; tip.hidden = true; tip.setAttribute('role', 'tooltip');
  document.body.appendChild(tip);
  const showTip = e => {
    const it = e.target.closest?.('.sb-item[data-tip]');
    if (!it || !isCompact() || it.dataset.group) { tip.hidden = true; return; }
    const r = it.getBoundingClientRect();
    tip.textContent = it.dataset.tip; tip.style.top = (r.top + r.height / 2) + 'px'; tip.style.left = (r.right + 12) + 'px'; tip.hidden = false;
  };
  const hideTip = () => { tip.hidden = true; };
  $('#sidebar').addEventListener('mouseover', showTip);
  $('#sidebar').addEventListener('focusin', showTip);
  $('#sidebar').addEventListener('mouseleave', hideTip);
  $('#sidebar').addEventListener('focusout', hideTip);
  $('#sidebar').addEventListener('click', hideTip);

  // Submenú flotante (MV-02): se abre al pasar el cursor o con Enter/Espacio; Esc lo cierra y devuelve el foco
  $('#sidebar').addEventListener('mouseover', e => {
    if (!isCompact()) return;
    if (e.target.closest('#sbFlyout')) { clearTimeout(flyTimer); return; }
    const g = e.target.closest('.sb-item[data-group]');
    if (g) openFlyout(g);
    else if (e.target.closest('.sb-item')) closeFlyout();
  });
  $('#sidebar').addEventListener('mouseleave', () => { flyTimer = setTimeout(() => closeFlyout(), 250); });
  $('#sidebar').addEventListener('focusin', e => { if (flyBtn && !e.target.closest('#sbFlyout') && e.target !== flyBtn) closeFlyout(); });
  $('#sidebar').addEventListener('keydown', e => { if (e.key === 'Escape' && flyBtn) { e.stopPropagation(); closeFlyout(true); } });
  $('#sidebar').addEventListener('click', e => { if (e.target.closest('#sbFlyout a')) closeFlyout(); });
  document.addEventListener('click', e => { if (flyBtn && !e.target.closest('#sidebar')) closeFlyout(); });
  window.addEventListener('resize', () => { closeFlyout(); if (isDesktop() && $('#app').classList.contains('sb-open')) setMobileOpen(false); });

  // Command menu
  $('#cmdkInput').addEventListener('input', () => { cmdSel = 0; cmdRender(); });
  $('#cmdkInput').addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); cmdSel = (cmdSel + 1) % Math.max(1, cmdItems.length); cmdRender(); $('#cmd-' + cmdSel)?.scrollIntoView({ block: 'nearest' }); }
    if (e.key === 'ArrowUp') { e.preventDefault(); cmdSel = (cmdSel - 1 + cmdItems.length) % Math.max(1, cmdItems.length); cmdRender(); $('#cmd-' + cmdSel)?.scrollIntoView({ block: 'nearest' }); }
    if (e.key === 'Enter') { e.preventDefault(); cmdRun(cmdSel); }
  });
  $('#cmdkList').addEventListener('click', e => { const li = e.target.closest('[data-i]'); if (li) cmdRun(+li.dataset.i); });
  $('#cmdk').addEventListener('shown.bs.modal', () => $('#cmdkInput').focus());

  // Atajos
  document.addEventListener('keydown', e => {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'k') { e.preventDefault(); cmdOpen(); }
    if (mod && e.key.toLowerCase() === 'b' && S.user && isDesktop()) { e.preventDefault(); toggleCollapsed(); }
    if (e.key === 'Escape' && $('#app').classList.contains('sb-open')) setMobileOpen(false);
  });

  // Red
  window.addEventListener('online', () => { S.online = true; updateNet(); });
  window.addEventListener('offline', () => { S.online = false; updateNet(); });
  updateNet();
  // v4.7 · App instalable y disponible sin conexión + referencia de hora del servidor (§50)
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(e => console.warn('Sin modo sin conexión:', e?.message || e));
  serverNow();
  setInterval(() => { if (isOnline()) serverNow(); }, 5 * 60000);

  window.addEventListener('hashchange', route);

  const qp = new URLSearchParams(location.search).get('qr');
  if (qp) { S.qrLink = { token: qp, at: Date.now() }; history.replaceState(null, '', location.pathname + location.hash); }
  const saved = store.get('role', null);
  if (saved && userOf(saved)) login(saved);
  else {
    $('#login').hidden = false;
    if (S.qrLink) $('#loginError').insertAdjacentHTML('beforebegin', '<div id="qrLinkNote" class="alert alert-sys-info small py-2 px-3" role="status"><span class="a-ico" aria-hidden="true">i</span><span><b>Escaneaste el QR de la entrada.</b> Inicia sesión como docente y tu entrada se registrará sola.</span></div>');
  }
}
init();
})();
