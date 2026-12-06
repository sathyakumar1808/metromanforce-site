/*
 * Illustrated background scenes, drawn as SVG in the browser.
 * Each scene has three depth layers (far, mid, near) that move at different
 * speeds while scrolling (parallax). No image files are needed.
 * Scene names match data-scene="..." on the sections in index.html.
 */
(function () {
  'use strict';

  const W = 1600, H = 900;
  const NAVY = '#0E1D4A', DEEP = '#081233', RED = '#E3141B';

  // Small seeded random generator, so every visit draws the same skyline.
  function rng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // ---------- shared pieces ----------

  // Daytime skies used by the light theme (same scene, lit by day).
  const DAY = {
    city: ['#8fc2ff', '#b9d8ff', '#e3efff', '#fde8d2'],
    apt: ['#7fb6f5', '#a9cff7', '#dbe9fb', '#fbe0c8'],
    hosp: ['#86c0f7', '#acd4fa', '#dcecfd', '#eef6ff'],
    school: ['#6fa9f0', '#9cc8f7', '#d6e8fb', '#fff1d6'],
    it: ['#7db3f0', '#a7cdf6', '#d8e8fb', '#eef5ff'],
    gate: ['#8db9ea', '#b2d1f2', '#dde9f8', '#f6e7d6'],
    dawn: ['#86b8f2', '#b9d6f7', '#f6d6bd', '#ffd9a3']
  };
  const isLight = () => document.documentElement.dataset.theme === 'light';

  function sky(id, stops) {
    if (isLight() && DAY[id]) stops = DAY[id];
    const s = stops.map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`).join('');
    return `<defs><linearGradient id="sky-${id}" x1="0" y1="0" x2="0" y2="1">${s}</linearGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#sky-${id})"/>`;
  }

  function stars(seed, count) {
    if (isLight()) return '';
    const r = rng(seed);
    let out = '<g class="stars">';
    for (let i = 0; i < count; i++) {
      const x = r() * W, y = r() * H * 0.55, rad = r() * 1.6 + 0.4;
      const d = (r() * 4).toFixed(2);
      out += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${rad.toFixed(1)}" fill="#fff" style="animation-delay:${d}s"/>`;
    }
    return out + '</g>';
  }

  function windowsIn(r, x, y, w, h, opts) {
    const cell = opts.cell || 18, gap = opts.gap || 8, lit = opts.lit || 0.35;
    let out = '';
    for (let wy = y + gap; wy + cell < y + h - 4; wy += cell + gap) {
      for (let wx = x + gap; wx + cell * 0.7 < x + w - 2; wx += cell * 0.7 + gap) {
        if (r() < lit) {
          const warm = r() < 0.7;
          out += `<rect x="${wx.toFixed(0)}" y="${wy.toFixed(0)}" width="${(cell * 0.7).toFixed(0)}" height="${cell}" rx="1.5"
            fill="${warm ? opts.warm || '#FFD98A' : opts.cool || '#9EC9FF'}" opacity="${(0.45 + r() * 0.5).toFixed(2)}"/>`;
        }
      }
    }
    return out;
  }

  // A row of tower silhouettes along the bottom.
  function skyline(seed, base, minH, maxH, color, opts) {
    const r = rng(seed);
    let x = -20, out = `<g fill="${color}">`, win = '';
    while (x < W + 20) {
      const w = 50 + r() * 110, h = minH + r() * (maxH - minH), y = base - h;
      out += `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="${h + 400}"/>`;
      if (r() < 0.3) out += `<rect x="${(x + w / 2 - 2).toFixed(0)}" y="${(y - 30).toFixed(0)}" width="4" height="30"/>`;
      if (opts && opts.windows) win += windowsIn(r, x, y, w, h, opts.windows);
      x += w + r() * 14;
    }
    return out + '</g>' + (win ? `<g>${win}</g>` : '');
  }

  function ground(y, color) {
    return `<rect x="-50" y="${y}" width="${W + 100}" height="${H - y + 300}" fill="${color}"/>`;
  }

  function tree(x, y, s, color) {
    return `<g transform="translate(${x} ${y}) scale(${s})">
      <rect x="-4" y="-10" width="8" height="40" fill="#1a1410"/>
      <circle cx="0" cy="-34" r="30" fill="${color}"/><circle cx="-22" cy="-16" r="22" fill="${color}"/>
      <circle cx="22" cy="-16" r="22" fill="${color}"/></g>`;
  }

  function lamp(x, y, h) {
    return `<g><rect x="${x - 3}" y="${y - h}" width="6" height="${h}" fill="#05091c"/>
      <rect x="${x - 3}" y="${y - h}" width="34" height="6" fill="#05091c"/>
      <polygon points="${x + 22},${y - h + 6} ${x - 50},${y} ${x + 110},${y}" fill="url(#beam)" class="lamp-light"/>
      <circle cx="${x + 26}" cy="${y - h + 8}" r="6" fill="#FFE9B0"/></g>`;
  }

  const beamDefs = `<defs>
    <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE9B0" stop-opacity=".45"/><stop offset="1" stop-color="#FFE9B0" stop-opacity="0"/></linearGradient>
    <linearGradient id="search" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#cfe3ff" stop-opacity=".35"/><stop offset="1" stop-color="#cfe3ff" stop-opacity="0"/></linearGradient>
    <radialGradient id="glow-red"><stop offset="0" stop-color="${RED}" stop-opacity=".9"/><stop offset="1" stop-color="${RED}" stop-opacity="0"/></radialGradient>
    <radialGradient id="glow-white"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  </defs>`;

  function layer(name, content) {
    return `<g class="layer layer-${name}">${content}</g>`;
  }

  function svg(content) {
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${beamDefs}${content}</svg>`;
  }

  // ---------- scenes ----------

  const scenes = {};

  // Night city with sweeping searchlights.
  scenes.city = () => svg(
    sky('city', ['#030716', '#0B1633', '#1b2d6b', '#3a2a5a']) +
    stars(7, 140) +
    `<circle cx="1260" cy="170" r="60" fill="#f3efe0" opacity=".9"/><circle cx="1240" cy="160" r="60" fill="#0d1838" opacity=".25"/>
     <circle cx="1260" cy="170" r="160" fill="url(#glow-white)" opacity=".35"/>` +
    `<g class="searchlights"><polygon class="sl sl-1" points="500,760 420,0 600,0" fill="url(#search)"/>
       <polygon class="sl sl-2" points="1100,760 1020,0 1200,0" fill="url(#search)"/></g>` +
    layer('far', skyline(11, 760, 160, 420, '#16244f', { windows: { cell: 10, gap: 9, lit: 0.18 } })) +
    layer('mid', skyline(23, 820, 120, 330, '#0b1533', { windows: { cell: 14, gap: 10, lit: 0.28 } })) +
    layer('near', ground(820, '#050a1d') + lamp(220, 830, 170) + lamp(820, 830, 170) + lamp(1420, 830, 170))
  );

  // Studio backdrop for the owner section: navy, light rays and a large shield outline.
  scenes.studio = () => svg(
    `<defs><radialGradient id="spot" cx=".3" cy=".45" r=".7"><stop offset="0" stop-color="#2a3f8f"/><stop offset=".55" stop-color="${NAVY}"/><stop offset="1" stop-color="${DEEP}"/></radialGradient></defs>
     <rect width="${W}" height="${H}" fill="url(#spot)"/>` +
    layer('far', `<g class="rays" opacity=".18">${[...Array(9)].map((_, i) =>
      `<polygon points="420,-60 ${300 + i * 150},${H + 60} ${360 + i * 150},${H + 60}" fill="#fff" opacity="${0.15 + (i % 3) * 0.1}"/>`).join('')}</g>`) +
    layer('mid', `<path d="M1180 120 L1480 205 V470 C1480 650 1360 760 1180 840 C1000 760 880 650 880 470 V205 Z" fill="none" stroke="#fff" stroke-opacity=".07" stroke-width="40"/>
      <path d="M1180 200 L1400 262 V470 C1400 610 1310 690 1180 750 C1050 690 960 610 960 470 V262 Z" fill="none" stroke="${RED}" stroke-opacity=".18" stroke-width="6"/>`) +
    layer('near', `<ellipse cx="480" cy="900" rx="520" ry="90" fill="#000" opacity=".35"/>`)
  );

  // Apartments: residential towers, gate with guard cabin, trees.
  scenes.apartment = () => {
    const r = rng(41);
    let towers = '';
    [[180, 230, 520], [460, 260, 600], [780, 230, 470], [1060, 260, 560], [1340, 220, 500]].forEach(([x, w, h]) => {
      const y = 800 - h;
      towers += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#1f2f63"/>
        <rect x="${x}" y="${y}" width="${w}" height="14" fill="#2b3f80"/>`;
      for (let fy = y + 40; fy < 780; fy += 46) {
        towers += `<rect x="${x + 10}" y="${fy + 26}" width="${w - 20}" height="5" fill="#33498f"/>`;
        for (let fx = x + 18; fx < x + w - 30; fx += 44) {
          const on = r() < 0.45;
          towers += `<rect x="${fx}" y="${fy}" width="30" height="24" rx="2" fill="${on ? '#FFD98A' : '#14214a'}" opacity="${on ? (0.6 + r() * 0.4).toFixed(2) : 1}"/>`;
        }
      }
    });
    return svg(
      sky('apt', ['#0a1230', '#1d2f6e', '#5a4b8a', '#c77a6b']) + stars(19, 60) +
      `<circle cx="300" cy="190" r="48" fill="#ffe7c2" opacity=".8"/>` +
      layer('far', skyline(5, 800, 120, 260, '#1a2552')) +
      layer('mid', towers) +
      layer('near', ground(800, '#0a1129') +
        `<rect x="0" y="770" width="${W}" height="30" fill="#141f45"/>` +
        [80, 380, 700, 980, 1290, 1540].map((x) => tree(x, 800, 1.2, '#123326')).join('') +
        `<g transform="translate(560 640)"><rect width="150" height="160" fill="#0c1636"/><rect x="18" y="30" width="114" height="60" fill="#FFE2A0" opacity=".85"/>
           <rect x="-10" y="-14" width="170" height="18" fill="${RED}"/><rect x="160" y="130" width="300" height="10" fill="#f2f2f2" class="boom"/>
           <rect x="160" y="120" width="14" height="40" fill="#0c1636"/></g>` + lamp(1180, 810, 190))
    );
  };

  // Hospital: wide building, glowing H sign, ambulance.
  scenes.hospital = () => {
    const r = rng(77);
    let wins = '';
    for (let y = 400; y < 760; y += 52) for (let x = 330; x < 1270; x += 48) {
      if (x > 720 && x < 880 && y > 600) continue;
      const on = r() < 0.6;
      wins += `<rect x="${x}" y="${y}" width="34" height="34" rx="2" fill="${on ? '#d9f1ff' : '#1c2c5d'}" opacity="${on ? (0.55 + r() * 0.4).toFixed(2) : 1}"/>`;
    }
    return svg(
      sky('hosp', ['#06102c', '#12285e', '#2d5a8f', '#78a9c9']) + stars(31, 40) +
      layer('far', skyline(9, 800, 100, 240, '#1a2b5c')) +
      layer('mid', `<rect x="300" y="360" width="1000" height="440" fill="#e8eef7"/><rect x="300" y="360" width="1000" height="440" fill="#203468" opacity=".88"/>
        <rect x="660" y="250" width="280" height="130" fill="#203468"/>
        <circle cx="800" cy="315" r="110" fill="url(#glow-red)" class="pulse"/>
        <rect x="745" y="270" width="110" height="90" rx="14" fill="${RED}"/>
        <text x="800" y="345" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="70" fill="#fff">H</text>
        ${wins}
        <rect x="720" y="640" width="160" height="160" fill="#9fd3ff" opacity=".5"/><rect x="690" y="620" width="220" height="22" fill="#e8eef7"/>`) +
      layer('near', ground(800, '#081029') + [120, 220, 1380, 1490].map((x) => tree(x, 800, 1.1, '#0f3a2c')).join('') +
        `<g transform="translate(1020 720)"><rect width="200" height="80" rx="10" fill="#f4f6fb"/><rect x="140" y="12" width="56" height="34" rx="4" fill="#9fc5e8"/>
          <rect x="0" y="46" width="200" height="10" fill="${RED}"/><rect x="40" y="-14" width="40" height="14" rx="3" fill="${RED}" class="siren"/>
          <circle cx="45" cy="82" r="16" fill="#111"/><circle cx="160" cy="82" r="16" fill="#111"/></g>`)
    );
  };

  // School: building with clock and flag, school bus, fence.
  scenes.school = () => {
    const r = rng(55);
    let wins = '';
    for (let y = 520; y < 740; y += 70) for (let x = 260; x < 1340; x += 70) {
      if (x > 720 && x < 880) continue;
      wins += `<rect x="${x}" y="${y}" width="46" height="46" rx="3" fill="${r() < 0.5 ? '#ffe3a3' : '#2a3a70'}" opacity=".9"/>`;
    }
    let fence = '';
    for (let x = 0; x < W; x += 28) fence += `<rect x="${x}" y="800" width="6" height="60" fill="#0b1433"/>`;
    return svg(
      sky('school', ['#1b3f8f', '#4f7fc7', '#f0b27a', '#f7d9a6']) +
      `<circle cx="1300" cy="250" r="70" fill="#fff4d6"/><circle cx="1300" cy="250" r="220" fill="url(#glow-white)" opacity=".5"/>` +
      `<g class="clouds" fill="#fff" opacity=".55"><ellipse cx="300" cy="160" rx="120" ry="28"/><ellipse cx="380" cy="140" rx="80" ry="30"/>
        <ellipse cx="900" cy="110" rx="140" ry="26"/><ellipse cx="980" cy="96" rx="80" ry="24"/></g>` +
      layer('far', skyline(3, 800, 90, 200, '#5f6fa6')) +
      layer('mid', `<rect x="220" y="480" width="1160" height="320" fill="#2a3a78"/>
        <polygon points="640,480 800,330 960,480" fill="#22316a"/><rect x="700" y="480" width="200" height="320" fill="#22316a"/>
        <circle cx="800" cy="420" r="40" fill="#f6f1e3"/><line x1="800" y1="420" x2="800" y2="392" stroke="${NAVY}" stroke-width="5" class="clock-hand"/>
        <line x1="800" y1="420" x2="820" y2="420" stroke="${NAVY}" stroke-width="5"/>
        <rect x="760" y="680" width="80" height="120" fill="#ffd98a" opacity=".85"/>${wins}
        <rect x="1440" y="430" width="6" height="370" fill="#0b1433"/>
        <g class="flag"><rect x="1446" y="434" width="90" height="20" fill="#ff9933"/><rect x="1446" y="454" width="90" height="20" fill="#fff"/><rect x="1446" y="474" width="90" height="20" fill="#138808"/>
          <circle cx="1491" cy="464" r="7" fill="none" stroke="#000080" stroke-width="2"/></g>`) +
      layer('near', ground(840, '#0a1435') + fence + `<rect x="0" y="800" width="${W}" height="8" fill="#0b1433"/>
        <g transform="translate(140 740)"><rect width="300" height="100" rx="14" fill="#f4b400"/><rect x="0" y="62" width="300" height="8" fill="#1b1b1b"/>
        ${[20, 80, 140, 200].map((x) => `<rect x="${x}" y="16" width="44" height="36" rx="4" fill="#cfe3ff"/>`).join('')}
        <rect x="256" y="16" width="34" height="56" rx="4" fill="#cfe3ff"/><circle cx="60" cy="102" r="20" fill="#111"/><circle cx="240" cy="102" r="20" fill="#111"/></g>` +
        tree(1250, 840, 1.3, '#17402e') + tree(560, 840, 1, '#17402e'))
    );
  };

  // IT office park: glass towers with grid, blinking antenna light, data lines.
  scenes.itpark = () => {
    const tower = (x, y, w, h, c1, c2, id) => {
      let grid = '';
      for (let gy = y + 20; gy < 800; gy += 26) grid += `<line x1="${x}" y1="${gy}" x2="${x + w}" y2="${gy}" stroke="#7fb4ff" stroke-opacity=".18"/>`;
      for (let gx = x + 24; gx < x + w; gx += 24) grid += `<line x1="${gx}" y1="${y}" x2="${gx}" y2="800" stroke="#7fb4ff" stroke-opacity=".12"/>`;
      return `<defs><linearGradient id="g-${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
        <rect x="${x}" y="${y}" width="${w}" height="${800 - y}" fill="url(#g-${id})"/>${grid}
        <polygon points="${x},${y} ${x + w * 0.6},${y} ${x},${y + 260}" fill="#fff" opacity=".07"/>`;
    };
    const r = rng(91);
    let lines = '';
    for (let i = 0; i < 14; i++) {
      const y = 120 + r() * 380, x = r() * W;
      lines += `<rect class="data" x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${(60 + r() * 140).toFixed(0)}" height="2" fill="#5fd1ff" style="animation-delay:${(r() * 6).toFixed(2)}s"/>`;
    }
    return svg(
      sky('it', ['#02040d', '#071436', '#0d2a5e', '#123f73']) + stars(63, 70) + `<g>${lines}</g>` +
      layer('far', skyline(17, 800, 150, 340, '#0c1a42', { windows: { cell: 8, gap: 8, lit: 0.25, warm: '#5fd1ff', cool: '#9EC9FF' } })) +
      layer('mid', tower(360, 220, 260, 0, '#1c3f87', '#0a1838', 'a') + tower(680, 120, 300, 0, '#24509e', '#0b1b44', 'b') +
        tower(1040, 260, 240, 0, '#1a3a7c', '#081634', 'c') +
        `<rect x="828" y="40" width="4" height="80" fill="#9fb3e0"/><circle cx="830" cy="40" r="7" fill="${RED}" class="blink"/>
         <circle cx="830" cy="40" r="26" fill="url(#glow-red)" class="blink"/>
         <rect x="700" y="160" width="260" height="34" rx="4" fill="#0b1b44"/><text x="830" y="184" text-anchor="middle" font-family="Arial, sans-serif" font-size="20" letter-spacing="6" fill="#5fd1ff">IT PARK</text>`) +
      layer('near', ground(800, '#030818') + `<rect x="0" y="796" width="${W}" height="4" fill="#5fd1ff" opacity=".35"/>` +
        lamp(180, 810, 170) + lamp(1460, 810, 170) + tree(1340, 800, 1, '#0d2c2a') + tree(260, 800, 0.9, '#0d2c2a'))
    );
  };

  // Gate at night: boom barrier, guard cabin, CCTV with sweeping cone.
  scenes.gate = () => svg(
    sky('gate', ['#02050f', '#0a1433', '#172a5e', '#2b2346']) + stars(101, 110) +
    layer('far', skyline(29, 760, 140, 300, '#101b40', { windows: { cell: 9, gap: 10, lit: 0.15 } })) +
    layer('mid', `<rect x="0" y="560" width="${W}" height="240" fill="#0c1636"/>
      ${[...Array(40)].map((_, i) => `<rect x="${i * 40}" y="540" width="30" height="20" fill="#0c1636"/>`).join('')}
      <rect x="560" y="520" width="40" height="280" fill="#14204a"/><rect x="1000" y="520" width="40" height="280" fill="#14204a"/>
      <rect x="600" y="600" width="400" height="200" fill="#060c24"/>`) +
    layer('near', ground(800, '#040817') +
      `<g transform="translate(240 600)"><rect width="220" height="200" fill="#16244f"/><rect x="-14" y="-20" width="248" height="24" fill="${RED}"/>
        <rect x="28" y="40" width="164" height="80" fill="#FFE2A0" opacity=".9"/><text x="110" y="170" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" font-weight="700" letter-spacing="4" fill="#fff" opacity=".85">SECURITY</text></g>
       <rect x="470" y="740" width="14" height="60" fill="#16244f"/>
       <g class="boom-arm"><rect x="478" y="744" width="520" height="12" fill="#f4f4f4"/>${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${500 + i * 84}" y="744" width="40" height="12" fill="${RED}"/>`).join('')}</g>
       <rect x="1240" y="420" width="10" height="380" fill="#16244f"/>
       <g transform="translate(1245 430)"><rect x="-50" y="-16" width="64" height="28" rx="6" fill="#d9dee9"/><circle cx="-50" cy="-2" r="8" fill="#111"/>
         <circle cx="-50" cy="-2" r="4" fill="${RED}" class="blink"/>
         <polygon class="cctv-cone" points="-56,-2 -460,330 -200,370" fill="url(#beam)"/></g>` +
      lamp(80, 810, 200) + lamp(1460, 810, 200))
  );

  // Dawn skyline for the contact section.
  scenes.dawn = () => svg(
    sky('dawn', ['#13245c', '#4a4f8f', '#d9776b', '#f6b26b']) +
    `<circle cx="800" cy="720" r="120" fill="#ffd27a"/><circle cx="800" cy="720" r="420" fill="url(#glow-white)" opacity=".5"/>` +
    layer('far', skyline(47, 780, 120, 300, '#5a4f86')) +
    layer('mid', skyline(53, 830, 90, 260, '#2a2f66', { windows: { cell: 12, gap: 10, lit: 0.12 } })) +
    layer('near', ground(830, '#141a44') + [100, 400, 1200, 1500].map((x) => tree(x, 830, 1.2, '#1b2b46')).join(''))
  );

  window.MMFScenes = scenes;
})();
