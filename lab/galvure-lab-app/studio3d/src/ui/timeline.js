/* Bottom timeline: transport, keyframe tracks, loop options. Playback is paused until the user presses play. */
import { h, clear, btn, field, num, select, check, seg } from './dom.js';
import { findTrack, moveKey, removeKey, duplicateKey, setEase, setKey, snapTime, trackLabel, makeSeamless, clearTracks } from '../anim.js';
import { EASING_LABELS } from '../util.js';

export function buildTimeline(app) {
  const doc = app.doc; const eng = () => app.engine; const A = () => doc.data.anim; const el = h('div', { class: 'gv-panel gv-tl' }); const P = { el, binders: [], update, build() { rebuild(); } };
  let sig = ''; let sel = null; let tracksEl; let head; let ruler; let readout; let playBtn; let collapsed = true; let userToggled = false; let optsEl;

  function sigOf() { const a = A(); if (!userToggled && a.tracks.length && collapsed) collapsed = false; return JSON.stringify([a.tracks.map((t) => [t.path, t.keys.map((k) => [k.t, k.e])]), a.duration, a.fps, a.loop, a.repeat, a.reverse, a.delay, a.seamless, a.clips?.length, app.sel(), collapsed, sel]); }
  function update(kinds) {
    const s = sigOf(); if (s !== sig) { rebuild(); return; }
    placeHead(); readout.textContent = fmt(eng().time); playBtn.textContent = eng().playing ? 'Pause' : 'Play'; playBtn.setAttribute('aria-pressed', String(eng().playing)); void kinds;
  }
  const fmt = (t) => t.toFixed(2) + ' s · frame ' + Math.round(t * A().fps);
  function placeHead() { const a = A(); const x = Math.min(1, Math.max(0, eng().time / Math.max(0.001, a.duration + (a.delay || 0)))); tracksEl?.style.setProperty('--head', (x * 100).toFixed(3) + '%'); ruler?.style.setProperty('--head', (x * 100).toFixed(3) + '%'); }
  const span = () => Math.max(0.001, A().duration + (A().delay || 0));

  function rebuild() {
    sig = sigOf(); clear(el); P.binders.length = 0; app._target = P; const a = A();
    playBtn = btn(eng().playing ? 'Pause' : 'Play', () => { eng().toggle(); }, { title: 'Play or pause (Space)', pressed: eng().playing, variant: 'primary' });
    readout = h('span', { class: 'gv-readout', 'aria-live': 'off' }, fmt(eng().time));
    const stop = btn('Stop', () => { eng().pause(); eng().setTime(0); }, { title: 'Go to the start' }); const prev = btn('◂', () => eng().setTime(Math.max(0, snapTime(eng().time, a.fps) - 1 / a.fps)), { title: 'Previous frame', aria: 'Previous frame' }); const next = btn('▸', () => eng().setTime(snapTime(eng().time, a.fps) + 1 / a.fps), { title: 'Next frame', aria: 'Next frame' });
    const keyAll = btn('Key selection', () => keySelection(), { title: 'Add keyframes for the selected object’s position, rotation and scale at the current time' });
    const toggle = btn(collapsed ? 'Show timeline ▴' : 'Hide ▾', () => { collapsed = !collapsed; userToggled = true; app.bottomEl.dataset.collapsed = collapsed ? '1' : '0'; rebuild(); }, { title: 'Collapse the timeline' });
    head = h('div', { class: 'gv-tlhead' }, playBtn, stop, prev, next, readout, h('span', { class: 'gv-grow' }), keyAll, toggle); el.append(head); app.bottomEl.dataset.collapsed = collapsed ? '1' : '0'; if (collapsed) { app._target = null; return; }
    const t = () => doc.touch(['anim']); const o = h('div', { class: 'gv-tlopts' });
    o.append(field('Duration', num(app, { get: () => a.duration, set: (v) => { a.duration = Math.max(0.5, Math.min(120, v)); t(); }, step: 0.5, dec: 1, unit: 's', label: 'Duration', commit: 'Timeline' })), field('Frame rate', select(app, { get: () => String(a.fps), set: (v) => { a.fps = +v; t(); }, options: [12, 15, 24, 30, 60].map((n) => [String(n), n + ' fps']), label: 'Frame rate', commit: 'Timeline' })),
      field('Playback', select(app, { get: () => a.loop, set: (v) => { a.loop = v; t(); }, options: [['loop', 'Loop'], ['pingpong', 'Ping-pong'], ['once', 'Play once']], label: 'Playback mode', commit: 'Timeline' })), field('Repeat (0 = forever)', num(app, { get: () => a.repeat, set: (v) => { a.repeat = Math.max(0, Math.round(v)); t(); }, step: 1, dec: 0, label: 'Repeat', commit: 'Timeline' })),
      field('Start delay', num(app, { get: () => a.delay, set: (v) => { a.delay = Math.max(0, v); t(); }, step: 0.1, dec: 1, unit: 's', label: 'Start delay', commit: 'Timeline' })), field('Reverse', check(app, { get: () => a.reverse, set: (v) => { a.reverse = v; t(); }, label: 'Reverse', commit: 'Timeline' })),
      btn('Make seamless', () => { makeSeamless(a); t(); app.commit('Seamless loop'); app.notice('The last keyframe of each track now matches the first, so the loop has no jump.'); }, { title: 'Make the last keyframe match the first on every track' }), btn('Clear keyframes', async () => { if (!a.tracks.length || !(await app.confirm('Clear all keyframes?', 'This removes every keyframe. You can undo it.', 'Clear'))) return; clearTracks(a); sel = null; t(); app.commit('Clear keyframes'); }, { title: 'Remove all keyframes' }));
    optsEl = o; ruler = h('div', { class: 'gv-ruler', role: 'slider', tabIndex: 0, 'aria-label': 'Timeline position', 'aria-valuemin': 0, 'aria-valuemax': span(), 'aria-valuenow': eng().time });
    const ticks = Math.min(20, Math.ceil(span())); for (let i = 0; i <= ticks; i++) { const sec = (i / ticks) * span(); ruler.append(h('i', { style: { left: (i / ticks) * 100 + '%' } }, h('b', null, sec.toFixed(span() > 10 ? 0 : 1)))); }
    const scrub = (e) => { const r = ruler.getBoundingClientRect(); eng().pause(); eng().setTime(snapTime(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * span(), a.fps)); };
    ruler.addEventListener('pointerdown', (e) => { ruler.setPointerCapture(e.pointerId); scrub(e); const mv = (ev) => scrub(ev); const up = () => { ruler.removeEventListener('pointermove', mv); ruler.removeEventListener('pointerup', up); }; ruler.addEventListener('pointermove', mv); ruler.addEventListener('pointerup', up); });
    ruler.addEventListener('keydown', (e) => { const f = 1 / a.fps; if (e.key === 'ArrowRight') { e.preventDefault(); eng().setTime(eng().time + (e.shiftKey ? 10 : 1) * f); } else if (e.key === 'ArrowLeft') { e.preventDefault(); eng().setTime(eng().time - (e.shiftKey ? 10 : 1) * f); } else if (e.key === 'Home') eng().setTime(0); else if (e.key === 'End') eng().setTime(span()); e.stopPropagation(); });
    tracksEl = h('div', { class: 'gv-tracks' });
    if (!a.tracks.length && !(a.clips || []).length) tracksEl.append(h('p', { class: 'gv-note gv-empty' }, 'No keyframes yet. Select an object and press Key selection, use the ◇ buttons in the inspector, or apply an animation preset.'));
    for (const tr of a.tracks) tracksEl.append(trackRow(tr)); for (const c of a.clips || []) tracksEl.append(h('div', { class: 'gv-track' }, h('span', { class: 'gv-tlabel' }, 'Clip: ' + c.name), h('div', { class: 'gv-lane' }, h('i', { class: 'gv-clipbar' }))));
    const keyOpts = sel ? keyBar() : null;
    el.append(h('div', { class: 'gv-tlmain' }, h('div', { class: 'gv-tlside' }, o), h('div', { class: 'gv-tlbody' }, ruler, tracksEl, keyOpts))); placeHead(); app._target = null;
  }
  function trackRow(tr) {
    const a = A(); const lane = h('div', { class: 'gv-lane' }); const label = h('span', { class: 'gv-tlabel', title: trackLabel(doc, tr.path) }, trackLabel(doc, tr.path));
    tr.keys.forEach((k, i) => {
      const on = sel && sel.path === tr.path && sel.i === i; const d = h('button', { type: 'button', class: 'gv-kf', 'aria-pressed': String(!!on), title: 'Keyframe at ' + k.t.toFixed(2) + ' s (' + (EASING_LABELS[k.e] || k.e) + ')', 'aria-label': trackLabel(doc, tr.path) + ' keyframe at ' + k.t.toFixed(2) + ' seconds', style: { left: (k.t / span()) * 100 + '%' } });
      d.addEventListener('pointerdown', (e) => {
        e.stopPropagation(); sel = { path: tr.path, i }; d.setPointerCapture(e.pointerId); let moved = false; const r = lane.getBoundingClientRect();
        const mv = (ev) => { moved = true; const nt = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)) * span(); moveKey(a, tr.path, Math.max(0, findTrack(a, tr.path).keys.indexOf(k)), nt); d.style.left = (snapTime(nt, a.fps) / span()) * 100 + '%'; eng().applyTime(); };
        const up = () => { d.removeEventListener('pointermove', mv); d.removeEventListener('pointerup', up); if (moved) { const idx = findTrack(a, tr.path)?.keys.findIndex((x) => Math.abs(x.t - k.t) > 0) ?? -1; void idx; sel = null; doc.touch(['anim']); app.commit('Move keyframe'); } else { rebuild(); } };
        d.addEventListener('pointermove', mv); d.addEventListener('pointerup', up);
      });
      d.addEventListener('keydown', (e) => { if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); removeKey(a, tr.path, i); sel = null; doc.touch(['anim']); app.commit('Delete keyframe'); } else if (e.key === 'Enter') { eng().setTime(k.t); } });
      d.addEventListener('dblclick', () => { eng().pause(); eng().setTime(k.t); }); lane.append(d);
    });
    lane.addEventListener('pointerdown', (e) => { if (e.target !== lane) return; const r = lane.getBoundingClientRect(); eng().pause(); eng().setTime(snapTime(((e.clientX - r.left) / r.width) * span(), a.fps)); });
    return h('div', { class: 'gv-track' }, label, lane);
  }
  function keyBar() {
    const a = A(); const tr = findTrack(a, sel.path); const k = tr?.keys[sel.i]; if (!k) { sel = null; return null; }
    return h('div', { class: 'gv-keybar' }, h('span', null, trackLabel(doc, sel.path) + ' @ ' + k.t.toFixed(2) + ' s'), select(app, { get: () => k.e, set: (v) => { setEase(a, sel.path, sel.i, v); doc.touch(['anim']); }, options: Object.entries(EASING_LABELS), label: 'Easing', commit: 'Easing' }),
      btn('Duplicate', () => { const nk = duplicateKey(a, sel.path, sel.i); if (nk == null) return; doc.touch(['anim']); app.commit('Duplicate keyframe'); }, { title: 'Copy this keyframe a little later' }), btn('Go to', () => eng().setTime(k.t), { title: 'Move the playhead here' }), btn('Delete', () => { removeKey(a, sel.path, sel.i); sel = null; doc.touch(['anim']); app.commit('Delete keyframe'); }, { title: 'Delete keyframe' }));
  }
  function keySelection() {
    const ids = app.engine.editable(); if (!ids.length) { app.notice('Select an object first.'); return; } const a = A(); const t = snapTime(eng().time, a.fps);
    for (const id of ids) for (const k of ['position', 'rotation', 'scale']) { const p = 'n:' + id + ':' + k; setKey(a, p, t, app.currentValue(p)); }
    doc.touch(['anim']); app.commit('Keyframes'); app.announce('Keyframes added at ' + t.toFixed(2) + ' seconds');
  }
  void seg; void optsEl; void removeKey;
  return P;
}
