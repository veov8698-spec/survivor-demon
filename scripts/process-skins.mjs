// Recorta as folhas de art_src/skins (4 quadros, fundo magenta) em src/assets/art/skin_<id>_<n>.webp
// Uso: npm i --no-save sharp && node scripts/process-skins.mjs
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(process.env.SHARP_FROM ?? import.meta.url);
const sharp = require('sharp');

const meta = await sharp('src/assets/art/hunter_0_0.webp').metadata();
const targetH = meta.height;
const sheetPreview = [];

for (const file of fs.readdirSync('art_src/skins').filter((f) => f.endsWith('.png')).sort()) {
  const id = file.slice(0, -4);
  const { data, info } = await sharp(`art_src/skins/${file}`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  // o fundo pode vir com leve variação: usa a cor do canto como chave
  const [br, bg, bb] = [data[0], data[1], data[2]];
  for (let i = 0; i < W * H; i++) {
    const p = i * 4;
    const r = data[p], g = data[p + 1], b = data[p + 2];
    const dist = Math.hypot(r - br, g - bg, b - bb);
    const magenta = r > 150 && b > 150 && g < 100 && Math.abs(r - b) < 80;
    if (dist < 70 || magenta) data[p + 3] = 0;
    else if (r > g + 60 && b > g + 60 && Math.abs(r - b) < 50) {
      // franja magenta na borda: neutraliza
      data[p] = Math.round((r + g) / 2.4);
      data[p + 2] = Math.round((b + g) / 2.4);
    }
  }
  // componentes conectados: cada figura é o maior bloco de cada quadrante
  const label = new Int32Array(W * H);
  const comps = [];
  const stack = [];
  for (let s = 0; s < W * H; s++) {
    if (label[s] || data[s * 4 + 3] < 40) continue;
    const c = { id: comps.length + 1, n: 0, x0: W, y0: H, x1: 0, y1: 0, sx: 0 };
    label[s] = c.id;
    stack.push(s);
    while (stack.length) {
      const q = stack.pop();
      const x = q % W, y = (q / W) | 0;
      c.n++; c.sx += x;
      c.x0 = Math.min(c.x0, x); c.x1 = Math.max(c.x1, x);
      c.y0 = Math.min(c.y0, y); c.y1 = Math.max(c.y1, y);
      for (const nb of [x > 0 ? q - 1 : -1, x < W - 1 ? q + 1 : -1, q - W, q + W]) {
        if (nb >= 0 && nb < W * H && !label[nb] && data[nb * 4 + 3] >= 40) {
          label[nb] = c.id;
          stack.push(nb);
        }
      }
    }
    comps.push(c);
  }
  const main = [...comps].sort((a, b) => b.n - a.n).slice(0, 4).sort((a, b) => a.x0 - b.x0);
  if (main.length < 4 || main[3].n < main[0].n * 0.25) {
    console.log(`AVISO ${id}: apenas ${main.length} figuras separadas`);
  }
  // peças soltas (chifres, capas) juntam-se à figura mais próxima
  const owner = new Map(main.map((m, i) => [m.id, i]));
  const boxes = main.map((m) => ({ ...m }));
  for (const c of comps) {
    if (owner.has(c.id) || c.n < 20) continue;
    const cx = c.sx / c.n;
    let best = 0, bd = 1e9;
    main.forEach((m, i) => {
      const d = Math.abs(cx - m.sx / m.n);
      if (d < bd) { bd = d; best = i; }
    });
    owner.set(c.id, best);
    const b = boxes[best];
    b.x0 = Math.min(b.x0, c.x0); b.x1 = Math.max(b.x1, c.x1);
    b.y0 = Math.min(b.y0, c.y0); b.y1 = Math.max(b.y1, c.y1);
  }
  const maxH = Math.max(...boxes.map((b) => b.y1 - b.y0 + 1));
  const maxW = Math.max(...boxes.map((b) => b.x1 - b.x0 + 1));
  const scale = targetH / maxH;
  const outW = Math.ceil(maxW * scale);
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    const w = b.x1 - b.x0 + 1, h = b.y1 - b.y0 + 1;
    const crop = Buffer.alloc(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const src = (y + b.y0) * W + x + b.x0;
        if (owner.get(label[src]) !== i) continue;
        data.copy(crop, (y * w + x) * 4, src * 4, src * 4 + 4);
      }
    }
    const fw = Math.max(1, Math.round(w * scale)), fh = Math.max(1, Math.round(h * scale));
    const fig = await sharp(crop, { raw: { width: w, height: h, channels: 4 } }).resize(fw, fh).png().toBuffer();
    const frame = await sharp({ create: { width: outW, height: targetH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([{ input: fig, left: Math.floor((outW - fw) / 2), top: targetH - fh }])
      .png()
      .toBuffer();
    await sharp(frame).webp({ quality: 86 }).toFile(`src/assets/art/skin_${id}_${i}.webp`);
    sheetPreview.push({ frame, row: id, col: i });
  }
  console.log(id, boxes.length, `${outW}x${targetH}`);
}

if (process.env.PREVIEW) {
  const rows = [...new Set(sheetPreview.map((s) => s.row))];
  const cell = 150;
  const comp = [];
  for (const s of sheetPreview) {
    comp.push({
      input: await sharp(s.frame).resize(cell, cell, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer(),
      left: s.col * cell + (rows.indexOf(s.row) >= 5 ? cell * 4 + 20 : 0),
      top: (rows.indexOf(s.row) % 5) * cell,
    });
  }
  await sharp({ create: { width: cell * 8 + 20, height: cell * 5, channels: 3, background: '#3a3a44' } })
    .composite(comp)
    .png()
    .toFile(process.env.PREVIEW);
}
