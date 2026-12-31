// Every drawing in Wonder Patch is made with one thick line, like the trail a snail leaves.
window.WP = window.WP || {};
(() => {
  // A spiral as a smooth path: used for Pocket's shell, the level signs and the progress marks.
  const spiral = (cx, cy, r, turns, end = 0) => {
    const n = Math.ceil(turns * 26), pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, a = end - (1 - t) * turns * Math.PI * 2, d = r * (.06 + .94 * t);
      pts.push(`${(cx + d * Math.cos(a)).toFixed(1)} ${(cy + d * Math.sin(a)).toFixed(1)}`);
    }
    return 'M' + pts.join('L');
  };

  const pocket = (cls = '') => `<svg class="pocket ${cls}" viewBox="0 0 210 160" aria-hidden="true"><g fill="none" stroke="var(--ink)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M8 150C30 150 32 132 60 130H122C142 130 146 116 148 98C150 78 160 70 174 72C190 75 197 90 194 110C190 138 174 150 150 150Z" fill="#fff3d6"/>
    <circle cx="86" cy="78" r="55" fill="var(--shell, #b9a4ff)"/><path d="${spiral(86, 78, 50, 2.1, .5)}"/>
    <g class="stalks"><path d="M168 74L160 42M182 76L190 46"/><circle cx="159" cy="34" r="10" fill="#fff"/><circle cx="192" cy="37" r="10" fill="#fff"/><g class="look" stroke="none" fill="var(--ink)"><circle cx="162" cy="35" r="4.500"/><circle cx="195" cy="38" r="4.500"/></g></g>
    <path d="M172 112C178 118 186 117 190 111" stroke-width="6"/></g></svg>`;

  // Six places in the field. Each stands on y=200 so it can sit on any hill.
  const petals = Array.from({ length: 11 }, (_, i) => `<ellipse cx="158" cy="30" rx="13" ry="24" transform="rotate(${i * 360 / 11} 158 68)" fill="#ffd23f"/>`).join('');
  const limb = (d, fill) => `<path d="${d}" stroke-width="27"/><path d="${d}" stroke="${fill}" stroke-width="13"/>`;
  const PLACES = {
    animals: `<path d="M112 116C92 66 92 26 106 20C122 24 128 72 124 112Z" fill="#ff7a45"/><path d="M128 114C132 66 146 34 160 36C170 48 152 98 140 120Z" fill="#ff7a45"/>
      <path d="M100 200C92 158 116 134 152 134C200 134 220 162 220 200Z" fill="#ff7a45"/><path d="M66 138C66 116 86 106 110 108C136 110 146 126 142 144C138 162 116 170 96 166C78 164 66 154 66 138Z" fill="#ff7a45"/>
      <circle cx="222" cy="182" r="15" fill="#fff"/><path d="M160 200C156 174 180 160 200 174M112 200V172"/><circle cx="98" cy="132" r="5" fill="var(--ink)" stroke="none"/><path d="M66 140C74 142 78 148 76 156M84 148L52 154M84 144L50 138" stroke-width="5"/>
      <path d="M40 200C38 178 30 168 22 162M52 200C52 180 58 170 68 164M238 200C240 184 246 176 252 172" stroke="#17693f"/>
      <g transform="translate(214 62) rotate(18)"><path d="M0 0C-8 -34 -44 -32 -36 -8C-34 2 -16 6 0 0C-22 8 -26 28 -14 30C-4 32 0 14 0 0C8 -34 44 -32 36 -8C34 2 16 6 0 0C22 8 26 28 14 30C4 32 0 14 0 0Z" fill="#ffd23f"/><path d="M0 -10V22"/></g>`,
    plants: `<path d="M158 200C156 160 158 130 158 96"/>${petals}<circle cx="158" cy="68" r="25" fill="#c46a1c"/><path d="M148 62h.1M160 58h.1M168 70h.1M154 76h.1" stroke-width="8"/>
      <path d="M158 164C176 134 214 134 226 146C210 174 180 180 158 164Z" fill="#86c94a"/><path d="M158 164C180 156 196 152 212 150" stroke-width="5"/>
      <path d="M84 200C92 170 104 146 100 118" stroke="#2f6312"/><path d="${spiral(66, 116, 36, 1.9, .1)}" stroke="#2f6312"/><path d="M96 158C80 160 66 172 62 184M98 146C112 146 122 154 126 164" stroke="#2f6312"/><path d="M34 200C36 186 28 176 20 172M46 200C46 188 50 182 56 178" stroke="#2f6312"/>`,
    science: `<circle cx="212" cy="42" r="24" fill="#ffd23f"/><path d="M178 56C170 70 192 66 214 54C240 40 256 24 246 20C242 18 236 20 230 24" fill="none"/>
      <path d="M124 128L84 200M124 128L164 200M124 128V196"/><g transform="rotate(-32 120 112)"><path d="M52 98H112V128H52Z" fill="#fff"/><path d="M112 90H178V136H112Z" fill="#3f4fd0"/><path d="M178 84H192V142H178Z" fill="#fff"/><path d="M36 104H52V122H36Z" fill="#ffd23f"/></g>
      <circle cx="122" cy="130" r="9" fill="#ffd23f"/><path d="M44 46V70M32 58H56M132 24V38M125 31H139" stroke-width="6"/>`,
    body: `<g transform="translate(0 -4)">${limb('M112 130L112 158L92 176', '#3f4fd0')}${limb('M144 130L150 152L176 158', '#3f4fd0')}${limb('M108 94L78 74L66 44', '#a8653c')}${limb('M148 94L178 74L192 46', '#a8653c')}
      <path d="M102 88C110 80 146 80 154 88L156 138C140 146 114 146 100 138Z" fill="#ff9dbb"/><circle cx="128" cy="54" r="31" fill="#a8653c"/>
      <path d="M98 56C86 40 96 18 112 22C116 8 142 8 146 22C164 18 172 40 158 56C152 42 140 38 128 38C116 38 104 42 98 56Z" fill="var(--ink)"/><path d="M118 56h.1M139 56h.1" stroke-width="8"/><path d="M118 68C124 76 134 76 140 68" stroke-width="5"/>
      <path d="M128 124C112 114 116 100 128 107C140 100 144 114 128 124Z" fill="#fff" stroke-width="5"/></g>`,
    history: `<path d="M36 200V118H78V200M28 118H86M28 104H86M46 134V200M66 134V200" fill="#fff"/><path d="M28 104H86V118H28Z" fill="#f0b429"/>
      <path d="M128 200C100 176 100 128 138 110V88H190V110C228 128 228 176 200 200Z" fill="#c8622d"/><path d="M130 88H198"/><path d="M138 100C118 92 100 108 108 130M190 100C210 92 228 108 220 130"/>
      <path d="M110 144L124 158L138 144L152 158L166 144L180 158L194 144L208 158L218 146" stroke="#ffe7b0" stroke-width="7"/><path d="M116 176H212" stroke="#ffe7b0" stroke-width="7"/>`,
    world: `<path d="M30 200V146L68 112L106 146V200Z" fill="#ffd23f"/><path d="M22 152L68 112L114 152"/><path d="M58 200V170H78V200" fill="#fff"/>
      <path d="M106 200V84H156V200Z" fill="#35c2b0"/><path d="M122 104h.1M140 104h.1M122 128h.1M140 128h.1M122 152h.1M140 152h.1" stroke-width="10"/><path d="M131 84V52L152 60L131 68"/><path d="M122 200V176H140V200" fill="#fff"/>
      <path d="M156 200V158C156 128 224 128 224 158V200Z" fill="#ff7a45"/><path d="M190 135V120M176 200V178C176 164 204 164 204 178V200" fill="#fff"/>
      <path d="M186 48C186 22 236 22 236 48C236 66 222 74 218 88H204C200 74 186 66 186 48Z" fill="#ff9dbb"/><path d="M204 88L206 104H216L218 88M211 29C202 44 204 66 208 84" stroke-width="5"/>`
  };
  const place = id => `<svg class="place-art" viewBox="0 0 270 206" aria-hidden="true"><g fill="none" stroke="var(--ink)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">${PLACES[id] || PLACES.science}</g></svg>`;

  // Line patterns: tracks, veins, field lines, a fingerprint, strata and contours.
  const rings = (cx, cy, n, sx, sy) => Array.from({ length: n }, (_, i) => `<ellipse cx="${cx}" cy="${cy}" rx="${(i + 1) * sx}" ry="${(i + 1) * sy}"/>`).join('');
  const paw = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-14 12C-14 -4 14 -4 14 12C14 24 -14 24 -14 12ZM-22 -8v-6M-8 -18v-7M8 -18v-7M22 -8v-6"/></g>`;
  const LINES = {
    animals: [0, 1, 2, 3, 4, 5, 6].map(i => paw(60 + i * 110, 300 - i * 42 + (i % 2 ? 46 : -4), 66)).join(''),
    plants: `<path d="M-20 390C200 330 420 210 820 -20"/>${[0, 1, 2, 3, 4, 5, 6].map(i => { const x = 60 + i * 105, y = 352 - i * 46 - i * i * 1.8; return `<path d="M${x} ${y}C${x + 20} ${y - 90} ${x + 70} ${y - 120} ${x + 96} ${y - 160}M${x} ${y}C${x + 80} ${y + 10} ${x + 150} ${y - 10} ${x + 190} ${y - 34}"/>`; }).join('')}`,
    science: [1, 2, 3, 4, 5].map(i => `<path d="M400 ${200 - i * 6}C${400 - i * 90} ${200 - i * 74} ${400 - i * 150} ${200 - i * 20} ${400 - i * 150} 200S${400 - i * 90} ${200 + i * 74} 400 ${200 + i * 6}M400 ${200 - i * 6}C${400 + i * 90} ${200 - i * 74} ${400 + i * 150} ${200 - i * 20} ${400 + i * 150} 200S${400 + i * 90} ${200 + i * 74} 400 ${200 + i * 6}"/>`).join(''),
    body: rings(560, 250, 12, 30, 40),
    history: [0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M-10 ${50 + i * 52}C120 ${20 + i * 56} 240 ${90 + i * 44} 400 ${56 + i * 52}S680 ${20 + i * 54} 820 ${70 + i * 48}"/>`).join(''),
    world: [1, 2, 3, 4, 5, 6].map(i => `<path d="M${560 - i * 62} 210C${560 - i * 66} ${210 - i * 50} ${520} ${200 - i * 44} ${570 + i * 12} ${206 - i * 38}S${570 + i * 74} ${200 - i * 6} ${566 + i * 56} ${220 + i * 30}S${560 - i * 58} ${220 + i * 46} ${560 - i * 62} 210Z"/>`).join(''),
    all: [0, 1, 2, 3].map(i => `<path d="${spiral(130 + i * 200, 110 + (i % 2) * 170, 74, 2.5, i)}"/>`).join('')
  };
  const lines = id => `<svg class="lines" viewBox="0 0 800 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">${LINES[id] || LINES.all}</g></svg>`;

  const ICONS = {
    home: '<path d="M3 11.500L12 4l9 7.500M6 10v10h12V10"/>', search: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/>',
    map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>', games: '<path d="M4 4h16v16H4z"/><path d="M8.500 8.500h.01M15.500 8.500h.01M12 12h.01M8.500 15.500h.01M15.500 15.500h.01" stroke-width="3"/>',
    draw: '<path d="M4 20l1.500-5L16 4.500l3.500 3.500L9 18.500zM13.500 7l3.500 3.500"/>', stickers: '<path d="M20 12.500A8 8 0 1 1 11.500 4zM11.500 4c-.5 5 3 8.500 8.500 8.500"/>',
    surprise: `<path d="${spiral(12, 12, 5.5, 1.6, 0)}"/><path d="M12 1.800v2M12 20.200v2M1.800 12h2M20.200 12h2M4.800 4.800l1.400 1.400M17.800 17.800l1.400 1.400M19.200 4.800l-1.400 1.400M6.200 17.800l-1.400 1.400"/>`,
    hear: '<path d="M3 9.500v5h4l5 4.500V5L7 9.500zM16 9c1.600 1.800 1.600 4.200 0 6M19 6.300c3 3.300 3 8.100 0 11.400"/>', stop: '<path d="M6 6h12v12H6z" fill="currentColor"/>',
    eye: '<path d="M2 12c5-8 15-8 20 0-5 8-15 8-20 0z"/><circle cx="12" cy="12" r="3"/>', share: '<circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/>',
    wow: '<path d="M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.500 3.500M15.500 15.500L19 19M19 5l-3.500 3.500M8.500 15.500L5 19"/>', next: '<path d="M4 12h15M13 6l6 6-6 6"/>', back: '<path d="M20 12H5M11 6l-6 6 6 6"/>', more: '<path d="M12 4v15M6 13l6 6 6-6"/>',
    tick: '<path d="M4 13l5 5L20 6"/>', body: '<path d="M7 14c0-4 10-4 10 0 0 7-10 7-10 0zM4 9v-.5M9 6v-.5M15 6v-.5M20 9v-.5" stroke-width="2.800"/>', habitat: '<path d="M2 20h20M4 20C4 9 20 9 20 20M9 20c0-5 6-5 6 0"/>',
    food: '<path d="M12 8c-5-3-8 0-8 4.500S8 21 10.500 20c1-.5 2-.5 3 0C16 21 20 17 20 12.500S17 5 12 8zM12 8c0-3 1.500-5 4-5.500"/>', life: '<path d="M12 21v-9M12 15C6 15 3.500 12 3.500 7 9 7 12 10 12 15zM12 12c0-5 3-7.500 8-7.500 0 5-3 7.500-8 7.500z"/>', fun: '<path d="M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.500 3.500M15.500 15.500L19 19M19 5l-3.500 3.500M8.500 15.500L5 19"/>',
    make: '<circle cx="6" cy="6" r="2.500"/><circle cx="6" cy="18" r="2.500"/><path d="M8 7.500L20 17M8 16.500L20 7"/>', star: '<path d="M12 3l2.700 5.900 6.300.7-4.700 4.300 1.300 6.300L12 17l-5.600 3.200 1.300-6.300L3 9.600l6.300-.7z"/>', magnify: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21M10.500 8v5M8 10.500h5"/>', close: '<path d="M5 5l14 14M19 5L5 19"/>', play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>', talk: '<path d="M4 5h16v11h-8l-5 4v-4H4z"/>'
  };
  const icon = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</g></svg>`;
  // One turn, two turns, three turns: the deeper you go, the further the spiral winds.
  const levelSign = n => `<svg class="ic lvl" viewBox="0 0 24 24" aria-hidden="true"><path d="${spiral(12, 12, 9.5, n * .95, .4)}" fill="none" stroke="currentColor" stroke-width="${[0, 3, 2.4, 2][n]}" stroke-linecap="round"/></svg>`;

  WP.art = { pocket, place, lines, icon, levelSign, spiral };
})();
