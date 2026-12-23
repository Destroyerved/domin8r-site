// The drawings: a hospital, its ward, an ambulance and the people who work there. All drawn here, in one hand, so the
// story and the pictures further down belong together. Colours that change between day and night are CSS variables
// (style.css: .day, .night-look); people keep their own.
const Art = (() => {
  const U = 64; // one metre
  const C = Math.cos(Math.PI / 6);
  const INK = '#14203a';

  const iso = (x, y, z = 0) => [(x - y) * C * U, (x + y) * 0.5 * U - z * U];
  const pts = (...p) => p.map((q) => iso(...q).map((n) => n.toFixed(1)).join(',')).join(' ');
  const el = (name, attrs = {}, parent) => {
    const n = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    parent?.append(n);
    return n;
  };
  const group = (parent, cls = '') => el('g', cls ? { class: cls } : {}, parent);
  const poly = (parent, fill, ...p) => el('polygon', { points: pts(...p), style: `fill:${fill}` }, parent);
  const shade = { top: 1, left: 0.9, right: 0.8 };
  /** A box; `c` = one colour (its sides are a little darker) or [top, left, right]. */
  const box = (parent, x, y, z, w, d, h, c) => {
    const g = group(parent);
    const [t, l, r] = Array.isArray(c) ? c : [c, `color-mix(in srgb, ${c} ${shade.left * 100}%, #0b1120)`, `color-mix(in srgb, ${c} ${shade.right * 100}%, #0b1120)`];
    poly(g, l, [x, y + d, z + h], [x + w, y + d, z + h], [x + w, y + d, z], [x, y + d, z]);
    poly(g, r, [x + w, y, z + h], [x + w, y + d, z + h], [x + w, y + d, z], [x + w, y, z]);
    poly(g, t, [x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]);
    return g;
  };
  // drawing on a surface, in metres: on the ground, on a wall that runs along x, on a wall that runs along y
  const plane = (parent, m, x, y, z, cls) => {
    const [a, b] = iso(x, y, z);
    return el('g', { class: cls ?? '', transform: `matrix(${m.map((v) => (v * U).toFixed(3)).join(' ')} ${a.toFixed(1)} ${b.toFixed(1)})` }, parent);
  };
  const onFloor = (p, x, y, z, cls) => plane(p, [C, 0.5, -C, 0.5], x, y, z, cls);
  const onX = (p, x, y, z, cls) => plane(p, [C, 0.5, 0, 1], x, y, z, cls); // u → along x, v ↓
  const onY = (p, x, y, z, cls) => plane(p, [C, -0.5, 0, 1], x, y, z, cls); // u → towards the back, v ↓
  const rect = (p, x, y, w, h, fill, r = 0) => el('rect', { x, y, width: w, height: h, rx: r, style: `fill:${fill}` }, p);
  const move = (n, x, y, z = 0, s = 1) => {
    const [a, b] = iso(x, y, z);
    n.setAttribute('transform', `translate(${a.toFixed(1)} ${b.toFixed(1)})${s === 1 ? '' : ` scale(${s.toFixed(3)})`}`);
  };

  // ---- people ------------------------------------------------------------------------------------------------------
  // drawn standing on (0, 0), 236 tall; TALL makes that 1.7 m in the hospital
  const TALL = 0.47;
  const path = (p, d, fill, extra = {}) => el('path', { d, style: `fill:${fill}`, ...extra }, p);
  const limb = (p, d, width, colour) => {
    el('path', { d, class: 'limb', style: `stroke:${INK};stroke-width:${width + 5}` }, p);
    el('path', { d, class: 'limb', style: `stroke:${colour};stroke-width:${width}` }, p);
  };
  const HAIR = {
    bun: { back: (p, h) => el('circle', { cx: 0, cy: -237, r: 11, style: `fill:${h}` }, p), front: 'M-20-204C-25-234-9-236 0-235 10-236 25-233 20-204 17-216 11-222 3-222-7-222-16-217-20-204Z' },
    short: { front: 'M-20-206C-27-236-6-241 5-238 22-238 25-222 20-205L16-214C8-221-6-222-13-217L-17-207Z' },
    bob: { back: (p, h) => path(p, 'M-24-184C-33-243 33-243 24-184 18-178 11-180 11-186H-11C-11-180-18-178-24-184Z', h), front: 'M-20-203C-24-233-9-235 0-234 10-235 24-232 20-203 19-213 13-219 7-222 0-213-13-213-20-203Z' },
    afro: { back: (p, h) => path(p, 'M0-250C-26-251-37-231-33-213-35-198-24-190-14-192H14C24-190 35-198 33-213 37-231 26-251 0-250Z', h), front: 'M-20-206C-24-230-10-233 0-232 10-233 24-230 20-206 15-219 8-222 0-222-8-222-15-219-20-206Z' },
    pony: { back: (p, h) => path(p, 'M8-236C34-240 38-212 30-190 28-182 22-184 22-190 26-206 22-222 8-226Z', h), front: 'M-20-204C-25-234-9-236 0-235 10-236 25-233 20-204 15-218 6-224-4-222-12-220-18-214-20-204Z' },
    beard: { front: 'M-20-206C-26-234-7-239 4-237 21-237 25-222 20-206L17-214C8-220-7-221-13-217L-17-208Z', beard: true },
    grey: { front: 'M-20-206C-24-232-6-236 3-235 20-235 24-221 20-206L16-215C8-221-6-221-13-217L-17-207Z' },
  };
  /** look: { skin, hair, style, top, legs, arms, scarf, lanyard } → a group standing on (0, 0) */
  const person = (parent, look = {}) => {
    const { skin = '#d99f73', hair = '#2a1d1a', style = 'bun', top = '#3f6fc4', trim = '#ffffff', legs = '#22345c', arms = 'rest', scarf = null, seated = false, smile = true, badge = true } = look;
    const g = group(parent, 'person');
    if (!seated) {
      el('ellipse', { cx: 0, cy: -2, rx: 40, ry: 15, class: 'shadow' }, g);
      path(g, 'M-27 0c-1-11 6-15 14-15h8c3 0 4 3 4 6v9ZM27 0c1-11-6-15-14-15H5c-3 0-4 3-4 6v9Z', '#f8fafc');
      path(g, 'M-25-106C-28-70-26-40-25-12H-4L-1-76H1L4-12H25C26-40 28-70 25-106Z', legs);
    }
    if (!scarf) HAIR[style].back?.(g, hair);
    path(g, 'M-9-194V-180L0-164 9-180V-194Z', skin);
    path(g, 'M-20-180C-32-177-37-170-36-158L-30-98C-10-90 10-90 30-98L36-158C37-170 32-177 20-180L9-184 0-165-9-184Z', top);
    el('path', { d: 'M-9-184 0-165 9-184', class: 'trim', style: `stroke:${trim}` }, g);
    if (badge) {
      el('path', { d: 'M-8-181-2-140M8-181 2-140', class: 'thin', style: 'stroke:#ffbf47' }, g);
      rect(g, -8, -141, 16, 20, '#ffffff', 3);
      el('path', { d: 'M-4-127H4', class: 'thin', style: 'stroke:#6d72f0' }, g);
      el('circle', { cx: 0, cy: -134, r: 3, style: 'fill:#9fb4d8;stroke:none' }, g);
    }
    el('path', { d: 'M11-120H26V-108C21-106 15-106 11-107Z', class: 'seam' }, g);
    // the head
    if (scarf) path(g, 'M0-238C-30-238-29-206-24-191-33-180-24-168 0-163 24-168 33-180 24-191 29-206 30-238 0-238Z', scarf);
    if (scarf) el('ellipse', { cx: 0, cy: -207, rx: 15.5, ry: 18.5, style: `fill:${skin}` }, g);
    else {
      el('circle', { cx: -19, cy: -206, r: 4.5, style: `fill:${skin}` }, g);
      el('circle', { cx: 19, cy: -206, r: 4.5, style: `fill:${skin}` }, g);
      el('ellipse', { cx: 0, cy: -208, rx: 19.5, ry: 22, style: `fill:${skin}` }, g);
      if (HAIR[style].beard) path(g, 'M-19.500-206C-20-186-10-184 0-184 10-184 20-186 19.500-206 15-197 9-200 0-200-9-200-15-197-19.500-206Z', hair);
      path(g, HAIR[style].front, hair);
    }
    el('path', { d: 'M-7-208v.01M7-208v.01', class: 'eyes' }, g);
    if (smile) el('path', { d: HAIR[style]?.beard && !scarf ? 'M-4-193.500q4 3 8 0' : 'M-5.500-197q5.500 5 11 0', class: 'thin', style: `stroke:${HAIR[style]?.beard && !scarf ? '#f3d9c6' : INK}` }, g);
    // arms
    const sleeve = (d) => limb(g, d, 16, top);
    const bare = (d) => limb(g, d, 11, skin);
    if (arms === 'rest' || arms === 'phone' || arms === 'wave') {
      bare('M-31-150C-37-132-39-118-35-100');
      sleeve('M-29-167C-33-157-35-150-36-140');
    }
    if (arms === 'rest') {
      bare('M31-150C37-132 39-118 35-100');
      sleeve('M29-167C33-157 35-150 36-140');
    }
    if (arms === 'phone') {
      bare('M37-138C42-120 32-124 20-138');
      sleeve('M29-167C34-157 37-150 38-138');
      const ph = group(g);
      rect(ph, 8, -166, 17, 29, '#14203a', 4);
      rect(ph, 10.5, -162.5, 12, 21, '#a9b0ff', 1.5);
    }
    if (arms === 'wave') {
      bare('M38-146C50-150 54-166 52-184');
      sleeve('M29-167C35-160 38-152 40-146');
    }
    if (arms === 'clip') {
      bare('M-36-138C-34-116-22-112-8-114');
      bare('M36-138C34-116 22-112 8-114');
      sleeve('M-29-167C-34-157-37-150-37-138');
      sleeve('M29-167C34-157 37-150 37-138');
      const cb = group(g);
      rect(cb, -18, -146, 36, 45, '#c98f5a', 4);
      rect(cb, -14, -139, 28, 34, '#ffffff', 2);
      rect(cb, -7, -149, 14, 7, '#8ea0c2', 2);
      el('path', { d: 'M-9-130H9M-9-123H9M-9-116H3', class: 'thin', style: 'stroke:#9fb0cd' }, cb);
      el('circle', { cx: -18, cy: -114, r: 6.5, style: `fill:${skin}` }, g);
      el('circle', { cx: 18, cy: -114, r: 6.5, style: `fill:${skin}` }, g);
    }
    return g;
  };
  const TEAM = [
    { skin: '#f0c6a2', hair: '#c98b3a', style: 'pony', top: '#7fb0e6', legs: '#22345c' },
    { skin: '#7a4a2e', hair: '#1d1413', style: 'short', top: '#2f4f97', legs: '#22345c' },
    { skin: '#8a5534', hair: '#1d1413', style: 'afro', top: '#6d72f0', legs: '#22345c' },
    { skin: '#e2ad82', scarf: '#2f8f86', top: '#4c9f95', legs: '#1f3b45' },
    { skin: '#d79a6c', hair: '#2a1d1a', style: 'beard', top: '#7fb0e6', legs: '#22345c' },
    { skin: '#f3cfb3', hair: '#9aa3b2', style: 'grey', top: '#2f4f97', legs: '#22345c' },
  ];

  // ---- the ward: 8 by 6 metres, seen with its front walls away ---------------------------------------------------------
  const W = 8;
  const D = 6;
  const H = 2.6;
  const bed = (parent, x, look) => {
    const g = group(parent);
    box(g, x, 0.06, 0.12, 1, 0.08, 0.95, 'var(--metal)');
    for (const y of [0.25, 1.95]) box(g, x + 0.86, y, 0, 0.1, 0.1, 0.32, 'var(--metal)');
    box(g, x + 0.02, 1.95, 0, 0.1, 0.1, 0.32, 'var(--metal)');
    box(g, x, 0.14, 0.32, 1, 2, 0.12, 'var(--metal)');
    box(g, x + 0.03, 0.16, 0.44, 0.94, 1.94, 0.16, 'var(--sheet)');
    box(g, x + 0.14, 0.22, 0.6, 0.72, 0.42, 0.1, 'var(--sheet)');
    // someone asleep
    const [a, b] = iso(x + 0.5, 0.52, 0.8);
    const h = el('g', { transform: `translate(${a} ${b}) rotate(-18)`, class: 'person' }, g);
    el('ellipse', { cx: 0, cy: -4, rx: 11, ry: 10, style: `fill:${look.hair}` }, h);
    el('ellipse', { cx: 1, cy: 0, rx: 9.5, ry: 9, style: `fill:${look.skin}` }, h);
    el('path', { d: 'M-4 0q1.500 1.500 3 0M3 1q1.500 1.500 3 0', class: 'hair-line' }, h);
    box(g, x + 0.01, 0.78, 0.5, 0.98, 1.34, 0.22, look.blanket);
    box(g, x + 0.01, 0.78, 0.72, 0.98, 0.2, 0.03, 'var(--sheet)');
    box(g, x, 2.14, 0.12, 1, 0.07, 0.62, 'var(--metal)');
    return g;
  };
  const drip = (parent, x, y) => {
    const g = group(parent, 'wire');
    el('polyline', { points: pts([x - 0.16, y, 0], [x + 0.16, y, 0]) }, g);
    el('polyline', { points: pts([x, y - 0.16, 0], [x, y + 0.16, 0]) }, g);
    el('polyline', { points: pts([x, y, 0], [x, y, 1.75], [x + 0.18, y, 1.75]) }, g);
    const [a, b] = iso(x + 0.18, y, 1.72);
    el('path', { d: `M${a - 6} ${b}h12v17q-6 7-12 0Z`, style: 'fill:var(--drip)' }, g);
    return g;
  };
  const ward = (parent) => {
    const g = group(parent, 'ward');
    // floor and the two back walls
    box(g, -0.15, -0.15, -0.18, W + 0.3, D + 0.3, 0.18, ['var(--floor)', 'var(--ground-side)', 'var(--ground-side)']);
    const lines = group(g, 'grid');
    for (let x = 2; x < W; x += 2) el('polyline', { points: pts([x, 0], [x, D]) }, lines);
    for (let y = 2; y < D; y += 2) el('polyline', { points: pts([0, y], [W, y]) }, lines);
    poly(g, 'var(--wall-a)', [0, 0, 0], [W, 0, 0], [W, 0, H], [0, 0, H]);
    poly(g, 'var(--wall-b)', [0, 0, 0], [0, D, 0], [0, D, H], [0, 0, H]);
    poly(g, 'var(--band-a)', [0, 0, 0], [W, 0, 0], [W, 0, 0.95], [0, 0, 0.95]);
    poly(g, 'var(--band-b)', [0, 0, 0], [0, D, 0], [0, D, 0.95], [0, 0, 0.95]);
    poly(g, 'var(--roof)', [-0.15, -0.15, H], [W, -0.15, H], [W, 0, H], [0, 0, H], [0, D, H], [-0.15, D, H]);
    poly(g, 'var(--bldg-r)', [W, -0.15, H], [W, 0, H], [W, 0, 0], [W, -0.15, 0]);
    poly(g, 'var(--bldg-l)', [-0.15, D, H], [0, D, H], [0, D, 0], [-0.15, D, 0]);
    // windows on the left, the door at the far right
    const left = onY(g, 0, D, H);
    for (const u of [0.7, 2.75]) {
      rect(left, u, 0.42, 1.5, 1.05, 'var(--glass)', 0.04);
      el('path', { d: `M${u + 0.75} .42v1.050M${u} .95h1.500`, class: 'line' }, left);
    }
    const back = onX(g, 0, 0, H);
    rect(back, 6.75, 0.5, 0.95, 2.1, 'var(--door)', 0.03);
    rect(back, 7.38, 0.78, 0.2, 0.62, 'var(--glass)', 0.05);
    for (const x of [0.8, 2.85, 4.9]) {
      rect(back, x - 0.2, 1.12, 1.4, 0.26, 'var(--sheet)', 0.05);
      rect(back, x + 0.18, 0.32, 0.64, 0.46, '#14203a', 0.05);
      el('path', { d: `M${x + 0.24} .57h.14l.05-.13.08.24.06-.16.04.05h.15`, class: 'pulse' }, back);
      rect(back, x + 0.94, 1.18, 0.16, 0.14, 'var(--lamp-on)', 0.03);
    }
    // three beds with a curtain between them
    const beds = [
      { skin: '#e2ad82', hair: '#8b8f9c', blanket: 'var(--blanket)' },
      { skin: '#8a5534', hair: '#2a1d1a', blanket: 'var(--blanket-2)' },
      { skin: '#f3cfb3', hair: '#b9bec9', blanket: 'var(--blanket)' },
    ];
    beds.forEach((b, i) => {
      const x = 0.8 + i * 2.05;
      bed(g, x, b);
      drip(g, x + 1.25, 0.5);
      if (i < 2) {
        const cx = x + 1.52;
        const c = group(g, 'curtain');
        poly(c, 'var(--curtain)', [cx, 0.04, 2.15], [cx, 1.75, 2.15], [cx, 1.75, 0.35], [cx, 0.04, 0.35]);
        for (let k = 1; k < 7; k++) el('polyline', { points: pts([cx, k * 0.245, 2.12], [cx, k * 0.245, 0.38]) }, c);
        el('polyline', { points: pts([cx, 0, 2.18], [cx, 1.85, 2.18]), class: 'rail' }, c);
      }
    });
    return g;
  };
  const desk = (parent) => {
    const g = group(parent);
    box(g, 5.3, 4.3, 0, 2, 0.7, 0.95, ['var(--wood)', 'var(--desk-l)', 'var(--desk-r)']);
    box(g, 5.2, 4.2, 0.95, 2.2, 0.9, 0.07, 'var(--wood)');
    const s = onX(g, 5.55, 4.55, 1.62);
    rect(s, 0, 0, 0.72, 0.46, '#14203a', 0.04);
    box(g, 6.62, 4.45, 1.02, 0.4, 0.3, 0.05, '#ffffff');
    const front = onX(g, 5.3, 5, 0.95);
    el('path', { d: 'M.2 .24H1.800M.2 .42H1.800', class: 'line' }, front);
    return g;
  };
  const plant = (parent, x, y, s = 1) => {
    const g = group(parent);
    box(g, x, y, 0, 0.36 * s, 0.36 * s, 0.34 * s, '#d98f6a');
    const [a, b] = iso(x + 0.18 * s, y + 0.18 * s, 0.34 * s);
    el('path', { transform: `translate(${a} ${b}) scale(${s})`, d: 'M0 2C-22-6-27-26-22-40-9-34-3-22 0-8-3-30 0-46 8-56 17-42 14-22 4-8 12-24 21-28 31-28 29-12 17 0 0 2Z', style: 'fill:var(--leaf)' }, g);
    return g;
  };

  // ---- outside -----------------------------------------------------------------------------------------------------------
  const TOP = 6.4;
  const ground = (parent) => box(parent, -0.9, -0.9, -0.42, W + 1.9, D + 3.4, 0.24, ['var(--ground)', 'var(--ground-side)', 'var(--ground-side-2)']);
  const windows = (p, from, step, n, v, w, h, lit) => {
    for (let i = 0; i < n; i++) {
      rect(p, from + i * step, v, w, h, lit.includes(i) ? 'var(--lit)' : 'var(--win)', 0.03);
      el('path', { d: `M${from + i * step + w / 2} ${v}v${h}`, class: 'line' }, p);
    }
  };
  /** The ground floor's front walls (they fade), and the floors above (they lift off). */
  const shell = (parent) => {
    const g = group(parent);
    poly(g, 'var(--bldg-l)', [-0.15, D + 0.15, H], [W + 0.15, D + 0.15, H], [W + 0.15, D + 0.15, 0], [-0.15, D + 0.15, 0]);
    poly(g, 'var(--bldg-r)', [W + 0.15, -0.15, H], [W + 0.15, D + 0.15, H], [W + 0.15, D + 0.15, 0], [W + 0.15, -0.15, 0]);
    const l = onX(g, -0.15, D + 0.15, H);
    windows(l, 0.5, 1.15, 2, 0.75, 0.8, 1, [1]);
    windows(l, 5.9, 1.15, 2, 0.75, 0.8, 1, [0]);
    rect(l, 3.1, 0.62, 2.1, 1.98, 'var(--lit)', 0.03);
    el('path', { d: 'M4.150 .62V2.600M3.100 1.050H5.200', class: 'line' }, l);
    const r = onY(g, W + 0.15, D + 0.15, H);
    windows(r, 0.55, 1.1, 5, 0.75, 0.75, 1, [0, 3]);
    // the porch
    box(g, 2.75, D + 0.15, 2.02, 2.4, 0.85, 0.16, ['var(--roof)', 'var(--sign)', 'var(--sign-2)']);
    for (const x of [2.85, 4.95]) box(g, x, D + 0.85, 0, 0.1, 0.1, 2.02, 'var(--metal)');
    return g;
  };
  const upper = (parent) => {
    const g = group(parent);
    const z = H;
    const h = TOP - H;
    box(g, -0.15, -0.15, z, W + 0.3, D + 0.3, h, ['var(--roof)', 'var(--bldg-l)', 'var(--bldg-r)']);
    const l = onX(g, -0.15, D + 0.15, TOP);
    const r = onY(g, W + 0.15, D + 0.15, TOP);
    [[0.95, [0, 4, 5]], [2.4, [1, 2, 6]]].forEach(([v, lit]) => windows(l, 0.5, 1.08, 7, v, 0.72, 0.95, lit));
    [[0.95, [1, 4]], [2.4, [0, 2]]].forEach(([v, lit]) => windows(r, 0.55, 1.1, 5, v, 0.75, 0.95, lit));
    // the sign, standing on the edge of the roof
    box(g, 0.55, D - 0.02, TOP, 4.3, 0.12, 0.92, ['var(--roof)', 'var(--sign)', 'var(--sign-2)']);
    const s = onX(g, 0.55, D + 0.1, TOP + 0.92);
    const t = el('text', { x: 2.15, y: 0.67, 'text-anchor': 'middle', class: 'sign-text' }, s);
    t.textContent = 'HOSPITAL';
    // the roof: a helipad, and the plant room
    const pad = onFloor(g, 5.7, 3.4, TOP, 'pad');
    el('circle', { cx: 0, cy: 0, r: 1.35 }, pad);
    el('path', { d: 'M-.45-.65V.65M.45-.65V.65M-.45 0H.45' }, pad);
    box(g, 0.6, 0.6, TOP, 2.2, 1.6, 0.85, ['var(--roof)', 'var(--bldg-l)', 'var(--bldg-r)']);
    box(g, 1, 2.9, TOP, 0.9, 0.9, 0.45, 'var(--metal)');
    return g;
  };
  const ambulance = (parent) => {
    const g = group(parent);
    const wheel = (x) => {
      const w = onX(g, x, 1.02, 0.52);
      el('circle', { cx: 0, cy: 0.26, r: 0.27, style: `fill:${INK}` }, w);
      el('circle', { cx: 0, cy: 0.26, r: 0.11, style: 'fill:#b9c5da' }, w);
    };
    box(g, 0, 0, 0.26, 2.05, 1, 1.42, 'var(--van)');
    box(g, 2.05, 0.03, 0.26, 0.5, 0.94, 1.12, 'var(--van)');
    box(g, 2.55, 0.03, 0.26, 0.42, 0.94, 0.5, 'var(--van)');
    // the windscreen slopes from the cab to the bonnet
    poly(g, 'var(--win)', [2.55, 0.08, 1.36], [2.55, 0.92, 1.36], [2.95, 0.92, 0.78], [2.95, 0.08, 0.78]);
    poly(g, 'var(--van)', [2.55, 0.97, 1.38], [2.97, 0.97, 0.76], [2.55, 0.97, 0.76]);
    const side = onX(g, 0, 1, 1.68);
    rect(side, 0, 0.72, 2.05, 0.2, '#ffbf47');
    el('path', { d: 'M.1.92 .3.720M.5.920 .7.720M.9.920 1.100.720M1.300.920 1.500.720M1.700.920 1.900.720', class: 'chev' }, side);
    rect(side, 0.25, 0.2, 0.75, 0.36, 'var(--win)', 0.04);
    rect(side, 2.12, 0.4, 0.36, 0.36, 'var(--win)', 0.03);
    const t = el('text', { x: 1.5, y: 1.22, 'text-anchor': 'middle', class: 'van-text' }, side);
    t.textContent = 'AMBULANCE';
    box(g, 1.55, 0.12, 1.68, 0.3, 0.76, 0.13, '#5d9bff');
    wheel(0.5);
    wheel(2.4);
    return g;
  };
  const tree = (parent, x, y, s = 1) => {
    const g = group(parent);
    move(g, x, y, 0);
    el('ellipse', { cx: 0, cy: 0, rx: 24 * s, ry: 11 * s, class: 'shadow' }, g);
    el('path', { d: `M${-3 * s} 0V${-30 * s}H${3 * s}V0Z`, style: 'fill:#8a6a55' }, g);
    el('path', { transform: `scale(${s})`, d: 'M0-104C-17-106-27-93-26-80-39-72-38-52-26-46-22-32-6-28 4-31 22-27 36-40 32-56 41-70 32-86 22-88 18-100 9-104 0-104Z', style: 'fill:var(--leaf)' }, g);
    el('path', { transform: `scale(${s})`, d: 'M-14-76q6-8 14-8M4-56q8 0 12-7', class: 'line' }, g);
    return g;
  };

  return { U, C, INK, TALL, TEAM, W, D, H, TOP, iso, pts, el, group, poly, box, rect, onFloor, onX, onY, move, person, ward, desk, plant, ground, shell, upper, ambulance, tree, path };
})();
