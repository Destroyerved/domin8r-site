// The story on the home page: one night at a hospital that is a nurse short. The scroll position decides everything
// (the time on the clock, the sky, where everyone is), so scrolling back runs it backwards.
(() => {
  const story = document.querySelector('.story');
  const svg = document.querySelector('.scene');
  if (!story || !svg) return;
  document.documentElement.classList.add('js');

  const { iso, pts, el, group, box, onFloor, move, person, path, TALL, TEAM, W } = Art;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const steps = [...story.querySelectorAll('.step')];
  const LENGTHS = [0.9, 1.1, 1.2, 0.95, 1.9, 0.9, 1.25, 1.1, 0.9]; // how much scrolling each step takes, in screens
  const TOTAL = LENGTHS.reduce((a, b) => a + b, 0);
  story.style.setProperty('--screens', TOTAL + 1);

  // ---- the hospital ----------------------------------------------------------------------------------------------------
  const root = group(svg);
  Art.ground(root);
  const inside = group(root);
  Art.ward(inside);
  const place1 = (parent, look, x, y) => {
    const g = group(parent);
    person(g, look);
    move(g, x, y, 0, TALL);
    return g;
  };
  place1(inside, { skin: '#d79a6c', hair: '#2a1d1a', style: 'bun', top: '#4c9f95', legs: '#1f3b45', arms: 'clip', badge: false }, 1.25, 4.15);

  // the nurse this ward is missing
  const NEED = { x: 3.4, y: 3.05 };
  const need = group(inside, 'need');
  const spot = onFloor(need, NEED.x, NEED.y, 0);
  el('circle', { r: 0.5, class: 'pulse-ring' }, spot);
  el('circle', { r: 0.42, class: 'ring' }, spot);
  const ghost = group(need, 'ghost');
  move(ghost, NEED.x, NEED.y, 0, TALL);
  el('path', { d: 'M-27 0C-28-30-28-60-26-98-32-94-41-96-40-104-39-126-37-160-34-168-30-178-20-180-10-184V-190C-26-204-22-232 0-232 22-232 26-204 10-190V-184C20-180 30-178 34-168 37-160 39-126 40-104 41-96 32-94 26-98 28-60 28-30 27 0H5L0-72-5 0Z' }, ghost);

  place1(inside, { skin: '#8a5534', hair: '#1d1413', style: 'short', top: '#2f4f97', badge: false }, 6.35, 3.95);
  Art.desk(inside);
  Art.plant(inside, 0.3, 5.3);
  Art.plant(inside, 7.45, 0.3 + 5.1, 0.9);

  // the light that passes over the ward when Domin8r looks
  const scan = group(root, 'scan');
  el('polygon', { points: pts([0, 0, 0], [0, 6, 0], [0, 6, 1.5], [0, 0, 1.5]) }, scan);

  const lines = group(root, 'lines');
  const shell = group(root);
  Art.shell(shell);
  const upper = group(root);
  Art.upper(upper);

  // outside: the ambulance, two people coming off their shift, trees
  const street = group(root);
  const van = group(street);
  Art.ambulance(van);
  const passers = group(street);
  place1(passers, { ...TEAM[3], arms: 'wave' }, 1.1, 7.35);
  place1(passers, { ...TEAM[1], arms: 'phone' }, 2.15, 7.55);
  Art.tree(street, W + 0.65, 1.2, 1.05);
  Art.tree(street, W + 0.6, 5.1, 0.85);
  Art.tree(street, -0.45, 7.9, 0.95);

  // six nurses; the third is the one who fits
  const front = group(root);
  const FITS = 2;
  const ROW_Y = 7.45;
  const nurseX = (i) => 0.35 + i * 1.32;
  const glow = onFloor(front, 0, 0, 0, 'glow');
  el('circle', { r: 0.46 }, glow);
  const nurses = TEAM.map((look) => {
    const g = group(front, 'nurse');
    person(g, look);
    return g;
  });

  // who is told
  const TOLD = [
    { x: 0.9, draw: (g) => (box(g, -0.36, 0, 0, 0.8, 1.35, 0.1, '#ffffff'), el('path', { d: 'M-.26 .14H.34V1.1H-.26zM-.02 1.23H.1' }, onFloor(g, 0, 0, 0.1, 'ink'))) },
    { x: 3.4, draw: (g) => (box(g, -0.65, 0.1, 0, 1.35, 1, 0.1, '#ffffff'), el('path', { d: 'M-.65 .1L.02 .68 .7 .1' }, onFloor(g, 0, 0, 0.1, 'ink'))) },
    { x: 5.9, draw: (g) => (box(g, -0.6, 0.1, 0, 1.3, 1, 0.1, '#ffffff'), el('path', { d: 'M-.35 .4H.45M-.35 .6H.45M-.35 .8H.12' }, onFloor(g, 0, 0, 0.1, 'ink'))) },
  ];
  const told = TOLD.map(({ x, draw }) => {
    const line = el('polyline', { pathLength: 1, points: pts([NEED.x, NEED.y + 0.45, 0], [NEED.x, 6.7, 0], [x, 6.7, 0], [x, 7.15, 0]) }, lines);
    const g = group(front, 'told');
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
  const minutesAt = (p) => keys(p, [[0.3, START], [1, 1080], [1.22, 1095], [1.5, 1330], [1.86, 1380], [2.2, 1574], [6.3, 1574], [6.6, 1575], [7.8, 1575], [8.3, END]]);

  const SKY = [
    [1080, [228, 238, 248]],
    [1190, [150, 146, 196]],
    [1310, [13, 20, 38]],
    [1740, [13, 20, 38]],
    [1830, [246, 200, 172]],
    [1900, [228, 238, 248]],
  ];
  const skyAt = (m) => [0, 1, 2].map((c) => Math.round(keys(m, SKY.map(([t, rgb]) => [t, rgb[c]]))));

  const stage = story.querySelector('.stage');
  const clock = story.querySelector('.clock time');
  const day = story.querySelector('.clock span');
  const marker = story.querySelector('.night-line i');
  const tag = story.querySelector('.tag');
  const REASONS = { 0: 'Different skills', 1: 'Not enough rest', 3: 'Already booked', 4: 'Not available', 5: 'Can’t work at this hospital' };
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
    if (still.matches) p = step + (step === 1 ? 0.8 : 0.92); // no movement: each step shows how it ends

    const m = minutesAt(p);
    const hm = Math.floor(m) % 1440;
    clock.textContent = `${String(Math.floor(hm / 60)).padStart(2, '0')}:${String(hm % 60).padStart(2, '0')}`;
    day.textContent = m >= 1440 ? 'Wednesday' : 'Tuesday';
    marker.style.transform = `translateX(${(clamp((m - START) / (END - START)) * 100).toFixed(2)}%)`;
    stage.style.setProperty('--sky', `rgb(${skyAt(m)})`);
    document.body.classList.toggle('night', m > 1205 && m < 1815 && story.getBoundingClientRect().bottom > 60);

    // from the street into the ward: the camera comes closer, the floors above lift away, the front walls fade
    const open = along(p, 1.9, 2.32);
    const s = 0.8 + open * 0.17;
    const rise = (1 - ease(entered)) * 46;
    root.setAttribute('transform', `translate(4 ${(182 + rise).toFixed(1)}) scale(${s.toFixed(4)}) translate(0 ${(-88 - open * 130).toFixed(1)})`);
    root.style.opacity = ease(entered);
    const lift = along(p, 1.88, 2.22);
    move(upper, 0, 0, lift * 3.2);
    upper.style.opacity = 1 - along(p, 1.98, 2.2);
    upper.style.display = lift >= 1 ? 'none' : '';
    const front1 = along(p, 2, 2.24);
    shell.style.opacity = 1 - front1;
    shell.style.display = front1 >= 1 ? 'none' : '';
    const drive = clamp((p - 1.3) / 0.62) ** 2;
    move(van, 4.75 + drive * 5.5, 7.15, 0);
    van.style.opacity = 1 - along(p, 1.66, 1.9);
    passers.style.opacity = 1 - along(p, 1.3, 1.6);

    // the empty place on the ward
    const here = along(p, 2.2, 2.42);
    const arrived = p >= 6.44;
    need.style.opacity = here * (1 - along(p, 6.3, 6.44));
    need.classList.toggle('open', here > 0.5 && !arrived);

    // Domin8r looks
    const read = clamp((p - 3.14) / 0.62);
    move(scan, read * 8, 0, 0);
    scan.style.opacity = Math.min(1, Math.sin(read * Math.PI) * 3);

    // each nurse considered; those who shouldn't go step back
    let label = null;
    nurses.forEach((g, i) => {
      const inn = along(p, 3.86 + i * 0.03, 4.08 + i * 0.03);
      if (i === FITS) return;
      const at = DROPS.find((d) => d.i === i).at;
      const gone = along(p, at + 0.04, at + 0.14);
      move(g, nurseX(i), ROW_Y + (1 - inn) * 0.7 + gone * 0.9, 0, TALL);
      g.style.opacity = inn * (1 - gone);
      if (p > at && p < at + 0.115) label = { text: REASONS[i], at: [nurseX(i), ROW_Y, 2.05], kind: 'no' };
    });

    // the one who fits walks in
    const inn = along(p, 3.92, 4.14);
    const picked = along(p, 5.04, 5.2);
    const go = along(p, 6.02, 6.46);
    const x = nurseX(FITS) + (NEED.x - nurseX(FITS)) * go;
    const y = ROW_Y + (1 - inn) * 0.7 + (NEED.y - ROW_Y) * go;
    const stepUp = go > 0 && go < 1 ? Math.abs(Math.sin(go * Math.PI * 5)) * 0.05 : 0;
    move(nurses[FITS], x, y, stepUp, TALL * (1 + picked * 0.07));
    nurses[FITS].style.opacity = inn;
    const [gx, gy] = iso(x, y, 0);
    glow.setAttribute('transform', glow.getAttribute('transform').replace(/ [-\d.]+ [-\d.]+\)$/, ` ${gx.toFixed(1)} ${gy.toFixed(1)})`));
    glow.style.opacity = picked;

    // told
    told.forEach(({ g, line, x: tx }, i) => {
      const d = along(p, 7.12 + i * 0.12, 7.36 + i * 0.12);
      const up = along(p, 7.28 + i * 0.12, 7.5 + i * 0.12);
      line.style.strokeDashoffset = 1 - d;
      line.style.opacity = d > 0 ? 1 : 0;
      move(g, tx, 7.1, (up - 1) * 0.7);
      g.style.opacity = up;
    });

    if (p > 2.5 && p < 3.9) label = { text: '1 nurse needed', at: [NEED.x, NEED.y, 2.05], kind: 'open' };
    if (p > 5.16 && p < 6) label = { text: 'This nurse fits', at: [nurseX(FITS), ROW_Y, 2.1], kind: 'yes' };
    if (p > 6.52 && p < 7.02) label = { text: 'Booked', at: [NEED.x, NEED.y, 2.1], kind: 'yes' };
    if (label) {
      const [a, b] = iso(...label.at);
      const q = new DOMPoint(a, b).matrixTransform(root.getScreenCTM());
      const r = stage.getBoundingClientRect();
      if (tag.textContent !== label.text) tag.textContent = label.text;
      tag.className = `tag on ${label.kind}`;
      const half = tag.offsetWidth / 2 + 12;
      tag.style.transform = `translate(${clamp(q.x - r.left, half, r.width - half).toFixed(1)}px, ${(q.y - r.top).toFixed(1)}px) translate(-50%, -100%)`;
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
      entered = clamp((now - from) / 900);
      put(place());
      if (entered < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  } else entered = 1;
  put(place());
})();

// The pictures further down the page: <div data-art="…">
(() => {
  const { el, group, person, rect, path, move, TEAM } = Art;
  const make = (viewBox) => el('svg', { viewBox, 'aria-hidden': 'true', focusable: 'false', class: 'art' });
  const stand = (svg, look, x, y, s) => {
    const g = el('g', { transform: `translate(${x} ${y}) scale(${s})` }, svg);
    return person(g, look);
  };
  const chip = (svg, x, y, w, text, tick = true) => {
    const g = el('g', { transform: `translate(${x} ${y})`, class: 'chip' }, svg);
    rect(g, 0, 0, w, 50, '#ffffff', 12);
    if (tick) {
      el('circle', { cx: 27, cy: 25, r: 12.5, style: 'fill:#5b5fe0;stroke:none' }, g);
      el('path', { d: 'M21.500 25.500l4 4 7.500-8.500', class: 'tick' }, g);
    }
    el('text', { x: tick ? 49 : w / 2, y: 32, ...(tick ? {} : { 'text-anchor': 'middle' }) }, g).textContent = text;
    return g;
  };
  const hospital = (svg, { van = true } = {}) => {
    const g = group(svg);
    Art.ground(g);
    Art.shell(g);
    Art.upper(g);
    if (van) move(Art.ambulance(g), 4.75, 7.15, 0);
    Art.tree(g, 8.65, 1.2, 1.05);
    Art.tree(g, 8.6, 5.1, 0.85);
    Art.tree(g, -0.45, 7.9, 0.95);
    return g;
  };
  const DRAW = {
    night() {
      const svg = make('-600 -560 1190 1170');
      const sky = group(svg, 'stars');
      for (const [x, y, r] of [[-520, -430, 3], [-390, -300, 2], [-470, -140, 2.5], [-250, -470, 2.5], [250, -500, 3], [540, -160, 2.5], [470, -20, 2], [-560, 40, 2], [150, -430, 2]]) el('circle', { cx: x, cy: y, r }, sky);
      path(svg, 'M395-486a72 72 0 1 0 62 104 58 58 0 0 1-62-104Z', '#ffe2a6', { class: 'moon' });
      hospital(svg);
      return svg;
    },
    match() {
      const svg = make('0 0 560 484');
      stand(svg, { ...TEAM[2], arms: 'clip' }, 160, 462, 1.72);
      ['Right skills', 'Right band', 'Enough rest', 'Available', 'No other booking'].forEach((t, i) => chip(svg, 292, 58 + i * 74, 244, t));
      return svg;
    },
    speed() {
      const svg = make('0 0 560 300');
      const g = group(svg, 'bold');
      el('path', { d: 'M22 118H66M10 158H54M22 198H66', class: 'line' }, g);
      rect(g, 158, 28, 34, 24, '#ffbf47', 5);
      rect(g, 143, 14, 64, 18, '#ffbf47', 7);
      const side = el('g', { transform: 'rotate(42 175 162)' }, g);
      rect(side, 164, 38, 22, 24, '#ffbf47', 5);
      el('circle', { cx: 175, cy: 162, r: 108, style: 'fill:#5b5fe0' }, g);
      el('circle', { cx: 175, cy: 162, r: 86, style: 'fill:#ffffff' }, g);
      path(g, 'M175 162V86A76 76 0 0 1 240.800 124Z', '#ffe2a6');
      for (let i = 0; i < 12; i++) el('path', { d: 'M175 82V92', class: 'line', transform: `rotate(${i * 30} 175 162)` }, g);
      el('path', { d: 'M175 162 230 130', class: 'hand' }, g);
      el('circle', { cx: 175, cy: 162, r: 8, style: 'fill:#14203a' }, g);
      ['New shift', 'Nurse found', 'Booked'].forEach((t, i) => chip(svg, 322, 53 + i * 72, 190, t));
      return svg;
    },
    accuracy() {
      const svg = make('0 0 560 300');
      const away = (look, x) => stand(el('g', { opacity: 0.42 }, svg), look, x, 322, 1.08);
      away(TEAM[1], 96);
      away(TEAM[0], 464);
      const g = group(svg, 'bold');
      const handle = el('g', { transform: 'rotate(-45 280 140)' }, g);
      rect(handle, 266, 252, 28, 96, '#ffbf47', 12);
      el('circle', { cx: 280, cy: 140, r: 122, style: 'fill:#5b5fe0' }, g);
      el('circle', { cx: 280, cy: 140, r: 104, style: 'fill:#ffffff' }, g);
      const clip = el('clipPath', { id: 'lens' }, svg);
      el('circle', { cx: 280, cy: 140, r: 102 }, clip);
      stand(el('g', { 'clip-path': 'url(#lens)' }, svg), { ...TEAM[3], arms: 'rest' }, 280, 410, 1.5);
      const ok = group(svg, 'bold');
      el('circle', { cx: 368, cy: 58, r: 31, style: 'fill:#ffbf47' }, ok);
      el('path', { d: 'M354 59l10 10 18-20', class: 'mark' }, ok);
      return svg;
    },
    desk() {
      const svg = make('0 0 560 470');
      // the window and the morning
      rect(svg, 46, 44, 214, 196, '#bfe0f4', 10);
      el('circle', { cx: 198, cy: 104, r: 25, style: 'fill:#ffd27a;stroke:none' }, svg);
      path(svg, 'M46 196q50-42 104-14t110-16V230q0 10-10 10H56q-10 0-10-10Z', '#8fc9a8');
      rect(svg, 46, 44, 214, 196, 'none', 10);
      el('path', { d: 'M153 44V240', class: 'frame' }, svg);
      // the rota on the wall: every day filled
      rect(svg, 404, 56, 120, 132, '#ffffff', 8);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) rect(svg, 416 + c * 25, 70 + r * 28, 20, 20, ['#8b8ffb', '#9ed3c8', '#ffd27a', '#8b8ffb', '#9ed3c8'][(r * 3 + c * 2) % 5], 4);
      stand(svg, { skin: '#c98a5e', hair: '#3a231c', style: 'bob', top: '#f2a07b', trim: '#c96f4b', seated: true, arms: 'none' }, 318, 516, 1.55);
      // the desk
      rect(svg, 20, 372, 520, 26, '#d9b48c', 6);
      rect(svg, 46, 398, 468, 72, '#c49a70', 0);
      // laptop, mug, plant
      path(svg, 'M236 372l13-88q1-7 8-7h122q7 0 8 7l13 88Z', '#24324d');
      el('circle', { cx: 318, cy: 326, r: 12, style: 'fill:#8b8ffb;stroke:none' }, svg);
      path(svg, 'M132 330h50v30q0 12-12 12h-26q-12 0-12-12Z', '#ffffff');
      el('path', { d: 'M182 338h8q10 0 10 9t-10 9h-8', class: 'frame' }, svg);
      el('path', { d: 'M148 318q-7-9 0-18t0-18M166 318q-7-9 0-18t0-18', class: 'steam' }, svg);
      path(svg, 'M446 372l-7-38h50l-7 38Z', '#d98f6a');
      path(svg, 'M464 334c-26-6-36-30-32-52 18 8 28 24 30 40-2-28 4-50 18-64 10 20 6 46-10 64 10-18 22-26 38-28-4 22-18 38-44 40Z', '#6fb794');
      return svg;
    },
    team() {
      const svg = make('0 0 1120 470');
      const who = [
        [{ ...TEAM[5], arms: 'rest' }, 130, 'Earlies'],
        [{ ...TEAM[3], arms: 'clip' }, 345, 'Lates'],
        [{ ...TEAM[1], arms: 'phone' }, 560, 'Nights'],
        [{ ...TEAM[0], arms: 'wave' }, 775, 'Long days'],
        [{ ...TEAM[4], arms: 'rest' }, 990, 'Weekends'],
      ];
      for (const [look, x] of who) stand(svg, look, x, 398, 1.5);
      for (const [, x, t] of who) chip(svg, x - 76, 412, 152, t, false);
      return svg;
    },
    day() {
      const svg = make('-600 -500 1190 1110');
      hospital(svg);
      for (const [look, x, y] of [[{ ...TEAM[2], arms: 'wave' }, 1.1, 7.35], [{ ...TEAM[5], arms: 'rest' }, 2.2, 7.6]]) move(person(group(svg), look), x, y, 0, Art.TALL);
      return svg;
    },
  };
  for (const box of document.querySelectorAll('[data-art]')) box.append(DRAW[box.dataset.art]());
})();

// "You're always in charge": the same shift under each setting
(() => {
  const picks = document.querySelectorAll('.modes input');
  const show = () => {
    for (const i of picks) document.getElementById(`mode-${i.value}`)?.toggleAttribute('hidden', !i.checked);
  };
  for (const i of picks) i.addEventListener('change', show);
  if (picks.length) show();
})();
