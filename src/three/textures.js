import * as THREE from 'three';

/**
 * Deterministic seeded PRNG (Mulberry32) so procedural cabin textures
 * render with museum-grade consistency across every load.
 */
function createRng(seed = 1337) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function hexToRgb(hex) {
  const clean = String(hex || '#8c1d28').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbStr(r, g, b, a = 1) {
  const rr = clamp(Math.round(r), 0, 255);
  const gg = clamp(Math.round(g), 0, 255);
  const bb = clamp(Math.round(b), 0, 255);
  return a < 1 ? `rgba(${rr},${gg},${bb},${a})` : `rgb(${rr},${gg},${bb})`;
}

function mixRgb(a, b, t) {
  return {
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t,
  };
}

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext('2d') };
}

function configureTexture(canvas, { srgb = true, repeat = true, anisotropy = 8 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 1. Dark Walnut Hardwood Floorboards (1024x1024)
 * Returns { map, bumpMap, roughnessMap }
 * Rich natural dark walnut (#2c1a10 -> #4a2d1b), staggered plank joints,
 * flowing organic wood grain, subtle dark knots, chamfered bevel grooves,
 * and satin-oil gloss variation.
 */
export function createWalnutFloorTextures() {
  const size = 1024;
  const rng = createRng(40219);

  const colorC = makeCanvas(size, size);
  const bumpC = makeCanvas(size, size);
  const roughC = makeCanvas(size, size);

  const cImg = colorC.ctx.createImageData(size, size);
  const bImg = bumpC.ctx.createImageData(size, size);
  const rImg = roughC.ctx.createImageData(size, size);

  const plankRows = 8;
  const plankH = size / plankRows; // 128px per plank

  // Pre-generate plank metadata for staggered joints & distinct timber tones
  const rowMeta = [];
  for (let row = 0; row < plankRows; row++) {
    const jointX = Math.floor(((row * 0.37 + 0.14 + rng() * 0.18) % 1) * size);
    const planks = [0, 1].map(() => ({
      tone: rng(), // 0..1 across walnut palette
      warmth: (rng() - 0.5) * 14,
      grainFreq: 0.055 + rng() * 0.045,
      grainPhase: rng() * Math.PI * 2,
      cathedralAmp: 5 + rng() * 9,
      cathedralFreq: (Math.PI * 2 * (1 + Math.floor(rng() * 2))) / size,
      glossBase: 0.42 + rng() * 0.14, // satin hand-rubbed walnut oil
      knot:
        rng() < 0.48
          ? {
              x: rng() * size,
              y: (0.25 + rng() * 0.5) * plankH,
              rx: 14 + rng() * 18,
              ry: 5 + rng() * 6,
            }
          : null,
    }));
    rowMeta.push({ jointX, planks });
  }

  const darkWalnut = hexToRgb('#28160d');
  const midWalnut = hexToRgb('#392214');
  const richWalnut = hexToRgb('#4c2f1c');

  for (let y = 0; y < size; y++) {
    const rowIdx = Math.floor(y / plankH);
    const localY = y - rowIdx * plankH;
    const row = rowMeta[rowIdx];

    // Chamfered plank edge bevel along horizontal seam
    const distH = Math.min(localY, plankH - 1 - localY);
    const bevelH = distH < 4 ? distH / 4 : 1;

    for (let x = 0; x < size; x++) {
      const segIdx = x < row.jointX ? 0 : 1;
      const p = row.planks[segIdx];

      // Distance to vertical staggered end-joint (wraps seamlessly at 0/size)
      const dx1 = Math.abs(x - row.jointX);
      const dx2 = Math.min(x, size - 1 - x);
      const distV = Math.min(dx1, dx2);
      const bevelV = distV < 3 ? distV / 3 : 1;
      const bevel = Math.min(bevelH, bevelV);

      // Seamless periodic horizontal wave for natural cathedral wood grain
      const angleX = x * p.cathedralFreq + p.grainPhase;
      let warp =
        Math.sin(angleX) * p.cathedralAmp +
        Math.sin(angleX * 2.0 + 1.3) * (p.cathedralAmp * 0.35) +
        Math.sin((x / size) * Math.PI * 6 + rowIdx * 2.1) * 1.8;

      let knotDarken = 0;
      if (p.knot) {
        let kx = x - p.knot.x;
        if (kx > size * 0.5) kx -= size;
        if (kx < -size * 0.5) kx += size;
        const ky = localY - p.knot.y;
        const nd = Math.sqrt((kx / p.knot.rx) ** 2 + (ky / p.knot.ry) ** 2);
        if (nd < 2.2) {
          const pull = Math.exp(-nd * 1.45);
          warp += (ky >= 0 ? 1 : -1) * pull * 10.5;
          if (nd < 1.05) {
            knotDarken = (1 - nd / 1.05) * 0.58;
          }
        }
      }

      const gCoord = (localY + warp) * p.grainFreq;
      const ring = Math.sin(gCoord * Math.PI * 2);
      const fineFiber =
        Math.sin((localY + warp * 0.6) * 1.35 + Math.sin((x / size) * Math.PI * 16) * 0.8) * 0.5 +
        0.5;
      const microHash = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const microNoise = (microHash - Math.floor(microHash)) - 0.5;

      // Subtle open walnut pores aligned along x
      const poreSignal =
        Math.sin(x * 0.14 + localY * 3.7 + rowIdx * 5.2) *
        Math.sin(x * 0.055 - localY * 1.9);
      const pore = poreSignal > 0.78 ? (poreSignal - 0.78) * 2.6 : 0;

      // Blend walnut base color
      const baseMix =
        p.tone < 0.5
          ? mixRgb(darkWalnut, midWalnut, p.tone * 2)
          : mixRgb(midWalnut, richWalnut, (p.tone - 0.5) * 2);

      const grainFactor = 0.5 + 0.5 * ring;
      const shade =
        (0.76 + grainFactor * 0.28 + fineFiber * 0.08 - pore * 0.22 - knotDarken * 0.55) *
        (0.24 + 0.76 * bevel);

      const r = (baseMix.r + p.warmth * 0.55) * shade + microNoise * 4;
      const g = (baseMix.g + p.warmth * 0.28) * shade + microNoise * 3;
      const b = baseMix.b * shade + microNoise * 2.2;

      const idx = (y * size + x) * 4;
      cImg.data[idx] = clamp(Math.round(r), 0, 255);
      cImg.data[idx + 1] = clamp(Math.round(g), 0, 255);
      cImg.data[idx + 2] = clamp(Math.round(b), 0, 255);
      cImg.data[idx + 3] = 255;

      // Bump: deep chamfer groove, fine fiber ridge, dark recessed pores
      const bumpVal = clamp(
        Math.round((0.18 + 0.82 * bevel) * (155 + ring * 26 + fineFiber * 18 - pore * 55 - knotDarken * 40)),
        0,
        255
      );
      bImg.data[idx] = bumpVal;
      bImg.data[idx + 1] = bumpVal;
      bImg.data[idx + 2] = bumpVal;
      bImg.data[idx + 3] = 255;

      // Roughness: satin polished mid-plank, matte grooves, pores, and knots
      const roughFloat = clamp(
        p.glossBase +
          (1 - bevel) * 0.42 +
          pore * 0.26 +
          knotDarken * 0.28 +
          (1 - grainFactor) * 0.09 +
          microNoise * 0.03,
        0.26,
        0.96
      );
      const roughVal = Math.round(roughFloat * 255);
      rImg.data[idx] = roughVal;
      rImg.data[idx + 1] = roughVal;
      rImg.data[idx + 2] = roughVal;
      rImg.data[idx + 3] = 255;
    }
  }

  colorC.ctx.putImageData(cImg, 0, 0);
  bumpC.ctx.putImageData(bImg, 0, 0);
  roughC.ctx.putImageData(rImg, 0, 0);

  return {
    map: configureTexture(colorC.canvas, { srgb: true, repeat: true, anisotropy: 8 }),
    bumpMap: configureTexture(bumpC.canvas, { srgb: false, repeat: true, anisotropy: 8 }),
    roughnessMap: configureTexture(roughC.canvas, { srgb: false, repeat: true, anisotropy: 8 }),
  };
}

/**
 * 2. Warm Tongue-and-Groove Cedar Cabin Wall Paneling (1024x1024)
 * Returns { map, bumpMap }
 * Rich warm cedar/chestnut timber planks (#3a2315 -> #56341f) with
 * authentic V-groove paneling shadows, horizontal grain, and subtle knots.
 */
export function createCedarWallTextures() {
  const size = 1024;
  const rng = createRng(88421);

  const colorC = makeCanvas(size, size);
  const bumpC = makeCanvas(size, size);

  const cImg = colorC.ctx.createImageData(size, size);
  const bImg = bumpC.ctx.createImageData(size, size);

  // Authentic rustic chinked cabin timber logs (inspired by Country Living cozy log cabin!)
  const logs = 7;
  const logH = size / logs;
  const chinkH = 18; // warm cream-taupe mortar chinking band between hand-hewn brown logs

  const logDark = hexToRgb('#3d2517');
  const logMid = hexToRgb('#593823');
  const logWarm = hexToRgb('#714a2f');
  const chinkBase = hexToRgb('#b6a796');

  const logMeta = Array.from({ length: logs }, () => ({
    tone: rng(),
    grainFreq: 0.04 + rng() * 0.032,
    phase: rng() * Math.PI * 2,
    amp: 5 + rng() * 7,
  }));

  for (let y = 0; y < size; y++) {
    const lIdx = Math.min(logs - 1, Math.floor(y / logH));
    const localY = y - lIdx * logH;
    const m = logMeta[lIdx];

    const isChink = localY < chinkH * 0.55 || localY > logH - chinkH * 0.55;
    const logSpanY = Math.max(0, Math.min(1, (localY - chinkH * 0.5) / (logH - chinkH)));
    // Natural rounded cylindrical log shading (brighter top-middle, darker underside)
    const logRound = Math.sin(logSpanY * Math.PI);

    const baseColor =
      m.tone < 0.5
        ? mixRgb(logDark, logMid, m.tone * 2)
        : mixRgb(logMid, logWarm, (m.tone - 0.5) * 2);

    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const hash = Math.sin(x * 19.31 + y * 57.17) * 29483.23;
      const noise = (hash - Math.floor(hash)) - 0.5;

      // Subtle organic wavy edge between hand-hewn log and mortar chinking
      const edgeWave = Math.sin((x / size) * Math.PI * 10 + lIdx * 2.1) * 2.4;
      const chinkEdge = localY + edgeWave < chinkH * 0.55 || localY + edgeWave > logH - chinkH * 0.55;

      if (isChink || chinkEdge) {
        const mortarShade = 0.84 + noise * 0.14;
        cImg.data[idx] = clamp(Math.round(chinkBase.r * mortarShade), 0, 255);
        cImg.data[idx + 1] = clamp(Math.round(chinkBase.g * mortarShade), 0, 255);
        cImg.data[idx + 2] = clamp(Math.round(chinkBase.b * mortarShade), 0, 255);
        cImg.data[idx + 3] = 255;
        const bv = clamp(Math.round(72 + noise * 28), 0, 255);
        bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = bv;
        bImg.data[idx + 3] = 255;
        continue;
      }

      const ang = (x / size) * Math.PI * 2 + m.phase;
      const warp = Math.sin(ang) * m.amp + Math.sin(ang * 3.0 + 0.8) * (m.amp * 0.3);
      const ring = Math.sin((localY + warp) * m.grainFreq * Math.PI * 2) * 0.5 + 0.5;
      const checkCrack = Math.abs(Math.sin(localY * 0.28 + Math.sin(x * 0.015) * 2.5)) < 0.03 ? 0.65 : 1.0;

      const shade = (0.52 + 0.56 * Math.pow(logRound, 0.65)) * (0.76 + ring * 0.28) * checkCrack;

      cImg.data[idx] = clamp(Math.round(baseColor.r * shade + noise * 6), 0, 255);
      cImg.data[idx + 1] = clamp(Math.round(baseColor.g * shade + noise * 4), 0, 255);
      cImg.data[idx + 2] = clamp(Math.round(baseColor.b * shade + noise * 3), 0, 255);
      cImg.data[idx + 3] = 255;

      const bumpVal = clamp(Math.round(135 + logRound * 75 + ring * 34 - (1 - checkCrack) * 90), 0, 255);
      bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = bumpVal;
      bImg.data[idx + 3] = 255;
    }
  }

  colorC.ctx.putImageData(cImg, 0, 0);
  bumpC.ctx.putImageData(bImg, 0, 0);

  return {
    map: configureTexture(colorC.canvas, { srgb: true, repeat: true, anisotropy: 4 }),
    bumpMap: configureTexture(bumpC.canvas, { srgb: false, repeat: true, anisotropy: 4 }),
  };
}

/**
 * 3. Rustic Dark Terracotta & Umber Fireplace Hearth Brick (512x512)
 * Returns { map, bumpMap }
 * Kiln-fired dark umber, muted terracotta, hearth-charred brick tones
 * with recessed charcoal mortar and rough sandy clay texture.
 */
export function createFireplaceBrickTextures() {
  const size = 512;
  const rng = createRng(55109);

  const colorC = makeCanvas(size, size);
  const bumpC = makeCanvas(size, size);
  const ctx = colorC.ctx;
  const bCtx = bumpC.ctx;

  // Recessed dark charcoal-umber mortar base
  ctx.fillStyle = '#201916';
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#282828';
  bCtx.fillRect(0, 0, size, size);

  // Subtle gritty mortar speckle
  for (let i = 0; i < 4500; i++) {
    const mx = rng() * size;
    const my = rng() * size;
    const lum = 22 + Math.floor(rng() * 24);
    ctx.fillStyle = rgbStr(lum + 8, lum + 3, lum, 0.55);
    ctx.fillRect(mx, my, 1.5, 1.5);
    bCtx.fillStyle = rgbStr(lum + 10, lum + 10, lum + 10, 0.5);
    bCtx.fillRect(mx, my, 1.5, 1.5);
  }

  const rows = 10;
  const cols = 4;
  const brickH = size / rows;
  const brickW = size / cols;
  const mortar = 5;

  const brickPalette = [
    '#4d261c',
    '#5e2f21',
    '#3e2018',
    '#663626',
    '#331b15',
    '#552b1f',
    '#46241b',
  ];

  const drawBrick = (bx, by, bw, bh) => {
    const baseHex = brickPalette[Math.floor(rng() * brickPalette.length)];
    const base = hexToRgb(baseHex);
    const toneShift = (rng() - 0.5) * 18;
    const charBias = rng() < 0.28 ? 0.72 : 1.0; // occasional hearth-smoked brick

    const r = (base.r + toneShift) * charBias;
    const g = (base.g + toneShift * 0.65) * charBias;
    const b = (base.b + toneShift * 0.45) * charBias;

    // Slight organic edge irregularity
    const jx = (rng() - 0.5) * 1.4;
    const jy = (rng() - 0.5) * 1.2;
    const x = bx + mortar * 0.5 + jx;
    const y = by + mortar * 0.5 + jy;
    const w = bw - mortar;
    const h = bh - mortar;

    // Brick face gradient (warmer upper face, deeper shadow underside)
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, rgbStr(r * 1.12, g * 1.1, b * 1.06));
    grad.addColorStop(0.55, rgbStr(r, g, b));
    grad.addColorStop(1, rgbStr(r * 0.74, g * 0.72, b * 0.72));

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 3);
    ctx.fill();

    // Raised brick face in bump map
    const bGrad = bCtx.createLinearGradient(x, y, x, y + h);
    bGrad.addColorStop(0, '#c8c8c8');
    bGrad.addColorStop(0.5, '#e2e2e2');
    bGrad.addColorStop(1, '#b6b6b6');
    bCtx.fillStyle = bGrad;
    bCtx.beginPath();
    bCtx.roundRect(x, y, w, h, 3);
    bCtx.fill();

    // Kiln-fired mineral mottling & soot patches
    for (let m = 0; m < 6; m++) {
      const px = x + rng() * w;
      const py = y + rng() * h;
      const pr = 6 + rng() * 18;
      const dark = rng() < 0.6;
      const mg = ctx.createRadialGradient(px, py, 0, px, py, pr);
      mg.addColorStop(0, dark ? 'rgba(20, 10, 8, 0.28)' : 'rgba(130, 74, 48, 0.18)');
      mg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = mg;
      ctx.fillRect(x, y, w, h);
    }

    // Fine sandy clay pits & surface texture
    for (let s = 0; s < 90; s++) {
      const sx = x + 2 + rng() * (w - 4);
      const sy = y + 2 + rng() * (h - 4);
      const dark = rng() < 0.55;
      ctx.fillStyle = dark ? 'rgba(16, 8, 6, 0.34)' : 'rgba(160, 108, 76, 0.16)';
      ctx.fillRect(sx, sy, 1 + rng() * 2.2, 1 + rng() * 1.6);

      bCtx.fillStyle = dark ? 'rgba(90, 90, 90, 0.45)' : 'rgba(250, 250, 250, 0.35)';
      bCtx.fillRect(sx, sy, 1.5, 1.5);
    }
  };

  for (let row = 0; row < rows; row++) {
    const offset = row % 2 === 1 ? brickW * 0.5 : 0;
    for (let col = -1; col <= cols; col++) {
      const bx = col * brickW + offset;
      const by = row * brickH;
      if (bx + brickW < 0 || bx > size) continue;
      drawBrick(bx, by, brickW, brickH);
    }
  }

  return {
    map: configureTexture(colorC.canvas, { srgb: true, repeat: true, anisotropy: 8 }),
    bumpMap: configureTexture(bumpC.canvas, { srgb: false, repeat: true, anisotropy: 8 }),
  };
}

/**
 * 4. Heirloom Woven Hearth Rug (1024x1024)
 * Returns THREE.CanvasTexture
 * Deep crimson (#5c141c), forest green (#122e24), antique gold (#c89d54)
 * woven geometric medallion & bordered Persian/kilim pattern with wool weave grain.
 */
export function createHearthRugTexture() {
  const size = 1024;
  const rng = createRng(71204);
  const { canvas, ctx } = makeCanvas(size, size);

  const crimson = '#5c141c';
  const crimsonDeep = '#3f0c12';
  const forest = '#122e24';
  const forestDeep = '#0b1e17';
  const gold = '#c89d54';
  const goldMuted = '#967137';
  const cream = '#d8c7a7';

  // Outer deep forest selvedge
  ctx.fillStyle = forestDeep;
  ctx.fillRect(0, 0, size, size);

  // Outer antique gold trim frame
  ctx.strokeStyle = goldMuted;
  ctx.lineWidth = 8;
  ctx.strokeRect(24, 24, size - 48, size - 48);

  // Main wide forest-green heritage border band
  ctx.fillStyle = forest;
  ctx.fillRect(36, 36, size - 72, size - 72);

  // Inner antique-gold & crimson guard stripes
  ctx.strokeStyle = gold;
  ctx.lineWidth = 6;
  ctx.strokeRect(48, 48, size - 96, size - 96);

  ctx.strokeStyle = crimsonDeep;
  ctx.lineWidth = 10;
  ctx.strokeRect(126, 126, size - 252, size - 252);

  ctx.strokeStyle = gold;
  ctx.lineWidth = 5;
  ctx.strokeRect(142, 142, size - 284, size - 284);

  // Central rich heirloom crimson field with subtle center glow
  const fieldGrad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    40,
    size * 0.5,
    size * 0.5,
    size * 0.44
  );
  fieldGrad.addColorStop(0, '#6a1922');
  fieldGrad.addColorStop(0.68, crimson);
  fieldGrad.addColorStop(1, crimsonDeep);
  ctx.fillStyle = fieldGrad;
  ctx.fillRect(150, 150, size - 300, size - 300);

  // Helper: draw geometric woven diamond motif
  const drawDiamondMotif = (cx, cy, r, fill, stroke, innerFill) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r, 0);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    if (innerFill) {
      const ir = r * 0.45;
      ctx.beginPath();
      ctx.moveTo(0, -ir);
      ctx.lineTo(ir, 0);
      ctx.lineTo(0, ir);
      ctx.lineTo(-ir, 0);
      ctx.closePath();
      ctx.fillStyle = innerFill;
      ctx.fill();
    }
    ctx.restore();
  };

  // Geometric repeating kilim rosettes inside the wide green border (midline = 87px from edge)
  const borderMid = 87;
  const step = 68;
  for (let p = 122; p <= size - 122; p += step) {
    // Top & Bottom border
    drawDiamondMotif(p, borderMid, 20, crimson, gold, gold);
    drawDiamondMotif(p, size - borderMid, 20, crimson, gold, gold);
    // Left & Right border
    drawDiamondMotif(borderMid, p, 20, crimson, gold, gold);
    drawDiamondMotif(size - borderMid, p, 20, crimson, gold, gold);

    // Small cream/gold linking lozenges between motifs
    if (p + step * 0.5 <= size - 122) {
      const mid = p + step * 0.5;
      drawDiamondMotif(mid, borderMid, 7, goldMuted, null, cream);
      drawDiamondMotif(mid, size - borderMid, 7, goldMuted, null, cream);
      drawDiamondMotif(borderMid, mid, 7, goldMuted, null, cream);
      drawDiamondMotif(size - borderMid, mid, 7, goldMuted, null, cream);
    }
  }

  // Corner gold medallions inside the green border
  const corners = [
    [borderMid, borderMid],
    [size - borderMid, borderMid],
    [borderMid, size - borderMid],
    [size - borderMid, size - borderMid],
  ];
  corners.forEach(([cx, cy]) => {
    drawDiamondMotif(cx, cy, 28, goldMuted, cream, crimson);
    drawDiamondMotif(cx, cy, 10, forest, gold, cream);
  });

  // Subtle geometric lattice across the crimson center field
  ctx.save();
  ctx.beginPath();
  ctx.rect(158, 158, size - 316, size - 316);
  ctx.clip();
  ctx.strokeStyle = 'rgba(200, 157, 84, 0.14)';
  ctx.lineWidth = 2;
  for (let i = -size; i < size * 2; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 150);
    ctx.lineTo(i + size * 0.72, size - 150);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i + size * 0.72, 150);
    ctx.lineTo(i, size - 150);
    ctx.stroke();
  }

  // Corner spandrels inside the crimson field
  const spandrelOffsets = [
    [154, 154, 1, 1],
    [size - 154, 154, -1, 1],
    [154, size - 154, 1, -1],
    [size - 154, size - 154, -1, -1],
  ];
  spandrelOffsets.forEach(([sx, sy, dx, dy]) => {
    ctx.fillStyle = forest;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + dx * 135, sy);
    ctx.lineTo(sx + dx * 95, sy + dy * 40);
    ctx.lineTo(sx + dx * 40, sy + dy * 95);
    ctx.lineTo(sx, sy + dy * 135);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = gold;
    ctx.lineWidth = 3;
    ctx.stroke();
    drawDiamondMotif(sx + dx * 42, sy + dy * 42, 18, crimson, gold, cream);
  });
  ctx.restore();

  // Grand central stepped geometric heirloom medallion
  const cx = size * 0.5;
  const cy = size * 0.5;
  drawDiamondMotif(cx, cy, 232, forestDeep, gold, null);
  drawDiamondMotif(cx, cy, 206, forest, goldMuted, null);
  drawDiamondMotif(cx, cy, 152, crimsonDeep, gold, null);
  drawDiamondMotif(cx, cy, 118, crimson, cream, null);
  drawDiamondMotif(cx, cy, 74, forest, gold, null);

  // Eight-pointed woven starburst inside center medallion
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = gold;
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(0, -54);
    ctx.lineTo(10, -14);
    ctx.lineTo(0, 0);
    ctx.lineTo(-10, -14);
    ctx.closePath();
    ctx.fill();
  }
  drawDiamondMotif(0, 0, 20, crimsonDeep, cream, gold);
  ctx.restore();

  // Medallion north/south/east/west pendants
  drawDiamondMotif(cx, cy - 262, 26, forest, gold, cream);
  drawDiamondMotif(cx, cy + 262, 26, forest, gold, cream);
  drawDiamondMotif(cx - 262, cy, 26, forest, gold, cream);
  drawDiamondMotif(cx + 262, cy, 26, forest, gold, cream);

  // Tactile woven wool warp & weft texture overlay + subtle heirloom patina
  const imgData = ctx.getImageData(0, 0, size, size);
  const d = imgData.data;
  for (let y = 0; y < size; y++) {
    const weft = y % 3 === 0 ? -9 : y % 3 === 1 ? 6 : 0;
    for (let x = 0; x < size; x++) {
      const warp = x % 4 === 0 ? -7 : x % 4 === 2 ? 5 : 0;
      const speck = (rng() - 0.5) * 18;
      // Gentle vignette toward edges so rug grounds into floor shadows
      const nx = (x / size - 0.5) * 2;
      const ny = (y / size - 0.5) * 2;
      const vig = 1 - Math.min(0.22, (nx * nx + ny * ny) * 0.11);

      const idx = (y * size + x) * 4;
      const delta = weft + warp + speck;
      d[idx] = clamp(Math.round((d[idx] + delta) * vig), 0, 255);
      d[idx + 1] = clamp(Math.round((d[idx + 1] + delta * 0.92) * vig), 0, 255);
      d[idx + 2] = clamp(Math.round((d[idx + 2] + delta * 0.85) * vig), 0, 255);
    }
  }
  ctx.putImageData(imgData, 0, 0);

  return configureTexture(canvas, { srgb: true, repeat: false, anisotropy: 8 });
}

/**
 * 5. Ultra-Dense Indoor Nordmann Fir / Dark Spruce Pine Bough Foliage (512x512)
 * Returns THREE.CanvasTexture (transparent alpha cutout)
 * Woody dark brown twigs + 520+ layered realistic evergreen needles
 * in deep architectural forest tones (#051710, #0b291d, #143d2b, #1e523a).
 * Strictly indoor warm-home foliage: ZERO white snow frost blobs!
 */
export function createPineFoliageTexture() {
  const size = 768;
  const scale = size / 512;
  const rng = createRng(99317);
  const { canvas, ctx } = makeCanvas(size, size);

  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.scale(scale, scale);

  // Warm Country-Living Balsam/Fraser Fir palette (rich natural olive-emerald catching warm candlelight!)
  const deepShadowNeedles = ['#0a1f12', '#102b19', '#153620'];
  const darkMidNeedles = ['#1a4226', '#214f2e', '#285c36'];
  const richFirNeedles = ['#306b3f', '#397848', '#438550'];
  const topHighlightNeedles = ['#519457', '#63a361', '#77b06d'];

  // Lush botanical bough skeleton: central leader + full layered lateral fans
  const stems = [
    { x0: 256, y0: 496, cx: 256, cy: 260, x1: 256, y1: 28, w0: 9.5, w1: 2.2, density: 165, spread: 86 },
    { x0: 252, y0: 440, cx: 154, cy: 374, x1: 42, y1: 274, w0: 6.8, w1: 1.8, density: 118, spread: 74 },
    { x0: 260, y0: 440, cx: 358, cy: 374, x1: 470, y1: 274, w0: 6.8, w1: 1.8, density: 118, spread: 74 },
    { x0: 253, y0: 344, cx: 158, cy: 268, x1: 58, y1: 162, w0: 5.8, w1: 1.6, density: 110, spread: 68 },
    { x0: 259, y0: 344, cx: 354, cy: 268, x1: 454, y1: 162, w0: 5.8, w1: 1.6, density: 110, spread: 68 },
    { x0: 254, y0: 232, cx: 186, cy: 164, x1: 118, y1: 86, w0: 4.5, w1: 1.4, density: 86, spread: 58 },
    { x0: 258, y0: 232, cx: 326, cy: 164, x1: 394, y1: 86, w0: 4.5, w1: 1.4, density: 86, spread: 58 },
    { x0: 156, y0: 372, cx: 114, cy: 390, x1: 68, y1: 382, w0: 3.6, w1: 1.2, density: 58, spread: 50 },
    { x0: 356, y0: 372, cx: 398, cy: 390, x1: 444, y1: 382, w0: 3.6, w1: 1.2, density: 58, spread: 50 },
    { x0: 164, y0: 262, cx: 132, cy: 242, x1: 96, y1: 224, w0: 3.0, w1: 1.1, density: 44, spread: 42 },
    { x0: 348, y0: 262, cx: 380, cy: 242, x1: 416, y1: 224, w0: 3.0, w1: 1.1, density: 44, spread: 42 },
  ];

  const evalStem = (s, t) => {
    const it = 1 - t;
    const x = it * it * s.x0 + 2 * it * t * s.cx + t * t * s.x1;
    const y = it * it * s.y0 + 2 * it * t * s.cy + t * t * s.y1;
    const dx = 2 * it * (s.cx - s.x0) + 2 * t * (s.x1 - s.cx);
    const dy = 2 * it * (s.cy - s.y0) + 2 * t * (s.y1 - s.cy);
    const angle = Math.atan2(dy, dx);
    return { x, y, angle };
  };

  const drawNeedle = (x, y, angle, length, width, fillColor, highlight) => {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const px = -sin * width * 0.5;
    const py = cos * width * 0.5;

    const bend = (rng() - 0.5) * 4.2;
    const mx = x + cos * length * 0.55 - sin * bend;
    const my = y + sin * length * 0.55 + cos * bend;
    const ex = x + cos * length;
    const ey = y + sin * length;

    ctx.fillStyle = fillColor;
    ctx.beginPath();
    ctx.moveTo(x + px, y + py);
    ctx.quadraticCurveTo(mx + px * 0.72, my + py * 0.72, ex, ey);
    ctx.quadraticCurveTo(mx - px * 0.72, my - py * 0.72, x - px, y - py);
    ctx.closePath();
    ctx.fill();

    if (highlight) {
      ctx.strokeStyle = 'rgba(84, 168, 122, 0.42)';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(x + cos * 3, y + sin * 3);
      ctx.quadraticCurveTo(mx, my, ex - cos * 3, ey - sin * 3);
      ctx.stroke();
    }
  };

  // Layer 1: Deep shadowed back-plane needles
  stems.forEach((s) => {
    const count = Math.round(s.density * 0.52);
    for (let i = 0; i < count; i++) {
      const t = 0.03 + (i / count) * 0.95 + (rng() - 0.5) * 0.024;
      const pt = evalStem(s, clamp(t, 0.02, 0.99));
      const side = i % 2 === 0 ? 1 : -1;
      const fanAngle = side * (0.40 + rng() * 0.82) * (1 - t * 0.30);
      const len = s.spread * (0.58 + rng() * 0.52) * (1.06 - t * 0.42);
      const w = 3.0 + rng() * 1.5;
      const col = deepShadowNeedles[Math.floor(rng() * deepShadowNeedles.length)];
      drawNeedle(pt.x, pt.y, pt.angle + fanAngle, len, w, col, false);
    }
  });

  // Layer 2: Woody dark walnut/cedar twigs
  stems.forEach((s) => {
    const steps = 28;
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      const p0 = evalStem(s, t0);
      const p1 = evalStem(s, t1);
      const w = s.w0 + (s.w1 - s.w0) * t0;

      ctx.strokeStyle = i % 3 === 0 ? '#442817' : '#2d190e';
      ctx.lineWidth = w;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
  });

  // Layer 3: Mid-density dark evergreen needles
  stems.forEach((s) => {
    const count = Math.round(s.density * 0.6);
    for (let i = 0; i < count; i++) {
      const t = 0.03 + (i / count) * 0.96 + (rng() - 0.5) * 0.02;
      const pt = evalStem(s, clamp(t, 0.01, 0.99));
      const side = i % 2 === 0 ? 1 : -1;
      const fanAngle = side * (0.26 + rng() * 0.76) * (1 - t * 0.34);
      const len = s.spread * (0.50 + rng() * 0.52) * (1.04 - t * 0.44);
      const w = 2.5 + rng() * 1.4;
      const palette = rng() < 0.48 ? darkMidNeedles : richFirNeedles;
      const col = palette[Math.floor(rng() * palette.length)];
      drawNeedle(pt.x, pt.y, pt.angle + fanAngle, len, w, col, false);
    }
  });

  // Layer 4: Upper forward-swept Nordmann fir needles catching warm candlelight & golden sheen
  stems.forEach((s) => {
    const count = Math.round(s.density * 0.42);
    for (let i = 0; i < count; i++) {
      const t = 0.06 + (i / count) * 0.93;
      const pt = evalStem(s, clamp(t, 0.04, 0.99));
      const side = (rng() - 0.5) * 2;
      const fanAngle = side * (0.14 + rng() * 0.60) * (1 - t * 0.34);
      const len = s.spread * (0.40 + rng() * 0.44) * (1.02 - t * 0.42);
      const w = 2.1 + rng() * 1.2;
      const col =
        rng() < 0.48
          ? richFirNeedles[Math.floor(rng() * richFirNeedles.length)]
          : topHighlightNeedles[Math.floor(rng() * topHighlightNeedles.length)];
      drawNeedle(pt.x, pt.y, pt.angle + fanAngle, len, w, col, rng() < 0.65);
    }

    // Natural russet terminal bud at shoot tips
    const tip = evalStem(s, 0.99);
    ctx.fillStyle = '#5c3c24';
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
  return configureTexture(canvas, { srgb: true, repeat: false, anisotropy: 8 });
}

/**
 * 6. Jewel-Toned Blown-Glass Ornament Texture (512x256)
 * Returns THREE.CanvasTexture
 * Rich deep glass base derived from accentHex + antique gold filigree band,
 * subtle hand-painted stars, or vertical fluted heirloom sheen.
 */
export function createOrnamentGlassTexture(accentHex = '#8c1d28', style = 'filigree') {
  const w = 512;
  const h = 256;
  const base = hexToRgb(accentHex);
  const seed = base.r * 65536 + base.g * 256 + base.b + String(style).length * 97;
  const rng = createRng(seed);

  const { canvas, ctx } = makeCanvas(w, h);

  // Rich blown-glass vertical depth gradient (darker jewel poles, luminous mid-belly)
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, rgbStr(base.r * 0.36, base.g * 0.36, base.b * 0.38));
  bg.addColorStop(0.24, rgbStr(base.r * 0.78, base.g * 0.78, base.b * 0.8));
  bg.addColorStop(0.5, rgbStr(base.r * 1.12, base.g * 1.12, base.b * 1.12));
  bg.addColorStop(0.76, rgbStr(base.r * 0.72, base.g * 0.72, base.b * 0.74));
  bg.addColorStop(1, rgbStr(base.r * 0.32, base.g * 0.32, base.b * 0.34));
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle vertical hand-blown glass sheen modulation
  const flutes = style === 'fluted' ? 24 : 12;
  for (let i = 0; i < flutes; i++) {
    const fx = (i / flutes) * w;
    const fw = w / flutes;
    const fg = ctx.createLinearGradient(fx, 0, fx + fw, 0);
    const alpha = style === 'fluted' ? 0.22 : 0.06;
    fg.addColorStop(0, 'rgba(0, 0, 0, 0)');
    fg.addColorStop(0.35, `rgba(255, 240, 210, ${alpha})`);
    fg.addColorStop(0.65, `rgba(12, 6, 4, ${alpha * 0.85})`);
    fg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = fg;
    ctx.fillRect(fx, 0, fw, h);
  }

  const goldBright = '#f1d595';
  const goldMid = '#cfa65c';
  const goldDeep = '#8a662b';

  const drawEightStar = (cx, cy, rOuter, rInner, color) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      const r = i % 2 === 0 ? rOuter : rInner;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  // Crown filigree collar near top brass cap
  ctx.strokeStyle = 'rgba(214, 177, 106, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 38);
  ctx.lineTo(w, 38);
  ctx.stroke();

  if (style === 'stars') {
    // Hand-painted antique gold starfield & delicate constellation dots
    ctx.strokeStyle = 'rgba(232, 200, 130, 0.32)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5);
    ctx.lineTo(w, h * 0.5);
    ctx.stroke();

    const cols = 8;
    for (let i = 0; i < cols; i++) {
      const sx = (i + 0.5) * (w / cols);
      drawEightStar(sx, h * 0.5, 16, 4.2, goldBright);
      drawEightStar(sx + w / (cols * 2), h * 0.31, 9, 2.6, goldMid);
      drawEightStar(sx + w / (cols * 2), h * 0.69, 9, 2.6, goldMid);
    }
    for (let d = 0; d < 70; d++) {
      const dx = rng() * w;
      const dy = 48 + rng() * (h - 96);
      ctx.fillStyle = rng() < 0.5 ? 'rgba(245, 224, 170, 0.72)' : 'rgba(207, 166, 92, 0.45)';
      ctx.beginPath();
      ctx.arc(dx, dy, 0.8 + rng() * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === 'fluted') {
    // Heirloom gilded equator band with beaded pearling
    const bandGrad = ctx.createLinearGradient(0, h * 0.44, 0, h * 0.56);
    bandGrad.addColorStop(0, goldDeep);
    bandGrad.addColorStop(0.5, goldBright);
    bandGrad.addColorStop(1, goldDeep);
    ctx.fillStyle = bandGrad;
    ctx.fillRect(0, h * 0.46, w, h * 0.08);

    ctx.fillStyle = '#fff1cf';
    for (let x = 8; x < w; x += 16) {
      ctx.beginPath();
      ctx.arc(x, h * 0.44, 2.1, 0, Math.PI * 2);
      ctx.arc(x, h * 0.56, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Default 'filigree': ornate European blown-glass antique gold scrollwork equator
    const yMid = h * 0.5;
    const bandH = 44;

    // Subtle darkened glass band backing so gold filigree pops cleanly
    ctx.fillStyle = 'rgba(12, 6, 4, 0.24)';
    ctx.fillRect(0, yMid - bandH * 0.5, w, bandH);

    // Double gold hairline rails
    ctx.strokeStyle = goldMid;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, yMid - bandH * 0.5);
    ctx.lineTo(w, yMid - bandH * 0.5);
    ctx.moveTo(0, yMid + bandH * 0.5);
    ctx.lineTo(w, yMid + bandH * 0.5);
    ctx.stroke();

    // Scalloped filigree arches & diamond florets repeating seamlessly
    const arches = 16;
    const step = w / arches;
    ctx.strokeStyle = goldBright;
    ctx.lineWidth = 2;
    for (let i = 0; i < arches; i++) {
      const ax = i * step;
      ctx.beginPath();
      ctx.moveTo(ax, yMid);
      ctx.quadraticCurveTo(ax + step * 0.5, yMid - 20, ax + step, yMid);
      ctx.quadraticCurveTo(ax + step * 0.5, yMid + 20, ax, yMid);
      ctx.stroke();

      // Tiny gold bead at crest & center
      ctx.fillStyle = goldBright;
      ctx.beginPath();
      ctx.arc(ax + step * 0.5, yMid, 3.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = goldMid;
      ctx.beginPath();
      ctx.arc(ax + step * 0.5, yMid - bandH * 0.5 - 7, 2.0, 0, Math.PI * 2);
      ctx.arc(ax + step * 0.5, yMid + bandH * 0.5 + 7, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Delicate 8-point accent stars in upper and lower hemispheres
    for (let i = 0; i < 8; i++) {
      const sx = (i + 0.5) * (w / 8);
      drawEightStar(sx, yMid - 56, 8.5, 2.2, 'rgba(241, 213, 149, 0.78)');
      drawEightStar(sx, yMid + 56, 8.5, 2.2, 'rgba(241, 213, 149, 0.78)');
    }
  }

  return configureTexture(canvas, { srgb: true, repeat: true, anisotropy: 8 });
}

/**
 * 7. Tasteful Matte Holiday Gift-Wrapping Paper (256x256)
 * Returns THREE.CanvasTexture
 * Patterns: 'plaid' (heritage tartan), 'dots' (gilded pinpoint stars), 'stripes' (classic heirloom).
 */
export function createGiftWrapTexture(primaryHex = '#5c141c', pattern = 'plaid') {
  const size = 256;
  const base = hexToRgb(primaryHex);
  const seed = base.r * 997 + base.g * 31 + base.b + String(pattern).length * 13;
  const rng = createRng(seed);

  const { canvas, ctx } = makeCanvas(size, size);

  ctx.fillStyle = rgbStr(base.r, base.g, base.b);
  ctx.fillRect(0, 0, size, size);

  const gold = 'rgba(214, 177, 106, 0.84)';
  const goldSoft = 'rgba(214, 177, 106, 0.34)';
  const darkBand = 'rgba(12, 10, 9, 0.34)';
  const spruceBand = 'rgba(16, 48, 34, 0.42)';

  if (pattern === 'dots') {
    const step = 32;
    for (let y = 0; y < size; y += step) {
      const offset = (y / step) % 2 === 0 ? 0 : step * 0.5;
      for (let x = -step; x < size + step; x += step) {
        const cx = x + offset;
        const cy = y + step * 0.5;
        ctx.fillStyle = gold;
        ctx.beginPath();
        ctx.arc(cx, cy, 2.6, 0, Math.PI * 2);
        ctx.fill();

        // Subtle tiny diamond glint on alternate dots
        if (((x / step) + (y / step)) % 2 === 0) {
          ctx.fillStyle = goldSoft;
          ctx.fillRect(cx - 5, cy - 0.6, 10, 1.2);
          ctx.fillRect(cx - 0.6, cy - 5, 1.2, 10);
        }
      }
    }
  } else if (pattern === 'stripes') {
    const stripeW = 32;
    for (let x = 0; x < size; x += stripeW) {
      ctx.fillStyle = darkBand;
      ctx.fillRect(x, 0, 12, size);
      ctx.fillStyle = gold;
      ctx.fillRect(x + 15, 0, 2.2, size);
      ctx.fillStyle = goldSoft;
      ctx.fillRect(x + 20, 0, 1.2, size);
    }
  } else {
    // Classic heritage 'plaid' tartan
    const cell = 64;
    for (let i = 0; i < size; i += cell) {
      // Wide dark & forest bands
      ctx.fillStyle = spruceBand;
      ctx.fillRect(i, 0, 22, size);
      ctx.fillRect(0, i, size, 22);

      ctx.fillStyle = darkBand;
      ctx.fillRect(i + 28, 0, 10, size);
      ctx.fillRect(0, i + 28, size, 10);

      // Fine antique-gold overcheck pinstripes
      ctx.fillStyle = gold;
      ctx.fillRect(i + 10, 0, 2, size);
      ctx.fillRect(0, i + 10, size, 2);

      ctx.fillStyle = goldSoft;
      ctx.fillRect(i + 48, 0, 1.5, size);
      ctx.fillRect(0, i + 48, size, 1.5);
    }
  }

  // Tactile matte paper fiber grain
  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rng() - 0.5) * 14;
    d[i] = clamp(Math.round(d[i] + n), 0, 255);
    d[i + 1] = clamp(Math.round(d[i + 1] + n), 0, 255);
    d[i + 2] = clamp(Math.round(d[i + 2] + n), 0, 255);
  }
  ctx.putImageData(img, 0, 0);

  return configureTexture(canvas, { srgb: true, repeat: true, anisotropy: 4 });
}

/**
 * 8. Smooth Optical Radial Light Flare (128x128)
 * Returns THREE.CanvasTexture
 * Physical soft inverse-square-like falloff with zero harsh circular banding.
 */
export function createSoftGlowTexture(
  inner = 'rgba(255, 240, 204, 1)',
  mid = 'rgba(255, 192, 108, 0.36)',
  outer = 'rgba(255, 145, 55, 0)'
) {
  const size = 128;
  const { canvas, ctx } = makeCanvas(size, size);
  const half = size * 0.5;

  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, inner);
  grad.addColorStop(0.16, inner);
  grad.addColorStop(0.42, mid);
  grad.addColorStop(0.76, outer);
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');

  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  return configureTexture(canvas, { srgb: true, repeat: false, anisotropy: 1 });
}
