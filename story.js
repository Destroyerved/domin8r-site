// The story on the home page: one night at a hospital that is a nurse short. The scroll position decides everything
// (the time on the clock, the sky, where everyone is), so scrolling back runs it backwards.
//
// To keep it smooth, nothing is redrawn while it moves. Each part that moves or fades is a picture of its own (a layer),
// and a frame only changes transforms and opacities, which the graphics card does by itself. Night is a second drawing
// that fades in over the first. The scene glides to the scroll position instead of jumping with every click of the wheel.
(() => {
  const story = document.querySelector('.story');
  const scene = document.querySelector('.scene');
  if (!story || !scene) return;
  document.documentElement.classList.add('js');

  const { iso, pts, el, group, box, onFloor, move, person, TALL, TEAM, W } = Art;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const steps = [...story.querySelectorAll('.step')];
  const LENGTHS = [0.9, 1.1, 1.2, 0.95, 1.9, 0.9, 1.25, 1.1, 0.9]; // how much scrolling each step takes, in screens
  const TOTAL = LENGTHS.reduce((a, b) => a + b, 0);
  story.style.setProperty('--screens', TOTAL + 1);

  // ---- layers ----------------------------------------------------------------------------------------------------------
  // The scene is VIEW wide in drawing units. The camera starts at FAR and ends at NEAR. What is only seen from the street is
  // drawn at the first size and everything else at the second, so both are sharp and neither is ever drawn again.
  const VIEW = { x: -560, y: -200, w: 1130, h: 770 };
  const FAR = 0.8;
  const NEAR = 0.97;
  const camera = document.createElement('div');
  camera.className = 'camera';
  scene.append(camera);
  const nights = [];
  const days = [];
  const unsized = [];
  const outdoors = new Set();
  /** A picture that can move by itself. `draw(g)` draws it; `both` = it looks different at night. */
  const layer = (draw, { both = false, street = false, cls = '' } = {}) => {
    const node = document.createElement('div');
    node.className = `layer ${cls}`;
    const pictures = (both ? ['day-look', 'night-look'] : ['day-look']).map((look) => {
      const svg = el('svg', { class: look }, node);
      draw(group(svg));
      return svg;
    });
    if (both) {
      days.push(pictures[0]);
      nights.push(pictures[1]);
    }
    camera.append(node);
    if (street) outdoors.add(node);
    unsized.push([node, pictures]);
    return node;
  };
  const someone = (look, x = 0, y = 0) => (g) => {
    const at = group(g);
    person(at, look);
    move(at, x, y, 0, TALL);
  };

  // the ground, and the ward that stands on it
  const NEED = { x: 3.4, y: 3.05 }; // where the nurse is missing
  layer(
    (g) => {
      Art.ground(g);
      Art.ward(g);
      someone({ skin: '#d79a6c', hair: '#2a1d1a', style: 'bun', top: '#4c9f95', legs: '#1f3b45', arms: 'clip', badge: false }, 1.25, 4.15)(g);
      someone({ skin: '#8a5534', hair: '#1d1413', style: 'short', top: '#2f4f97', badge: false }, 6.35, 3.95)(g);
      Art.desk(g);
      Art.plant(g, 0.3, 5.3);
      Art.plant(g, 7.45, 0.3 + 5.1, 0.9);
    },
    { both: true },
  );
  const pulse = layer((g) => el('circle', { r: 0.5 }, onFloor(g, NEED.x, NEED.y, 0)), { cls: 'need pulse-ring' });
  const need = layer(
    (g) => {
      el('circle', { r: 0.42 }, onFloor(g, NEED.x, NEED.y, 0));
      const ghost = group(g, 'ghost');
      move(ghost, NEED.x, NEED.y, 0, TALL);
      el('path', { d: 'M-27 0C-28-30-28-60-26-98-32-94-41-96-40-104-39-126-37-160-34-168-30-178-20-180-10-184V-190C-26-204-22-232 0-232 22-232 26-204 10-190V-184C20-180 30-178 34-168 37-160 39-126 40-104 41-96 32-94 26-98 28-60 28-30 27 0H5L0-72-5 0Z' }, ghost);
    },
    { cls: 'need' },
  );

  // the light that passes over the ward when Domin8r looks
  const scan = layer((g) => el('polygon', { points: pts([0, 0, 0], [0, 6, 0], [0, 6, 1.5], [0, 0, 1.5]) }, g), { cls: 'scan' });

  // the lines to the people who are told
  const TOLD = [
    { x: 0.9, draw: (g) => (box(g, -0.36, 0, 0, 0.8, 1.35, 0.1, '#ffffff'), el('path', { d: 'M-.26 .14H.34V1.1H-.26zM-.02 1.23H.1' }, onFloor(g, 0, 0, 0.1, 'ink'))) },
    { x: 3.4, draw: (g) => (box(g, -0.65, 0.1, 0, 1.35, 1, 0.1, '#ffffff'), el('path', { d: 'M-.65 .1L.02 .68 .7 .1' }, onFloor(g, 0, 0, 0.1, 'ink'))) },
    { x: 5.9, draw: (g) => (box(g, -0.6, 0.1, 0, 1.3, 1, 0.1, '#ffffff'), el('path', { d: 'M-.35 .4H.45M-.35 .6H.45M-.35 .8H.12' }, onFloor(g, 0, 0, 0.1, 'ink'))) },
  ];
  const lines = [];
  layer(
    (g) => {
      for (const { x } of TOLD) lines.push(el('polyline', { pathLength: 1, points: pts([NEED.x, NEED.y + 0.45, 0], [NEED.x, 6.7, 0], [x, 6.7, 0], [x, 7.15, 0]) }, g));
    },
    { cls: 'lines' },
  );

  const shell = layer(Art.shell, { both: true, street: true });
  const upper = layer(Art.upper, { both: true, street: true });

  // outside: the ambulance, two people coming off their shift, trees
  const van = layer(Art.ambulance, { both: true, street: true });
  const passers = layer(
    (g) => {
      someone({ ...TEAM[3], arms: 'wave' }, 1.1, 7.35)(g);
      someone({ ...TEAM[1], arms: 'phone' }, 2.15, 7.55)(g);
    },
    { street: true },
  );
  for (const [x, y, s] of [[W + 0.65, 1.2, 1.05], [W + 0.6, 5.1, 0.85], [-0.45, 7.9, 0.95]]) layer((g) => Art.tree(g, x, y, s), { both: true });

  // six nurses; the third is the one who fits
  const FITS = 2;
  const ROW_Y = 7.45;
  const nurseX = (i) => 0.35 + i * 1.32;
  const glow = layer((g) => el('circle', { r: 0.46 }, onFloor(g, 0, 0, 0)), { cls: 'glow' });
  const nurses = TEAM.map((look) => layer(someone(look)));
  const told = TOLD.map(({ draw }) => layer(draw));

  // every layer is as big as what is drawn in it and lies on whole pixels (that keeps lines sharp)
  const PAD = 8;
  const sized = unsized.map(([node, pictures]) => ({ node, pictures, box: pictures[0].firstChild.getBBox(), size: outdoors.has(node) ? FAR : NEAR }));
  const fit = (unit) => {
    for (const { node, pictures, box: b, size } of sized) {
      const k = size * unit;
      const x = Math.floor((b.x - PAD) * k);
      const y = Math.floor((b.y - PAD) * k);
      const w = Math.ceil((b.x + b.width + PAD) * k) - x;
      const h = Math.ceil((b.y + b.height + PAD) * k) - y;
      Object.assign(node.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px`, transformOrigin: `${-x}px ${-y}px` });
      for (const svg of pictures) svg.setAttribute('viewBox', [x, y, w, h].map((v) => (v / k).toFixed(4)).join(' '));
    }
  };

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

  const bar = document.querySelector('.bar');
  const stage = story.querySelector('.stage');
  const sky = story.querySelector('.backdrop');
  const clock = story.querySelector('.clock time');
  const day = story.querySelector('.clock span');
  const marker = story.querySelector('.night-line i');
  const tag = story.querySelector('.tag');
  const REASONS = { 0: 'Different skills', 1: 'Not enough rest', 3: 'Already booked', 4: 'Not available', 5: 'Can’t work at this hospital' };
  const OPEN = '1 nurse needed';
  const FOUND = 'This nurse fits';
  const DONE = 'Booked';
  const DROPS = [0, 1, 3, 4, 5].map((i, n) => ({ i, at: 4.3 + n * 0.115 }));

  // sizes, read once and again when the window changes: asking for them in every frame would make the browser stop and lay out
  let unit = 0; // screen pixels in one drawing unit
  let left = 0; // the scene inside the stage
  let topY = 0;
  let stageW = 0;
  let screen = 1;
  let travel = 1;
  const tagHalf = {}; // half as wide as each label
  const measure = () => {
    const a = stage.getBoundingClientRect();
    const b = scene.getBoundingClientRect();
    if (unit !== b.width / VIEW.w) fit((unit = b.width / VIEW.w));
    left = b.left - a.left;
    topY = b.top - a.top;
    stageW = a.width;
    screen = a.height;
    travel = Math.max(1, story.offsetHeight - screen);
    const tries = [OPEN, FOUND, DONE, ...Object.values(REASONS)].map((text) => {
      const n = tag.cloneNode();
      n.textContent = text;
      return n;
    });
    stage.append(...tries);
    for (const n of tries) tagHalf[n.textContent] = n.offsetWidth / 2 + 12;
    for (const n of tries) n.remove();
  };

  // only what changed is written
  const written = new WeakMap();
  const set = (node, name, value) => {
    let was = written.get(node);
    if (!was) written.set(node, (was = {}));
    if (was[name] === value) return;
    was[name] = value;
    node.style[name] = value;
  };
  const fade = (node, v) => set(node, 'opacity', v.toFixed(3));
  const put3 = (node, x, y, z = 0, s = 1) => {
    const [a, b] = iso(x, y, z);
    const k = unit * NEAR;
    if (outdoors.has(node)) s *= NEAR / FAR;
    set(node, 'transform', `translate3d(${(a * k).toFixed(2)}px, ${(b * k).toFixed(2)}px, 0)${s === 1 ? '' : ` scale(${s})`}`);
  };
  const say = (node, text) => node.textContent !== text && (node.textContent = text);

  /** Which step a distance (in screens) falls in: 2.5 = half way through the third step. */
  const stepAt = (s) => {
    for (let i = 0; i < LENGTHS.length; i++) {
      if (s < LENGTHS[i]) return i + s / LENGTHS[i];
      s -= LENGTHS[i];
    }
    return LENGTHS.length - 0.001;
  };
  let scrolled = 0; // read once per frame, before anything is written
  const target = () => clamp(scrolled / travel) * TOTAL;

  let shown = -1;
  let drawn = -1; // the point of the story that is on the screen; -1 = draw everything
  let minute = -1;
  let entered = still.matches ? 1 : 0;

  function put(p) {
    const step = Math.floor(p);
    const t = p - step;
    const copy = still.matches || ((step === 0 || t > 0.14) && (step === steps.length - 1 || t < 0.86)) ? step : -1;
    if (copy !== shown) {
      const passed = t >= 0.86 ? step : step - 1;
      steps.forEach((s, i) => {
        s.classList.toggle('on', i === copy);
        s.classList.toggle('gone', i !== copy && i <= passed);
      });
      shown = copy;
    }
    if (still.matches) p = step + (step === 1 ? 0.8 : 0.92); // no movement: each step shows how it ends

    // each part is only worked out while it moves: between these two points of the story
    const from = Math.min(p, drawn);
    const to = Math.max(p, drawn);
    const during = (a, b, fn) => (drawn < 0 || (to >= a && from <= b)) && fn();
    const m = minutesAt(p);

    during(0.3, 8.3, () => {
      if (m === minute) return;
      minute = m;
      const hm = Math.floor(m) % 1440;
      say(clock, `${String(Math.floor(hm / 60)).padStart(2, '0')}:${String(hm % 60).padStart(2, '0')}`);
      say(day, m >= 1440 ? 'Wednesday' : 'Tuesday');
      set(marker, 'transform', `translateX(${(clamp((m - START) / (END - START)) * 100).toFixed(2)}%)`);
      set(sky, 'backgroundColor', `rgb(${skyAt(m)})`);
      const dark = along(m, 1140, 1290) * (1 - along(m, 1750, 1850));
      for (const n of nights) fade(n, dark);
      for (const d of days) fade(d, dark >= 1 ? 0 : 1);
    });
    const night = m > 1205 && m < 1815 && scrolled < travel + screen - 60;
    stage.classList.toggle('night', night);
    bar.classList.toggle('night', night);

    // from the street into the ward: the camera comes closer, the floors above lift away, the front walls fade
    const open = along(p, 1.9, 2.32);
    const s = FAR + open * (NEAR - FAR);
    const camX = Math.round(left + (4 - VIEW.x) * unit) - left;
    let camY = (182 + (1 - ease(entered)) * 46 - VIEW.y - s * (88 + open * 130)) * unit;
    if (entered >= 1 && (open === 0 || open === 1)) camY = Math.round(topY + camY) - topY; // at rest: on whole pixels, so lines are sharp
    set(camera, 'transform', `translate3d(${camX.toFixed(3)}px, ${camY.toFixed(3)}px, 0) scale(${s / NEAR})`);
    set(camera, 'opacity', ease(entered).toFixed(3));
    during(1.88, 2.24, () => {
      put3(upper, 0, 0, along(p, 1.88, 2.22) * 3.2);
      fade(upper, 1 - along(p, 1.98, 2.2));
      put3(shell, 0, 0);
      fade(shell, 1 - along(p, 2, 2.24));
    });
    during(1.3, 1.92, () => {
      put3(van, 4.75 + clamp((p - 1.3) / 0.62) ** 2 * 5.5, 7.15);
      fade(van, 1 - along(p, 1.66, 1.9));
      put3(passers, 0, 0);
      fade(passers, 1 - along(p, 1.3, 1.6));
    });

    // the empty place on the ward
    during(2.2, 6.44, () => {
      const here = along(p, 2.2, 2.42) * (1 - along(p, 6.3, 6.44));
      fade(need, here);
      pulse.classList.toggle('open', here > 0.5);
    });

    // Domin8r looks
    during(3.14, 3.76, () => {
      const read = clamp((p - 3.14) / 0.62);
      put3(scan, read * 8, 0);
      fade(scan, Math.min(1, Math.sin(read * Math.PI) * 3));
    });

    // each nurse considered; those who shouldn't go step back
    let label = null;
    during(3.86, 4.92, () => {
      for (const { i, at } of DROPS) {
        const inn = along(p, 3.86 + i * 0.03, 4.08 + i * 0.03);
        const gone = along(p, at + 0.04, at + 0.14);
        put3(nurses[i], nurseX(i), ROW_Y + (1 - inn) * 0.7 + gone * 0.9);
        fade(nurses[i], inn * (1 - gone));
        if (p > at && p < at + 0.115) label = { text: REASONS[i], at: [nurseX(i), ROW_Y, 2.05], kind: 'no' };
      }
    });

    // the one who fits walks in
    during(3.92, 6.46, () => {
      const inn = along(p, 3.92, 4.14);
      const picked = along(p, 5.04, 5.2);
      const go = along(p, 6.02, 6.46);
      const x = nurseX(FITS) + (NEED.x - nurseX(FITS)) * go;
      const y = ROW_Y + (1 - inn) * 0.7 + (NEED.y - ROW_Y) * go;
      const stepUp = go > 0 && go < 1 ? Math.abs(Math.sin(go * Math.PI * 5)) * 0.05 : 0;
      put3(nurses[FITS], x, y, stepUp, 1 + picked * 0.07);
      fade(nurses[FITS], inn);
      put3(glow, x, y);
      fade(glow, picked);
    });

    // told
    during(7.12, 7.74, () => {
      told.forEach((n, i) => {
        const d = along(p, 7.12 + i * 0.12, 7.36 + i * 0.12);
        const up = along(p, 7.28 + i * 0.12, 7.5 + i * 0.12);
        set(lines[i], 'strokeDashoffset', (1 - d).toFixed(3));
        set(lines[i], 'opacity', d > 0 ? '1' : '0');
        put3(n, TOLD[i].x, 7.1, (up - 1) * 0.7);
        fade(n, up);
      });
    });
    drawn = p;

    if (p > 2.5 && p < 3.9) label = { text: OPEN, at: [NEED.x, NEED.y, 2.05], kind: 'open' };
    if (p > 5.16 && p < 6) label = { text: FOUND, at: [nurseX(FITS), ROW_Y, 2.1], kind: 'yes' };
    if (p > 6.52 && p < 7.02) label = { text: DONE, at: [NEED.x, NEED.y, 2.1], kind: 'yes' };
    if (label) {
      if (tag.textContent !== label.text) {
        tag.textContent = label.text;
        tag.className = `tag ${label.kind}`;
      }
      const [a, b] = iso(...label.at);
      const half = tagHalf[label.text];
      const at = clamp(left + camX + a * s * unit, half, stageW - half);
      set(tag, 'transform', `translate(${at.toFixed(1)}px, ${(topY + camY + b * s * unit).toFixed(1)}px) translate(-50%, -100%)`);
    }
    tag.classList.toggle('on', !!label);
  }

  // ---- moving ----------------------------------------------------------------------------------------------------------
  // The scene follows the scroll position like something with a little weight: it starts and stops gently.
  const WEIGHT = 0.2; // seconds it takes to catch up
  let at = 0; // where the scene is, in screens
  let speed = 0;
  let running = false;
  let before = 0;
  let began = 0;
  let held = false; // a link is taking the page far away: the story waits instead of racing past
  let movedAt = 0;

  const outside = () => scrolled >= travel + screen;
  const follow = (dt) => {
    const to = target();
    if (still.matches || outside()) {
      at = to;
      speed = 0;
      return;
    }
    const w = 2 / WEIGHT;
    const k = w * dt;
    const e = 1 / (1 + k + 0.48 * k * k + 0.235 * k * k * k);
    const off = at - to;
    const push = (speed + w * off) * dt;
    speed = (speed - w * push) * e;
    at = to + (off + push) * e;
    if (Math.abs(at - to) < 0.0004 && Math.abs(speed) < 0.004) {
      at = to;
      speed = 0;
    }
  };
  const frame = (now) => {
    const dt = clamp((now - before) / 1000, 0.001, 0.05);
    before = now;
    if (scrolled !== scrollY) movedAt = now;
    scrolled = scrollY;
    bar.classList.toggle('past', scrolled > travel + screen - 60);
    if (held && now - movedAt > 160) held = false;
    if (entered < 1) {
      began ||= now;
      entered = clamp((now - began) / 900);
    }
    if (!held) follow(dt);
    put(stepAt(at));
    running = held || entered < 1 || at !== target();
    if (running) requestAnimationFrame(frame);
  };
  const ask = () => {
    if (running) return;
    running = true;
    before = performance.now();
    requestAnimationFrame(frame);
  };
  addEventListener('scroll', ask, { passive: true });
  const again = () => {
    measure();
    drawn = minute = -1;
    ask();
  };
  addEventListener('resize', again);
  still.addEventListener('change', again);
  document.fonts?.ready.then(again);

  // a link to a place far away: hold the story where it is (or have it ready where the page will arrive)
  document.addEventListener('click', (e) => {
    const id = e.target.closest?.('a[href^="#"]')?.getAttribute('href').slice(1);
    const goal = id && document.getElementById(id);
    if (!goal || still.matches) return;
    scrolled = scrollY;
    const y = goal.getBoundingClientRect().top + scrolled;
    const to = clamp(y / travel) * TOTAL;
    if (Math.abs(to - at) < 2) return;
    held = true;
    speed = 0;
    movedAt = performance.now() + 200; // the browser needs a moment to start
    if (outside()) at = to;
    else if (y < travel) {
      stage.classList.add('cut');
      setTimeout(() => {
        at = to;
        put(stepAt(at));
        stage.classList.remove('cut');
      }, 220);
    }
    ask();
  });
  for (const kind of ['wheel', 'touchstart', 'keydown']) addEventListener(kind, () => (held = false), { passive: true });

  measure();
  scrolled = scrollY;
  at = target();
  if (scrolled >= screen) entered = 1;
  put(stepAt(at));
  ask();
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
    // a staffing portal's list of shifts, drawn plainly: it isn't a copy of anyone's page
    portal() {
      const svg = make('0 0 560 430');
      const g = group(svg, 'bold');
      rect(g, 34, 40, 372, 340, '#ffffff', 14);
      path(g, 'M34 92V54q0-14 14-14H392q14 0 14 14V92Z', '#5b5fe0');
      for (const [x, c] of [[58, '#ffbf47'], [80, '#9ed3c8'], [102, '#ffffff']]) el('circle', { cx: x, cy: 66, r: 6.5, style: `fill:${c}` }, g);
      const text = (x, y, t, style, end) => (el('text', { x, y, style, ...(end ? { 'text-anchor': 'end' } : {}) }, svg).textContent = t);
      text(128, 73, 'Open shifts', 'font:600 20px var(--sans);fill:#fff');
      [['Ward 3', 'Night', true], ['Ward 7', 'Early', true], ['A&E', 'Long day', false], ['Ward 5', 'Late', true]].forEach(([ward, shift, done], i) => {
        const y = 92 + i * 72;
        if (i) el('path', { d: `M34 ${y}H406`, style: 'stroke:#c3cede;stroke-width:1.5' }, svg);
        text(58, y + 43, ward, 'font:600 20px var(--sans);fill:#14203a');
        text(140, y + 43, shift, 'font:400 20px var(--sans);fill:#46536c');
        const tag = group(svg, 'chip');
        rect(tag, 256, y + 17, 126, 40, done ? '#cdeae2' : '#ffe2a6', 10);
        el('text', { x: 319, y: y + 44, 'text-anchor': 'middle' }, tag).textContent = done ? 'Booked' : 'New';
      });
      stand(svg, { ...TEAM[1], arms: 'phone' }, 470, 418, 1.36);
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

// "Copy the address": some computers have no email program for the "Email us" button to open
for (const b of document.querySelectorAll('[data-copy]')) {
  if (!navigator.clipboard) break;
  const label = b.textContent;
  b.hidden = false;
  b.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(b.dataset.copy);
      b.textContent = 'Copied';
    } catch {
      b.textContent = 'Could not copy';
    }
    setTimeout(() => (b.textContent = label), 2000);
  });
}

// "You're always in charge": the same shift under each setting
(() => {
  const picks = document.querySelectorAll('.modes input');
  const show = () => {
    for (const i of picks) document.getElementById(`mode-${i.value}`)?.toggleAttribute('hidden', !i.checked);
  };
  for (const i of picks) i.addEventListener('change', show);
  if (picks.length) show();
})();
