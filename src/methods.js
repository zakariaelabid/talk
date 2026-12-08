// Methodology slides: architecture, training objective, latent geometry, probing, one-step optimisation.
import {el, txt, clamp, seg, lerp, rng, gauss, arrowDefs, mref, ramp, project} from './lib.js';

/* ============================================================ 1. Architecture */
export const mArch = {
  title: 'Inside the model: encode, compress, decode',
  sub: 'A Transformer reads the whole molecule, squeezes it into 256 numbers, and writes it back',
  steps: 1,
  html: `
  <div class="idea" style="font-size:22px;padding:10px 20px"><b>The idea:</b> the encoder turns a molecule into a small cloud on the map; the decoder writes a molecule back from any point on it.</div>
  <svg id="arch" viewBox="0 0 1480 300" width="1480" height="300" style="position:absolute;left:0;top:96px"></svg>
  <div data-step="1" style="position:absolute;left:0;right:0;top:440px;display:grid;grid-template-columns:1fr 1fr 1fr 1.3fr;gap:20px">
    <div class="stat" style="padding:16px 16px"><div class="v" style="font-size:46px">100%</div><div class="l">of generated molecules are chemically valid</div></div>
    <div class="stat" style="padding:16px 16px"><div class="v" style="font-size:46px">99.7%</div><div class="l">of generated molecules are new</div></div>
    <div class="stat" style="padding:16px 16px"><div class="v" style="font-size:46px">97.8%</div><div class="l">of test molecules are rebuilt exactly</div></div>
    <div class="card" style="font-size:21px;line-height:1.45;padding:18px 20px">Trained on <b style="color:#005AA0">794,403</b> molecules from chemical patents with <b style="color:#005AA0">no property labels</b>: the model only learns to read and rewrite.</div>
  </div>`,
  mount(r, A) {
    const svg = r.querySelector('#arch'); arrowDefs(svg);
    const box = (x, y, w, h, fill, stroke, dash) => el('rect', {x, y, width: w, height: h, rx: 14, fill, stroke, 'stroke-width': 2, 'stroke-dasharray': dash || ''}, svg);
    const Y = 140;
    const g1 = el('g', {transform: 'translate(-8,64) scale(0.46)'}, svg); g1.innerHTML = A.molSvg.replace(/<\?xml[^>]*>/, '');
    txt(svg, 'Molecule', 76, 240, 20, '#005AA0', 700);
    box(150, 44, 118, 192, '#f4f7fb', '#cfd9e6');
    this.tin = [];
    A.selfies.slice(0, 5).concat(['\u2026']).forEach((t, i) => {
      const y = 56 + i * 30;
      const rc = el('rect', {x: 160, y, width: 98, height: 24, rx: 5, fill: '#fff', stroke: '#9fb6cc'}, svg);
      const e = txt(svg, t, 209, y + 17, 14, '#1d1d1f'); e.style.fontFamily = 'Consolas,Menlo,monospace';
      this.tin.push(rc);
    });
    txt(svg, 'SELFIES', 209, 262, 19, '#005AA0', 700);
    box(292, 44, 282, 192, '#eaf3fa', '#005AA0');
    txt(svg, 'Encoder', 433, 74, 23, '#005AA0', 700);
    txt(svg, '3 blocks \u00b7 8 attention heads', 433, 96, 16, '#5b6470');
    this.enc = []; this.arcs = [];
    for (let i = 0; i < 6; i++) this.enc.push(el('circle', {cx: 325 + i * 43, cy: 200, r: 9, fill: '#fff', stroke: '#005AA0', 'stroke-width': 2}, svg));
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
      if (i === j) continue;
      const x1 = 325 + i * 43, x2 = 325 + j * 43, h = 18 + Math.abs(i - j) * 12;
      this.arcs.push({p: el('path', {d: `M${x1},190 Q${(x1 + x2) / 2},${200 - h} ${x2},190`, fill: 'none', stroke: '#59C6F2', 'stroke-width': 2, opacity: 0}, svg), i});
    }
    txt(svg, 'every symbol looks at every other', 433, 262, 17, '#5b6470');
    box(594, 76, 112, 50, '#fff', '#005AA0'); txt(svg, '\u03bc  centre', 650, 107, 21, '#005AA0', 700);
    box(594, 140, 112, 50, '#fff', '#005AA0'); txt(svg, '\u03c3  spread', 650, 171, 21, '#005AA0', 700);
    txt(svg, 'one small cloud', 650, 216, 17, '#5b6470'); txt(svg, 'per molecule', 650, 236, 17, '#5b6470');
    el('line', {x1: 712, y1: Y, x2: 752, y2: Y, stroke: '#005AA0', 'stroke-width': 3, 'marker-end': mref(svg, 'ah-b')}, svg);
    const se = txt(svg, 'z = \u03bc + \u03c3\u00b7\u03b5', 758, 96, 19, '#F26B43', 700, 'start'); se.style.fontStyle = 'italic';
    txt(svg, 'draw one point', 758, 118, 16, '#5b6470', 400, 'start');
    box(758, 132, 150, 96, '#fff', '#F26B43', '6 4');
    this.slots = [];
    for (let i = 0; i < 8; i++) this.slots.push(el('rect', {x: 768 + i * 17.5, y: 200, width: 11, height: 10, rx: 2, fill: '#F26B43'}, svg));
    txt(svg, 'z', 833, 156, 20, '#F26B43', 700);
    txt(svg, '8 slots \u00d7 32 = 256 numbers', 833, 286, 17, '#5b6470');
    box(926, 44, 282, 192, '#eaf3fa', '#005AA0');
    txt(svg, 'Decoder', 1067, 74, 23, '#005AA0', 700);
    txt(svg, '2 blocks \u00b7 one symbol at a time', 1067, 96, 16, '#5b6470');
    this.dec = []; this.causal = [];
    for (let i = 0; i < 6; i++) {
      const x = 959 + i * 43;
      this.dec.push(el('circle', {cx: x, cy: 200, r: 9, fill: '#fff', stroke: '#9fb6cc', 'stroke-width': 2}, svg));
      if (i) this.causal.push(el('path', {d: `M${x - 43},190 Q${x - 21},162 ${x},190`, fill: 'none', stroke: '#86BC24', 'stroke-width': 2, opacity: 0}, svg));
    }
    txt(svg, 'each symbol sees what is already written', 1067, 262, 17, '#5b6470');
    this.gout = el('g', {transform: 'translate(1224,66) scale(0.44)'}, svg); this.gout.innerHTML = A.molSvg.replace(/<\?xml[^>]*>/, '');
    txt(svg, 'Molecule back', 1322, 240, 20, '#005AA0', 700);
    for (const [a, b] of [[128, 146], [272, 288], [578, 590], [912, 922], [1212, 1228]]) el('line', {x1: a, y1: Y, x2: b, y2: Y, stroke: '#005AA0', 'stroke-width': 3, 'marker-end': mref(svg, 'ah-b')}, svg);
    this.pulse = el('circle', {r: 8, fill: '#F26B43', cx: -60, cy: Y}, svg);
  },
  tick(r, t) {
    const T = t % 9;
    this.tin.forEach((k, i) => k.setAttribute('fill', T > 0.3 + i * 0.16 ? '#d6ebf8' : '#fff'));
    const src = T > 1.3 ? Math.floor(((T - 1.3) * 2.2) % 6) : -1;
    this.enc.forEach((n, i) => n.setAttribute('fill', i === src ? '#59C6F2' : '#fff'));
    for (const a of this.arcs) a.p.style.opacity = a.i === src ? 0.8 : 0;
    const lf = seg(T, 3.4, 4.3), rr = rng(99);
    this.slots.forEach((s) => {
      const h = Math.max(2, (10 + 52 * rr()) * lf);
      s.setAttribute('height', h); s.setAttribute('y', 214 - h);
    });
    const w = Math.floor((T - 5.0) / 0.3);
    this.dec.forEach((n, i) => { const on = T > 5.0 && i <= w; n.setAttribute('fill', on ? '#86BC24' : '#fff'); n.setAttribute('stroke', on ? '#5a9e1b' : '#9fb6cc'); });
    this.causal.forEach((c, i) => { c.style.opacity = T > 5.0 && i < w ? 0.9 : 0; });
    let px = -60;
    if (T > 1.0 && T < 1.4) px = lerp(276, 300, seg(T, 1.0, 1.4));
    else if (T > 3.1 && T < 3.5) px = lerp(580, 760, seg(T, 3.1, 3.5));
    else if (T > 4.6 && T < 5.0) px = lerp(912, 940, seg(T, 4.6, 5.0));
    this.pulse.setAttribute('cx', px); this.pulse.style.opacity = px > 0 ? 1 : 0;
    this.gout.style.opacity = seg(T, 6.9, 7.5) * (T < 8.6 ? 1 : 0);
  },
  notes: 'A quick look inside. The molecule is written as SELFIES symbols. The encoder is a Transformer: three blocks of self-attention, in which every symbol looks at every other symbol, so the model sees the whole molecule at once. It then outputs not a single point but a small cloud: a centre mu and a spread sigma. We draw one point z from that cloud: 256 numbers, organised as eight slots of 32. The decoder is a second Transformer that writes the molecule back one symbol at a time, each symbol seeing the ones already written. [click] The result: every generated molecule is chemically valid, 99.7 percent are new, and almost 98 percent of unseen molecules come back exactly. And it never saw a single property label.',
  source: 'Preprint Sec. 3 and Table 10 (AR MultiSlotting: latent 256, 8 slots, 8 heads, 3 encoder / 2 decoder blocks). Table 2 for validity 1.0000, novelty 0.9972, sequence accuracy 0.9780.',
};

/* ============================================================ 2. Training objective */
export const mLoss = {
  title: 'What the model is trained to do',
  sub: 'Two jobs at once: rebuild the molecule, and keep the map free of holes',
  steps: 1,
  html: `
  <div class="idea" style="font-size:22px;padding:10px 20px"><b>The idea:</b> one term forces the molecule to come back exactly. The other stops the map from scattering into islands, so the space between molecules still decodes.</div>
  <div style="position:absolute;left:0;top:86px;width:556px">
    <div class="card" style="padding:16px 20px">
      <div class="eq" style="font-size:24px;line-height:1.7">
        <div><span style="color:#005AA0">loss</span> = <span style="color:#005AA0;border-bottom:3px solid #005AA0">− log <i>p</i>( symbols | <i>z</i> )</span></div>
        <div style="padding-left:62px">+ <i>β</i> · <span style="color:#F26B43;border-bottom:3px solid #F26B43">KL( <i>q</i>(<i>z</i>|<i>x</i>) ‖ <i>N</i>(0, <i>I</i>) )</span></div>
      </div>
      <div style="display:flex;gap:18px;margin-top:10px;font-size:18px;line-height:1.25">
        <div style="flex:1;color:#005AA0"><b>rebuild it</b><br><span style="color:#5b6470">get every symbol back</span></div>
        <div style="flex:1;color:#c4552e"><b>keep it tidy</b><br><span style="color:#5b6470">pull every cloud towards one shared ball</span></div>
      </div>
    </div>
    <table style="margin-top:14px;font-size:19px;border-collapse:collapse;width:100%">
      <tr><td style="padding:5px 0;width:132px"><i>x</i>, <i>z</i></td><td style="color:#5b6470">the molecule, and its point on the map</td></tr>
      <tr><td style="padding:5px 0"><i>q</i>(<i>z</i>|<i>x</i>)</td><td style="color:#5b6470">the small cloud the encoder gives this molecule</td></tr>
      <tr><td style="padding:5px 0"><i>N</i>(0, <i>I</i>)</td><td style="color:#5b6470">one shared ball centred on zero</td></tr>
      <tr><td style="padding:5px 0"><i>β</i></td><td style="color:#5b6470">how hard we pull; raised in cycles up to 0.03</td></tr>
    </table>
    <div data-step="1" class="verdict" style="margin-top:14px;font-size:21px">No holes means every point between two molecules decodes: <b>interpolation validity 1.00</b>.</div>
  </div>
  <svg id="rec" viewBox="0 0 440 470" width="440" height="470" style="position:absolute;left:590px;top:86px"></svg>
  <svg id="kl" viewBox="0 0 430 470" width="430" height="470" style="position:absolute;left:1050px;top:86px"></svg>`,
  mount(r, A) {
    // --- reconstruction panel
    const s = r.querySelector('#rec');
    el('rect', {x: 0, y: 0, width: 440, height: 470, rx: 12, fill: '#f8fafc', stroke: '#e3e8ee'}, s);
    txt(s, 'Rebuild it', 220, 34, 23, '#005AA0', 700);
    txt(s, 'the decoder is scored symbol by symbol', 220, 58, 17, '#5b6470');
    const toks = A.selfies.slice(0, 7);
    this.pairs = [];
    toks.forEach((t, i) => {
      const y = 92 + i * 42;
      const a = el('rect', {x: 40, y, width: 150, height: 32, rx: 5, fill: '#eaf3fa', stroke: '#9fb6cc'}, s);
      const at = txt(s, t, 115, y + 22, 15, '#1d1d1f'); at.style.fontFamily = 'Consolas,Menlo,monospace';
      el('line', {x1: 196, y1: y + 16, x2: 244, y2: y + 16, stroke: '#c3cdd8', 'stroke-width': 2}, s);
      const b = el('rect', {x: 250, y, width: 150, height: 32, rx: 5, fill: '#fff', stroke: '#9fb6cc'}, s);
      const bt = txt(s, t, 325, y + 22, 15, '#1d1d1f'); bt.style.fontFamily = 'Consolas,Menlo,monospace';
      this.pairs.push({b, bt, good: t, bad: ['[N]', '[C]', '[=C]', '[O]', '[Ring1]', '[Branch1]', '[=O]'][i % 7]});
    });
    txt(s, 'written out', 325, 84, 16, '#5b6470'); txt(s, 'the molecule', 115, 84, 16, '#5b6470');
    txt(s, 'wrong symbols cost the model', 220, 416, 17, '#5b6470');
    el('rect', {x: 40, y: 430, width: 360, height: 18, rx: 9, fill: '#e8edf2'}, s);
    this.lossBar = el('rect', {x: 40, y: 430, width: 360, height: 18, rx: 9, fill: '#F26B43'}, s);
    this.lossTxt = txt(s, '', 220, 466, 17, '#c4552e', 700);
    // --- KL panel
    const k = r.querySelector('#kl'); arrowDefs(k);
    el('rect', {x: 0, y: 0, width: 430, height: 470, rx: 12, fill: '#f8fafc', stroke: '#e3e8ee'}, k);
    txt(k, 'Keep it tidy', 215, 34, 23, '#F26B43', 700);
    this.klCap = txt(k, '', 215, 58, 17, '#5b6470');
    el('circle', {cx: 215, cy: 240, r: 142, fill: 'none', stroke: '#cfd9e6', 'stroke-dasharray': '7 6'}, k);
    txt(k, 'the shared ball', 215, 410, 16, '#9aa6b4');
    const rr = rng(4242); this.blobs = [];
    for (let i = 0; i < 26; i++) {
      const a = rr() * Math.PI * 2, d = Math.sqrt(rr());
      this.blobs.push({
        e: el('ellipse', {cx: 0, cy: 0, rx: 10, ry: 10, fill: '#59C6F2', opacity: 0.5}, k),
        far: [215 + Math.cos(a) * (104 + 72 * d), 240 + Math.sin(a) * (100 + 70 * d)],
        near: [215 + Math.cos(a) * 122 * d, 240 + Math.sin(a) * 118 * d],
        s: 0.45 + rr() * 0.5,
      });
    }
    this.probe = el('circle', {cx: 296, cy: 182, r: 8, fill: '#F26B43', stroke: '#fff', 'stroke-width': 2}, k);
    this.probeTxt = txt(k, '', 215, 448, 18, '#1d1d1f', 700);
  },
  tick(r, t) {
    const T = t % 9;
    // reconstruction: wrong symbols become right
    const fixed = Math.floor((T - 1.2) / 0.52);
    let wrong = 0;
    this.pairs.forEach((p, i) => {
      const ok = T > 1.2 && i < fixed;
      if (!ok) wrong++;
      p.bt.textContent = ok ? p.good : p.bad;
      p.bt.setAttribute('fill', ok ? '#1d1d1f' : '#c0392b');
      p.b.setAttribute('fill', ok ? '#eef7e6' : '#fdecea');
      p.b.setAttribute('stroke', ok ? '#86BC24' : '#e2a79f');
    });
    const f = wrong / this.pairs.length;
    this.lossBar.setAttribute('width', Math.max(3, 360 * f));
    this.lossTxt.textContent = wrong ? `${wrong} of 7 symbols wrong` : 'every symbol correct';
    this.lossTxt.setAttribute('fill', wrong ? '#c4552e' : '#5a9e1b');
    // KL: islands → packed ball
    const mix = T < 4.2 ? 0 : seg(T, 4.2, 6.2);
    for (const b of this.blobs) {
      const x = lerp(b.far[0], b.near[0], mix), y = lerp(b.far[1], b.near[1], mix);
      const rx = lerp(7 * b.s, 34 * b.s, mix);
      b.e.setAttribute('cx', x); b.e.setAttribute('cy', y);
      b.e.setAttribute('rx', rx); b.e.setAttribute('ry', rx * 0.86);
      b.e.setAttribute('opacity', lerp(0.75, 0.33, mix));
    }
    this.klCap.textContent = mix > 0.5 ? 'with the KL term: the clouds overlap' : 'without it: islands, with gaps between';
    this.probeTxt.textContent = mix > 0.5 ? '✓ a point here decodes to a real molecule' : '✗ a point here decodes to nothing useful';
    this.probeTxt.setAttribute('fill', mix > 0.5 ? '#5a9e1b' : '#c0392b');
    this.probe.setAttribute('opacity', 1);
  },
  notes: 'What is it actually trained on? Two terms. The first says: rebuild the molecule, every symbol correct. On its own that term would let the model memorise, scattering molecules into isolated islands with empty space between them, and a point in that empty space decodes to nothing. The second term, the KL term, pulls every molecule\'s cloud towards one shared ball, so the clouds overlap and the gaps close. Beta controls how hard we pull; we raise it in cycles up to 0.03. [click] That is exactly why the map is navigable: every point on the line between two molecules decodes to a valid molecule, interpolation validity 1.00.',
  source: 'Preprint Sec. 3.2 (reconstruction + KL objective), Table 10 (max_beta 0.03, cyclical schedule, cycle_length 15), Table 2 (interpolation valid fraction 1.0000 for all three models). Panels are schematic illustrations of the two terms.',
};

/* ============================================================ 3. Latent geometry in 3D */
export const mLatent = {
  title: 'The map has a shape',
  sub: 'Every molecule is one point. Colour them by a property the model never saw',
  steps: 3,
  html: `
  <canvas id="cv" width="1800" height="1000" style="position:absolute;left:0;top:0;width:900px;height:500px"></canvas>
  <div class="cap" style="position:absolute;left:0;top:508px;width:900px;text-align:center">Sketch: the map has 256 dimensions; three of them are drawn here, with a made-up cloud of the same shape.</div>
  <div style="position:absolute;left:940px;top:0;width:540px">
    <div class="idea" style="font-size:21px;padding:12px 18px"><b>The idea:</b> if the map were disorganised, colour would be scattered at random. It is not.</div>
    <div style="margin-top:18px;font-size:22px;line-height:1.4">
      <div style="margin-bottom:14px"><span class="pill on" style="font-size:17px;padding:4px 12px">1</span> &nbsp;One dot = one molecule.</div>
      <div data-step="1" style="margin-bottom:14px"><span class="pill on" style="font-size:17px;padding:4px 12px">2</span> &nbsp;Colour = oiliness (cLogP). <b style="color:#005AA0">Blue is low, orange is high</b> — and the colours are not mixed up, they lie in bands.</div>
      <div data-step="2" style="margin-bottom:14px"><span class="pill on" style="font-size:17px;padding:4px 12px">3</span> &nbsp;So one <b>direction</b> runs from low to high, with surfaces of near-equal value across it.</div>
      <div data-step="3"><span class="pill on" style="font-size:17px;padding:4px 12px">4</span> &nbsp;Walking along that direction is how we steer.</div>
    </div>
    <div data-step="3" class="verdict" style="margin-top:20px;font-size:21px">In 256 dimensions this direction is a single vector <i>w</i>. The next slides ask how we find it, and whether a straight line is enough.</div>
  </div>`,
  mount(r) {
    const cv = r.querySelector('#cv'); this.cx = cv.getContext('2d');
    const rr = rng(20260612);
    const W = [0.60, 0.54, 0.59], n = Math.hypot(...W); this.w = W.map((v) => v / n);
    // a few family lobes so the cloud looks organic rather than a plain blob
    const lobes = [];
    for (let i = 0; i < 7; i++) lobes.push([gauss(rr) * 0.75, gauss(rr) * 0.6, gauss(rr) * 0.7]);
    this.pts = [];
    for (let i = 0; i < 1500; i++) {
      const L = lobes[i % lobes.length];
      const p = [L[0] + gauss(rr) * 0.52, L[1] + gauss(rr) * 0.45, L[2] + gauss(rr) * 0.5];
      const s = 1.55 / Math.max(1, Math.hypot(...p) / 1.55);
      const q = [p[0] * s * 0.9, p[1] * s * 0.78, p[2] * s * 0.86];
      const d = q[0] * this.w[0] + q[1] * this.w[1] + q[2] * this.w[2];
      this.pts.push({p: q, v: clamp((d + 1.5) / 3 + gauss(rr) * 0.07), r0: rr()});
    }
    // perpendicular frame for the iso-discs
    const a = Math.abs(this.w[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
    const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const norm = (u) => { const m = Math.hypot(...u); return u.map((c) => c / m); };
    this.u1 = norm(cross(this.w, a)); this.u2 = norm(cross(this.w, this.u1));
  },
  tick(r, t, k) {
    const g = this.cx, W = 1800, H = 1000, S = 2; // canvas is drawn at 2× for sharpness
    g.clearRect(0, 0, W, H);
    const yaw = 0.45 + t * 0.22, pitch = -0.33 + Math.sin(t * 0.17) * 0.1;
    const P = (p) => project(p, yaw, pitch, W / 2, H / 2 + 10 * S, 150 * S, 6);
    const col = seg(t, 0.2, 1.4);
    const pts = this.pts.map((q) => ({...q, pr: P(q.p)})).sort((a, b) => b.pr[2] - a.pr[2]);
    for (const q of pts) {
      const [x, y, , kk] = q.pr;
      g.globalAlpha = clamp(0.22 + (kk - 0.78) * 1.9, 0.12, 0.85);
      g.fillStyle = k >= 1 && q.r0 < col ? ramp(q.v) : '#9fb3c6';
      g.beginPath(); g.arc(x, y, (1.7 + (kk - 0.8) * 7) * S, 0, 6.2832); g.fill();
    }
    g.globalAlpha = 1;
    if (k >= 2) {
      const f = seg(t, 0.1, 1.1);
      // iso-discs across the direction
      g.lineWidth = 1.6 * S;
      for (const s of [-1.15, 0, 1.15]) {
        g.strokeStyle = ramp((s + 1.5) / 3); g.globalAlpha = 0.5 * f;
        g.beginPath();
        for (let i = 0; i <= 48; i++) {
          const a = i / 48 * 6.2832, R = 1.05;
          const p = [0, 1, 2].map((d) => this.w[d] * s + this.u1[d] * Math.cos(a) * R + this.u2[d] * Math.sin(a) * R);
          const [x, y] = P(p); i ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.closePath(); g.stroke();
      }
      // the direction itself
      g.globalAlpha = f;
      const A = P(this.w.map((c) => c * -1.75)), B = P(this.w.map((c) => c * 1.95));
      g.strokeStyle = '#1d1d1f'; g.lineWidth = 3.5 * S;
      g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke();
      const ang = Math.atan2(B[1] - A[1], B[0] - A[0]), hl = 26 * S;
      g.fillStyle = '#1d1d1f'; g.beginPath();
      g.moveTo(B[0], B[1]);
      g.lineTo(B[0] - hl * Math.cos(ang - 0.38), B[1] - hl * Math.sin(ang - 0.38));
      g.lineTo(B[0] - hl * Math.cos(ang + 0.38), B[1] - hl * Math.sin(ang + 0.38));
      g.closePath(); g.fill();
      g.font = `${20 * S}px Arial`; g.fillStyle = '#1d1d1f'; g.textAlign = 'center';
      g.fillText('more cLogP', B[0] + 4 * S, B[1] - 34 * S);
      if (k >= 3) {
        const u = -1.6 + 3.4 * ((t * 0.34) % 1);
        const [x, y] = P(this.w.map((c) => c * u));
        g.fillStyle = '#F26B43'; g.beginPath(); g.arc(x, y, 11 * S, 0, 6.2832); g.fill();
        g.strokeStyle = '#fff'; g.lineWidth = 3 * S; g.stroke();
      }
    }
  },
  notes: 'So what does this map look like? Here every dot is one molecule, and because the map has 256 dimensions I am drawing three of them, with a cloud of the same shape. [click] Now I colour each dot by its oiliness, a property the model never saw during training. If the map were disorganised, these colours would be salt and pepper. Instead they lie in bands: blue on one side, orange on the other. [click] That means there is a direction running from low to high, with surfaces of roughly equal value cutting across it. [click] And walking along that direction is exactly how we steer. In 256 dimensions this direction is just one vector, w. The next two questions are: how do we find it, and is a straight line even the right shape?',
  source: 'Illustration: synthetic point cloud with the same qualitative structure, not the model\'s own latent codes. The banded organisation it depicts is what the probe R² values (preprint Tables 3–4) and the traversals (Fig. 2) measure quantitatively.',
};

/* ============================================================ 4. Linear vs nonlinear probing */
const PROBE = [ // label, linear R², MLP R² (preprint Table 7, AR model)
  ['Ring fusions (bridgehead)', 0.152, 0.785],
  ['Ring junctions (spiro)', 0.088, 0.628],
  ['Drug-likeness (QED)', 0.462, 0.803],
  ['H-bond donors (HBD)', 0.500, 0.792],
  ['Flexible bonds', 0.691, 0.909],
];
export const mProbe = {
  title: 'Asking the map a question: straight line or curved?',
  sub: 'We freeze the model and fit a small read-out on top. Its shape tells us how the property is stored',
  steps: 2,
  html: `
  <div class="idea" style="font-size:22px;padding:10px 20px"><b>The idea:</b> a property that can be read with a straight line lies along one direction, and can be steered. One that needs a curved read-out is stored, but not along a single direction.</div>
  <svg id="sc" viewBox="0 0 740 400" width="740" height="400" style="position:absolute;left:0;top:92px"></svg>
  <div style="position:absolute;left:0;top:500px;width:350px;height:112px" class="card">
    <div class="eq" style="font-size:22px;color:#005AA0"><i>ŷ</i> = <i>w</i><sup>⊤</sup><i>z</i> + <i>b</i></div>
    <div class="cap" style="margin-top:6px">One direction <i>w</i>, the same everywhere on the map.</div>
  </div>
  <div style="position:absolute;left:380px;top:500px;width:360px;height:112px" class="card">
    <div class="eq" style="font-size:22px;color:#c4552e"><i>ŷ</i> = MLP(<i>z</i>) ,&nbsp; ∇<i>ŷ</i>(<i>z</i>) varies</div>
    <div class="cap" style="margin-top:6px">The direction is local, so there is no single arrow to follow.</div>
  </div>
  <div data-step="2" style="position:absolute;left:770px;top:84px;width:710px">
    <svg id="pb" class="chart" viewBox="0 0 710 398" width="710" height="398"></svg>
    <div class="verdict" style="margin-top:12px;font-size:21px">These five are <b>in</b> the map: a curved read-out finds them. They are just not on a straight axis, so we do not steer along them.</div>
  </div>`,
  mount(r) {
    const s = r.querySelector('#sc'); arrowDefs(s);
    const panel = (x, title, sub) => {
      el('rect', {x, y: 0, width: 350, height: 400, rx: 12, fill: '#f8fafc', stroke: '#e3e8ee'}, s);
      txt(s, title, x + 175, 30, 22, '#005AA0', 700);
      txt(s, sub, x + 175, 54, 17, '#5b6470');
      return {x};
    };
    panel(0, 'Oiliness (cLogP)', 'value grows along one direction');
    const p2 = panel(390, 'Ring junctions (spiro)', 'value sits in a band, not along an axis');
    const rr = rng(77); this.d1 = []; this.d2 = [];
    for (let i = 0; i < 300; i++) {
      let x = gauss(rr) * 0.62, y = gauss(rr) * 0.62;
      const m = Math.hypot(x, y); if (m > 1.45) { x /= m / 1.45; y /= m / 1.45; }
      const v1 = clamp((0.72 * x + 0.69 * y + 1.5) / 3 + gauss(rr) * 0.05);
      const rad = Math.hypot(x, y);
      const v2 = clamp(1 - Math.abs(rad - 0.95) / 0.62 + gauss(rr) * 0.07);
      const X = (cx, u) => cx + 175 + u * 82, Y = (u) => 212 - u * 82;
      this.d1.push(el('circle', {cx: X(0, x), cy: Y(y), r: 4, fill: ramp(v1), opacity: 0.85}, s));
      this.d2.push(el('circle', {cx: X(390, x), cy: Y(y), r: 4, fill: ramp(v2), opacity: 0.85}, s));
    }
    // panel 1: iso-lines perpendicular to the direction + the arrow
    this.iso1 = [];
    for (let i = 0; i < 3; i++) this.iso1.push(el('line', {stroke: '#7d8794', 'stroke-width': 2, 'stroke-dasharray': '7 6'}, s));
    this.arrow1 = el('line', {x1: 118, y1: 268, x2: 240, y2: 152, stroke: '#1d1d1f', 'stroke-width': 3.5, 'marker-end': mref(s, 'ah-k')}, s);
    txt(s, 'w', 252, 148, 22, '#1d1d1f', 700);
    txt(s, 'straight read-out  R\u00b2 = 0.80', 175, 372, 19, '#005AA0', 700);
    // panel 2: a straight line that fails, then a ring that works
    this.try2 = el('line', {stroke: '#c0392b', 'stroke-width': 3.5, 'stroke-dasharray': '9 6'}, s);
    this.ring2 = el('circle', {cx: 565, cy: 212, r: 80, fill: 'none', stroke: '#5a9e1b', 'stroke-width': 3.5, opacity: 0}, s);
    this.lab2 = txt(s, '', 565, 372, 19, '#c0392b', 700);
    this.lab2b = txt(s, '', 565, 348, 18, '#5a9e1b', 700);
    // bar chart: linear vs MLP
    const b = r.querySelector('#pb');
    const L = 258, W = 372, bh = 19, gap = 5, grp = 16;
    txt(b, 'how well a read-out recovers the property (R\u00b2)', L + W / 2, 14, 18, '#5b6470');
    for (const v of [0, 0.25, 0.5, 0.75, 1]) {
      el('line', {x1: L + v * W, x2: L + v * W, y1: 26, y2: 340, stroke: '#e3e8ee', class: 'grid'}, b);
      txt(b, v === 1 ? '1' : v, L + v * W, 360, 16, '#5b6470');
    }
    this.pbars = [];
    let y = 40;
    for (const [lab, lin, mlp] of PROBE) {
      txt(b, lab, L - 12, y + bh - 2, 18, '#1d1d1f', 400, 'end');
      const r1 = el('rect', {x: L, y, width: 0, height: bh, fill: '#005AA0'}, b);
      const r2 = el('rect', {x: L, y: y + bh + gap, width: 0, height: bh, fill: '#F26B43'}, b);
      const t1 = txt(b, lin.toFixed(2), L, y + bh - 6, 16, '#005AA0', 700, 'start');
      const t2 = txt(b, mlp.toFixed(2), L, y + 2 * bh + gap - 6, 16, '#c4552e', 700, 'start');
      this.pbars.push({lin, mlp, r1, r2, t1, t2});
      y += 2 * bh + gap + grp;
    }
    el('line', {x1: L, x2: L, y1: 26, y2: 340, stroke: '#333', 'stroke-width': 2}, b);
    el('rect', {x: L, y: 378, width: 22, height: 12, fill: '#005AA0'}, b); txt(b, 'straight line', L + 30, 389, 16, '#5b6470', 400, 'start');
    el('rect', {x: L + 150, y: 378, width: 22, height: 12, fill: '#F26B43'}, b); txt(b, 'small neural net', L + 180, 389, 16, '#5b6470', 400, 'start');
    this.W = W; this.L = L;
  },
  tick(r, t, k) {
    // panel 1: iso-lines slide along the direction
    const wx = 0.72, wy = 0.69;
    this.iso1.forEach((l, i) => {
      const u = -1.1 + 1.1 * (((t * 0.3 + i / 3) % 1) * 2);
      const cx = 175 + u * 82 * wx, cy = 212 - u * 82 * wy;
      l.setAttribute('x1', cx - 74 * wy); l.setAttribute('y1', cy - 74 * wx);
      l.setAttribute('x2', cx + 74 * wy); l.setAttribute('y2', cy + 74 * wx);
      l.style.opacity = 0.75;
    });
    // panel 2: a straight line sweeps and never fits, then the ring appears
    const T = t % 9, a = T * 0.9;
    const cx = 565, cy = 212, R = 104;
    this.try2.setAttribute('x1', cx - R * Math.cos(a)); this.try2.setAttribute('y1', cy - R * Math.sin(a));
    this.try2.setAttribute('x2', cx + R * Math.cos(a)); this.try2.setAttribute('y2', cy + R * Math.sin(a));
    const show = k >= 1 && T > 3.4;
    this.try2.style.opacity = show ? 0.25 : 0.9;
    this.ring2.style.opacity = show ? seg(T, 3.4, 4.2) : 0;
    this.lab2.textContent = 'straight read-out  R² = 0.09';
    this.lab2b.textContent = show ? 'curved read-out  R² = 0.63' : '';
    // bars
    if (k >= 2) {
      const f = seg(t, 0.15, 1.3);
      for (const b of this.pbars) {
        b.r1.setAttribute('width', Math.max(2, b.lin * this.W * f)); b.r2.setAttribute('width', Math.max(2, b.mlp * this.W * f));
        b.t1.setAttribute('x', this.L + b.lin * this.W * f + 8); b.t2.setAttribute('x', this.L + b.mlp * this.W * f + 8);
      }
    }
  },
  notes: 'How do we actually ask the map what it knows? We freeze the model completely and fit a small read-out on top of the frozen points. The shape of that read-out is the experiment. On the left, oiliness: a straight read-out, a single direction w that is the same everywhere, recovers 80 percent of the variation. On the right, ring junctions, spiro atoms. A straight line gets 9 percent: no matter how I turn it, the high values sit in a band around the middle, not at one end. [click] A small neural net, which is allowed to curve, gets 63 percent. [click] The same story for ring fusions, drug-likeness, hydrogen-bond donors and flexibility. So these properties are in the map. They are simply not on a straight axis, which is why we do not claim to steer along them.',
  source: 'Preprint Table 7 (AR model, raw R²): NumBridgeheadAtoms 0.152 → 0.785, NumSpiroAtoms 0.088 → 0.628, QED 0.462 → 0.803, HBD 0.500 → 0.792, NumRotatableBonds 0.691 → 0.909. cLogP linear raw R² 0.7967 (Table 3). MLP: Linear-ReLU-Linear-ReLU-Linear, hidden width 256 (Table 12). Scatter panels are schematic.',
};

/* ============================================================ 5. One-step optimisation */
export const mOpt = {
  title: 'Once you know the direction, there is nothing left to search',
  sub: 'A straight read-out turns property design into one step of arithmetic',
  steps: 2,
  html: `
  <div class="idea" style="font-size:22px;padding:10px 20px"><b>The idea:</b> for a straight read-out the slope is the same everywhere, so the step that reaches a target value can be written down instead of searched for.</div>
  <div style="position:absolute;left:0;top:92px;width:600px">
    <div class="card" style="padding:18px 22px">
      <div class="eq" style="font-size:25px;line-height:2">
        <div><i>ŷ</i>(<i>z</i>) = <i>w</i><sup>⊤</sup><i>z</i> + <i>b</i></div>
        <div style="color:#005AA0">step: &nbsp;<i>z</i>′ = <i>z</i> + <i>ε w</i></div>
        <div>⟹ &nbsp;<i>ŷ</i>(<i>z</i>′) = <i>ŷ</i>(<i>z</i>) + <span style="color:#F26B43"><i>ε</i> ‖<i>w</i>‖²</span></div>
      </div>
      <div class="cap" style="margin-top:10px;font-size:19px">The change depends only on how far we step. Nothing about where we started.</div>
    </div>
    <div class="card" style="margin-top:16px;padding:18px 22px;background:#eef7e6">
      <div class="cap" style="font-size:19px;color:#3f6b16">to reach a target value <i>y</i>*, solve once:</div>
      <div class="eq" style="font-size:27px;color:#3f6b16;margin-top:6px"><i>ε</i>* = ( <i>y</i>* − <i>ŷ</i>(<i>z</i>) ) ⁄ ‖<i>w</i>‖²</div>
    </div>
    <table style="margin-top:14px;font-size:19px;border-collapse:collapse;width:100%">
      <tr><td style="padding:4px 0;width:118px"><i>w</i></td><td style="color:#5b6470">the read-out's direction, fixed after fitting</td></tr>
      <tr><td style="padding:4px 0"><i>ε</i></td><td style="color:#5b6470">how far along it we move</td></tr>
      <tr><td style="padding:4px 0">∇<i>ŷ</i> = <i>w</i></td><td style="color:#5b6470">the slope: identical at every point of the map</td></tr>
    </table>
  </div>
  <svg id="opt" viewBox="0 0 840 400" width="840" height="400" style="position:absolute;left:640px;top:92px"></svg>
  <div data-step="2" class="verdict" style="position:absolute;left:640px;top:512px;width:840px;font-size:21px">The prediction moves exactly. The <b>decoded molecule</b> still has to be measured, which is what the traversal curves do.</div>`,
  mount(r) {
    const s = r.querySelector('#opt'); arrowDefs(s);
    const mk = (x, title, sub, color) => {
      el('rect', {x, y: 0, width: 400, height: 400, rx: 12, fill: '#f8fafc', stroke: '#e3e8ee'}, s);
      txt(s, title, x + 200, 30, 21, color, 700);
      txt(s, sub, x + 200, 52, 16, '#5b6470');
      const g = el('g', {}, s);
      for (let i = 7; i >= 1; i--) {
        el('ellipse', {cx: x + 200, cy: 215, rx: 24 * i, ry: 18 * i, fill: 'none', stroke: '#dde4ec', 'stroke-width': 1.5}, g);
      }
      el('circle', {cx: x + 200, cy: 215, r: 7, fill: '#86BC24'}, s);
      txt(s, 'target value', x + 200, 188, 15, '#5a9e1b', 700);
      return g;
    };
    mk(0, 'Searching for it', 'try a step, decode, measure, try again', '#c4552e');
    mk(440, 'Writing it down', 'one step, from the formula', '#005AA0');
    this.path = el('path', {fill: 'none', stroke: '#F26B43', 'stroke-width': 2.5}, s);
    this.dotA = el('circle', {r: 8, fill: '#F26B43', stroke: '#fff', 'stroke-width': 2.5}, s);
    this.cntA = txt(s, '', 200, 374, 19, '#c4552e', 700);
    this.shot = el('line', {x1: 540, y1: 340, x2: 540, y2: 340, stroke: '#005AA0', 'stroke-width': 4, 'marker-end': mref(s, 'ah-b')}, s);
    this.dotB = el('circle', {cx: 540, cy: 340, r: 8, fill: '#005AA0', stroke: '#fff', 'stroke-width': 2.5}, s);
    this.cntB = txt(s, '', 640, 374, 19, '#005AA0', 700);
    // a wandering search path towards the target
    const rr = rng(5150); this.walk = [[100, 340]];
    let p = [100, 340];
    for (let i = 0; i < 34; i++) {
      const d = [200 - p[0], 215 - p[1]], m = Math.hypot(...d);
      p = [p[0] + d[0] / m * (9 + rr() * 9) + gauss(rr) * 17, p[1] + d[1] / m * (9 + rr() * 9) + gauss(rr) * 17];
      this.walk.push([p[0], p[1]]);
    }
  },
  tick(r, t, k) {
    const T = t % 8.5;
    const n = Math.min(this.walk.length - 1, Math.floor(seg(T, 0.3, 5.6) * (this.walk.length - 1)));
    this.path.setAttribute('d', 'M' + this.walk.slice(0, n + 1).map((p) => p.join(',')).join('L'));
    const p = this.walk[n];
    this.dotA.setAttribute('cx', p[0]); this.dotA.setAttribute('cy', p[1]);
    this.cntA.textContent = `${n + 1} decode-and-measure round${n ? 's' : ''}`;
    if (k >= 1) {
      const f = seg(T, 0.6, 2.2);
      this.shot.setAttribute('x2', lerp(540, 640, f)); this.shot.setAttribute('y2', lerp(340, 215, f));
      this.dotB.setAttribute('cx', lerp(540, 640, f)); this.dotB.setAttribute('cy', lerp(340, 215, f));
      this.cntB.textContent = f > 0.98 ? '1 step — arrives by construction' : '1 step';
      for (const e of [this.shot, this.dotB, this.cntB]) e.style.opacity = 1;
    } else {
      for (const e of [this.shot, this.dotB, this.cntB]) e.style.opacity = 0;
    }
  },
  notes: 'One last point, and it is the practical pay-off. For a straight read-out the slope is the same everywhere on the map: the gradient is just w, at every point. So if I want the predicted property to go up by a given amount, I do not have to search. Stepping by epsilon along w changes the prediction by epsilon times the squared length of w, and I can solve that for epsilon in one line. [click] On the left is what you would otherwise do: take a step, decode, measure, adjust, repeat for dozens of rounds. On the right is one step that lands by construction. [click] The honest caveat: this is exact for the read-out\'s prediction. The molecule you actually decode still has to be measured, and that is precisely what the traversal curves checked.',
  source: 'Preprint Sec. 3.4: the probe weight defines a global direction field ∇ŷ(z) = w, so improving the surrogate objective needs no iterative gradient-based optimisation. The decoded-property check is Fig. 2. The search panel is a schematic of the alternative, not a measured baseline.',
};
