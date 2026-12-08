// Clicker-driven slide engine: next = →/↓/PgDn/space/Enter/click, previous = ←/↑/PgUp/Backspace.
// B or . blanks the screen, F/F5 full screen, N speaker notes, O overview, Home/End first/last.
import A from './assets.json';
import {slides as defs} from './slides.js';

const STATIC = new URLSearchParams(location.search).has('static');
const deck = document.getElementById('deck');
const DATE = '09.12.2026', EVENT = 'HZDR Science Conference', WHO = 'Zakaria Elabid | z.elabid@hzdr.de';

const slides = defs.map((d, i) => {
  const root = document.createElement('section');
  root.className = 'slide' + (d.bare ? ' bare' : '');
  root.innerHTML = (d.bare ? '' : `<div class="hdr"><h2>${d.title}</h2>${d.sub ? `<div class="sub">${d.sub}</div>` : ''}</div>`) +
    `<div class="slide-body">${d.html}</div>` +
    (d.bare ? '' : `<div class="foot"><div class="stripe"></div><div class="meta"><span><b>${i + 1}</b></span><span>${DATE}</span><span><b>${EVENT}</b></span><span>${WHO}</span></div><img alt="CASUS and HZDR" src="${A.footerLogos}"></div>`);
  deck.appendChild(root);
  return {...d, root, mounted: false, steps: d.steps || 0};
});

let cur = 0, step = 0, t0 = performance.now();
function setSteps(s) {
  for (const el of s.root.querySelectorAll('[data-step]')) {
    const on = +el.dataset.step <= step;
    el.hidden = !on;
  }
}
function show(i, at = 0) {
  i = Math.max(0, Math.min(slides.length - 1, i));
  const old = slides[cur];
  if (old && old.root.classList.contains('on')) { old.root.classList.remove('on'); try { old.leave?.(old.root); } catch (e) { console.error(e); } }
  cur = i; const s = slides[i];
  step = at === 'end' ? s.steps : at;
  if (!s.mounted) { try { s.mount?.(s.root, A); } catch (e) { console.error(e); } s.mounted = true; }
  s.root.classList.add('on');
  setSteps(s);
  t0 = performance.now();
  try { s.enter?.(s.root, step); } catch (e) { console.error(e); }
  try { s.step?.(s.root, step); } catch (e) { console.error(e); }
  history.replaceState(null, '', `#${i + 1}`);
  renderNotes();
}
function next() {
  const s = slides[cur];
  if (step < s.steps) { step++; setSteps(s); s.step?.(s.root, step); t0 = performance.now(); renderNotes(); }
  else if (cur < slides.length - 1) show(cur + 1, 0);
}
function prev() {
  const s = slides[cur];
  if (step > 0) { step--; setSteps(s); s.step?.(s.root, step); t0 = performance.now(); renderNotes(); }
  else if (cur > 0) show(cur - 1, 'end');
}
function loop(now) {
  const s = slides[cur];
  if (s?.tick) { try { s.tick(s.root, STATIC ? 1e6 : (now - t0) / 1000, step); } catch (e) { console.error(e); s.tick = null; } }
  requestAnimationFrame(loop);
}
function fit() {
  const k = Math.min(innerWidth / 1600, innerHeight / 900);
  deck.style.transform = `translate(-50%,-50%) scale(${k})`;
  deck.style.transformOrigin = 'center center';
}
const notesEl = document.getElementById('notes');
function renderNotes() {
  const s = slides[cur];
  notesEl.innerHTML = `<b>${cur + 1}/${slides.length} · step ${step}/${s.steps}</b> — ${s.notes || ''}${s.source ? `<small>Sources: ${s.source}</small>` : ''}`;
}
const ov = document.getElementById('overview');
ov.innerHTML = slides.map((s, i) => `<div>${i + 1}. ${s.title.replace(/<[^>]+>/g, '')}</div>`).join('');

addEventListener('keydown', (e) => {
  const k = e.key;
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) { e.preventDefault(); next(); }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); prev(); }
  else if (k === 'b' || k === 'B' || k === '.') { const b = document.getElementById('blank'); b.hidden = !b.hidden; }
  else if (k === 'n' || k === 'N') notesEl.hidden = !notesEl.hidden;
  else if (k === 'o' || k === 'O') ov.hidden = !ov.hidden;
  else if (/^[0-9]$/.test(k)) { e.preventDefault(); show(k === '0' ? 9 : +k - 1); }
  else if (k === 'Home') show(0);
  else if (k === 'End') show(slides.length - 1, 'end');
  else if (k === 'f' || k === 'F' || k === 'F5') {
    e.preventDefault();
    if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {});
  } else if (k === 'Escape' && document.fullscreenElement) document.exitFullscreen();
});
addEventListener('click', () => next());
let hideT; addEventListener('mousemove', () => { document.body.classList.remove('nocursor'); clearTimeout(hideT); hideT = setTimeout(() => document.body.classList.add('nocursor'), 2000); });
addEventListener('resize', fit);
fit();
show(Math.max(0, (parseInt(location.hash.slice(1)) || 1) - 1));
requestAnimationFrame(loop);
window.talk = {show, count: slides.length, slides, next, prev};
