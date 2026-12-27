// Recorta as folhas geradas (fundo magenta): chefes animados, armas de chefe e mapas da roleta.
// Uso: npm i --no-save sharp && node scripts/process-v3.cjs
const sharp = require(process.cwd() + '/node_modules/sharp');
const fs = require('fs');
const out = 'src/assets/v3';
require('fs').mkdirSync(out, { recursive: true });
const BOSSES = {
  a: ['colosso_costelas', 'aranha_abissal', 'carrasco_sem_rosto'],
  b: ['devorador_carne', 'anjo_deformado', 'rei_espinhos'],
  c: ['gigante_sem_pele', 'parasita', 'observador'],
  d: ['deus_ruina', 'gulgoth_obeso', 'azazel_serafim'],
  e: ['malakor_dragao', 'karnex_colosso', 'vexora_matriarca'],
  f: ['morvath_ceifador', 'ignis_rex_dragao', 'belial_gula_eterna'],
  g: ['nyxaroth_cosmico', 'draconis_abyssalis'],
};
const FRAMES = 5;

async function keyed(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const d = Math.hypot(r - 255, g, b - 255);
    let a = d < 110 ? 0 : d < 175 ? Math.round(((d - 110) / 65) * 255) : 255;
    const spill = Math.min(r, b) - g;
    if (a > 0 && spill > 60 && d < 230) { data[i] = r - spill * 0.7; data[i + 2] = b - spill * 0.7; }
    data[i + 3] = a;
  }
  return { data, W, H };
}

// componentes conectados -> célula da grade pelo centróide
function cells({ data, W, H }, rows, cols) {
  const lab = new Int32Array(W * H), stack = new Int32Array(W * H);
  const cellOf = [];
  let n = 0;
  const boxes = Array.from({ length: rows * cols }, () => ({ x0: 1e9, y0: 1e9, x1: -1, y1: -1 }));
  for (let s = 0; s < W * H; s++) {
    if (lab[s] || data[s * 4 + 3] < 40) continue;
    n++;
    let top = 0, cnt = 0, sx = 0, sy = 0, x0 = W, y0 = H, x1 = 0, y1 = 0;
    stack[top++] = s; lab[s] = n;
    while (top) {
      const p = stack[--top], x = p % W, y = (p / W) | 0;
      cnt++; sx += x; sy += y;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) {
        if (q >= 0 && q < W * H && !lab[q] && data[q * 4 + 3] >= 40) { lab[q] = n; stack[top++] = q; }
      }
    }
    if (cnt < 40) { cellOf[n] = -1; continue; }
    const c = Math.min(cols - 1, Math.floor((sx / cnt / W) * cols));
    const r = Math.min(rows - 1, Math.floor((sy / cnt / H) * rows));
    const k = r * cols + c;
    cellOf[n] = k;
    const bx = boxes[k];
    bx.x0 = Math.min(bx.x0, x0); bx.y0 = Math.min(bx.y0, y0); bx.x1 = Math.max(bx.x1, x1); bx.y1 = Math.max(bx.y1, y1);
  }
  return { boxes, lab, cellOf };
}

function extract(img, seg, k) {
  const b = seg.boxes[k], w = b.x1 - b.x0 + 1, h = b.y1 - b.y0 + 1;
  const buf = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = (b.y0 + y) * img.W + b.x0 + x;
    const l = seg.lab[p];
    if (l && seg.cellOf[l] !== k) continue;
    img.data.copy(buf, (y * w + x) * 4, p * 4, p * 4 + 4);
  }
  return { buf, w, h, box: b };
}

(async () => {
  for (const [sheet, ids] of Object.entries(BOSSES)) {
    const img = await keyed(`art_src/v3/boss_${sheet}.png`);
    const rows = ids.length;
    const seg = cells(img, rows, FRAMES);
    for (let r = 0; r < rows; r++) {
      const fr = [...Array(FRAMES)].map((_, c) => extract(img, seg, r * FRAMES + c));
      const cw = img.W / FRAMES;
      const half = Math.ceil(Math.max(...fr.map((f, c) => Math.max((c + 0.5) * cw - f.box.x0, f.box.x1 - (c + 0.5) * cw))));
      const H = Math.max(...fr.map((f) => f.h));
      const scale = Math.min(1, 280 / H, 420 / (half * 2));
      for (let c = 0; c < FRAMES; c++) {
        const f = fr[c];
        const full = await sharp({ create: { width: half * 2, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
          .composite([{ input: f.buf, raw: { width: f.w, height: f.h, channels: 4 }, left: Math.max(0, Math.round(f.box.x0 - ((c + 0.5) * cw - half))), top: H - f.h }])
          .png().toBuffer();
        await sharp(full).resize(Math.round(half * 2 * scale)).webp({ quality: 80, alphaQuality: 85 }).toFile(`${out}/tb_${ids[r]}_${c}.webp`);
      }
      console.log(ids[r], Math.round(half * 2 * scale), Math.round(H * scale));
    }
  }
  const w = await keyed('art_src/v3/weapons.png');
  const seg = cells(w, 4, 5);
  const order = Object.values(BOSSES).flat();
  for (let k = 0; k < 20; k++) {
    const f = extract(w, seg, k);
    await sharp(f.buf, { raw: { width: f.w, height: f.h, channels: 4 } }).resize(220, 120, { fit: 'inside' }).webp({ quality: 85 }).toFile(`${out}/bw_${order[k]}.webp`);
  }
  if (fs.existsSync('art_src/v3/hell.png')) {
    const m = await sharp('art_src/v3/hell.png').metadata();
    const ids = ['bio_forest', 'blood_swamp', 'demon_graveyard', 'steampunk_ruins', 'flesh_woods', 'corpse_plains', 'infernal_lava', 'infestation_craters'];
    for (let i = 0; i < 8; i++) {
      const cw = m.width / 4, ch = m.height / 2;
      await sharp('art_src/v3/hell.png').extract({ left: Math.round((i % 4) * cw) + 8, top: Math.round(Math.floor(i / 4) * ch) + 8, width: Math.floor(cw) - 16, height: Math.floor(ch) - 16 })
        .resize(520).webp({ quality: 78 }).toFile(`${out}/map_${ids[i]}.webp`);
    }
  }
})();
