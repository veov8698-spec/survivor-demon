// Recorta as folhas de armas e terrenos gerados pelo Nano Banana para src/assets/art.
// Uso: node scripts/process-generated-weapons.cjs
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');

const OUT = 'src/assets/art';
fs.mkdirSync(OUT, { recursive: true });

function colorDist(r, g, b, br, bg, bb) {
  return Math.hypot(r - br, g - bg, b - bb);
}

/**
 * Chroma-key com flood-fill a partir das bordas + fendas grandes de fundo.
 * Preserva cristais/brilhos internos da mesma cor dentro do contorno da arma.
 */
async function borderKeyed(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;

  // Estima a cor de fundo pela mediana dos 4 cantos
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
    if (isGreenBg && g > 135 && g - Math.max(r, b) > 52) return true;
    if (isMagentaBg && r > 135 && b > 135 && Math.min(r, b) - g > 52) return true;
    return false;
  };

  const seed = (idx) => {
    if (visited[idx]) return;
    if (!isBg(idx, 92)) return;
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

  // Limpa também bolsões internos fechados (ex.: dentro de alças, garras e arcos de energia)
  // Folhas 2/3/4 usam fundo verde puro (sem verde neon nas armas); Folha 1 usa fundo magenta puro (sem magenta puro nas armas).
  for (let i = 0; i < W * H; i++) {
    if (data[i * 4 + 3] === 0) continue;
    const p = i * 4;
    const r = data[p], g = data[p + 1], b = data[p + 2];
    const d = colorDist(r, g, b, br, bg, bb);
    if (d < 85) {
      data[p + 3] = 0;
    } else if (isGreenBg && g > 115 && g - Math.max(r, b) > 30) {
      data[p + 3] = 0;
    } else if (isMagentaBg && r > 125 && b > 125 && Math.min(r, b) - g > 34) {
      data[p + 3] = 0;
    }
  }

  // 3 passadas de remoção de franja e despill nos pixels adjacentes à transparência
  for (let pass = 0; pass < 3; pass++) {
    const kill = [];
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x;
        const p = i * 4;
        if (!data[p + 3]) continue;
        const touchingEmpty =
          !data[p - 1] || !data[p + 7] || !data[p - W * 4 + 3] || !data[p + W * 4 + 3];
        if (!touchingEmpty) continue;
        const r = data[p], g = data[p + 1], b = data[p + 2];
        const d = colorDist(r, g, b, br, bg, bb);
        if (d < 150 || (isGreenBg && g - Math.max(r, b) > 20) || (isMagentaBg && Math.min(r, b) - g > 24)) {
          kill.push(p);
        }
      }
    }
    for (const p of kill) data[p + 3] = 0;
  }

  // Despill amplo em qualquer borda próxima à transparência (elimina halo verde/magenta sobre brilhos)
  for (let y = 3; y < H - 3; y++) {
    for (let x = 3; x < W - 3; x++) {
      const p = (y * W + x) * 4;
      if (!data[p + 3]) continue;
      const nearEmpty = [-12, -8, -4, 4, 8, 12, -W * 12, -W * 8, -W * 4, W * 4, W * 8, W * 12].some((o) => !data[p + o + 3]);
      if (!nearEmpty) continue;
      const r = data[p], g = data[p + 1], b = data[p + 2];
      if (isGreenBg && g > Math.max(r, b) + 6) {
        data[p + 1] = Math.round(Math.max(r, b));
      } else if (isMagentaBg && Math.min(r, b) > g + 10) {
        const spill = Math.min(r, b) - g;
        data[p] = Math.max(0, Math.round(r - spill * 0.85));
        data[p + 2] = Math.max(0, Math.round(b - spill * 0.85));
      }
    }
  }

  return { data, W, H, bg: [br, bg, bb] };
}

/** Recorta cada arma atribuindo componentes conexos à célula da grade (cols x rows) pelo centróide. */
async function cutWeaponSheet(file, cols, rows, weaponIndices) {
  const { data, W, H, bg } = await borderKeyed(file);
  const label = new Int32Array(W * H);
  const stack = new Int32Array(W * H);
  const cellPixels = Array.from({ length: cols * rows }, () => []);

  let compId = 0;
  for (let s = 0; s < W * H; s++) {
    if (label[s] || data[s * 4 + 3] < 40) continue;
    compId++;
    let top = 0;
    stack[top++] = s;
    label[s] = compId;
    const px = [];
    let sx = 0, sy = 0;
    while (top) {
      const i = stack[--top];
      const x = i % W;
      const y = (i / W) | 0;
      px.push(i);
      sx += x;
      sy += y;
      for (const nb of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
        if (nb >= 0 && nb < W * H && !label[nb] && data[nb * 4 + 3] >= 40) {
          label[nb] = compId;
          stack[top++] = nb;
        }
      }
    }
    if (px.length < 35) continue;
    const cx = sx / px.length;
    const cy = sy / px.length;
    const c = Math.min(cols - 1, Math.max(0, Math.floor((cx / W) * cols)));
    const r = Math.min(rows - 1, Math.max(0, Math.floor((cy / H) * rows)));
    const cell = cellPixels[r * cols + c];
    for (let k = 0; k < px.length; k++) cell.push(px[k]);
  }

  console.log(`${path.basename(file)} bg=[${bg.join(',')}] (${W}x${H})`);
  for (let n = 0; n < weaponIndices.length; n++) {
    const wIdx = weaponIndices[n];
    const px = cellPixels[n];
    if (!px || px.length < 150) {
      throw new Error(`Célula ${n} (weapon_${wIdx}) vazia ou pequena demais (${px?.length ?? 0}px) em ${file}`);
    }
    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (let k = 0; k < px.length; k++) {
      const x = px[k] % W;
      const y = (px[k] / W) | 0;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    const bw = x1 - x0 + 1;
    const bh = y1 - y0 + 1;
    const buf = Buffer.alloc(bw * bh * 4);
    for (let k = 0; k < px.length; k++) {
      const src = px[k];
      const x = (src % W) - x0;
      const y = ((src / W) | 0) - y0;
      data.copy(buf, (y * bw + x) * 4, src * 4, src * 4 + 4);
    }
    const pngBuf = await sharp(buf, { raw: { width: bw, height: bh, channels: 4 } }).png().toBuffer();
    await sharp(pngBuf)
      .resize(160, 160, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 88, alphaQuality: 92, effort: 6 })
      .toFile(`${OUT}/weapon_${wIdx}.webp`);
    console.log(`  weapon_${wIdx}.webp (${bw}x${bh}, ${px.length}px)`);
  }
}

async function processTerrain(src, idx) {
  await sharp(src)
    .resize(384, 384, { fit: 'cover' })
    .webp({ quality: 78, effort: 6 })
    .toFile(`${OUT}/terrain_${idx}.webp`);
  console.log(`  terrain_${idx}.webp`);
}

(async () => {
  const sheets = [
    { file: 'art_src/generated/weapons_sheet_1.jpg', cols: 2, rows: 5, ids: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
    { file: 'art_src/generated/weapons_sheet_2.jpg', cols: 2, rows: 5, ids: [11, 12, 13, 14, 15, 16, 17, 18, 19, 20] },
    { file: 'art_src/generated/weapons_sheet_3.jpg', cols: 2, rows: 5, ids: [21, 22, 23, 24, 25, 26, 28, 29, 30, 31] },
    { file: 'art_src/generated/weapons_sheet_4.jpg', cols: 2, rows: 4, ids: [27, 33, 34, 35, 36, 37, 38, 39] },
  ];

  for (const s of sheets) {
    if (!fs.existsSync(s.file)) throw new Error(`Folha ausente: ${s.file}`);
    await cutWeaponSheet(s.file, s.cols, s.rows, s.ids);
  }

  for (const idx of [1, 2, 3]) {
    const f = `art_src/generated/terrain_${idx}.jpg`;
    if (!fs.existsSync(f)) throw new Error(`Terreno ausente: ${f}`);
    await processTerrain(f, idx);
  }
  console.log('ALL GENERATED ASSETS PROCESSED OK');
})();
