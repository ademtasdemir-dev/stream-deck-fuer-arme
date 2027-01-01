import { HIST, LOCALE, api, chart, color, h, haptic, idle, setText } from '../main.js';
import { W } from '../registry.js';
import './hwinfo-daten.js';

// ---------------------------------------------------------------- PC-Wert und PC-Werte: alles, was HWiNFO am PC misst
// „PC-Wert“ (hwtile) zeigt einen Messwert, „PC-Werte“ (hwboard) eine fertige Zusammenstellung, auf Wunsch passend zu dem
// Programm, das am PC gerade vorne ist. Alle Kacheln teilen sich eine Abfrage alle zwei Sekunden und einen Verlauf.

const { values: V, boards: B, say } = globalThis.HWINFO;
const lang = () => (document.documentElement.lang || 'en').slice(0, 2);
const L = (de, en) => (lang() === 'de' ? de : en);
const EVERY = 2000;

const users = new Set(); // { ids(): string[], draw() }
const past = {};         // Kennung → die letzten Werte, für die Kurve
let data = null, failed = false, next = 0, busy = false;

function poll() {
  if (busy || idle() || Date.now() < next) return;
  busy = true;
  next = Date.now() + EVERY;
  const ids = new Set([...users].flatMap((u) => u.ids()));
  const own = [...ids].filter((i) => i.startsWith('#')).map((i) => i.slice(1));
  const query = [own.length ? 'x=' + encodeURIComponent(own.join(',')) : '', ids.has('claude5') || ids.has('claude7') ? 'claude=true' : ''].filter(Boolean).join('&');
  api('/hwinfo' + (query ? '?' + query : ''), 'GET', 6000).then((r) => {
    data = r; failed = false;
    for (const [id, [v]] of Object.entries(r.values || {})) {
      if (!Number.isFinite(v)) continue;
      const list = past[id] || (past[id] = []);
      list.push(v);
      if (list.length > HIST) list.shift();
    }
  }, () => { failed = true; }).finally(() => { busy = false; for (const u of users) u.draw(); });
}

const num = (v, digits) => v.toLocaleString(LOCALE, { minimumFractionDigits: digits, maximumFractionDigits: digits });
/** Zahl und Einheit, so wie man sie liest: 13,8 GB statt 14129 MB. */
export function shown(v, unit) {
  if (unit === 'Yes/No') return [v ? L('Ja', 'Yes') : L('Nein', 'No'), ''];
  if (!Number.isFinite(v)) return ['—', ''];
  const a = Math.abs(v);
  if (unit === 'tok') return a >= 1e6 ? [num(v / 1e6, a < 1e7 ? 2 : 1), L('Mio. Tokens', 'M tokens')] : a >= 1000 ? [num(v / 1000, 0), L('Tsd. Tokens', 'K tokens')] : [num(v, 0), 'Tokens'];
  if (unit === 'MHz' && a >= 1000) return [num(v / 1000, 2), 'GHz'];
  if (unit === 'MB' && a >= 1024) return [num(v / 1024, 1), 'GB'];
  if (unit === 'KB/s' && a >= 1000) return [num(v / 1000, a >= 1e5 ? 0 : 1), 'MB/s'];
  if (unit === 'GB' && a >= 1000) return [num(v / 1000, a >= 1e5 ? 0 : 1), 'TB'];
  if (unit === 'T') return [num(v, 0), ''];
  return [num(v, unit === 'V' ? 2 : unit === 'ms' || (a < 10 && a !== Math.floor(a)) ? 1 : 0), unit];
}

/** '' = gut, 'warn' = knapp, 'bad' = über der Grenze (bei einer negativen Grenze: darunter). */
export function level(v, limit) {
  if (!Number.isFinite(v) || !limit) return '';
  if (limit > 0 ? v >= limit : v <= -limit) return 'bad';
  return (limit > 1 && v >= limit * 0.92) || (limit < -20 && v <= -limit * 1.15) ? 'warn' : '';
}

/** Die Haupttimings in einer Kachel: „18-22-22-42“. */
function timings() {
  const p = ['tCL', 'tRCD', 'tRP', 'tRAS'].map((k) => data?.values?.[k]?.[0]);
  return p.every(Number.isFinite) ? p.map((x) => Math.round(x)).join('-') : null;
}

const SUB_MAX = new Set(['°C', 'W', 'RPM', 'MHz', 'A']); // hier sagt der Höchstwert etwas

function subline(id, unit, max) {
  if (['fps', 'fps1', 'fps01', 'ft', 'gBusy', 'cBusy'].includes(id)) return data?.game || '';
  if (id === 'ramMain') { const cr = data?.values?.tCR?.[0]; return Number.isFinite(cr) ? `CR ${Math.round(cr)}` : ''; }
  if (!SUB_MAX.has(unit) || !Number.isFinite(max)) return '';
  const [v, u] = shown(max, unit);
  return `max ${v} ${u}`;
}

/** Zeichnet einen Messwert in <box>. Gleicher Aufbau wie das Widget „Messwert“, damit jedes Design darauf passt. */
function tile(box, id, o = {}) {
  const spec = V[id], limit = Number.isFinite(o.warn) ? o.warn : spec?.warn || 0, full = o.full > 0 ? o.full : spec?.full || 0;
  const look = ['graph', 'bar', 'number'].includes(o.style) ? o.style : spec?.style || 'graph';
  const tone = spec?.color || '--cpu';
  let c = color(tone);
  box.classList.add('w-stat', 'hw-tile', 'hw-' + look);
  box.style.setProperty('--c', c);
  const canvas = look === 'graph' ? h('canvas') : null, fill = look === 'bar' ? h('i') : null;
  const label = h('div', 't-label'), val = h('b', null, '—'), unit = h('small'), sub = h('div', 't-sub', ' ');
  box.append(...[canvas, label, h('div', 't-val', val, unit), sub, fill && h('div', 'hw-balken', fill)].filter(Boolean));
  const name = () => o.title || data?.names?.[id] || say(spec?.title, lang()) || id.replace(/^#/, '');
  box.addEventListener('click', () => { haptic(); details(id, name(), limit, full, c); });
  return {
    theme() { c = color(tone); box.style.setProperty('--c', c); },
    draw() {
      const cell = data?.values?.[id];
      setText(label, name());
      let state = '';
      if (id === 'ramMain') { setText(val, timings() || '—'); setText(unit, ''); setText(sub, subline(id)); }
      else {
        const v = cell ? cell[0] : NaN, [a, b] = cell ? shown(v ?? NaN, cell[1]) : ['—', ''];
        // ohne laufendes Spiel misst HWiNFO die Bilder irgendeines Programms: dann ist niedrig nicht schlecht
        state = spec?.group === 'game' && !(data?.values?.fps?.[0] >= 10) ? '' : level(v, limit);
        box.classList.toggle('hw-temp', cell?.[1] === '°C');
        setText(val, a); setText(unit, b);
        setText(sub, cell ? subline(id, cell[1], cell[2]) || ' ' : failed ? L('PC antwortet nicht', 'PC does not answer') : why(id));
        if (canvas) { const list = past[id] || []; chart(canvas, [{ data: list, color: state === 'bad' ? color('--err') : c, max: Math.max(full * 0.02, id === 'ssdR' || id === 'ssdW' || id.startsWith('net') || !full ? Math.max(...list, 0) * 1.15 : full) || 1 }]); }
        if (fill) fill.style.width = `${full > 0 && Number.isFinite(v) ? Math.max(0, Math.min(100, v / full * 100)) : 0}%`;
      }
      box.classList.toggle('hw-warn', state === 'warn');
      box.classList.toggle('hw-bad', state === 'bad');
      val.classList.toggle('hw-long', (val.textContent + unit.textContent).length > 7);
    },
  };
}

/** Warum steht da nichts? */
function why(id) {
  if (!data) return ' ';
  if (id?.startsWith('claude')) return L('noch keine Protokolle', 'no logs yet');
  if (data.source) return L('misst dein PC nicht', 'not measured by your PC');
  return data.running ? L('HWiNFO: „Shared Memory Support“ einschalten', 'HWiNFO: turn on “Shared Memory Support”') : L('HWiNFO starten', 'Start HWiNFO');
}

let sheet = null;
/** Antippen: großer Wert, Kurve, Höchstwert und was der Wert bedeutet. */
function details(id, name, limit, full, c) {
  sheet?.close();
  const canvas = h('canvas'), big = h('b'), unit = h('small'), facts = h('div', 'hw-facts');
  const card = h('div', 'hw-card', h('div', 'hw-head', name), h('div', 'hw-big', big, unit), canvas, facts, h('p', null, say(V[id]?.what, lang())));
  const root = h('div', 'hw-sheet', card);
  card.style.setProperty('--c', c);
  const me = { ids: () => (id === 'ramMain' ? [] : [id]), draw() {
    if (id === 'ramMain') { setText(big, timings() || '—'); canvas.hidden = true; return; }
    const cell = data?.values?.[id];
    if (!cell) { setText(big, '—'); setText(facts, why(id)); return; }
    const [a, b] = shown(cell[0] ?? NaN, cell[1]), list = past[id] || [];
    setText(big, a); setText(unit, b);
    canvas.hidden = cell[1] === 'Yes/No' || list.length < 2;
    if (!canvas.hidden) chart(canvas, [{ data: list, color: c, max: Math.max(...list, 0) * 1.15 || 1 }]);
    const say1 = (x) => shown(x, cell[1]).filter(Boolean).join(' ');
    facts.replaceChildren(...[Number.isFinite(cell[2]) && cell[1] !== 'Yes/No' && [L('Höchstwert', 'Highest'), say1(cell[2])], list.length > 1 && cell[1] !== 'Yes/No' && [L('Zuletzt', 'Lately'), `${say1(Math.min(...list))} – ${say1(Math.max(...list))}`],
      limit && cell[1] !== 'Yes/No' && [limit > 0 ? L('Rot ab', 'Red from') : L('Rot unter', 'Red below'), say1(Math.abs(limit))]].filter(Boolean).map(([k, v]) => h('span', null, h('small', null, k), v)));
  } };
  const timer = setTimeout(() => sheet?.close(), 20_000);
  const close = () => { clearTimeout(timer); users.delete(me); root.remove(); sheet = null; };
  root.addEventListener('click', (e) => { e.stopPropagation(); close(); });
  sheet = { close };
  users.add(me);
  document.body.append(root);
  me.draw();
}
// beim Blättern (auch mit den Lautstärketasten) gehört die Erklärung nicht mehr zur Seite
addEventListener('scroll', (e) => { if (e.target?.id === 'pager') sheet?.close(); }, true);

W.hwtile = {
  needs: ['tick'],
  create(box, { o }) {
    const id = typeof o.sensor === 'string' && o.sensor ? o.sensor : 'cpuT';
    const one = tile(box, id, { title: String(o.title || '').trim(), style: o.style, full: Number(o.full), warn: o.warn === '' || o.warn == null ? NaN : Number(o.warn) });
    const me = { ids: () => [id], draw: one.draw };
    users.add(me);
    one.draw();
    return { theme: one.theme, update: () => { poll(); }, destroy() { users.delete(me); } };
  },
};

// ---------------------------------------------------------------- PC-Werte
const bare = (s) => String(s ?? '').trim().toLowerCase().replace(/\.exe$/, '');
const EXES = {
  gaming: 'cod.exe, cod23-cod.exe, cod24-cod.exe, cod25-cod.exe, sp23-cod.exe',
  coding: 'claude.exe, Code.exe, devenv.exe, WindowsTerminal.exe, powershell.exe, python.exe, pythonw.exe, ComfyUI.exe, ollama app.exe',
  video: 'obs64.exe, CapCut.exe, Resolve.exe, Adobe Premiere Pro.exe, HandBrake.exe, ffmpeg.exe, vlc.exe',
};
/** Was passt gerade? Erst das Programm vorne, dann die Grafikkarte (KI rechnet im Hintergrund), sonst Alltag. */
export function sceneOf(front, gpu, o = {}) {
  const exe = bare(front);
  if (exe) for (const k of ['gaming', 'coding', 'video'])
    if (String(o[k] ?? EXES[k]).split(/[,;\n]/).some((x) => bare(x) && bare(x) === exe)) return k;
  return gpu >= 60 ? 'coding' : 'daily';
}

/** Spalten und Zeilen, bei denen die Kacheln am besten zu lesen sind (etwas breiter als hoch). */
export function gridFor(n, w, hh) {
  let best = { cols: 1, score: -1 };
  for (let cols = 1; cols <= Math.min(n, 7); cols++) {
    const rows = Math.ceil(n / cols), tw = w / cols, th = hh / rows;
    const score = Math.min(tw / 1.45, th) * (1 - 0.12 * ((cols * rows - n) / cols));
    if (score > best.score) best = { cols, score };
  }
  return best.cols;
}

W.hwboard = {
  needs: ['tick'],
  create(box, { o }) {
    const auto = !B[o.board];
    const title = h('div', 'w-title', h('span'), h('span', 'w-sub')), grid = h('div', 'hw-grid');
    box.append(title, grid);
    let board = null, tiles = [], wish = null, wishes = 0, room = '';
    const fit = () => {
      const now = `${tiles.length}/${grid.clientWidth}/${grid.clientHeight}`;
      if (now === room || !grid.clientWidth) return;
      room = now;
      grid.style.gridTemplateColumns = `repeat(${gridFor(tiles.length, grid.clientWidth, grid.clientHeight)}, minmax(0, 1fr))`;
    };
    const show = (key) => {
      if (board === key) return;
      board = key;
      const boxes = B[key].tiles.map((id) => { const d = h('div', 'card hw-k'); return [d, tile(d, id)]; });
      grid.replaceChildren(...boxes.map(([d]) => d));
      tiles = boxes.map(([, x]) => x);
      room = '';
    };
    show(auto ? 'daily' : o.board);
    const me = { ids: () => (board ? B[board].tiles : []), draw() {
      if (auto && data) {
        const s = sceneOf(data.front, data.values?.gpuL?.[0], o);
        wishes = s === wish ? wishes + 1 : 1; // erst nach zwei gleichen Messungen wechseln, sonst flackert es beim Fensterwechsel
        wish = s;
        if (wishes >= 2) show(s);
      }
      setText(title.firstChild, auto ? `${L('Jetzt', 'Now')}: ${say(B[board], lang())}` : say(B[board], lang()));
      setText(title.lastChild, failed ? L('PC antwortet nicht', 'PC does not answer') : data && !data.source ? why() : auto && data?.front ? data.front : '');
      fit();
      for (const x of tiles) x.draw();
    } };
    users.add(me);
    me.draw();
    return { theme() { for (const x of tiles) x.theme(); }, update: () => { poll(); fit(); }, destroy() { users.delete(me); } };
  },
};
