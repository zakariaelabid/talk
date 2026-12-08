// The six slides of the 6-minute pitch. Each: {title, sub, html, steps, mount, enter, step, tick, notes, source}.
import {el, txt, clamp, ease, seg, lerp, rng, gauss, cloud, arrowDefs, mref, ramp, project} from './lib.js';
import {mArch, mLoss, mLatent, mProbe, mOpt} from './methods.js';

// ---------------------------------------------------------------- 1. Title
const s1 = {
  bare: true,
  title: 'MolecuLA: Learning Molecules As A Language',
  html: `
  <div style="position:absolute;inset:0">
    <img id="hero" alt="" style="position:absolute;left:60px;top:14px;height:470px">
    <img id="casus" alt="CASUS" style="position:absolute;right:60px;top:40px;width:330px">
    <div style="position:absolute;left:52px;right:52px;top:500px;height:262px;background:#005AA0;color:#fff;padding:26px 46px">
      <div style="font-size:42px;font-weight:700;line-height:1.2">MolecuLA: Learning Molecules As A Language<br>For Generative And Interpretable Chemistry</div>
      <div style="font-size:30px;margin-top:20px"><b>Zakaria Elabid</b> <span style="opacity:.85;font-size:22px">&nbsp;with J. Andrzejewski, B. Brzoza, A. Cangi</span></div>
      <div style="font-size:19px;margin-top:10px;opacity:.95">Department Machine Learning for Materials Design · Center for Advanced Systems Understanding (CASUS) · <b>Helmholtz-Zentrum Dresden-Rossendorf (HZDR)</b></div>
      <div style="font-size:17px;margin-top:6px;opacity:.8">HZDR Science Conference · 9 December 2026 · z.elabid@hzdr.de</div>
    </div>
    <img id="inst" alt="Institute of HZDR" style="position:absolute;left:60px;top:776px;height:84px">
    <img id="partners" alt="Participating institutions and funding" style="position:absolute;left:300px;top:778px;height:82px;max-width:1240px">
  </div>`,
  mount(r, A) {
    r.querySelector('#hero').src = A.hero; r.querySelector('#casus').src = A.casus;
    r.querySelector('#inst').src = A.hzdrInst; r.querySelector('#partners').src = A.partners;
  },
  notes: 'Good morning. I am Zakaria Elabid from CASUS at HZDR. In the next six minutes I want to show you that an AI model which reads molecules the way a language model reads sentences can learn real chemistry, and that we can use it to steer molecules towards properties we want.',
  source: 'Z. Elabid, J. Andrzejewski, B. Brzoza, A. Cangi, arXiv:2605.06303 (2026).',
};

// ---------------------------------------------------------------- 2. Problem + analogy
const s2 = {
  title: 'Chemical space is huge. Can we steer through it?',
  sub: 'Words have directions in language models. Do molecules?',
  steps: 1,
  html: `
  <div class="idea"><b>The idea:</b> language models turn meanings into directions. If a model learns molecules as a language, chemical properties might become directions too.</div>
  <div style="position:absolute;left:0;top:118px;width:360px">
    <div class="stat"><div class="v">~10<sup style="font-size:34px">33</sup></div><div class="l">possible small, drug-like organic molecules: far more than the stars in the observable universe</div></div>
    <div class="cap" style="margin-top:18px">Testing them one by one is impossible. We need a <b style="color:#005AA0">map</b> with a <b style="color:#005AA0">steering wheel</b>.</div>
  </div>
  <div style="position:absolute;left:390px;top:110px;width:520px;height:520px">
    <svg id="analogy" viewBox="0 0 520 520" width="520" height="520"></svg>
    <div class="cap" style="position:absolute;left:0;right:0;bottom:4px;text-align:center">In word models: <b>king − man + woman ≈ queen</b></div>
  </div>
  <div data-step="1" style="position:absolute;left:930px;top:110px;width:550px">
    <div style="position:relative;height:430px;overflow:hidden;border-radius:10px;background:#fbfcfe"><img id="molmap" alt="" style="width:550px;height:430px;object-fit:cover"></div>
    <div class="verdict" style="margin-top:14px;border-left-color:#005AA0;background:#eaf3fa">Is there a direction in a molecule map for <b>“more oily”</b> or <b>“more water-loving”</b>?</div>
  </div>`,
  mount(r, A) {
    r.querySelector('#molmap').src = A.molMap;
    const svg = r.querySelector('#analogy'); arrowDefs(svg);
    const O = [20, 440], V = {man: [135, -171], king: [194, -333], woman: [270, -36]};
    const d = [V.king[0] - V.man[0], V.king[1] - V.man[1]];
    const P = (v, o = O) => [o[0] + v[0], o[1] + v[1]];
    const mk = (id, c, m, w = 4, dash) => el('line', {id, stroke: c, 'stroke-width': w, 'marker-end': mref(svg, m), 'stroke-dasharray': dash || ''}, svg);
    this.L = {man: mk('a-man', '#222', 'ah-k'), king: mk('a-king', '#222', 'ah-k'), diff: mk('a-diff', '#c0392b', 'ah-r', 4, '10 7'), woman: mk('a-woman', '#222', 'ah-k'), queen: mk('a-queen', '#5a9e1b', 'ah-g', 5)};
    const lab = (t, x, y, c = '#222') => { const e = el('text', {x, y, 'font-size': 26, fill: c, 'font-weight': 700}, svg); e.textContent = t; return e; };
    this.T = {man: lab('man', 45, 262), king: lab('king', 226, 100), diff: lab('king − man', 205, 200, '#c0392b'), woman: lab('woman', 232, 446), queen: lab('queen', 362, 240, '#5a9e1b')};
    this.geo = {O, V, d, P};
  },
  tick(r, t) {
    const {O, V, d, P} = this.geo, L = this.L, T = this.T, T9 = t % 10;
    const draw = (line, a, b, f) => { const x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f; line.setAttribute('x1', a[0]); line.setAttribute('y1', a[1]); line.setAttribute('x2', x); line.setAttribute('y2', y); line.style.opacity = f > 0.02 ? 1 : 0; };
    const fade = T9 > 9.3 ? 1 - (T9 - 9.3) / 0.7 : 1;
    draw(L.man, O, P(V.man), seg(T9, 0.2, 1.1)); draw(L.king, O, P(V.king), seg(T9, 1.1, 2.0));
    draw(L.woman, O, P(V.woman), seg(T9, 3.0, 3.9));
    // the king − man arrow: first drawn at the tip of man, then carried to the tip of woman
    const mv = seg(T9, 4.3, 6.0), start = [P(V.man)[0] + (P(V.woman)[0] - P(V.man)[0]) * mv, P(V.man)[1] + (P(V.woman)[1] - P(V.man)[1]) * mv];
    draw(L.diff, start, [start[0] + d[0], start[1] + d[1]], seg(T9, 2.0, 2.9));
    draw(L.queen, O, P([V.woman[0] + d[0], V.woman[1] + d[1]]), seg(T9, 6.2, 7.1));
    T.man.style.opacity = seg(T9, .6, 1.1); T.king.style.opacity = seg(T9, 1.5, 2); T.woman.style.opacity = seg(T9, 3.4, 3.9);
    T.diff.style.opacity = seg(T9, 2.4, 2.9); T.queen.style.opacity = seg(T9, 6.7, 7.1);
    const dx = (P(V.woman)[0] - P(V.man)[0]) * mv, dy = (P(V.woman)[1] - P(V.man)[1]) * mv;
    T.diff.setAttribute('transform', `translate(${dx},${dy})`);
    r.querySelector('#analogy').style.opacity = fade;
  },
  notes: 'Chemical space is enormous: there are estimated to be around ten to the thirty-three small drug-like molecules, far too many to test. In language AI there is a famous trick: words become arrows in space, and the arrow from man to king is the same as from woman to queen. So meanings become directions. [click] Our question: if a model learns molecules as a language, does it also learn directions like “more oily” or “more water-loving” that we can follow?',
  source: '10^33: common estimate for drug-like chemical space (Polishchuk et al., J. Comput.-Aided Mol. Des. 2013). Word-vector analogy: Mikolov et al. 2013. Map illustration from the group deck.',
};

// ---------------------------------------------------------------- 3. Model
const s3 = {
  title: 'MolecuLA reads molecules like sentences',
  sub: 'A Transformer learns to compress each molecule into a point on a map, and back',
  steps: 1,
  html: `
  <svg id="pipe" viewBox="0 0 1480 420" width="1480" height="420" style="position:absolute;left:0;top:0"></svg>
  <div data-step="1" style="position:absolute;left:0;right:0;top:440px;display:grid;grid-template-columns:1fr 1fr 1fr 1.25fr;gap:22px">
    <div class="stat"><div class="v">100%</div><div class="l">of generated molecules are chemically valid</div></div>
    <div class="stat"><div class="v">99.7%</div><div class="l">of generated molecules are new (not in training data)</div></div>
    <div class="stat"><div class="v">97.8%</div><div class="l">of test molecules are rebuilt exactly from their point</div></div>
    <div class="card" style="font-size:22px;line-height:1.45;padding-top:26px">Trained on <b style="color:#005AA0">794,403</b> real molecules from chemical patents, with <b style="color:#005AA0">no property labels</b>: it only learns to read and rewrite.</div>
  </div>`,
  mount(r, A) {
    const svg = r.querySelector('#pipe'); arrowDefs(svg);
    const box = (x, y, w, h, fill, stroke) => el('rect', {x, y, width: w, height: h, rx: 14, fill, stroke, 'stroke-width': 2}, svg);
    const txt = (t, x, y, size = 20, fill = '#333', weight = 400, anchor = 'middle') => { const e = el('text', {x, y, 'font-size': size, fill, 'font-weight': weight, 'text-anchor': anchor}, svg); e.textContent = t; return e; };
    // molecule in
    const g1 = el('g', {transform: 'translate(0,70) scale(0.6)'}, svg); g1.innerHTML = A.molSvg.replace(/<\?xml[^>]*>/, '');
    txt('Molecule', 108, 270, 22, '#005AA0', 700); txt('(paracetamol)', 108, 296, 19, '#5b6470');
    // SELFIES tokens
    box(240, 40, 340, 250, '#f4f7fb', '#cfd9e6');
    this.tok = []; let x = 256, y = 64;
    for (const t of A.selfies) {
      const w = 12 + t.length * 11.5;
      if (x + w > 568) { x = 256; y += 42; }
      const r_ = el('rect', {x, y, width: w, height: 32, rx: 6, fill: '#fff', stroke: '#9fb6cc'}, svg);
      const tx = txt(t, x + w / 2, y + 22, 17, '#1d1d1f'); tx.style.fontFamily = 'Consolas,Menlo,monospace';
      this.tok.push(r_); x += w + 7;
    }
    txt('SELFIES “sentence”', 410, 322, 22, '#005AA0', 700); txt('every string is a valid molecule', 410, 348, 19, '#5b6470');
    // encoder
    box(620, 95, 150, 140, '#eaf3fa', '#005AA0'); txt('Encoder', 695, 160, 23, '#005AA0', 700); txt('Transformer', 695, 188, 18, '#5b6470');
    // latent map
    const gc = el('g', {}, svg); cloud(gc, 935, 165, 120, 105, 230, 7);
    txt('Latent map', 935, 322, 22, '#005AA0', 700); txt('256 numbers per molecule (sketch in 2D)', 935, 348, 19, '#5b6470');
    this.dot = el('circle', {cx: 975, cy: 140, r: 11, fill: '#F26B43', stroke: '#fff', 'stroke-width': 3}, svg);
    this.halo = el('circle', {cx: 975, cy: 140, r: 11, fill: 'none', stroke: '#F26B43', 'stroke-width': 3}, svg);
    // decoder
    box(1100, 95, 150, 140, '#eaf3fa', '#005AA0'); txt('Decoder', 1175, 160, 23, '#005AA0', 700); txt('Transformer', 1175, 188, 18, '#5b6470');
    // molecule out
    this.gout = el('g', {transform: 'translate(1270,70) scale(0.58)'}, svg); this.gout.innerHTML = A.molSvg.replace(/<\?xml[^>]*>/, '');
    txt('Same molecule', 1375, 270, 22, '#005AA0', 700); txt('back', 1375, 296, 19, '#5b6470');
    // arrows
    for (const [a, b] of [[222, 238], [585, 615], [775, 805], [1065, 1095], [1255, 1285]]) el('line', {x1: a, y1: 165, x2: b, y2: 165, stroke: '#005AA0', 'stroke-width': 3, 'marker-end': mref(svg, 'ah-b')}, svg);
    this.pulse = el('circle', {r: 9, fill: '#F26B43', cx: -50, cy: 165}, svg);
  },
  tick(r, t) {
    const T = t % 8, n = this.tok.length;
    this.tok.forEach((k, i) => { const on = T > 0.3 + i * 0.12 && T < 7.4; k.setAttribute('fill', on ? '#d6ebf8' : '#fff'); k.setAttribute('stroke', on ? '#005AA0' : '#9fb6cc'); });
    const tA = 0.3 + n * 0.12; // tokens done
    let px = -50;
    if (T > tA && T < tA + 0.8) px = 580 + (700 - 580) * seg(T, tA, tA + 0.8);
    else if (T > tA + 0.8 && T < tA + 1.5) px = 770 + (975 - 770) * seg(T, tA + 0.8, tA + 1.5);
    else if (T > tA + 2.1 && T < tA + 3.1) px = 975 + (1290 - 975) * seg(T, tA + 2.1, tA + 3.1);
    this.pulse.setAttribute('cx', px); this.pulse.style.opacity = px > 0 ? 1 : 0;
    const dotOn = T > tA + 1.4 && T < 7.6;
    this.dot.style.opacity = dotOn ? 1 : 0;
    const h = (((T - tA - 1.4) % 1.2) + 1.2) % 1.2 / 1.2; this.halo.setAttribute('r', 11 + 22 * h); this.halo.style.opacity = dotOn ? 1 - h : 0;
    this.gout.style.opacity = seg(T, tA + 3.0, tA + 3.6) * (T < 7.6 ? 1 : 0);
  },
  notes: 'We call the model MolecuLA. A molecule like paracetamol is written as a SELFIES string, a chemical “sentence” in which every possible string is a valid molecule. A Transformer, the same architecture behind ChatGPT, encodes that sentence into a point on a map: 256 numbers per molecule. A second Transformer decodes the point back into the molecule. [click] It works well: every generated molecule is valid, 99.7 percent are new, and almost 98 percent of unseen molecules come back exactly. Importantly, we never told the model any chemical property. It only learned to read and rewrite.',
  source: 'Preprint Table 2, autoregressive MultiSlotting Transformer-VAE: generation validity 1.0000, novelty 0.9972, uniqueness 0.9964, sequence accuracy 0.9780 (token accuracy 0.9951), family retention 0.8512. Data: 794,403 molecules, 80/10/10 split. Latent size 256.',
};

// ---------------------------------------------------------------- 4. Shortcut check
const R2 = [ // [label, group, raw, residual] — preprint Tables 3 and 4 (autoregressive model)
  ['3D-ness (FractionCSP3)', 'chem', 0.8951, 0.8313],
  ['Polar surface (TPSA)', 'chem', 0.8059, 0.6863],
  ['Oiliness (cLogP)', 'chem', 0.7967, 0.6861],
  ['H-bond acceptors (HBA)', 'chem', 0.8008, 0.6759],
  ['Complexity (BertzCT)', 'size', 0.9512, 0.7009],
  ['Heavy atoms (size)', 'size', 0.9750, 0.6554],
  ['Molecular weight', 'size', 0.9480, 0.5918],
];
const s4 = {
  title: 'The trap: is it chemistry, or just string length?',
  sub: 'A longer string means a bigger molecule, so size is easy to “predict” without any chemistry',
  steps: 1,
  html: `
  <div style="position:absolute;left:0;top:0;width:930px">
    <svg id="bars" class="chart" viewBox="0 0 930 560" width="930" height="560"></svg>
  </div>
  <div style="position:absolute;left:965px;top:0;width:515px">
    <div class="idea"><b>The test:</b> how well can each property be read off the map (R²)? Then remove everything that string length and token counts alone explain, and read again.</div>
    <div class="card" style="margin-top:18px;font-size:20px;line-height:1.45"><b style="color:#005AA0">R²</b> = share of a property's variation the map explains (1 = all, 0 = none).<br>String length tracks molecule size almost perfectly: rank correlation <b>0.98</b> with the number of heavy atoms.</div>
    <div data-step="1" class="verdict" style="margin-top:18px">Size signals keep only <b>62–74%</b> of their R². Chemical signals keep <b>84–93%</b>: the map holds chemistry beyond string statistics.</div>
  </div>`,
  mount(r) {
    const svg = r.querySelector('#bars');
    const L = 300, W = 450, top = 50, bh = 44, gap = 18, grpGap = 46;
    const x = (v) => L + v * W;
    const g = el('g', {class: 'grid'}, svg);
    for (const v of [0, 0.25, 0.5, 0.75, 1]) {
      el('line', {x1: x(v), x2: x(v), y1: 30, y2: 545, stroke: '#e3e8ee'}, g);
      const t = el('text', {x: x(v), y: 22, 'font-size': 17, fill: '#5b6470', 'text-anchor': 'middle'}, g); t.textContent = v === 1 ? 'R² = 1' : v;
    }
    this.rows = []; let y = top;
    const grpLab = (t, y, c) => { const e = el('text', {x: 0, y, 'font-size': 18, 'font-weight': 700, fill: c}, svg); e.textContent = t; };
    grpLab('CHEMISTRY', y + 4, '#005AA0'); y += 14;
    R2.forEach(([lab, grp, raw, res], i) => {
      if (i === 4) { y += grpGap - 14; grpLab('SIZE & STRING LENGTH', y + 4, '#c4552e'); y += 14; }
      const c = grp === 'chem' ? '#005AA0' : '#F26B43';
      const t = el('text', {x: L - 12, y: y + bh / 2 + 7, 'font-size': 20, fill: '#1d1d1f', 'text-anchor': 'end'}, svg); t.textContent = lab;
      const ghost = el('rect', {x: L, y, height: bh, width: 0, fill: 'none', stroke: c, 'stroke-width': 2, 'stroke-dasharray': '6 4'}, svg);
      const bar = el('rect', {x: L, y, height: bh, width: 0, fill: c}, svg);
      const val = el('text', {x: L, y: y + bh / 2 + 7, 'font-size': 19, fill: '#1d1d1f', 'font-weight': 700}, svg);
      this.rows.push({raw, res, bar, ghost, val});
      y += bh + gap;
    });
    el('line', {x1: L, x2: L, y1: 30, y2: 545, stroke: '#333', 'stroke-width': 2}, svg);
    const lg = el('g', {}, svg); this.legend = lg;
    el('rect', {x: L, y: 530, width: 30, height: 14, fill: 'none', stroke: '#777', 'stroke-dasharray': '5 3', 'stroke-width': 2}, lg);
    const lt = el('text', {x: L + 40, y: 543, 'font-size': 17, fill: '#5b6470'}, lg); lt.textContent = 'before removing string-length effects';
    this.W = W; this.L = L;
  },
  enter() { this.from = null; },
  step(r, k) { this.k = k; this.ts = performance.now(); },
  tick(r, t, k) {
    const {L, W} = this;
    const grow = k >= 1 ? 1 : seg(t, 0.1, 1.3);
    const sh = k >= 1 ? seg(t, 0.2, 1.6) : 0;
    this.legend.style.opacity = k >= 1 ? 1 : 0;
    for (const row of this.rows) {
      const v = row.raw * grow + (row.res - row.raw) * sh;
      row.bar.setAttribute('width', Math.max(2, v * W));
      row.ghost.setAttribute('width', row.raw * W); row.ghost.style.opacity = k >= 1 ? 1 : 0;
      row.val.setAttribute('x', L + Math.max(v, k >= 1 ? row.raw : v) * W + 10);
      row.val.textContent = k >= 1 && sh > 0.98 ? `${row.res.toFixed(2)}  (keeps ${Math.round(100 * row.res / row.raw)}%)` : v.toFixed(2);
    }
  },
  notes: 'But here is a trap. A model can look clever by learning shortcuts. A longer SELFIES string simply means a bigger molecule, so predicting size says nothing about chemistry. So we test it. First: how well can each property be read off the map? Very well, R-squared up to 0.97. [click] Then we remove everything that string length and simple token counts explain, and measure again. The size-type properties lose a third or more of their signal. The chemical ones, like oiliness and polar surface, keep 84 to 93 percent. So the map really encodes chemistry, not just string length.',
  source: 'Preprint Table 3 (raw R², linear probe, AR model) and Table 4 (residualized R² after regressing out SELFIES length, branch-token count, ring-token count, token entropy). Spearman ρ(SELFIES length, HeavyAtomCount) = 0.9759. Residual R² is computed on the residual target, so it is a lower-variance target than the raw one.',
};

// ---------------------------------------------------------------- 5. Steering
const PROPS = [
  {k: 'cLogP', name: 'Oiliness (cLogP)', desc: 'how strongly the molecule prefers fat over water', unit: '', fmt: (v) => v.toFixed(1)},
  {k: 'TPSA', name: 'Polar surface (TPSA)', desc: 'water-loving surface area, in Å²', unit: ' Å²', fmt: (v) => v.toFixed(0)},
  {k: 'HBA', name: 'H-bond acceptors (HBA)', desc: 'atoms that can accept a hydrogen bond', unit: '', fmt: (v) => v.toFixed(0)},
  {k: 'FractionCSP3', name: '3D-ness (FractionCSP3)', desc: 'share of saturated, three-dimensional carbons', unit: '', fmt: (v) => v.toFixed(2)},
];
const s5 = {
  title: 'Walking along one direction steers the chemistry',
  sub: 'Move through the map, decode each point into a real molecule, measure it',
  steps: 3,
  html: `
  <div class="idea" style="font-size:23px"><b>The idea:</b> a straight-line readout of a property points in one direction on the map. Walk that way, decode, and check the real molecules with standard chemistry software.</div>
  <div id="chips" style="position:absolute;left:0;top:92px"></div>
  <div style="position:absolute;left:0;top:150px;width:480px">
    <svg id="walk" viewBox="0 0 480 440" width="480" height="440"></svg>
  </div>
  <div style="position:absolute;left:500px;top:140px;width:980px">
    <svg id="trav" class="chart" viewBox="0 0 980 470" width="980" height="470"></svg>
  </div>`,
  mount(r, A) {
    this.data = A.traversal;
    r.querySelector('#chips').innerHTML = PROPS.map((p, i) => `<span class="pill" data-i="${i}">${p.name}</span>`).join('');
    // left: sketch of the map with the direction
    const w = r.querySelector('#walk'); arrowDefs(w);
    const g = el('g', {}, w); cloud(g, 240, 200, 200, 165, 420, 11);
    el('line', {x1: 70, y1: 340, x2: 420, y2: 70, stroke: '#005AA0', 'stroke-width': 5, 'marker-end': mref(w, 'ah-b')}, w);
    this.wlab = el('text', {x: 250, y: 120, 'font-size': 22, 'font-weight': 700, fill: '#005AA0', 'text-anchor': 'end'}, w);
    this.wdot = el('circle', {r: 13, fill: '#F26B43', stroke: '#fff', 'stroke-width': 3}, w);
    const c1 = el('text', {x: 240, y: 432, 'font-size': 18, fill: '#5b6470', 'text-anchor': 'middle'}, w); c1.textContent = 'Latent map (sketch): the orange point walks';
    // right: chart
    const svg = r.querySelector('#trav');
    this.pl = {L: 90, R: 950, T: 20, B: 400};
    const defs = el('defs', {}, svg); const cp = el('clipPath', {id: 'trclip'}, defs);
    this.clipRect = el('rect', {x: this.pl.L, y: 0, width: 0, height: 470}, cp);
    this.axis = el('g', {class: 'axis'}, svg);
    const plot = el('g', {'clip-path': 'url(#trclip)'}, svg);
    this.band = el('path', {fill: '#b8dcec', stroke: 'none'}, plot);
    this.line = el('path', {fill: 'none', stroke: '#0b84c6', 'stroke-width': 4}, plot);
    this.head = el('line', {stroke: '#F26B43', 'stroke-width': 2.5, 'stroke-dasharray': '6 5'}, svg);
    this.hdot = el('circle', {r: 9, fill: '#F26B43', stroke: '#fff', 'stroke-width': 3}, svg);
    this.read = el('text', {'font-size': 24, 'font-weight': 700, fill: '#c4552e'}, svg);
    const xl = el('text', {x: (this.pl.L + this.pl.R) / 2, y: 462, 'font-size': 19, fill: '#5b6470', 'text-anchor': 'middle'}, svg);
    xl.textContent = 'Steps along the direction (α)  ·  50 starting molecules: line = median, band = middle 50%';
    this.ylab = el('text', {'font-size': 19, fill: '#5b6470', 'text-anchor': 'middle', transform: 'translate(24,210) rotate(-90)'}, svg);
  },
  setProp(i) {
    if (this.cur === i) return; this.cur = i;
    const p = PROPS[i], d = this.data[p.k], {L, R, T, B} = this.pl;
    let lo = Math.min(...d.map((q) => q[2])), hi = Math.max(...d.map((q) => q[3]));
    const pad = (hi - lo) * 0.06; lo -= pad; hi += pad;
    const X = (a) => L + (a + 150) / 300 * (R - L), Y = (v) => B - (v - lo) / (hi - lo) * (B - T);
    this.X = X; this.Y = Y;
    this.band.setAttribute('d', 'M' + d.map((q) => `${X(q[0])},${Y(q[3])}`).join('L') + 'L' + d.slice().reverse().map((q) => `${X(q[0])},${Y(q[2])}`).join('L') + 'Z');
    this.line.setAttribute('d', 'M' + d.map((q) => `${X(q[0])},${Y(q[1])}`).join('L'));
    this.axis.innerHTML = '';
    const ticks = (() => { const span = hi - lo, st = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50].find((s) => span / s <= 7); const a = []; for (let v = Math.ceil(lo / st) * st; v <= hi; v += st) a.push(+v.toFixed(3)); return a; })();
    for (const v of ticks) {
      el('line', {x1: L, x2: R, y1: Y(v), y2: Y(v), stroke: '#e6eaef'}, this.axis);
      const t = el('text', {x: L - 10, y: Y(v) + 6, 'font-size': 17, fill: '#5b6470', 'text-anchor': 'end'}, this.axis); t.textContent = v;
    }
    for (const a of [-150, -100, -50, 0, 50, 100, 150]) {
      el('line', {x1: X(a), x2: X(a), y1: T, y2: B, stroke: '#eef1f4'}, this.axis);
      const t = el('text', {x: X(a), y: B + 26, 'font-size': 17, fill: '#5b6470', 'text-anchor': 'middle'}, this.axis); t.textContent = a;
    }
    el('line', {x1: L, x2: R, y1: B, y2: B, stroke: '#333', 'stroke-width': 1.5}, this.axis);
    el('line', {x1: L, x2: L, y1: T, y2: B, stroke: '#333', 'stroke-width': 1.5}, this.axis);
    this.ylab.textContent = p.name;
    this.wlab.textContent = `more ${p.k}`;
    this.wlab.setAttribute('transform', 'rotate(-37.6 250 120)');
    for (const c of this.root.querySelectorAll('#chips .pill')) c.classList.toggle('on', +c.dataset.i === i);
  },
  enter(r) { this.root = r; },
  step(r, k) { this.root = r; this.setProp(k); },
  tick(r, t) {
    const T = t % 8.5, f = seg(T, 0.4, 6.6), d = this.data[PROPS[this.cur].k], {L, R, T: top, B} = this.pl;
    const fade = T > 7.9 ? 0 : 1;
    const a = -150 + 300 * f;
    this.clipRect.setAttribute('width', (R - L) * f + 1);
    // median at α
    let j = d.findIndex((q) => q[0] >= a); if (j < 0) j = d.length - 1;
    const v = d[j][1], x = this.X(a), y = this.Y(v), p = PROPS[this.cur];
    this.head.setAttribute('x1', x); this.head.setAttribute('x2', x); this.head.setAttribute('y1', top); this.head.setAttribute('y2', B);
    this.hdot.setAttribute('cx', x); this.hdot.setAttribute('cy', y);
    this.read.textContent = `≈ ${p.fmt(v)}${p.unit}`;
    this.read.setAttribute('x', Math.min(x + 22, R - 120)); this.read.setAttribute('y', Math.max(y - 16, top + 26));
    for (const e of [this.head, this.hdot, this.read]) e.style.opacity = fade;
    this.wdot.setAttribute('cx', 70 + 350 * f); this.wdot.setAttribute('cy', 340 - 270 * f); this.wdot.style.opacity = fade;
  },
  notes: 'Now the exciting part: steering. For each property we fit the simplest possible readout, a straight line, and that line points in one direction on the map. We start from 50 random molecules, walk along that direction, decode every point back into a real molecule, and measure the property with standard chemistry software. Here is oiliness: as we walk, the measured value climbs from about 1 to almost 7. [click] Polar surface area: the strongest response, from about 18 to 140. [click] Hydrogen-bond acceptors climb in steps, from 1 to 9. [click] And three-dimensionality rises from 0.14 to 0.8. The model never saw these properties during training, yet they behave like steerable directions.',
  source: 'Curves traced from preprint Fig. 2 (median and interquartile range over 50 seeds, α ∈ [−150, 150], 100 steps); readout values are approximate (±2% of axis range). Same behaviour reported for HeavyAtomCount and BertzCT (Fig. 9). RingCount less regular; SA score unstable (not shown). Linear-attention and simple-attention baselines show plateaus and saturation (Figs. 11–12).',
};

// ---------------------------------------------------------------- 6. Takeaways
const s6 = {
  title: 'Takeaways',
  sub: 'A language model for molecules learns chemistry you can steer',
  steps: 2,
  html: `
  <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:24px">
    <div class="take"><h3>It learns chemistry</h3><p>Without ever seeing a property label, the map keeps <b>84–93%</b> of its chemical signal after string-length shortcuts are removed.</p></div>
    <div class="take" data-step="1" style="border-left-color:#86BC24"><h3>It can be steered</h3><p>Oiliness, polar surface, H-bond acceptors and 3D-ness all rise along <b>one straight direction</b>, measured on real decoded molecules.</p></div>
    <div class="take" data-step="2" style="border-left-color:#F26B43"><h3>Some need curved paths</h3><p>Ring junctions (spiro atoms) are stored, but not along a line: straight readout R² <b>0.09</b> vs small neural net <b>0.63</b>.</p></div>
  </div>
  <div style="position:absolute;left:0;top:250px;width:1120px">
    <div class="card" style="font-size:24px;line-height:1.5"><b style="color:#005AA0">Next:</b> link structure ↔ spectra (IR, NMR, MS) · design molecules by optimising directly in the map</div>
    <div style="font-size:46px;font-weight:700;color:#005AA0;margin-top:44px">Thank you!</div>
    <div class="cap" style="margin-top:8px;font-size:21px">Z. Elabid, J. Andrzejewski, B. Brzoza, A. Cangi · <b>arXiv:2605.06303</b> · z.elabid@hzdr.de</div>
  </div>
  <div style="position:absolute;right:0;top:240px;width:300px;text-align:center">
    <div id="qr" style="width:240px;height:240px;margin:0 auto"></div>
    <div class="cap" style="margin-top:8px">Read the preprint</div>
  </div>`,
  mount(r, A) { const q = r.querySelector('#qr'); q.innerHTML = A.qr; const s = q.querySelector('svg'); s.setAttribute('width', 240); s.setAttribute('height', 240); },
  notes: 'To sum up. First, a model that only learned to read and write molecules ends up with a map that holds real chemistry, not just string length. [click] Second, several properties behave like directions: walk one way and the molecules become oilier, more polar, or more three-dimensional. [click] Third, not everything is a straight line. Some features, like spiro ring junctions, are stored in curved ways that a small neural network can read. Next we want to link structures to their spectra, and design molecules by optimising directly in this map. Thank you.',
  source: 'Residual/raw R² ratios from Tables 3–4. Nonlinear probes Table 7: NumSpiroAtoms 0.088 (linear) vs 0.628 (MLP); NumBridgeheadAtoms 0.152 vs 0.785.',
};

export const slides = [s1, s2, mArch, mLoss, mLatent, s4, mProbe, s5, mOpt, s6];
