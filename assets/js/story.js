/* Scroll story: stone > mix > load > haul > pave > roll > open road.
   Drawn in SVG on a 1200 x 640 canvas, ground at y=520. Key action sits between x=300 and x=900
   so narrow screens can crop the sides. Each scene is draw() once, update(el, p) with p from 0 to 1. */
(() => {
  const story = document.querySelector('.story');
  const hosts = [...document.querySelectorAll('[data-scene]')];
  if (!story && !hosts.length) return;

  const Y = '#ffc400', INK = '#17191c', STEEL = '#8b929b', LIGHT = '#c6cbd1', MIX = '#141517';
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const span = (p, a, b) => clamp((p - a) / (b - a));
  const ease = t => t * t * (3 - 2 * t);
  const set = (el, sel, attr, val) => el.querySelectorAll(sel).forEach(n => n.setAttribute(attr, val));
  const move = (el, sel, x, y = 0) => set(el, sel, 'transform', `translate(${x} ${y})`);
  const rect = (x, y, w, h, f, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${extra}/>`;
  const circ = (x, y, r, f, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${extra}/>`;
  const poly = (pts, f, extra = '') => `<polygon points="${pts}" fill="${f}" ${extra}/>`;

  const wheel = (x, y, r) => `<g transform="translate(${x} ${y})">${circ(0, 0, r, INK)}${circ(0, 0, r * .55, STEEL)}
    <g class="spin">${rect(-r * .5, -2.5, r, 5, INK)}${rect(-2.5, -r * .5, 5, r, INK)}</g>${circ(0, 0, r * .14, Y)}</g>`;

  // dump truck facing right; local origin on the ground, middle of the truck
  const truck = (load = '') => `
    <ellipse cx="0" cy="2" rx="210" ry="14" fill="url(#shade)"/>
    <polygon points="180,-86 520,-96 520,2 180,-74" fill="url(#beam)" opacity=".55"/>
    ${rect(-170, -70, 330, 22, INK)}
    <g class="load">${load}</g>
    ${poly('-180,-170 40,-170 30,-70 -160,-70', Y)}
    ${rect(-186, -180, 232, 14, '#d9a500')}
    ${rect(-140, -150, 8, 70, '#d9a500')}${rect(-80, -150, 8, 70, '#d9a500')}${rect(-20, -150, 8, 70, '#d9a500')}
    ${poly('55,-70 55,-178 122,-178 152,-128 174,-122 174,-70', Y)}
    ${poly('72,-164 116,-164 138,-128 72,-128', '#bfe3f5')}
    ${rect(166, -90, 14, 18, '#fff3c4')}${rect(150, -62, 34, 16, STEEL)}
    ${wheel(-125, -32, 32)}${wheel(-55, -32, 32)}${wheel(125, -32, 32)}`;

  const worker = (tool = '') => `${tool}
    ${rect(-9, -34, 7, 34, '#2b3a55')}${rect(3, -34, 7, 34, '#2b3a55')}
    ${rect(-13, -70, 27, 40, '#d7f23a', 'rx="8"')}${rect(-13, -52, 27, 5, '#eef1f4')}
    ${circ(1, -80, 10, '#a86f4c')}<path d="M-12 -83 a13 13 0 0 1 26 0 z" fill="${Y}"/>${rect(-14, -85, 31, 4, Y)}`;
  const rake = `<path d="M6 -56 L52 -2" stroke="#7a5a3a" stroke-width="5"/>${rect(40, -6, 26, 7, INK)}`;

  const tree = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${rect(-5, -40, 10, 40, '#4a3524')}
    ${poly('-34,-34 0,-110 34,-34', '#25493a')}${poly('-27,-70 0,-132 27,-70', '#2d5844')}</g>`;
  const treeline = (y, s, n = 16, gap = 150, off = -500) =>
    Array.from({ length: n }, (_, i) => tree(off + i * gap + (i % 3) * 30, y, s * (.8 + (i % 4) * .13))).join('');
  const ground = (top, color) => rect(-3000, top, 7200, 3000, color) + rect(-3000, top, 7200, 360, 'url(#dusk)') + rect(-3000, top, 7200, 3, '#fff', 'opacity=".14"');
  const pile = (x, w, h, c) => `<path d="M${x} 520 Q${x + w * .5} ${520 - h * 2} ${x + w} 520 Z" fill="${c}"/>`;
  const steam = (x, y, n = 5, dx = 26) => Array.from({ length: n }, (_, i) =>
    circ(x + i * dx, y - (i % 2) * 12, 12 + (i % 3) * 4, '#fff', `class="steam" opacity="0" style="animation-delay:${i * .37}s"`)).join('');

  // Shared lights and shading, referenced by every scene.
  const DEFS = `<defs>
    <linearGradient id="beam" x1="0" x2="1"><stop offset="0" stop-color="#fff2b8" stop-opacity=".6"/><stop offset="1" stop-color="#fff2b8" stop-opacity="0"/></linearGradient>
    <linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".75"/></linearGradient>
    <radialGradient id="glow"><stop offset="0" stop-color="#ffd27a" stop-opacity=".9"/><stop offset="1" stop-color="#ff7a1a" stop-opacity="0"/></radialGradient>
    <radialGradient id="shade"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
  </defs>`;
  const shadow = (x, w, y = 2) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="14" fill="url(#shade)"/>`;
  const glow = (x, y, r, cls = '') => circ(x, y, r, 'url(#glow)', cls && `class="${cls}"`);
  const ridge = (y, amp, step, op, shift = 0) => {
    let d = `M-3000 900 L-3000 ${y}`;
    for (let x = -3000, i = 0; x < 4200; x += step, i++) d += ` Q${x + step / 2} ${y - amp * (.4 + ((i * 7 + shift) % 5) / 5)} ${x + step} ${y}`;
    return `<path class="hills" d="${d} L4200 900 Z" fill="#0a1020" opacity="${op}"/>`;
  };
  const backdrop = () => ridge(470, 150, 420, .22) + ridge(500, 90, 300, .34, 2);
  const lamp = (x, h = 190) => `${rect(x, 520 - h, 6, h, INK)}${rect(x - 16, 520 - h - 8, 38, 10, INK)}${glow(x + 3, 520 - h + 6, 46)}`;

  const spin = (el, deg) => set(el, '.spin', 'transform', `rotate(${deg})`);

  const scenes = [
    { sky: '#2c4a72', // 1 stone
      draw() {
        const bins = [380, 500, 620].map(x => `${poly(`${x},300 ${x + 104},300 ${x + 76},410 ${x + 28},410`, STEEL)}
          ${rect(x - 4, 290, 112, 14, LIGHT)}${rect(x + 8, 360, 8, 160, INK)}${rect(x + 88, 360, 8, 160, INK)}
          ${rect(x + 40, 410, 24, 26, INK)}`).join('');
        return `${backdrop()}${treeline(520, .8)}${pile(-120, 380, 90, '#6d665c')}${pile(160, 250, 75, '#8c8173')}${pile(930, 300, 80, '#9b8f7d')}
          ${ground(520, '#4b443b')}${lamp(300, 220)}${lamp(960, 260)}${bins}
          <path d="M370 452 H690 L930 280" fill="none" stroke="${INK}" stroke-width="18" stroke-linecap="round"/>
          ${[390, 520, 650].map(x => circ(x, 468, 12, STEEL)).join('')}${rect(790, 372, 10, 148, INK)}${rect(880, 308, 10, 212, INK)}
          <g class="stones">${Array.from({ length: 22 }, (_, i) => `<g class="stone">${circ(0, 0, 8 + (i % 3) * 2, ['#b9ad9b', '#8f867a', '#d0c6b4'][i % 3])}</g>`).join('')}</g>
          <g class="loader">${rect(-70, -96, 120, 50, Y, 'rx="8"')}${rect(-56, -146, 62, 54, Y, 'rx="6"')}${rect(-46, -136, 42, 34, '#bfe3f5')}
            <g class="arm"><path d="M30 -78 L96 -78" stroke="${INK}" stroke-width="14" stroke-linecap="round"/>${poly('90,-108 142,-98 130,-62 94,-62', '#d9a500')}</g>
            ${wheel(-46, -34, 34)}${wheel(36, -34, 34)}</g>
          `;
      },
      update(el, p) {
        const path = t => t < .57 ? [lerp(400, 690, t / .57), 438] : [lerp(690, 930, (t - .57) / .43), lerp(438, 266, (t - .57) / .43)];
        el.querySelectorAll('.stone').forEach((s, i) => {
          const [x, y] = path((p * 1.6 + i / 22) % 1);
          s.setAttribute('transform', `translate(${x} ${y})`);
        });
        const q = ease(span(p, 0, .7)), x = lerp(120, 262, q);
        move(el, '.loader', x, 520);
        set(el, '.arm', 'transform', `rotate(${-34 * ease(span(p, .25, .75))} 30 -78)`);
        spin(el, x * 2.4);
      } },

    { sky: '#32436b', // 2 mix
      draw() {
        return `${backdrop()}${treeline(520, .7)}${ground(520, '#4b443b')}${shadow(540, 300, 520)}${glow(330, 392, 120, 'fire')}
          ${rect(168, 372, 130, 100, LIGHT, 'rx="46"')}${rect(190, 470, 10, 50, INK)}${rect(266, 470, 10, 50, INK)}
          <path d="M233 372 V300 H452 V352" fill="none" stroke="${INK}" stroke-width="12"/>
          <path class="ac" d="M233 372 V300 H452 V352" fill="none" stroke="${Y}" stroke-width="4" stroke-dasharray="14 18"/>
          ${rect(360, 440, 22, 80, INK)}${rect(650, 470, 22, 50, INK)}
          <g transform="rotate(7 520 410)">${rect(330, 340, 390, 140, STEEL, 'rx="26"')}
            <clipPath id="drum"><rect x="396" y="358" width="258" height="104" rx="14"/></clipPath>
            ${rect(396, 358, 258, 104, MIX, 'rx="14"')}
            <g clip-path="url(#drum)"><g class="tumble">${Array.from({ length: 46 }, (_, i) => circ(300 + i * 17, 440 - (i * 37) % 66, 7 + i % 3 * 2, ['#a4988a', '#6f665c', '#4a443d'][i % 3])).join('')}</g></g>
            ${rect(366, 330, 22, 160, INK)}${rect(666, 330, 22, 160, INK)}</g>
          <g transform="translate(300 392)"><g class="flame">${poly('0,-22 70,0 0,22', '#ff7a1a')}${poly('0,-12 42,0 0,12', Y)}</g></g>
          ${rect(262, 366, 42, 54, INK, 'rx="8"')}
          <path d="M712 462 L838 236" stroke="${INK}" stroke-width="30"/><path class="lift" d="M712 462 L838 236" stroke="#c9a15a" stroke-width="8" stroke-dasharray="10 22"/>
          ${rect(800, 224, 120, 170, LIGHT)}${poly('800,394 920,394 884,440 836,440', LIGHT)}${rect(806, 380, 10, 140, INK)}${rect(904, 380, 10, 140, INK)}
          ${steam(590, 320)}`;
      },
      update(el, p) {
        move(el, '.tumble', -((p * 520) % 255), 0);
        set(el, '.ac', 'stroke-dashoffset', -p * 640);
        set(el, '.lift', 'stroke-dashoffset', -p * 640);
      } },

    { sky: '#3f6793', // 3 load
      draw() {
        return `${backdrop()}${treeline(520, .75)}${ground(520, '#4b443b')}${lamp(250, 240)}
          ${rect(476, 100, 14, 420, INK)}${rect(670, 100, 14, 420, INK)}
          ${rect(490, 80, 180, 150, LIGHT)}${poly('490,230 670,230 610,300 550,300', STEEL)}${rect(556, 300, 48, 14, INK)}
          <rect class="stream" x="564" y="312" width="32" height="0" fill="${MIX}"/>
          <g class="hauler">${truck(`<path class="heap" d="M-160 -168 Q-70 -262 24 -168 Z" fill="${MIX}"/>`)}<g class="hot">${steam(-130, -224, 5, 28)}</g></g>`;
      },
      update(el, p) {
        const arrive = ease(span(p, 0, .3)), leave = ease(span(p, .8, 1));
        const x = lerp(-60, 650, arrive) + leave * 420;
        move(el, '.hauler', x, 520);
        const fill = span(p, .32, .76);
        set(el, '.heap', 'transform', `translate(0 -168) scale(1 ${fill}) translate(0 168)`);
        set(el, '.stream', 'height', p > .31 && p < .77 ? 520 - 170 - fill * 40 - 312 : 0);
        set(el, '.hot', 'opacity', span(p, .4, .55));
        spin(el, x * 1.8);
      } },

    { sky: '#5d93c4', // 4 haul
      draw() {
        const posts = Array.from({ length: 24 }, (_, i) => `${rect(-400 + i * 170, 400, 8, 120, '#5a4632')}${rect(-418 + i * 170, 408, 44, 6, '#5a4632')}`).join('');
        return `${backdrop()}<g class="far">${treeline(500, .9, 30, 120)}</g>
          ${ground(520, '#3a3d42')}<g class="posts">${posts}</g>
          <g class="dash">${Array.from({ length: 40 }, (_, i) => rect(-900 + i * 120, 556, 64, 8, '#f4d35e')).join('')}</g>
          <g class="pickup">${shadow(0, 120)}${rect(-90, -70, 180, 40, '#f2f2ee', 'rx="8"')}${poly('-30,-70 -10,-112 46,-112 70,-70', '#f2f2ee')}${poly('-14,-74 0,-102 40,-102 56,-74', '#bfe3f5')}
            ${rect(-14, -122, 28, 10, Y, 'rx="3"')}${rect(-84, -62, 70, 12, Y)}${wheel(-54, -30, 28)}${wheel(54, -30, 28)}</g>
          <g class="hauler">${truck(`<path d="M-160 -168 Q-70 -250 24 -168 Z" fill="${MIX}"/>`)}${steam(-130, -222, 5, 28)}</g>
          `;
      },
      update(el, p) {
        move(el, '.far', -p * 160);
        move(el, '.posts', -p * 900);
        move(el, '.dash', -((p * 1900) % 120));
        move(el, '.hauler', lerp(630, 720, p), 520 + Math.sin(p * 80) * 2);
        move(el, '.pickup', lerp(260, 380, ease(p)), 520 + Math.cos(p * 70) * 2);
        spin(el, p * 2400);
      } },

    { sky: '#76abd6', // 5 pave
      draw() {
        return `${backdrop()}${treeline(500, .8, 20, 130)}${ground(520, '#8f7f68')}
          ${Array.from({ length: 90 }, (_, i) => circ(-300 + i * 21, 532 + (i * 13) % 22, 3 + i % 3, '#b7a88f')).join('')}
          <rect class="mat" x="-3000" y="512" width="3300" height="52" fill="${MIX}"/>
          <g class="train">
            ${shadow(70, 220)}
            <g transform="translate(366 0)">${truck(`<path d="M-160 -168 Q-70 -220 24 -168 Z" fill="${MIX}"/>`)}</g>
            ${rect(-20, -118, 190, 70, Y, 'rx="6"')}${poly('105,-118 190,-150 190,-60 170,-60', '#d9a500')}
            ${rect(-12, -160, 74, 42, INK, 'rx="4"')}${rect(-30, -206, 120, 10, Y)}${rect(-4, -196, 6, 40, INK)}${rect(70, -196, 6, 80, INK)}
            ${rect(-88, -46, 74, 38, INK, 'rx="4"')}<path d="M-16 -80 L-60 -40" stroke="${INK}" stroke-width="10"/>
            ${rect(10, -48, 160, 40, INK, 'rx="20"')}${wheel(34, -28, 18)}${wheel(90, -28, 18)}${wheel(146, -28, 18)}
            <g transform="translate(36 -158)">${worker()}</g>
            <g transform="translate(-170 0)">${worker(rake)}</g>
            <g transform="translate(-272 0) scale(-1 1)">${worker(rake)}</g>
            ${steam(-190, -34, 5, 30)}
          </g>`;
      },
      update(el, p) {
        const x = lerp(290, 640, p);
        move(el, '.train', x, 520);
        set(el, '.mat', 'width', 3000 + x - 60);
        spin(el, x * 2.2);
      } },

    { sky: '#8bb7d8', // 6 roll
      draw() {
        return `${backdrop()}${treeline(500, .8, 20, 130, -430)}${ground(520, '#2a2c30')}${rect(-3000, 512, 7200, 52, MIX)}
          <rect class="sheen" x="300" y="514" width="0" height="6" fill="#565b63"/>
          <g class="roller">
            ${shadow(4, 190)}
            ${rect(-96, -122, 200, 62, Y, 'rx="12"')}${rect(-50, -178, 90, 58, INK, 'rx="6"')}${rect(-40, -168, 70, 40, '#bfe3f5')}${rect(-60, -190, 112, 12, Y)}
            ${wheel(-94, -54, 54)}${wheel(104, -54, 54)}
          </g>
          <g transform="translate(272 520)">${worker(rake)}</g>
          <g transform="translate(930 520) scale(-1 1)">${worker()}</g>
          ${steam(360, 496, 12, 44)}`;
      },
      update(el, p) {
        const x = p < .5 ? lerp(400, 790, ease(p * 2)) : lerp(790, 470, ease((p - .5) * 2));
        move(el, '.roller', x, 520);
        set(el, '.sheen', 'width', p < .5 ? x - 300 : 490);
        spin(el, x * 1.1);
      } },

    { sky: '#f09a55', // 7 open road
      draw() {
        const car = c => `${rect(-40, -34, 80, 26, c, 'rx="8"')}${poly('-27,-34 -18,-56 18,-56 27,-34', c)}${poly('-20,-36 -14,-51 14,-51 20,-36', '#bfe3f5')}
          ${rect(-36, -10, 14, 12, INK)}${rect(22, -10, 14, 12, INK)}${circ(-28, -20, 5, '#fff3c4')}${circ(28, -20, 5, '#fff3c4')}`;
        return `${glow(600, 250, 330)}<circle class="sun" cx="600" cy="240" r="70" fill="#ffe08a"/>
          ${ridge(284, 70, 260, .35)}${treeline(282, .5, 40, 70, -800)}${ground(280, '#3f5a35')}
          ${poly('578,280 622,280 1540,1400 -340,1400', '#1f2126')}
          <path d="M578 280 L-340 1400 M622 280 L1540 1400" stroke="#f1f1ec" stroke-width="7"/>
          <path d="M596 280 L553 1400 M604 280 L647 1400" stroke="${Y}" stroke-width="7"/>
          ${Array.from({ length: 6 }, (_, i) => `<g class="side" data-side="${i % 2 ? 1 : -1}" data-i="${i}">${tree(0, 0, 1)}</g>`).join('')}
          <g class="car1">${car('#f2f2ee')}</g><g class="car2">${car(Y)}</g>`;
      },
      update(el, p) {
        el.querySelectorAll('.side').forEach(t => {
          const d = ((+t.dataset.i / 6) + p * .8) % 1, k = d * d;
          const x = 600 + t.dataset.side * (60 + k * 700), y = 282 + k * 420;
          t.setAttribute('transform', `translate(${x} ${y}) scale(${.2 + k * 1.7})`);
        });
        const a = ease(span(p, 0, 1));
        set(el, '.car1', 'transform', `translate(${lerp(588, 420, a * a)} ${lerp(296, 600, a * a)}) scale(${lerp(.15, 1.5, a * a)})`);
        set(el, '.car2', 'transform', `translate(${lerp(770, 628, a)} ${lerp(590, 330, a)}) scale(${lerp(1.3, .3, a)})`);
        set(el, '.sun', 'cy', lerp(200, 280, p));
      } }
  ];

  const NS = 'http://www.w3.org/2000/svg';
  const makeSvg = viewBox => {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', viewBox);
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    return svg;
  };
  // Pages other than home can place a still picture of any scene with data-scene="index".
  hosts.forEach(el => {
    const i = +el.dataset.scene;
    el.style.background = scenes[i].sky;
    el.innerHTML = DEFS + scenes[i].draw().replaceAll('id="drum"', `id="drum-${i}"`).replaceAll('url(#drum)', `url(#drum-${i})`);
    scenes[i].update(el, [.6, .5, .6][i] ?? .6);
  });
  if (!story) return;
  const chapters = [...story.querySelectorAll('.chapter')];

  // Reduced motion: one still picture per chapter, no pinning.
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    story.classList.add('is-still');
    const stills = [.6, .5, .6, .5, .6, .45, .6];
    chapters.forEach((ch, i) => {
      const svg = makeSvg('250 130 700 500');
      svg.style.background = scenes[i].sky;
      svg.innerHTML = DEFS + scenes[i].draw().replaceAll('id="drum"', 'id="drum-still"').replaceAll('url(#drum)', 'url(#drum-still)');
      ch.prepend(svg);
      scenes[i].update(svg, stills[i]);
    });
    return;
  }

  story.classList.add('is-live');
  chapters.forEach(c => {
    const h = c.querySelector('h2');
    h.innerHTML = h.textContent.split(' ').map((w, i) => `<span style="--i:${i}">${w}</span>`).join(' ');
  });

  /* Per chapter: sky colours, sun position (% of stage) and strength, camera move.
     Camera = zoom from z[0] to z[1] around (f, fy) while drifting x[0] to x[1]. */
  const SHOTS = [
    { top: '#070c22', low: '#b95a45', sun: [12, 56, .55], z: [1.22, 1], x: [60, -20], f: 560, fy: 520 },
    { top: '#101c46', low: '#d97c4c', sun: [22, 46, .6], z: [1, 1.2], x: [0, -30], f: 520, fy: 470 },
    { top: '#1f4276', low: '#eaa96c', sun: [30, 34, .6], z: [1.18, 1.02], x: [-30, 0], f: 580, fy: 520 },
    { top: '#245f9f', low: '#b8d8ea', sun: [72, 16, .85], z: [1.02, 1.14], x: [40, -50], f: 600, fy: 520 },
    { top: '#2568ab', low: '#cfe4ee', sun: [80, 14, .8], z: [1.2, 1.02], x: [40, -40], f: 640, fy: 520, n: 70 },
    { top: '#33588c', low: '#f2c489', sun: [84, 30, .85], z: [1.02, 1.18], x: [-20, 20], f: 600, fy: 520 },
    { top: '#23163f', low: '#ff8a3d', sun: [50, 40, 0], z: [1, 1.22], x: [0, 0], f: 600, fy: 285 }
  ];

  /* Particles, placed in scene coordinates. [kind, per second, p => [x, y, spreadX] or null] */
  const EMIT = [
    [['dust', 26, p => [lerp(120, 262, ease(span(p, 0, .7))) + 115, 420, 40]], ['dust', 14, () => [925, 285, 20]]],
    [['ember', 30, () => [345, 395, 30]], ['steam', 12, () => [600, 330, 50]]],
    [['steam', 16, p => p > .35 && p < .8 ? [580, 330, 90] : null], ['dust', 14, p => p > .31 && p < .77 ? [580, 340, 20] : null]],
    [['steam', 14, p => [lerp(630, 720, p) - 80, 300, 90]], ['dust', 34, p => [lerp(630, 720, p) - 170, 505, 30]]],
    [['steam', 34, p => [lerp(290, 640, p) - 170, 505, 240]]],
    [['steam', 40, () => [600, 508, 600]]],
    [['mote', 9, () => [600, 420, 1100]]]
  ];
  const KIND = {
    steam: { rgb: '235,238,242', r: [7, 34], a: .2, vx: 8, vy: -42, life: 2.6 },
    dust: { rgb: '196,170,130', r: [3, 20], a: .3, vx: -36, vy: -12, life: 1.6 },
    ember: { rgb: '255,160,50', r: [3.2, .6], a: .95, vx: 40, vy: -60, life: 1.1 },
    mote: { rgb: '255,214,130', r: [2.6, 2.6], a: .8, vx: 6, vy: -10, life: 4 }
  };

  const stage = story.querySelector('.stage'), pin = story.querySelector('.pin'), list = story.querySelector('.chapters');
  const svg = makeSvg('0 0 1200 640');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.innerHTML = DEFS;
  const groups = scenes.map(s => {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'scene');
    g.innerHTML = s.draw();
    svg.appendChild(g);
    return g;
  });
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
  const fade = document.createElement('div'), shade = document.createElement('div');
  fade.className = 'cut'; shade.className = 'shade';
  canvas.setAttribute('aria-hidden', 'true');
  // Real footage for chosen chapters, where the device can afford it: "chapter|file|start second;..."
  const videos = {};
  const afford = !(navigator.connection && navigator.connection.saveData);
  (story.dataset.clips || '').split(';').filter(Boolean).forEach(def => {
    const [ch, src, start] = def.split('|');
    if (!afford) return;
    const v = document.createElement('video');
    Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'none' });
    v.setAttribute('aria-hidden', 'true');
    v.dataset.src = src; v.dataset.start = start;
    videos[ch] = v;
  });
  stage.append(svg, ...Object.values(videos), canvas, shade, fade);

  // fetch a chapter's footage only when it is the current or the next chapter
  const warm = i => [i, i + 1].forEach(n => { const v = videos[n]; if (v && !v.src) { v.preload = 'auto'; v.src = v.dataset.src; } });
  const dots = [...story.querySelectorAll('.dots button')];
  const total = scenes.length;
  const rnd = n => (Math.sin(n * 12.9898) * 43758.5453) % 1;
  const stars = Array.from({ length: 90 }, (_, i) => [Math.abs(rnd(i + 1)) * 100, Math.abs(rnd(i + 99)) * 45, i % 7 ? 1.2 : 2, i]);
  let view = { x: 0, y: 0, s: 1, w: 0, h: 0, narrow: false }, camera = { z: 1, dx: 0, f: 600, fy: 520 };
  let current = -1, shown = null, particles = [], owed = [], last = 0, running = false;

  // Size the drawing so the ground line always sits just above the caption.
  const fit = () => {
    const w = stage.clientWidth, h = stage.clientHeight, narrow = w / h < 1.1;
    if (w < 50 || h < 50) return;
    const caption = Math.max(...chapters.map(c => c.querySelector('div').offsetHeight)) + 64;
    const s = Math.min(w / (narrow ? 700 : 900), Math.max(160, h - caption) / 500);
    const ground = Math.min(h - caption + (narrow ? 8 : 0), h * .72);
    view = { x: 600 - w / s / 2, y: 520 - ground / s, s, w, h, narrow };
    svg.setAttribute('viewBox', `${view.x} ${view.y} ${w / s} ${h / s}`);
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = w * ratio; canvas.height = h * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    stage.style.setProperty('--ground', `${ground}px`);
  };

  const target = () => {
    const box = story.getBoundingClientRect();
    const nav = parseFloat(getComputedStyle(pin).top) || 0;
    return clamp((nav - box.top) / (box.height - pin.offsetHeight)) * total;
  };

  const channel = (a, b, k) => '#' + [1, 3, 5].map(n =>
    Math.round(lerp(parseInt(a.slice(n, n + 2), 16), parseInt(b.slice(n, n + 2), 16), k)).toString(16).padStart(2, '0')).join('');

  // Light changes continuously from before dawn to sunset.
  const sky = t => {
    const m = clamp(t - .5, 0, total - 1), i = Math.min(total - 2, Math.floor(m)), k = ease(m - i);
    const a = SHOTS[i], b = SHOTS[i + 1];
    stage.style.setProperty('--top', channel(a.top, b.top, k));
    stage.style.setProperty('--low', channel(a.low, b.low, k));
    stage.style.setProperty('--sx', lerp(a.sun[0], b.sun[0], k) + '%');
    stage.style.setProperty('--sy', lerp(a.sun[1], b.sun[1], k) + '%');
    stage.style.setProperty('--sun', lerp(a.sun[2], b.sun[2], k));
  };

  const paint = (t, dt, now) => {
    const i = Math.min(total - 1, Math.floor(t)), p = clamp(t - i);
    if (i !== current) {
      current = i; particles = []; owed = EMIT[i].map(() => 0);
      chapters.forEach((c, n) => c.classList.toggle('on', n === i));
      dots.forEach((d, n) => {
        d.classList.toggle('done', n < i);
        if (n === i) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current');
      });
      groups.forEach((g, n) => g.style.display = n === i ? '' : 'none');
      warm(i);
      Object.entries(videos).forEach(([n, v]) => {
        if (+n !== i) { v.pause(); return; }
        v.currentTime = +v.dataset.start;
        v.play().catch(() => {});
      });
    }
    sky(t);
    scenes[i].update(groups[i], p);
    // show the footage once it is really playing; until then the illustration stands in
    const clip = videos[i], onAir = !!clip && !clip.paused && clip.readyState >= 3;
    Object.values(videos).forEach(v => v.classList.toggle('on', v === clip && onAir));
    groups[i].style.display = onAir ? 'none' : '';
    if (onAir) clip.style.transform = `scale(${1 + .08 * ease(p)})`;

    const shot = SHOTS[i], k = ease(p);
    camera = { z: lerp(shot.z[0], shot.z[1], k), dx: lerp(shot.x[0], shot.x[1], k) - (view.narrow ? shot.n || 0 : 0), f: shot.f, fy: shot.fy };
    groups[i].setAttribute('transform', `translate(${camera.f + camera.dx} ${camera.fy}) scale(${camera.z}) translate(${-camera.f} ${-camera.fy})`);
    set(groups[i], '.hills', 'transform', `translate(${-camera.dx * .7 - p * 30} 0)`);
    set(groups[i], '.fire', 'opacity', .75 + Math.sin(now / 70) * .12 + Math.sin(now / 31) * .08);

    // dip to black between chapters, like a film cut
    const edge = Math.min(i ? p : 1, i < total - 1 ? 1 - p : 1);
    fade.style.opacity = 1 - ease(span(edge, 0, .1));

    ctx.clearRect(0, 0, view.w, view.h);
    const night = 1 - span(t, .6, 2.2);
    if (night > 0 && !onAir) stars.forEach(([x, y, r, n]) => {
      ctx.fillStyle = `rgba(255,255,255,${night * (.45 + .4 * Math.sin(now / 600 + n))})`;
      ctx.fillRect(x / 100 * view.w, y / 100 * view.h, r, r);
    });

    (onAir ? [] : EMIT[i]).forEach(([kind, rate, at], n) => {
      owed[n] += rate * dt;
      const spot = at(p);
      while (owed[n] >= 1) {
        owed[n]--;
        if (!spot) continue;
        const c = KIND[kind];
        particles.push({ c, age: 0, life: c.life * (.7 + Math.random() * .6),
          x: spot[0] + (Math.random() - .5) * spot[2], y: spot[1] + (Math.random() - .5) * (kind === 'mote' ? 260 : 10),
          vx: c.vx * (.5 + Math.random()), vy: c.vy * (.5 + Math.random()) });
      }
    });
    particles = particles.filter(q => (q.age += dt) < q.life);
    particles.forEach(q => {
      q.x += q.vx * dt; q.y += q.vy * dt;
      const u = q.age / q.life, r = lerp(q.c.r[0], q.c.r[1], u) * camera.z * view.s;
      const x = (camera.f + camera.dx + (q.x - camera.f) * camera.z - view.x) * view.s;
      const y = (camera.fy + (q.y - camera.fy) * camera.z - view.y) * view.s;
      const alpha = q.c.a * Math.sin(Math.PI * Math.min(.95, u * .9 + .05));
      if (r > 6) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(${q.c.rgb},${alpha})`); g.addColorStop(1, `rgba(${q.c.rgb},0)`);
        ctx.fillStyle = g;
      } else ctx.fillStyle = `rgba(${q.c.rgb},${alpha})`;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    });
  };

  // Ease toward the scroll position so the camera glides instead of stepping.
  const tick = now => {
    if (!running) return;
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    const goal = target();
    shown = shown === null || Math.abs(goal - shown) > .8 ? goal : shown + (goal - shown) * (1 - Math.exp(-dt * 9));
    paint(Math.min(shown, total - .0001), dt, now);
    requestAnimationFrame(tick);
  };

  dots.forEach((d, n) => d.addEventListener('click', () => {
    const start = story.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(pin).top);
    scrollTo({ top: start + (story.offsetHeight - pin.offsetHeight) * (n + .55) / total, behavior: 'instant' });
  }));

  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) warm(0);
  }, { rootMargin: '600px' }).observe(story);
  new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) Object.values(videos).forEach(v => v.pause());
    if (e.isIntersecting && !running) { running = true; last = 0; requestAnimationFrame(tick); }
    else if (!e.isIntersecting) running = false;
  }).observe(story);
  new ResizeObserver(fit).observe(stage);
  document.fonts.ready.then(fit);
  fit();
  paint(0, 0, 0);
})();
