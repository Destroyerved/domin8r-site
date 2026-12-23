// The story on the home page: one shift, followed through one night. The scroll position decides everything (the time
// on the clock, the sky, where each piece is), so scrolling back runs it backwards. Nothing moves by itself except the
// board coming in once when the page opens.
(() => {
  const story = document.querySelector('.story');
  const svg = document.querySelector('.scene');
  if (!story || !svg) return;
  document.documentElement.classList.add('js');

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const steps = [...story.querySelectorAll('.step')];
  const LENGTHS = [0.9, 0.9, 1.15, 1, 1.9, 0.9, 1.25, 1.1, 0.9]; // how much scrolling each step takes, in screens
  const TOTAL = LENGTHS.reduce((a, b) => a + b, 0);
  story.style.setProperty('--screens', TOTAL + 1);

  // ---- drawing: a flat plan seen from a corner --------------------------------------------------------------------
  const U = 64;
  const C = Math.cos(Math.PI / 6);
  const iso = (x, y, z = 0) => [(x - y) * C * U, (x + y) * 0.5 * U - z * U];
  const pts = (...p) => p.map((q) => iso(...q).map((n) => n.toFixed(1)).join(',')).join(' ');
  const el = (name, attrs = {}, parent) => {
    const n = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    parent?.append(n);
    return n;
  };
  const box = (parent, x, y, z, w, d, h, cls = '') => {
    const g = el('g', { class: `box ${cls}` }, parent);
    el('polygon', { class: 'left', points: pts([x, y + d, z + h], [x + w, y + d, z + h], [x + w, y + d, z], [x, y + d, z]) }, g);
    el('polygon', { class: 'right', points: pts([x + w, y, z + h], [x + w, y + d, z + h], [x + w, y + d, z], [x + w, y, z]) }, g);
    el('polygon', { class: 'top', points: pts([x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]) }, g);
    return g;
  };
  /** A group whose own drawing lies flat on the board at (x, y, z); inside it, one unit is one cell. */
  const flat = (parent, x, y, z, cls = '') => {
    const [a, b] = iso(x, y, z);
    return el('g', { class: cls, transform: `matrix(${C * U} ${0.5 * U} ${-C * U} ${0.5 * U} ${a} ${b})` }, parent);
  };
  const letter = (parent, t, z) => {
    const f = flat(parent, 0.5, 0.5, z, 'letter');
    const n = el('text', { 'text-anchor': 'middle', y: 0.155 }, f);
    n.textContent = t;
  };
  const person = (parent, z) => {
    const f = flat(parent, 0, 0, z, 'person');
    el('circle', { cx: 0.5, cy: 0.34, r: 0.14 }, f);
    el('path', { d: 'M.25 .8C.25 .62 .35 .55 .5 .55S.75 .62 .75 .8Z' }, f);
  };
  const move = (n, x, y, z) => {
    const [a, b] = iso(x, y, z);
    n.setAttribute('transform', `translate(${a.toFixed(1)} ${b.toFixed(1)})`);
  };

  // ---- the board: five people, seven days -----------------------------------------------------------------------------
  const ROTA = ['EE.NN..', '.LLE.EE', 'NN..LL.', 'E.EENL.', '.NNN.EL'];
  const GAP = { x: 4, y: 3 };
  const H = 0.22;
  const root = el('g', {}, svg);
  box(root, -0.35, -0.35, -0.3, 7.7, 5.7, 0.3, 'slab');
  const grid = el('g', { class: 'grid' }, root);
  for (let x = 0; x <= 7; x++) el('polyline', { points: pts([x, 0, 0], [x, 5, 0]) }, grid);
  for (let y = 0; y <= 5; y++) el('polyline', { points: pts([0, y, 0], [7, y, 0]) }, grid);
  const hole = el('polygon', { class: 'hole', points: pts([4.08, 3.08], [4.92, 3.08], [4.92, 3.92], [4.08, 3.92]) }, root);

  const tiles = [];
  let gapSlot;
  const cells = ROTA.flatMap((row, y) => [...row].map((t, x) => ({ t, x, y }))).sort((a, b) => a.x + a.y - (b.x + b.y));
  for (const { t, x, y } of cells) {
    if (x === GAP.x && y === GAP.y) {
      gapSlot = el('g', {}, root); // drawn here, so the tiles in front of the gap stay in front of what goes into it
      continue;
    }
    if (t === '.') continue;
    const g = el('g', { class: `tile ${t === 'N' ? 'is-night' : ''}` }, root);
    box(g, 0.06, 0.06, 0, 0.88, 0.88, H);
    letter(g, t, H);
    move(g, x, y, 0);
    tiles.push({ g, x, y });
  }

  // the light that reads the list
  const scan = el('g', { class: 'scan' }, root);
  el('polygon', { points: pts([0, -0.35, 0], [0, 5.35, 0], [0, 5.35, 1.15], [0, -0.35, 1.15]) }, scan);

  const lines = el('g', { class: 'lines' }, root);
  const front = el('g', {}, root);

  const seat = el('g', {}, gapSlot);
  const slip = el('g', { class: 'slip' }, gapSlot);
  box(slip, 0.06, 0.06, 0, 0.88, 0.88, H);
  letter(slip, 'N', H);

  // six nurses; the third is the one who fits
  const FITS = 2;
  const ROW_Y = 6.55;
  const nurseX = (i) => 0.1 + i * 1.17;
  const nurses = Array.from({ length: 6 }, (_, i) => {
    const g = el('g', { class: `nurse ${i === FITS ? 'fits' : ''}` }, front);
    box(g, 0.06, 0.06, 0, 0.88, 0.88, H);
    person(g, H);
    return g;
  });

  // who is told
  const TOLD = [
    { x: 0.7, draw: (g) => (box(g, -0.3, 0, 0, 0.72, 1.25, 0.1), el('path', { d: 'M-.2 .14H.32V1.02H-.2zM.0 1.13H.12' }, flat(g, 0, 0, 0.1, 'ink'))) },
    { x: 2.9, draw: (g) => (box(g, -0.6, 0.1, 0, 1.25, 0.9, 0.1), el('path', { d: 'M-.6 .1L.02 .62 .65 .1' }, flat(g, 0, 0, 0.1, 'ink'))) },
    { x: 5.2, draw: (g) => (box(g, -0.55, 0.1, 0, 1.2, 0.9, 0.1), el('path', { d: 'M-.32 .38H.42M-.32 .56H.42M-.32 .74H.1' }, flat(g, 0, 0, 0.1, 'ink'))) },
  ];
  const told = TOLD.map(({ x, draw }) => {
    const line = el('polyline', { pathLength: 1, points: pts([4.5, 4, H], [4.5, 5.75, 0], [x, 5.75, 0], [x, ROW_Y + 0.05, 0]) }, lines);
    const g = el('g', { class: 'told' }, front);
    draw(g);
    return { g, line, x };
  });

  // ---- time ----------------------------------------------------------------------------------------------------------
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => t * t * (3 - 2 * t);
  const along = (p, a, b) => ease(clamp((p - a) / (b - a)));
  const keys = (p, ks) => {
    if (p <= ks[0][0]) return ks[0][1];
    for (let i = 1; i < ks.length; i++) if (p <= ks[i][0]) return ks[i - 1][1] + (ks[i][1] - ks[i - 1][1]) * along(p, ks[i - 1][0], ks[i][0]);
    return ks.at(-1)[1];
  };
  // minutes since midnight of the evening it starts (26 h 14 = 02:14)
  const START = 17 * 60 + 45;
  const END = 32 * 60;
  const minutesAt = (p) => keys(p, [[0.3, START], [1, 1080], [1.72, 1080], [2.2, 1574], [6.3, 1574], [6.6, 1575], [7.8, 1575], [8.3, END]]);

  const SKY = [
    [1080, [233, 238, 247]],
    [1200, [139, 138, 189]],
    [1320, [11, 17, 32]],
    [1740, [11, 17, 32]],
    [1830, [226, 172, 148]],
    [1900, [233, 238, 247]],
  ];
  const skyAt = (m) => [0, 1, 2].map((c) => Math.round(keys(m, SKY.map(([t, rgb]) => [t, rgb[c]]))));

  const stage = story.querySelector('.stage');
  const clock = story.querySelector('.clock time');
  const day = story.querySelector('.clock span');
  const marker = story.querySelector('.night-line i');
  const tag = story.querySelector('.tag');
  const REASONS = { 0: 'Wrong band', 1: 'Under 11 hours’ rest', 3: 'Already booked that night', 4: 'Not available', 5: 'Doesn’t work at this hospital' };
  const DROPS = [0, 1, 3, 4, 5].map((i, n) => ({ i, at: 4.3 + n * 0.115 }));

  /** Where in the story the page is: 2.5 = half way through the third step. */
  function place() {
    const r = story.getBoundingClientRect();
    let s = clamp(-r.top / Math.max(1, r.height - innerHeight)) * TOTAL;
    for (let i = 0; i < LENGTHS.length; i++) {
      if (s < LENGTHS[i]) return i + s / LENGTHS[i];
      s -= LENGTHS[i];
    }
    return LENGTHS.length - 0.001;
  }

  let shown = -1;
  let entered = still.matches ? 1 : 0;
  let last = -1;

  function put(p) {
    const step = Math.floor(p);
    const t = p - step;
    const copy = (step === 0 || t > 0.14) && (step === steps.length - 1 || t < 0.86) ? step : -1;
    if (copy !== shown) {
      steps.forEach((s, i) => s.classList.toggle('on', i === copy));
      shown = copy;
    }
    if (still.matches) p = step + 0.92; // no movement: each step shows how it ends

    const m = minutesAt(p);
    const hm = Math.floor(m) % 1440;
    clock.textContent = `${String(Math.floor(hm / 60)).padStart(2, '0')}:${String(hm % 60).padStart(2, '0')}`;
    day.textContent = m >= 1440 ? 'Wednesday' : 'Tuesday';
    marker.style.transform = `translateX(${(clamp((m - START) / (END - START)) * 100).toFixed(2)}%)`;
    const sky = skyAt(m);
    stage.style.backgroundColor = `rgb(${sky})`;
    document.body.classList.toggle('night', m > 1215 && m < 1845 && story.getBoundingClientRect().bottom > 60);

    // the board comes in once
    for (const { g, x, y } of tiles) {
      const e = entered >= 1 ? 1 : along(entered, (x + y) * 0.05, (x + y) * 0.05 + 0.45);
      move(g, x, y, (1 - e) * 1.1);
      g.style.opacity = e;
    }

    // the shift: released, waiting, filled
    const open = along(p, 2.3, 2.4);
    const land = along(p, 6.42, 6.68);
    const up = along(p, 2.38, 2.75);
    const slipZ = up * 1.75 * (1 - land) + land * H * 0.99;
    const e = entered >= 1 ? 1 : along(entered, 0.35, 0.8);
    move(slip, GAP.x, GAP.y, slipZ + (1 - e) * 1.1);
    slip.style.opacity = e;
    slip.classList.toggle('open', open > 0.5 && land < 0.9);
    slip.classList.toggle('filled', land >= 0.9);
    hole.style.opacity = open * (1 - land);

    // read from left to right
    const read = clamp((p - 3.16) / 0.6);
    move(scan, -0.35 + read * 7.7, 0, 0);
    scan.style.opacity = Math.min(1, Math.sin(read * Math.PI) * 3);

    // checked one by one
    let label = null;
    nurses.forEach((g, i) => {
      const inn = along(p, 3.86 + i * 0.03, 4.08 + i * 0.03);
      if (i === FITS) return;
      const at = DROPS.find((d) => d.i === i).at;
      const gone = along(p, at + 0.03, at + 0.13);
      move(g, nurseX(i), ROW_Y, (inn - 1) * 0.9 - gone * 1.6);
      g.style.opacity = inn * (1 - gone);
      g.classList.toggle('out', p > at);
      if (p > at && p < at + 0.115) label = { text: REASONS[i], at: [nurseX(i) + 0.5, ROW_Y + 0.5, 0.5], kind: 'no' };
    });

    // the one who fits
    const inn = along(p, 3.92, 4.14);
    const rise = along(p, 5.06, 5.3);
    const go = along(p, 6.04, 6.38);
    const chosen = nurses[FITS];
    const seated = p >= 6.38;
    if ((chosen.parentNode === seat) !== seated) (seated ? seat : front).append(chosen);
    const cz = (inn - 1) * 0.9 + rise * 0.9 + go * (1.75 - H - 0.9) + Math.sin(go * Math.PI) * 0.7;
    move(chosen, nurseX(FITS) + (GAP.x - nurseX(FITS)) * go, ROW_Y + (GAP.y - ROW_Y) * go, cz * (1 - land));
    chosen.style.opacity = inn;
    chosen.classList.toggle('picked', p >= 5.02);

    // told
    told.forEach(({ g, line, x }, i) => {
      const d = along(p, 7.12 + i * 0.12, 7.36 + i * 0.12);
      const here = along(p, 7.28 + i * 0.12, 7.5 + i * 0.12);
      line.style.strokeDashoffset = 1 - d;
      line.style.opacity = d > 0 ? 1 : 0;
      move(g, x, ROW_Y, (here - 1) * 0.7);
      g.style.opacity = here;
    });

    if (p > 2.6 && p < 3.9) label = { text: '19:30 – 07:30 · Band 5 · Mental health', at: [4.5, 3.5, slipZ + 0.75], kind: 'open' };
    if (p > 5.25 && p < 6) label = { text: 'Fits', at: [nurseX(FITS) + 0.5, ROW_Y + 0.5, 1.75], kind: 'yes' };
    if (p > 6.7 && p < 7) label = { text: 'Booked', at: [4.5, 3.5, 1.05], kind: 'yes' };
    if (label) {
      const [a, b] = iso(...label.at);
      const q = new DOMPoint(a, b).matrixTransform(svg.getScreenCTM());
      const s = stage.getBoundingClientRect();
      if (tag.textContent !== label.text) tag.textContent = label.text;
      tag.className = `tag on ${label.kind}`;
      const half = tag.offsetWidth / 2 + 12;
      tag.style.transform = `translate(${clamp(q.x - s.left, half, s.width - half).toFixed(1)}px, ${(q.y - s.top).toFixed(1)}px) translate(-50%, -100%)`;
    } else tag.classList.remove('on');
  }

  let asked = false;
  const draw = () => {
    asked = false;
    document.body.classList.toggle('past', story.getBoundingClientRect().bottom < 60);
    const p = place();
    if (p === last && entered >= 1) return;
    last = p;
    put(p);
  };
  const ask = () => {
    if (!asked) {
      asked = true;
      requestAnimationFrame(draw);
    }
  };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', () => ((last = -1), ask()));
  still.addEventListener('change', () => ((last = -1), ask()));

  if (!still.matches && scrollY < innerHeight) {
    const from = performance.now();
    const tick = (now) => {
      entered = clamp((now - from) / 1300);
      put(place());
      if (entered < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  } else entered = 1;
  put(place());
})();

// "You decide how far it goes": the same shift under each setting
(() => {
  const picks = document.querySelectorAll('.modes input');
  const show = () => {
    for (const i of picks) document.getElementById(`mode-${i.value}`)?.toggleAttribute('hidden', !i.checked);
  };
  for (const i of picks) i.addEventListener('change', show);
  if (picks.length) show();
})();
