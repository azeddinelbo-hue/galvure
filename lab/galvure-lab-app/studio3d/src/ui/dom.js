/* Small DOM and control kit for the 3D Studio panels. Controls are compact and fixed-height; wider panels get more columns, not bigger controls. */
import { clamp, round } from '../util.js';

export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v; else if (k === 'dataset') Object.assign(el.dataset, v); else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v); else if (k in el && k !== 'list' && k !== 'form') { try { el[k] = v; } catch (e) { el.setAttribute(k, v); } } else el.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat(Infinity)) if (k != null && k !== false) el.append(k.nodeType ? k : document.createTextNode(String(k)));
  return el;
}
export const clear = (el) => { while (el.firstChild) el.firstChild.remove(); return el; };
let uidn = 0; export const domId = (p = 'gv') => p + '-' + ++uidn;

/* ---------- controls ---------- */
/* ctx: { bind(fn), commit(label), keyFor(path)->{has,toggle} } */
export function btn(label, onClick, { title, variant = '', disabled = false, pressed, aria } = {}) {
  const b = h('button', { type: 'button', class: 'gv-btn' + (variant ? ' ' + variant : ''), title: title || '', 'aria-label': aria || title || label, disabled, onclick: (e) => onClick?.(e) }, label);
  if (pressed !== undefined) b.setAttribute('aria-pressed', String(!!pressed)); return b;
}
export function field(label, control, { wide = false, hint, keyBtn } = {}) {
  const id = domId('f'); const inner = control.querySelector?.('input,select,button') || control; if (inner && !inner.id) inner.id = id;
  const l = h('label', { class: 'gv-label', for: inner?.id || id, title: hint || '' }, label);
  return h('div', { class: 'gv-field' + (wide ? ' wide' : '') }, l, control, keyBtn || null);
}
export function keyButton(ctx, path, label) {
  if (!path) return null; const b = h('button', { type: 'button', class: 'gv-key', title: 'Keyframe ' + label + ' at the current time', 'aria-label': 'Keyframe ' + label, onclick: () => ctx.toggleKey(path) }, '◇');
  ctx.bind(() => { const k = ctx.keyState(path); b.dataset.on = k.on ? '1' : '0'; b.dataset.has = k.has ? '1' : '0'; b.textContent = k.on ? '◆' : '◇'; }); return b;
}
export function num(ctx, { get, set, min = -Infinity, max = Infinity, step = 0.1, dec, unit = '', label = '', commit = 'Edit', path } = {}) {
  const prec = () => (dec ?? ctx.precision()); const i = h('input', { type: 'text', inputMode: 'decimal', class: 'gv-num', autocomplete: 'off', spellcheck: false, 'aria-label': label });
  const show = () => { if (document.activeElement !== i) i.value = fmt(get(), prec(), unit); };
  const apply = (v) => { if (!Number.isFinite(v)) return; set(clamp(v, min, max), path); ctx.afterSet?.(); };
  i.addEventListener('input', () => { const v = parse(i.value); if (v !== null) apply(v); });
  i.addEventListener('change', () => { const v = parse(i.value); if (v !== null) apply(v); i.value = fmt(get(), prec(), unit); ctx.commit(commit); });
  i.addEventListener('focus', () => { i.value = String(round(get(), prec())); i.select(); }); i.addEventListener('blur', show);
  i.addEventListener('keydown', (e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); const k = (e.shiftKey ? 10 : e.altKey ? 0.1 : 1) * step * (e.key === 'ArrowUp' ? 1 : -1); apply(round(get() + k, 6)); i.value = String(round(get(), prec())); ctx.commit(commit); } else if (e.key === 'Enter') i.blur(); else if (e.key === 'Escape') { i.value = fmt(get(), prec(), unit); i.blur(); } e.stopPropagation(); });
  ctx.bind(show); show();
  i.scrub = (e, lab) => scrub(ctx, e, lab, { get, apply, step, commit, i, prec });
  return i;
}
function parse(s) { const m = /^\s*(-?\d*\.?\d+(?:e[-+]?\d+)?)/i.exec(String(s).replace(',', '.')); return m ? parseFloat(m[1]) : null; }
const fmt = (v, d, unit) => (Number.isFinite(v) ? String(round(v, d)) : '0') + (unit ? ' ' + unit : '');
function scrub(ctx, e, lab, o) {
  if (e.button !== 0) return; e.preventDefault(); const start = o.get(); const x0 = e.clientX; let moved = false; lab.setPointerCapture?.(e.pointerId); document.body.classList.add('gv-scrubbing');
  const mv = (ev) => { const dx = ev.clientX - x0; if (!moved && Math.abs(dx) < 3) return; moved = true; const k = (ev.shiftKey ? 10 : ev.altKey ? 0.1 : 1) * o.step * 0.2; o.apply(round(start + dx * k, 6)); o.i.value = fmt(o.get(), o.prec(), ''); };
  const up = () => { lab.removeEventListener('pointermove', mv); lab.removeEventListener('pointerup', up); lab.removeEventListener('pointercancel', up); document.body.classList.remove('gv-scrubbing'); if (moved) ctx.commit(o.commit); else o.i.focus(); };
  lab.addEventListener('pointermove', mv); lab.addEventListener('pointerup', up); lab.addEventListener('pointercancel', up);
}
export function slider(ctx, { get, set, min = 0, max = 1, step = 0.01, dec = 2, unit = '', label = '', commit = 'Edit', path } = {}) {
  const r = h('input', { type: 'range', class: 'gv-range', min, max, step, 'aria-label': label });
  const n = num(ctx, { get, set, min: -Infinity, max: Infinity, step, dec, unit, label, commit, path }); n.classList.add('gv-num-s');
  r.addEventListener('input', () => { set(parseFloat(r.value), path); ctx.afterSet?.(); n.value = fmt(get(), dec, unit); });
  r.addEventListener('change', () => ctx.commit(commit)); ctx.bind(() => { r.value = get(); });
  r.value = get(); return h('div', { class: 'gv-slider' }, r, n);
}
export function select(ctx, { get, set, options, label = '', commit = 'Edit', path }) {
  const s = h('select', { class: 'gv-select', 'aria-label': label }, options.map(([v, l]) => h('option', { value: v }, l)));
  s.addEventListener('change', () => { set(s.value, path); ctx.afterSet?.(); ctx.commit(commit); }); ctx.bind(() => { if (document.activeElement !== s) s.value = get(); }); s.value = get(); return s;
}
export function check(ctx, { get, set, label = '', commit = 'Edit' }) {
  const i = h('input', { type: 'checkbox', role: 'switch', class: 'gv-check', 'aria-label': label });
  i.addEventListener('change', () => { set(i.checked); ctx.afterSet?.(); ctx.commit(commit); }); ctx.bind(() => { i.checked = !!get(); }); i.checked = !!get(); return h('span', { class: 'gv-switch' }, i, h('span', { class: 'gv-knob', 'aria-hidden': 'true' }));
}
export function color(ctx, { get, set, label = '', commit = 'Edit', path }) {
  const i = h('input', { type: 'color', class: 'gv-color', 'aria-label': label });
  i.addEventListener('input', () => { set(i.value, path); ctx.afterSet?.(); }); i.addEventListener('change', () => ctx.commit(commit)); ctx.bind(() => { const v = get(); if (/^#[0-9a-f]{6}$/i.test(v)) i.value = v; }); const v = get(); if (/^#[0-9a-f]{6}$/i.test(v)) i.value = v; return i;
}
export function text(ctx, { get, set, label = '', commit = 'Edit', placeholder = '', max = 80 }) {
  const i = h('input', { type: 'text', class: 'gv-text', maxLength: max, placeholder, 'aria-label': label });
  i.addEventListener('change', () => { set(i.value); ctx.afterSet?.(); ctx.commit(commit); }); i.addEventListener('keydown', (e) => e.stopPropagation()); ctx.bind(() => { if (document.activeElement !== i) i.value = get(); }); i.value = get(); return i;
}
export function seg(ctx, { get, set, options, label = '', commit = 'Edit' }) {
  const wrap = h('div', { class: 'gv-seg', role: 'group', 'aria-label': label });
  const bs = options.map(([v, l, t]) => { const b = h('button', { type: 'button', class: 'gv-seg-b', title: t || '', 'aria-pressed': 'false', onclick: () => { set(v); ctx.afterSet?.(); ctx.commit(commit); } }, l); b.dataset.v = v; return b; });
  wrap.append(...bs); const upd = () => { const g = get(); bs.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === String(g)))); }; ctx.bind(upd); upd(); return wrap;
}
export function vec3(ctx, { get, set, labels = ['X', 'Y', 'Z'], step = 0.1, dec, min, max, commit = 'Transform', unit = '', path }) {
  const row = h('div', { class: 'gv-vec' });
  labels.forEach((lb, i) => {
    const n = num(ctx, { get: () => get()[i], set: (v) => { const a = [...get()]; a[i] = v; set(a, path); }, step, dec, min, max, unit, label: lb, commit, path });
    const l = h('span', { class: 'gv-axis gv-axis-' + lb.toLowerCase(), 'aria-hidden': 'true', onpointerdown: (e) => n.scrub(e, l) }, lb); row.append(h('label', { class: 'gv-vec-c' }, l, n));
  });
  return row;
}
export function section(ctx, title, body, { id, open = true, actions, count } = {}) {
  const key = id || title; const st = ctx.openState; const isOpen = st.has(key) ? st.get(key) : open;
  const d = h('details', { class: 'gv-section', open: isOpen }); d.addEventListener('toggle', () => st.set(key, d.open));
  const s = h('summary', { class: 'gv-sum' }, h('span', { class: 'gv-sum-t' }, title), count != null ? h('span', { class: 'gv-count' }, String(count)) : null, actions ? h('span', { class: 'gv-sum-a', onclick: (e) => e.preventDefault() }, actions) : null);
  d.append(s, h('div', { class: 'gv-body' }, body)); return d;
}
export const grid = (...kids) => h('div', { class: 'gv-grid' }, ...kids);
export const note = (t, kind = '') => h('p', { class: 'gv-note' + (kind ? ' ' + kind : ''), role: kind === 'warn' ? 'status' : null }, t);
export function tile(label, { onClick, title, sub, swatch, draggable, active } = {}) {
  const b = h('button', { type: 'button', class: 'gv-tile', title: title || label, onclick: onClick, 'aria-pressed': active === undefined ? null : String(!!active) }, swatch ? h('span', { class: 'gv-swatch', style: { background: swatch } }) : null, h('span', { class: 'gv-tile-l' }, label), sub ? h('span', { class: 'gv-tile-s' }, sub) : null);
  return b;
}
export function menu(anchor, items, { onClose } = {}) {
  const m = h('div', { class: 'gv-menu', role: 'menu' }); let closed = false;
  const close = () => { if (closed) return; closed = true; m.remove(); document.removeEventListener('pointerdown', away, true); document.removeEventListener('keydown', key, true); onClose?.(); anchor.focus?.(); };
  const away = (e) => { if (!m.contains(e.target) && e.target !== anchor) close(); }; const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  for (const it of items) { if (it === '-') { m.append(h('hr')); continue; } if (it.heading) { m.append(h('div', { class: 'gv-menu-h' }, it.heading)); continue; } m.append(h('button', { type: 'button', role: 'menuitem', class: 'gv-menu-i', disabled: it.disabled, onclick: () => { close(); it.run?.(); } }, it.label, it.hint ? h('kbd', null, it.hint) : null)); }
  const r = anchor.getBoundingClientRect(); const host = anchor.closest('.gv3d') || document.body; const hr = host.getBoundingClientRect(); host.append(m);
  m.style.left = Math.max(4, Math.min(r.left - hr.left, hr.width - m.offsetWidth - 4)) + 'px'; m.style.top = Math.min(r.bottom - hr.top + 4, hr.height - m.offsetHeight - 4) + 'px';
  setTimeout(() => { document.addEventListener('pointerdown', away, true); document.addEventListener('keydown', key, true); m.querySelector('button:not([disabled])')?.focus(); }, 0);
  m.addEventListener('keydown', (e) => { const bs = [...m.querySelectorAll('button:not([disabled])')]; const i = bs.indexOf(document.activeElement); if (e.key === 'ArrowDown') { e.preventDefault(); bs[(i + 1) % bs.length]?.focus(); } else if (e.key === 'ArrowUp') { e.preventDefault(); bs[(i - 1 + bs.length) % bs.length]?.focus(); } });
  return { close, el: m };
}
export function dialog(title, bodyEl, actions = []) {
  const d = h('dialog', { class: 'gv-dialog' }, h('h2', null, title), bodyEl, h('div', { class: 'gv-dialog-a' }, actions));
  d.addEventListener('close', () => d.remove()); d.addEventListener('keydown', (e) => e.stopPropagation()); return d;
}
