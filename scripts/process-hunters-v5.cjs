// Recorta folhas individuais dos caçadores em art_src/v5_hunters/:
// - hunter_run_<id>.jpg  (grade 3x2 = 6 quadros de corrida -> hunter_<id>_0..5.webp)
// - hunter_idle_<id>.jpg (grade 2x2 = 4 quadros idle respirando -> hunter_<id>_idle_0..3.webp)
// - hunter_land_<id>.jpg (grade 2x2 = 4 quadros queda/pouso/levantar -> hunter_<id>_land_0..3.webp)
// Recalibra src/assets/v4/hands.json por estado com normalização consistente de altura.
// Uso: node scripts/process-hunters-v5.cjs
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');

const SRC_DIR = 'art_src/v5_hunters';
const OUT_DIR = 'src/assets/v4';
fs.mkdirSync(OUT_DIR, { recursive: true });

const HUNTER_IDS = [
  'kael', 'lyra', 'brutus', 'nyx', 'victor',
  'seraphine', 'ryu', 'morgana', 'dorian', 'raven',
];

function colorDist(r, g, b, br, bg, bb) {
  return Math.hypot(r - br, g - bg, b - bb);
}

/** Chroma-key com flood-fill nas bordas + bolsões internos puros + despill limpo. */
async function keySheet(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;

  const corners = [
    (4 * W + 4) * 4,
    (4 * W + (W - 5)) * 4,
    ((H - 5) * W + 4) * 4,
    ((H - 5) * W + (W - 5)) * 4,
  ];
  const br = Math.round(corners.reduce((s, p) => s + data[p], 0) / 4);
  const bg = Math.round(corners.reduce((s, p) => s + data[p + 1], 0) / 4);
  const bb = Math.round(corners.reduce((s, p) => s + data[p + 2], 0) / 4);
  const isGreenBg = bg > br + 40 && bg > bb + 40;
  const isMagentaBg = br > bg + 40 && bb > bg + 40;

  const visited = new Uint8Array(W * H);
  const queue = new Int32Array(W * H);
  let head = 0;
  let tail = 0;

  const isBg = (idx, tol) => {
    const p = idx * 4;
    const r = data[p], g = data[p + 1], b = data[p + 2];
    if (colorDist(r, g, b, br, bg, bb) < tol) return true;
    if (isGreenBg && g > 130 && g - Math.max(r, b) > 46) return true;
    if (isMagentaBg && r > 130 && b > 130 && Math.min(r, b) - g > 46) return true;
    return false;
  };

  const seed = (idx) => {
    if (visited[idx] || !isBg(idx, 96)) return;
    visited[idx] = 1;
    queue[tail++] = idx;
  };

  for (let x = 0; x < W; x++) {
    seed(x);
    seed((H - 1) * W + x);
  }
  for (let y = 0; y < H; y++) {
    seed(y * W);
    seed(y * W + (W - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    data[idx * 4 + 3] = 0;
    const x = idx % W;
    const y = (idx / W) | 0;
    if (x > 0) seed(idx - 1);
    if (x < W - 1) seed(idx + 1);
    if (y > 0) seed(idx - W);
    if (y < H - 1) seed(idx + W);
  }

  for (let i = 0; i < W * H; i++) {
    if (data[i * 4 + 3] === 0) continue;
    const p = i * 4;
    const r = data[p], g = data[p + 1], b = data[p + 2];
    const d = colorDist(r, g, b, br, bg, bb);
    if (d < 85) {
      data[p + 3] = 0;
    } else if (isGreenBg && g > 120 && g - Math.max(r, b) > 34) {
      data[p + 3] = 0;
    } else if (isMagentaBg && r > 125 && b > 125 && Math.min(r, b) - g > 38) {
      data[p + 3] = 0;
    }
  }

  for (let pass = 0; pass < 2; pass++) {
    const kill = [];
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        const p = (y * W + x) * 4;
        if (!data[p + 3]) continue;
        const touching = !data[p - 1] || !data[p + 7] || !data[p - W * 4 + 3] || !data[p + W * 4 + 3];
        if (!touching) continue;
        const r = data[p], g = data[p + 1], b = data[p + 2];
        const d = colorDist(r, g, b, br, bg, bb);
        if (d < 142 || (isGreenBg && g - Math.max(r, b) > 22) || (isMagentaBg && Math.min(r, b) - g > 26)) {
          kill.push(p);
        }
      }
    }
    for (const p of kill) data[p + 3] = 0;
  }

  for (let y = 3; y < H - 3; y++) {
    for (let x = 3; x < W - 3; x++) {
      const p = (y * W + x) * 4;
      if (!data[p + 3]) continue;
      const nearEmpty = [-12, -8, -4, 4, 8, 12, -W * 12, -W * 8, -W * 4, W * 4, W * 8, W * 12].some((o) => !data[p + o + 3]);
      if (!nearEmpty) continue;
      const r = data[p], g = data[p + 1], b = data[p + 2];
      if (isGreenBg && g > Math.max(r, b) + 6) {
        data[p + 1] = Math.round(Math.max(r, b));
      } else if (isMagentaBg && Math.min(r, b) > g + 12) {
        const spill = Math.min(r, b) - g;
        data[p] = Math.max(0, Math.round(r - spill * 0.85));
        data[p + 2] = Math.max(0, Math.round(b - spill * 0.85));
      }
    }
  }

  return { data, W, H, bg: [br, bg, bb] };
}

/** Separa quadros na grade cols x rows atribuindo componentes conexos à célula pelo centróide. */
function sliceGrid({ data, W, H }, cols, rows) {
  const total = cols * rows;
  const label = new Int32Array(W * H);
  const stack = new Int32Array(W * H);
  const cells = Array.from({ length: total }, () => []);

  let cid = 0;
  for (let s = 0; s < W * H; s++) {
    if (label[s] || data[s * 4 + 3] < 40) continue;
    cid++;
    let top = 0;
    stack[top++] = s;
    label[s] = cid;
    const px = [];
    let sx = 0, sy = 0;
    while (top) {
      const i = stack[--top];
      const x = i % W, y = (i / W) | 0;
      px.push(i);
      sx += x;
      sy += y;
      for (const nb of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
        if (nb >= 0 && nb < W * H && !label[nb] && data[nb * 4 + 3] >= 40) {
          label[nb] = cid;
          stack[top++] = nb;
        }
      }
    }
    if (px.length < 30) continue;
    const cx = sx / px.length;
    const cy = sy / px.length;
    const c = Math.min(cols - 1, Math.max(0, Math.floor((cx / W) * cols)));
    const r = Math.min(rows - 1, Math.max(0, Math.floor((cy / H) * rows)));
    const cell = cells[r * cols + c];
    for (let k = 0; k < px.length; k++) cell.push(px[k]);
  }

  return cells.map((px, idx) => {
    if (px.length < 300) throw new Error(`Quadro ${idx} vazio ou pequeno (${px.length}px)`);
    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (let k = 0; k < px.length; k++) {
      const x = px[k] % W, y = (px[k] / W) | 0;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    const buf = Buffer.alloc(w * h * 4);
    for (let k = 0; k < px.length; k++) {
      const src = px[k];
      const x = (src % W) - x0;
      const y = ((src / W) | 0) - y0;
      data.copy(buf, (y * w + x) * 4, src * 4, src * 4 + 4);
    }
    return { buf, w, h };
  });
}

function torsoAnchorX(f) {
  let sum = 0, n = 0;
  const y0 = Math.floor(f.h * 0.22);
  const y1 = Math.floor(f.h * 0.56);
  for (let y = y0; y < y1; y++) {
    let rx = -1;
    for (let x = f.w - 1; x >= 0; x--) {
      if (f.buf[(y * f.w + x) * 4 + 3] > 120) { rx = x; break; }
    }
    if (rx < 0) continue;
    const xStart = Math.max(0, rx - Math.floor(f.w * 0.42));
    for (let x = xStart; x <= rx; x++) {
      if (f.buf[(y * f.w + x) * 4 + 3] > 120) {
        sum += x;
        n++;
      }
    }
  }
  return n ? sum / n : f.w * 0.55;
}

function detectHand(f, yMinFrac = 0.32, yMaxFrac = 0.62) {
  let mx = 0;
  const y0 = Math.floor(f.h * yMinFrac);
  const y1 = Math.floor(f.h * yMaxFrac);
  for (let y = y0; y < y1; y++) {
    for (let x = f.w - 1; x > mx; x--) {
      if (f.buf[(y * f.w + x) * 4 + 3] > 120) { mx = x; break; }
    }
  }
  let sy = 0, n = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = Math.max(0, mx - 10); x <= mx; x++) {
      if (f.buf[(y * f.w + x) * 4 + 3] > 120) { sy += y; n++; }
    }
  }
  const hx = Math.max(0.42, Math.min(0.92, (mx - 7) / f.w));
  const hy = n ? Math.max(0.30, Math.min(0.76, sy / n / f.h)) : 0.48;
  return [+hx.toFixed(3), +hy.toFixed(3)];
}

const RUN_BOB_PX = [1, 4, 2, -4, -3, 1];
const IDLE_BOB_PX = [0, -1, -2, -1];
const LAND_BOB_PX = [-6, 3, 2, 0];

/** Processa uma folha de estado (run / idle / land) com normalização de altura consistente. */
async function processStateSheet(id, state, cols, rows, bobPx, prefix, keepCrouchRatio = false) {
  const file = path.join(SRC_DIR, `hunter_${state}_${id}.jpg`);
  const pngFile = path.join(SRC_DIR, `hunter_${state}_${id}.png`);
  const actual = fs.existsSync(file) ? file : fs.existsSync(pngFile) ? pngFile : null;
  if (!actual) return null;

  const keyed = await keySheet(actual);
  const rawFrames = sliceGrid(keyed, cols, rows);
  const targetH = 168;

  // Para run/idle normaliza cada quadro suavemente em torno da mediana de altura (evita encolher/crescer);
  // para land preserva a proporção natural do agachamento (quadro de impacto é mais baixo que em pé).
  const sortedH = [...rawFrames.map((f) => f.h)].sort((a, b) => a - b);
  const refH = keepCrouchRatio ? Math.max(...rawFrames.map((f) => f.h)) : sortedH[Math.floor(sortedH.length / 2)];
  const baseScale = (targetH - 12) / refH;
  const scales = rawFrames.map((f) => {
    if (keepCrouchRatio) return baseScale;
    const ideal = (targetH - 12) / f.h;
    return Math.max(baseScale * 0.92, Math.min(baseScale * 1.08, ideal));
  });

  const anchors = rawFrames.map((f, i) => torsoAnchorX(f) * scales[i]);
  const maxLeft = Math.ceil(Math.max(...anchors));
  const maxRight = Math.ceil(Math.max(...rawFrames.map((f, i) => f.w * scales[i] - anchors[i])));
  const cw = Math.max(120, Math.max(maxLeft, maxRight) * 2 + 12);

  const rawHands = [];
  for (let i = 0; i < rawFrames.length; i++) {
    const f = rawFrames[i];
    const fw = Math.max(1, Math.round(f.w * scales[i]));
    const fh = Math.min(targetH - 4, Math.max(1, Math.round(f.h * scales[i])));
    const resized = await sharp(f.buf, { raw: { width: f.w, height: f.h, channels: 4 } })
      .resize(fw, fh, { kernel: 'lanczos3' })
      .png()
      .toBuffer();

    const left = Math.max(0, Math.min(cw - fw, Math.round(cw / 2 - anchors[i])));
    const baseBottom = targetH - 4 + (bobPx[i] ?? 0);
    const top = Math.max(0, Math.min(targetH - fh, baseBottom - fh));

    const { data: frameBuf } = await sharp({
      create: { width: cw, height: targetH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
    })
      .composite([{ input: resized, left, top }])
      .raw()
      .toBuffer({ resolveWithObject: true });

    const frameObj = { buf: frameBuf, w: cw, h: targetH };
    rawHands.push(detectHand(frameObj, keepCrouchRatio ? 0.36 : 0.32, keepCrouchRatio ? 0.78 : 0.60));

    await sharp(frameBuf, { raw: { width: cw, height: targetH, channels: 4 } })
      .webp({ quality: 90, alphaQuality: 92, effort: 6 })
      .toFile(path.join(OUT_DIR, `${prefix}_${i}.webp`));
  }

  let finalHands = rawHands;
  if (!keepCrouchRatio) {
    const sx = [...rawHands.map((h) => h[0])].sort((a, b) => a - b);
    const sy = [...rawHands.map((h) => h[1])].sort((a, b) => a - b);
    const mid = Math.floor(sx.length / 2);
    const medX = sx[mid];
    const medY = sy[mid];
    finalHands = rawHands.map(([hx, hy], i) => {
      const rx = medX + Math.max(-0.018, Math.min(0.018, (hx - medX) * 0.4));
      const ry = medY + (bobPx[i] ?? 0) / targetH + Math.max(-0.014, Math.min(0.014, (hy - medY) * 0.25));
      return [+rx.toFixed(3), +ry.toFixed(3)];
    });
  }

  console.log(`${id} [${state}]: ${rawFrames.length} quadros (${cw}x${targetH}) bg=[${keyed.bg.join(',')}] hands=${JSON.stringify(finalHands)}`);
  return finalHands;
}

(async () => {
  const handsPath = path.join(OUT_DIR, 'hands.json');
  const hands = fs.existsSync(handsPath) ? JSON.parse(fs.readFileSync(handsPath, 'utf8')) : {};

  let counts = { run: 0, idle: 0, land: 0 };
  for (const id of HUNTER_IDS) {
    const runH = await processStateSheet(id, 'run', 3, 2, RUN_BOB_PX, `hunter_${id}`, false);
    if (runH) { hands[id] = runH; counts.run++; }
    const idleH = await processStateSheet(id, 'idle', 2, 2, IDLE_BOB_PX, `hunter_${id}_idle`, false);
    if (idleH) { hands[`${id}_idle`] = idleH; counts.idle++; }
    const landH = await processStateSheet(id, 'land', 2, 2, LAND_BOB_PX, `hunter_${id}_land`, true);
    if (landH) { hands[`${id}_land`] = landH; counts.land++; }
  }
  fs.writeFileSync(handsPath, JSON.stringify(hands));
  console.log(`PROCESSED OK: run=${counts.run}/10 idle=${counts.idle}/10 land=${counts.land}/10`);
})();
