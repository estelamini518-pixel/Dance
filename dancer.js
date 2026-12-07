/* DanceRig: bailarín SVG animado por ángulos de articulaciones.
   - Cada pose define ángulos absolutos (0° = hacia abajo, positivo = hacia la derecha de la pantalla).
   - El torso usa 0° = vertical hacia arriba.
   - L (izquierda) = lado izquierdo de la pantalla en modo espejo (igual que tu izquierda).
   - Los pies se "pegan" al piso automáticamente; "lift" sirve para saltos o talones elevados.
   - "turn" simula un giro sobre el eje vertical (0–360°).
   Expone window.DanceRig = { NEUTRAL, pose, create, solve }. */
(function () {
  const SVGNS = 'http://www.w3.org/2000/svg';
  const NEUTRAL = { hx: 0, lift: 0, turn: 0, torso: 0, head: 0, lu: -10, lf: -14, ru: 10, rf: 14, lt: -4, ls: -4, rt: 4, rs: 4 };
  const KEYS = Object.keys(NEUTRAL);
  const GEO = { torso: 56, neck: 7, headR: 13, ua: 32, fa: 30, th: 44, sh: 44, hipW: 9, shW: 20 };
  const VIEW = { w: 360, h: 360, cx: 180, ground: 320, scale: 1.4 };
  let uid = 0;

  const rad = (d) => d * Math.PI / 180;
  const dn = (a) => [Math.sin(rad(a)), Math.cos(rad(a))];
  const upv = (a) => [Math.sin(rad(a)), -Math.cos(rad(a))];
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];

  function pose(overrides) { return Object.assign({}, NEUTRAL, overrides || {}); }

  /* Calcula las posiciones de todas las articulaciones en coordenadas de pantalla. */
  function solve(p) {
    const hipL = [-GEO.hipW, 0], hipR = [GEO.hipW, 0];
    const neck = [upv(p.torso)[0] * GEO.torso, upv(p.torso)[1] * GEO.torso];
    const perp = [Math.cos(rad(p.torso)), Math.sin(rad(p.torso))];
    const shL = add(neck, perp, -GEO.shW), shR = add(neck, perp, GEO.shW);
    const elL = add(shL, dn(p.lu), GEO.ua), haL = add(elL, dn(p.lf), GEO.fa);
    const elR = add(shR, dn(p.ru), GEO.ua), haR = add(elR, dn(p.rf), GEO.fa);
    const knL = add(hipL, dn(p.lt), GEO.th), ftL = add(knL, dn(p.ls), GEO.sh);
    const knR = add(hipR, dn(p.rt), GEO.th), ftR = add(knR, dn(p.rs), GEO.sh);
    const headBase = add(neck, upv(p.torso + p.head), GEO.neck);
    const headC = add(neck, upv(p.torso + p.head), GEO.neck + GEO.headR);
    const j = { hipC: [0, 0], hipL, hipR, neck, shL, shR, elL, haL, elR, haR, knL, ftL, knR, ftR, headBase, headC };
    const turn = Math.cos(rad(p.turn));
    const lowest = Math.max(ftL[1], ftR[1]);
    const out = {};
    for (const k in j) {
      out[k] = [
        VIEW.cx + p.hx + j[k][0] * turn * VIEW.scale,
        VIEW.ground + (j[k][1] - lowest) * VIEW.scale - p.lift
      ];
    }
    out.lift = p.lift;
    return out;
  }

  const line = (...pts) => 'M' + pts.map((q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join(' L');

  function el(name, attrs, parent) {
    const node = document.createElementNS(SVGNS, name);
    for (const k in attrs) node.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(node);
    return node;
  }

  /* Crea el SVG del bailarín dentro de "container". */
  function buildSvg(container, opts) {
    const id = 'dr' + (++uid);
    const svg = el('svg', { viewBox: `0 0 ${VIEW.w} ${VIEW.h}`, class: 'dance-rig', role: 'img', 'aria-label': opts.label || 'Bailarín animado' });
    const defs = el('defs', {}, svg);
    const gL = el('linearGradient', { id: id + 'L', gradientUnits: 'userSpaceOnUse', x1: 40, y1: 60, x2: 180, y2: 330 }, defs);
    el('stop', { offset: 0, 'stop-color': '#ff8ae0' }, gL); el('stop', { offset: 1, 'stop-color': '#f65bc7' }, gL);
    const gR = el('linearGradient', { id: id + 'R', gradientUnits: 'userSpaceOnUse', x1: 180, y1: 60, x2: 320, y2: 330 }, defs);
    el('stop', { offset: 0, 'stop-color': '#a9f0ff' }, gR); el('stop', { offset: 1, 'stop-color': '#4fc8f0' }, gR);
    const gT = el('linearGradient', { id: id + 'T', gradientUnits: 'userSpaceOnUse', x1: 0, y1: 80, x2: 0, y2: 320 }, defs);
    el('stop', { offset: 0, 'stop-color': '#c6b3ff' }, gT); el('stop', { offset: 1, 'stop-color': '#8969f5' }, gT);
    const gF = el('radialGradient', { id: id + 'F' }, defs);
    el('stop', { offset: 0, 'stop-color': '#f65bc7', 'stop-opacity': 0.55 }, gF); el('stop', { offset: 1, 'stop-color': '#8969f5', 'stop-opacity': 0 }, gF);

    const floor = el('g', { class: 'rig-floor' }, svg);
    el('ellipse', { cx: VIEW.cx, cy: VIEW.ground + 6, rx: 150, ry: 20, fill: `url(#${id}F)` }, floor);
    el('ellipse', { cx: VIEW.cx, cy: VIEW.ground + 6, rx: 118, ry: 13, fill: 'none', stroke: '#ffffff22', 'stroke-width': 1 }, floor);
    const pulse = el('ellipse', { class: 'rig-pulse', cx: VIEW.cx, cy: VIEW.ground + 6, rx: 60, ry: 8, fill: 'none', stroke: '#f65bc7', 'stroke-width': 2, opacity: 0 }, floor);
    const shadow = el('ellipse', { cx: VIEW.cx, cy: VIEW.ground + 6, rx: 46, ry: 6, fill: '#000', opacity: 0.35 }, floor);

    const body = el('g', { class: 'rig-body' }, svg);
    const flip = el('g', { class: 'rig-flip' }, body);
    const legL = el('path', { stroke: `url(#${id}L)`, 'stroke-width': 13, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, flip);
    const legR = el('path', { stroke: `url(#${id}R)`, 'stroke-width': 13, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, flip);
    const torso = el('path', { stroke: `url(#${id}T)`, 'stroke-width': 26, fill: 'none', 'stroke-linecap': 'round' }, flip);
    const shoulders = el('path', { stroke: `url(#${id}T)`, 'stroke-width': 11, fill: 'none', 'stroke-linecap': 'round' }, flip);
    const hips = el('path', { stroke: `url(#${id}T)`, 'stroke-width': 11, fill: 'none', 'stroke-linecap': 'round' }, flip);
    const armL = el('path', { stroke: `url(#${id}L)`, 'stroke-width': 10, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, flip);
    const armR = el('path', { stroke: `url(#${id}R)`, 'stroke-width': 10, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, flip);
    const neckP = el('path', { stroke: '#e9ddff', 'stroke-width': 6, fill: 'none', 'stroke-linecap': 'round' }, flip);
    const head = el('circle', { r: GEO.headR * 1.1, fill: '#f4ecff' }, flip);
    const handL = el('circle', { r: 7, fill: '#ffd0f2' }, flip);
    const handR = el('circle', { r: 7, fill: '#d6f7ff' }, flip);
    const footL = el('ellipse', { rx: 11, ry: 6, fill: '#ffd0f2' }, flip);
    const footR = el('ellipse', { rx: 11, ry: 6, fill: '#d6f7ff' }, flip);
    container.appendChild(svg);
    return { svg, flip, pulse, shadow, legL, legR, torso, shoulders, hips, armL, armR, neckP, head, handL, handR, footL, footR };
  }

  function create(container, opts) {
    opts = opts || {};
    const parts = buildSvg(container, opts);
    let mirror = opts.mirror !== false;
    let current = pose();

    function applyMirror() {
      parts.flip.setAttribute('transform', mirror ? '' : `translate(${VIEW.cx * 2} 0) scale(-1 1)`);
    }

    function render(p) {
      current = p;
      const j = solve(p);
      const a = parts;
      a.legL.setAttribute('d', line(j.hipL, j.knL, j.ftL));
      a.legR.setAttribute('d', line(j.hipR, j.knR, j.ftR));
      a.torso.setAttribute('d', line(j.hipC, j.neck));
      a.shoulders.setAttribute('d', line(j.shL, j.shR));
      a.hips.setAttribute('d', line(j.hipL, j.hipR));
      a.armL.setAttribute('d', line(j.shL, j.elL, j.haL));
      a.armR.setAttribute('d', line(j.shR, j.elR, j.haR));
      a.neckP.setAttribute('d', line(j.neck, j.headBase));
      a.head.setAttribute('cx', j.headC[0].toFixed(1)); a.head.setAttribute('cy', j.headC[1].toFixed(1));
      a.handL.setAttribute('cx', j.haL[0].toFixed(1)); a.handL.setAttribute('cy', j.haL[1].toFixed(1));
      a.handR.setAttribute('cx', j.haR[0].toFixed(1)); a.handR.setAttribute('cy', j.haR[1].toFixed(1));
      a.footL.setAttribute('cx', j.ftL[0].toFixed(1)); a.footL.setAttribute('cy', (j.ftL[1] + 3).toFixed(1));
      a.footR.setAttribute('cx', j.ftR[0].toFixed(1)); a.footR.setAttribute('cy', (j.ftR[1] + 3).toFixed(1));
      const k = Math.max(0.45, 1 - p.lift / 90);
      a.shadow.setAttribute('rx', (46 * k).toFixed(1)); a.shadow.setAttribute('opacity', (0.35 * k).toFixed(2));
      a.shadow.setAttribute('cx', (VIEW.cx + p.hx).toFixed(1));
    }

    function pulse() {
      const p = parts.pulse;
      if (!p.animate) return;
      p.animate([
        { rx: 50, ry: 6, opacity: 0.8 },
        { rx: 150, ry: 20, opacity: 0 }
      ], { duration: 520, easing: 'ease-out' });
    }

    applyMirror();
    render(current);
    return {
      svg: parts.svg,
      render,
      pulse,
      setMirror(v) { mirror = !!v; applyMirror(); },
      get mirror() { return mirror; },
      get pose() { return current; }
    };
  }

  /* ---------- Línea de tiempo de un paso ---------- */
  const ease = (f) => 0.5 - 0.5 * Math.cos(Math.PI * f);
  const snap = (f) => { const g = Math.min(1, f / 0.62); return 1 - (1 - g) * (1 - g); };

  function prepare(step) {
    let t = 0;
    const segs = step.poses.map((s) => { const d = s.d || 1; const seg = { start: t, d, pose: s.pose, say: s.say || '' }; t += d; return seg; });
    return { segs, total: t, step };
  }

  function poseAt(tl, beat) {
    const t = ((beat % tl.total) + tl.total) % tl.total;
    let i = tl.segs.length - 1;
    for (let k = 0; k < tl.segs.length; k++) { if (t < tl.segs[k].start + tl.segs[k].d) { i = k; break; } }
    const a = tl.segs[i], nextIdx = (i + 1) % tl.segs.length;
    const b = tl.segs[nextIdx];
    const f = Math.min(1, Math.max(0, (t - a.start) / a.d));
    const e = tl.step.snap ? snap(f) : ease(f);
    const out = {};
    for (const k of KEYS) {
      let target = b.pose[k];
      if (nextIdx === 0 && tl.step.wrap && tl.step.wrap[k]) target += tl.step.wrap[k];
      out[k] = a.pose[k] + (target - a.pose[k]) * e;
    }
    return { pose: out, index: i, beatIndex: Math.floor(t) };
  }

  /* ---------- Reproductor: avanza la línea de tiempo al ritmo del compás ---------- */
  function createPlayer(rig, hooks) {
    hooks = hooks || {};
    let step = null, tl = null, pos = 0, speed = 1, playing = false, last = 0, raf = 0, beatNo = -1;

    function draw(silent) {
      const r = poseAt(tl, pos);
      rig.render(r.pose);
      const cycleBeat = Math.floor(((pos % tl.total) + tl.total) % tl.total);
      const abs = Math.floor(pos);
      if (silent) { if (hooks.onBeat) hooks.onBeat(cycleBeat, r.index, true); return; }
      if (abs !== beatNo) { beatNo = abs; if (hooks.onBeat) hooks.onBeat(cycleBeat, r.index, false); }
    }

    function frame(now) {
      raf = 0;
      if (!playing) return;
      const dt = Math.min(100, now - last); last = now;
      pos += dt * step.bpm * speed / 60000;
      draw(false);
      raf = requestAnimationFrame(frame);
    }

    return {
      setStep(s) { step = s; tl = prepare(s); pos = 0; beatNo = -1; draw(true); },
      play() { if (playing || !step) return; playing = true; last = performance.now(); beatNo = Math.floor(pos) - 1; raf = requestAnimationFrame(frame); },
      pause() { playing = false; if (raf) cancelAnimationFrame(raf); raf = 0; },
      toggle() { if (playing) this.pause(); else this.play(); return playing; },
      setSpeed(f) { speed = f; },
      get playing() { return playing; },
      get speed() { return speed; },
      get step() { return step; },
      get totalBeats() { return tl ? tl.total : 0; },
      get segments() { return tl ? tl.segs : []; }
    };
  }

  window.DanceRig = { NEUTRAL, pose, create, createPlayer, solve, prepare, poseAt, VIEW };
})();
