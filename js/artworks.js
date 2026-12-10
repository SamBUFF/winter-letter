export function createWreathSVG() {
  const leafAngles = Array.from({ length: 24 }, (_, i) => i * 15);
  const pineLeaves = leafAngles
    .map((deg, idx) => {
      const rad = (deg * Math.PI) / 180;
      const r = 92;
      const cx = 160 + Math.cos(rad) * r;
      const cy = 188 + Math.sin(rad) * r;
      const shade = idx % 2 === 0 ? '#1f5b3a' : '#2d764d';
      const accent = idx % 3 === 0 ? '#3e8c5d' : '#184a2f';
      return `
        <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) rotate(${deg + 90})">
          <path d="M0,-18 C8,-10 10,8 0,18 C-10,8 -8,-10 0,-18 Z" fill="${shade}" />
          <path d="M0,-14 C5,-6 5,6 0,14" stroke="${accent}" stroke-width="1.5" fill="none" />
        </g>
      `;
    })
    .join('');

  const berries = [18, 52, 88, 128, 165, 202, 240, 282, 318, 348]
    .map((deg, i) => {
      const rad = (deg * Math.PI) / 180;
      const r = i % 2 === 0 ? 88 : 97;
      const x = 160 + Math.cos(rad) * r;
      const y = 188 + Math.sin(rad) * r;
      return `
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.8" fill="#b7232c" />
        <circle cx="${(x - 1.4).toFixed(1)}" cy="${(y - 1.4).toFixed(1)}" r="1.4" fill="#ff9ea4" opacity="0.85" />
      `;
    })
    .join('');

  const goldDots = [32, 70, 108, 148, 184, 222, 258, 300, 336]
    .map((deg) => {
      const rad = (deg * Math.PI) / 180;
      const x = 160 + Math.cos(rad) * 102;
      const y = 188 + Math.sin(rad) * 102;
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2" fill="url(#wreathGold)" />`;
    })
    .join('');

  return `
    <svg viewBox="0 0 320 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="金色圣诞花环与八芒星">
      <defs>
        <radialGradient id="starGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#fff4c7" stop-opacity="0.95" />
          <stop offset="48%" stop-color="#f2c66d" stop-opacity="0.38" />
          <stop offset="100%" stop-color="#f2c66d" stop-opacity="0" />
        </radialGradient>
        <linearGradient id="wreathGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ffe7a6" />
          <stop offset="50%" stop-color="#d49e45" />
          <stop offset="100%" stop-color="#9e6d24" />
        </linearGradient>
        <linearGradient id="ribbonCream" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#f8ebd2" />
          <stop offset="100%" stop-color="#d8ba82" />
        </linearGradient>
      </defs>

      <!-- Hanging Ribbon Loop -->
      <path d="M160 18 C144 18 140 54 160 72 C180 54 176 18 160 18 Z" fill="none" stroke="url(#wreathGold)" stroke-width="5" />
      <circle cx="160" cy="76" r="10" fill="url(#ribbonCream)" stroke="#b88433" stroke-width="1.5" />

      <!-- Ribbon Bow -->
      <path d="M156 76 C125 56 104 68 112 86 C119 100 144 92 156 80 Z" fill="url(#ribbonCream)" stroke="#b88433" stroke-width="1.4" />
      <path d="M164 76 C195 56 216 68 208 86 C201 100 176 92 164 80 Z" fill="url(#ribbonCream)" stroke="#b88433" stroke-width="1.4" />
      <path d="M153 84 L134 118 L148 114 L158 88 Z" fill="url(#ribbonCream)" stroke="#b88433" stroke-width="1.2" />
      <path d="M167 84 L186 118 L172 114 L162 88 Z" fill="url(#ribbonCream)" stroke="#b88433" stroke-width="1.2" />

      <!-- Inner Wreath Base Ring -->
      <circle cx="160" cy="188" r="92" fill="none" stroke="#18432b" stroke-width="16" opacity="0.6" />
      <circle cx="160" cy="188" r="76" fill="none" stroke="url(#wreathGold)" stroke-width="1.8" opacity="0.7" />
      <circle cx="160" cy="188" r="108" fill="none" stroke="url(#wreathGold)" stroke-width="1.2" opacity="0.45" />

      <!-- Foliage, Berries & Ornaments -->
      ${pineLeaves}
      ${berries}
      ${goldDots}

      <!-- Central Star Glow & 8-Pointed Star -->
      <circle cx="160" cy="188" r="66" fill="url(#starGlow)" />
      <circle cx="160" cy="188" r="46" fill="none" stroke="url(#wreathGold)" stroke-width="1.6" stroke-dasharray="3 4" opacity="0.75" />
      <polygon points="160,126 171,173 218,188 171,203 160,250 149,203 102,188 149,173" fill="url(#wreathGold)" />
      <polygon points="160,148 167,178 197,188 167,198 160,228 153,198 123,188 153,178" fill="#fff6d6" opacity="0.85" />
      <polygon points="160,160 165,181 186,188 165,195 160,216 155,195 134,188 155,181" fill="#e0ab4e" />
      <circle cx="160" cy="188" r="6" fill="#fffbe8" />
    </svg>
  `;
}

export function createFrontCoverSVG() {
  const stripes = Array.from({ length: 12 }, (_, i) => {
    const x = 34 + i * 28.5;
    const fill = i % 2 === 0 ? '#a92028' : '#f7f1e6';
    return `<rect x="${x}" y="34" width="28.5" height="66" fill="${fill}" />`;
  }).join('');

  const scallops = Array.from({ length: 12 }, (_, i) => {
    const cx = 48.25 + i * 28.5;
    const fill = i % 2 === 0 ? '#8c171e' : '#e7dfd0';
    return `<circle cx="${cx}" cy="100" r="14.5" fill="${fill}" />`;
  }).join('');

  return `
    <svg viewBox="0 0 410 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="冬日来信红色精装封面">
      <defs>
        <linearGradient id="coverCrimson" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#9e1e26" />
          <stop offset="52%" stop-color="#7f151d" />
          <stop offset="100%" stop-color="#5d0d13" />
        </linearGradient>
        <linearGradient id="foilGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fbe4a6" />
          <stop offset="50%" stop-color="#d59f46" />
          <stop offset="100%" stop-color="#9e6d24" />
        </linearGradient>
        <linearGradient id="nightSky" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#0b1528" />
          <stop offset="65%" stop-color="#172c48" />
          <stop offset="100%" stop-color="#2a4564" />
        </linearGradient>
        <clipPath id="awningClip">
          <rect x="34" y="34" width="342" height="66" rx="8" />
        </clipPath>
        <clipPath id="windowClip">
          <rect x="64" y="138" width="282" height="294" rx="8" />
        </clipPath>
      </defs>

      <!-- Crimson Card Cover Base -->
      <rect width="410" height="560" fill="url(#coverCrimson)" />

      <!-- Double Gold Foil Border -->
      <rect x="16" y="16" width="378" height="528" rx="10" fill="none" stroke="url(#foilGold)" stroke-width="2" opacity="0.85" />
      <rect x="24" y="24" width="362" height="512" rx="7" fill="none" stroke="url(#foilGold)" stroke-width="1" opacity="0.5" />

      <!-- Awning -->
      <g clip-path="url(#awningClip)">
        ${stripes}
      </g>
      ${scallops}
      <path d="M34 40 Q110 26 205 38 Q300 50 376 34 L376 52 Q300 66 205 56 Q110 44 34 56 Z" fill="#ffffff" opacity="0.92" />

      <!-- Window Frame -->
      <rect x="54" y="128" width="302" height="314" rx="12" fill="#f2eadc" stroke="url(#foilGold)" stroke-width="2.5" />
      <g clip-path="url(#windowClip)">
        <rect x="64" y="138" width="282" height="294" fill="url(#nightSky)" />

        <!-- Window Stars & Snow -->
        <circle cx="96" cy="168" r="1.8" fill="#fff5cc" />
        <circle cx="142" cy="156" r="1.5" fill="#fff5cc" />
        <circle cx="278" cy="164" r="2" fill="#fff5cc" />
        <circle cx="312" cy="196" r="1.4" fill="#fff5cc" />
        <circle cx="116" cy="212" r="2.2" fill="#ffffff" opacity="0.7" />
        <circle cx="294" cy="240" r="2.2" fill="#ffffff" opacity="0.7" />
        <circle cx="92" cy="280" r="1.8" fill="#ffffff" opacity="0.65" />

        <!-- Crescent Moon & Gold-Foil Santa Reindeer Sleigh Silhouette -->
        <path d="M298 152 A14 14 0 1 0 315 171 A11 11 0 1 1 298 152 Z" fill="#ffe7a3" opacity="0.9" />
        <g transform="translate(86, 162) rotate(-8)" opacity="0.92">
          <!-- Dotted golden stardust trail -->
          <circle cx="-12" cy="24" r="1.2" fill="#ffe6a8" opacity="0.45" />
          <circle cx="-4" cy="23" r="1.5" fill="#ffe6a8" opacity="0.6" />
          <circle cx="4" cy="21" r="1.7" fill="#ffe6a8" opacity="0.75" />
          <!-- Sleigh runners & body -->
          <path d="M8 22 C12 25 24 25 28 21 C30 19 31 17 29 17" fill="none" stroke="url(#foilGold)" stroke-width="1.6" stroke-linecap="round" />
          <path d="M9 19 L26 19 L28 14 L23 14 L21 16 L12 16 L10 13 Z" fill="url(#foilGold)" />
          <!-- Santa & gift sack -->
          <circle cx="16" cy="12" r="2.3" fill="url(#foilGold)" />
          <circle cx="12" cy="14" r="2.4" fill="#c9363f" />
          <!-- Reins -->
          <path d="M26 15 Q38 14 56 12" fill="none" stroke="#ffe7a6" stroke-width="0.7" opacity="0.75" />
          <!-- Rear reindeer -->
          <path d="M35 16 Q40 12 45 14 L47 10 L49 11 L47 15 L44 19 M37 16 L34 20 M42 16 L45 20" fill="none" stroke="url(#foilGold)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M47 10 L46 7 M47 10 L49 7.5" fill="none" stroke="url(#foilGold)" stroke-width="0.9" stroke-linecap="round" />
          <!-- Lead reindeer (Rudolph) -->
          <path d="M51 13 Q56 9 61 11 L63 7 L65 8 L63 12 L60 16 M53 13 L50 17 M58 13 L61 17" fill="none" stroke="url(#foilGold)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M63 7 L62 4 M63 7 L65 4.5" fill="none" stroke="url(#foilGold)" stroke-width="0.9" stroke-linecap="round" />
          <circle cx="66" cy="8.5" r="1.3" fill="#ff5c72" />
        </g>

        <!-- Snowy Hills -->
        <ellipse cx="205" cy="432" rx="180" ry="52" fill="#eef4fa" />

        <!-- Illuminated Christmas Tree inside Window -->
        <polygon points="205,164 148,256 262,256" fill="#1e5739" />
        <polygon points="205,204 134,312 276,312" fill="#184a30" />
        <polygon points="205,250 116,386 294,386" fill="#133d27" />
        <rect x="193" y="384" width="24" height="32" fill="#5e3721" />

        <!-- Tree Star & Warm Ornaments -->
        <polygon points="205,146 209,158 222,158 212,166 215,178 205,171 195,178 198,166 188,158 201,158" fill="#ffe17d" />
        <circle cx="190" cy="236" r="4.5" fill="#ffcf6e" />
        <circle cx="224" cy="244" r="4.5" fill="#e24a54" />
        <circle cx="174" cy="288" r="5" fill="#ffe5a3" />
        <circle cx="212" cy="296" r="5" fill="#e24a54" />
        <circle cx="242" cy="292" r="4.5" fill="#ffcf6e" />
        <circle cx="152" cy="348" r="5.5" fill="#ffcf6e" />
        <circle cx="194" cy="356" r="5" fill="#ffe5a3" />
        <circle cx="234" cy="344" r="5.5" fill="#e24a54" />
        <circle cx="264" cy="364" r="4.5" fill="#ffcf6e" />

        <!-- Window Mullions -->
        <rect x="202" y="138" width="6" height="294" fill="#f2eadc" opacity="0.92" />
        <rect x="64" y="282" width="282" height="6" fill="#f2eadc" opacity="0.92" />

        <!-- Cozy Teddy Bear & Gift Boxes on Sill -->
        <rect x="74" y="384" width="42" height="44" rx="4" fill="#c9363f" />
        <rect x="92" y="384" width="6" height="44" fill="#f4cb72" />
        <rect x="74" y="402" width="42" height="6" fill="#f4cb72" />

        <rect x="292" y="392" width="38" height="36" rx="4" fill="#2e7350" />
        <rect x="308" y="392" width="6" height="36" fill="#f4cb72" />
        <rect x="292" y="406" width="38" height="6" fill="#f4cb72" />

        <!-- Teddy Bear -->
        <circle cx="144" cy="378" r="14" fill="#c78b54" />
        <circle cx="132" cy="366" r="5.5" fill="#c78b54" />
        <circle cx="156" cy="366" r="5.5" fill="#c78b54" />
        <ellipse cx="144" cy="404" rx="16" ry="18" fill="#c78b54" />
        <ellipse cx="144" cy="382" rx="6" ry="4.5" fill="#edd3b4" />
        <circle cx="144" cy="380" r="2" fill="#3a2316" />
        <circle cx="139" cy="375" r="1.5" fill="#24150d" />
        <circle cx="149" cy="375" r="1.5" fill="#24150d" />
      </g>

      <!-- Window Sill -->
      <rect x="44" y="438" width="322" height="14" rx="6" fill="#f2eadc" stroke="url(#foilGold)" stroke-width="1.5" />

      <!-- Hanging Stockings -->
      <g transform="translate(56, 108)">
        <rect x="0" y="0" width="16" height="7" rx="3" fill="#f7f1e6" />
        <path d="M2 7 L14 7 L14 24 C14 31 24 31 24 37 C24 41 18 42 12 40 L4 35 C2 33 2 28 2 24 Z" fill="#b7232c" />
      </g>
      <g transform="translate(332, 108)">
        <rect x="0" y="0" width="16" height="7" rx="3" fill="#f7f1e6" />
        <path d="M2 7 L14 7 L14 24 C14 31 24 31 24 37 C24 41 18 42 12 40 L4 35 C2 33 2 28 2 24 Z" fill="#1f5b3a" />
      </g>

      <!-- Bottom Gold Embossed Title -->
      <text x="205" y="494" text-anchor="middle" fill="url(#foilGold)" font-family="'Ma Shan Zheng', 'Noto Serif SC', serif" font-size="28" letter-spacing="8">圣诞快乐</text>
      <text x="205" y="518" text-anchor="middle" fill="#f4d799" opacity="0.72" font-family="'Cormorant Garamond', serif" font-size="11" letter-spacing="4">WINTER LETTER EDITION</text>
    </svg>
  `;
}

function makeCanvas(size = 768) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return { canvas, ctx: canvas.getContext('2d'), size };
}

function drawStars(ctx, size, count, tint = '#fff4d2') {
  for (let i = 0; i < count; i += 1) {
    const x = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 * size;
    const y = ((Math.sin(i * 78.233) * 23421.631) % 1 + 1) % 1 * (size * 0.72);
    const r = 0.8 + (i % 4) * 0.65;
    ctx.fillStyle = tint;
    ctx.globalAlpha = 0.35 + (i % 5) * 0.13;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function artworkPinkBalloons() {
  const { canvas, ctx, size } = makeCanvas();
  const bg = ctx.createLinearGradient(0, 0, 0, size);
  bg.addColorStop(0, '#090913');
  bg.addColorStop(0.65, '#191424');
  bg.addColorStop(1, '#261a2a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);
  drawStars(ctx, size, 95, '#ffe7ef');

  // Warm city streetlights glow
  const glow = ctx.createRadialGradient(size * 0.5, size * 0.78, 10, size * 0.5, size * 0.78, size * 0.42);
  glow.addColorStop(0, 'rgba(245, 168, 184, 0.35)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  // Cluster of glowing pink balloons
  const balloons = [
    [0.52, 0.28, 44, '#f7a5ba'],
    [0.44, 0.33, 39, '#ef8ba7'],
    [0.58, 0.35, 41, '#ffb8cb'],
    [0.49, 0.39, 36, '#e57695'],
    [0.55, 0.43, 33, '#f8a3ba']
  ];
  ctx.strokeStyle = 'rgba(255, 225, 232, 0.5)';
  ctx.lineWidth = 2;
  balloons.forEach(([bx, by]) => {
    ctx.beginPath();
    ctx.moveTo(size * bx, size * by + 34);
    ctx.quadraticCurveTo(size * 0.5, size * 0.58, size * 0.49, size * 0.69);
    ctx.stroke();
  });
  balloons.forEach(([bx, by, r, color]) => {
    const g = ctx.createRadialGradient(size * bx - r * 0.25, size * by - r * 0.25, 4, size * bx, size * by, r);
    g.addColorStop(0, '#ffe3ec');
    g.addColorStop(0.55, color);
    g.addColorStop(1, '#9c435d');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(size * bx, size * by, r * 0.88, r, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Silhouetted couple holding hands beneath balloons
  ctx.fillStyle = '#07060b';
  ctx.fillRect(0, size * 0.86, size, size * 0.14);
  // Person 1
  ctx.beginPath();
  ctx.arc(size * 0.45, size * 0.69, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(size * 0.422, size * 0.715, size * 0.056, size * 0.16, 12);
  ctx.fill();
  // Person 2
  ctx.beginPath();
  ctx.arc(size * 0.535, size * 0.71, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(size * 0.51, size * 0.73);
  ctx.lineTo(size * 0.56, size * 0.73);
  ctx.lineTo(size * 0.575, size * 0.87);
  ctx.lineTo(size * 0.495, size * 0.87);
  ctx.closePath();
  ctx.fill();

  return canvas.toDataURL('image/jpeg', 0.9);
}

function artworkSnowLantern() {
  const { canvas, ctx, size } = makeCanvas();
  const bg = ctx.createLinearGradient(0, 0, 0, size);
  bg.addColorStop(0, '#0b1426');
  bg.addColorStop(0.65, '#1d2d47');
  bg.addColorStop(1, '#31425b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);
  drawStars(ctx, size, 110, '#e8f4ff');

  // Snowy ground
  ctx.fillStyle = '#dce6f2';
  ctx.beginPath();
  ctx.ellipse(size * 0.5, size * 0.94, size * 0.65, size * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm street lamp glow
  const lx = size * 0.5;
  const ly = size * 0.36;
  const lg = ctx.createRadialGradient(lx, ly, 8, lx, ly, size * 0.32);
  lg.addColorStop(0, 'rgba(255, 224, 152, 0.92)');
  lg.addColorStop(0.35, 'rgba(255, 190, 108, 0.32)');
  lg.addColorStop(1, 'rgba(255, 190, 108, 0)');
  ctx.fillStyle = lg;
  ctx.fillRect(0, 0, size, size);

  // Lamp post
  ctx.fillStyle = '#1b1d29';
  ctx.fillRect(lx - 6, ly + 26, 12, size * 0.48);
  ctx.beginPath();
  ctx.roundRect(lx - 26, ly - 24, 52, 54, 8);
  ctx.fill();
  ctx.fillStyle = '#ffe59c';
  ctx.beginPath();
  ctx.roundRect(lx - 17, ly - 14, 34, 36, 4);
  ctx.fill();

  // Falling snowflakes
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  for (let i = 0; i < 42; i += 1) {
    const x = ((i * 97) % size);
    const y = ((i * 173) % (size * 0.85));
    ctx.beginPath();
    ctx.arc(x, y, 1.5 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  return canvas.toDataURL('image/jpeg', 0.9);
}

function artworkFireplaceCocoa() {
  const { canvas, ctx, size } = makeCanvas();
  const bg = ctx.createLinearGradient(0, 0, 0, size);
  bg.addColorStop(0, '#231315');
  bg.addColorStop(1, '#3d1f1b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  const glow = ctx.createRadialGradient(size * 0.5, size * 0.62, 14, size * 0.5, size * 0.62, size * 0.48);
  glow.addColorStop(0, 'rgba(255, 180, 96, 0.78)');
  glow.addColorStop(0.5, 'rgba(220, 92, 54, 0.25)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  // Wooden table
  ctx.fillStyle = '#4c2b21';
  ctx.fillRect(0, size * 0.68, size, size * 0.32);

  // Two cocoa mugs
  const drawMug = (mx, my, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(mx + 44, my + 48, 22, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(mx - 45, my, 90, 96, 16);
    ctx.fill();

    ctx.fillStyle = '#5a3122';
    ctx.beginPath();
    ctx.ellipse(mx, my + 12, 36, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Marshmallows
    ctx.fillStyle = '#fff9f0';
    ctx.beginPath();
    ctx.roundRect(mx - 16, my + 2, 16, 12, 4);
    ctx.roundRect(mx + 4, my + 4, 15, 11, 4);
    ctx.fill();
  };
  drawMug(size * 0.39, size * 0.58, '#e8dfd1');
  drawMug(size * 0.61, size * 0.61, '#a92c34');

  // Fairy lights bokeh at top
  for (let i = 0; i < 12; i += 1) {
    const x = 60 + i * 60;
    const y = 110 + Math.sin(i * 0.8) * 35;
    const g = ctx.createRadialGradient(x, y, 2, x, y, 28);
    g.addColorStop(0, '#fff2bd');
    g.addColorStop(0.4, 'rgba(255, 200, 106, 0.5)');
    g.addColorStop(1, 'rgba(255, 200, 106, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 28, 0, Math.PI * 2);
    ctx.fill();
  }
  return canvas.toDataURL('image/jpeg', 0.9);
}

function artworkAuroraForest() {
  const { canvas, ctx, size } = makeCanvas();
  const bg = ctx.createLinearGradient(0, 0, 0, size);
  bg.addColorStop(0, '#07121e');
  bg.addColorStop(0.65, '#0f2738');
  bg.addColorStop(1, '#193b47');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);
  drawStars(ctx, size, 120, '#d8f7ff');

  // Aurora ribbon
  const aur = ctx.createLinearGradient(0, size * 0.14, size, size * 0.45);
  aur.addColorStop(0, 'rgba(98, 240, 198, 0.08)');
  aur.addColorStop(0.5, 'rgba(130, 224, 255, 0.45)');
  aur.addColorStop(1, 'rgba(232, 168, 255, 0.14)');
  ctx.fillStyle = aur;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.36);
  ctx.bezierCurveTo(size * 0.3, size * 0.14, size * 0.65, size * 0.44, size, size * 0.2);
  ctx.lineTo(size, size * 0.48);
  ctx.bezierCurveTo(size * 0.65, size * 0.62, size * 0.3, size * 0.34, 0, size * 0.54);
  ctx.closePath();
  ctx.fill();

  // Pine silhouettes
  ctx.fillStyle = '#071018';
  for (let i = 0; i < 11; i += 1) {
    const px = i * (size / 10);
    const h = 150 + ((i * 53) % 110);
    ctx.beginPath();
    ctx.moveTo(px, size - h);
    ctx.lineTo(px - 62, size);
    ctx.lineTo(px + 62, size);
    ctx.closePath();
    ctx.fill();
  }
  return canvas.toDataURL('image/jpeg', 0.9);
}

function artworkWinterCarousel() {
  const { canvas, ctx, size } = makeCanvas();
  const bg = ctx.createLinearGradient(0, 0, 0, size);
  bg.addColorStop(0, '#130d1d');
  bg.addColorStop(1, '#291a34');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);
  drawStars(ctx, size, 80, '#ffe8ba');

  const glow = ctx.createRadialGradient(size * 0.5, size * 0.54, 15, size * 0.5, size * 0.54, size * 0.36);
  glow.addColorStop(0, 'rgba(255, 220, 146, 0.45)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  // Carousel roof
  ctx.fillStyle = '#9e232e';
  ctx.beginPath();
  ctx.moveTo(size * 0.5, size * 0.24);
  ctx.lineTo(size * 0.22, size * 0.44);
  ctx.lineTo(size * 0.78, size * 0.44);
  ctx.closePath();
  ctx.fill();

  // Golden poles & base
  ctx.strokeStyle = '#f2c879';
  ctx.lineWidth = 4;
  [0.32, 0.44, 0.56, 0.68].forEach((rx) => {
    ctx.beginPath();
    ctx.moveTo(size * rx, size * 0.44);
    ctx.lineTo(size * rx, size * 0.74);
    ctx.stroke();
  });
  ctx.fillStyle = '#f2c879';
  ctx.beginPath();
  ctx.roundRect(size * 0.22, size * 0.73, size * 0.56, 26, 10);
  ctx.fill();

  // Roof bulbs
  for (let i = 0; i <= 10; i += 1) {
    ctx.fillStyle = '#fff0b8';
    ctx.beginPath();
    ctx.arc(size * (0.24 + i * 0.052), size * 0.44, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  return canvas.toDataURL('image/jpeg', 0.9);
}

export function createDefaultPhotos() {
  return [
    {
      id: 'default-1',
      caption: '初雪与街头暖灯',
      stamp: 'DEC · 24',
      dataUrl: artworkSnowLantern(),
      isDefault: true
    },
    {
      id: 'default-2',
      caption: 'I Love · I Miss',
      stamp: 'PINK BALLOONS',
      dataUrl: artworkPinkBalloons(),
      isDefault: true
    },
    {
      id: 'default-3',
      caption: '壁炉旁的热可可',
      stamp: 'COZY NIGHT',
      dataUrl: artworkFireplaceCocoa(),
      isDefault: true
    },
    {
      id: 'default-4',
      caption: '星河与极光松林',
      stamp: 'AURORA SKY',
      dataUrl: artworkAuroraForest(),
      isDefault: true
    },
    {
      id: 'default-5',
      caption: '冬夜旋转木马',
      stamp: 'WINTER WISH',
      dataUrl: artworkWinterCarousel(),
      isDefault: true
    }
  ];
}
