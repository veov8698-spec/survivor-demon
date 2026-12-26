// Recorta as folhas geradas (fundo magenta) em quadros transparentes alinhados pelos pés.
// Uso: npm i --no-save sharp && node scripts/process-art.mjs
import { createRequire } from 'module';
import fs from 'fs';

const require = createRequire(process.env.SHARP_FROM || import.meta.url);
const sharp = require('sharp');
const OUT = 'src/assets/art';
fs.mkdirSync(OUT, { recursive: true });

async function loadKeyed(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  for (let i = 0; i < w * h; i++) {
    const p = i * 4;
    if (Math.hypot(255 - data[p], data[p + 1], 255 - data[p + 2]) < 135) data[p + 3] = 0;
  }
  // Remove o halo magenta das bordas
  for (let pass = 0; pass < 2; pass++) {
    const kill = [];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        const p = i * 4;
        if (!data[p + 3]) continue;
        if (data[p - 1] && data[p + 7] && data[p - w * 4 + 3] && data[p + w * 4 + 3]) continue;
        const spill = Math.min(data[p], data[p + 2]) - data[p + 1];
        if (spill > 90) kill.push(p);
        else if (spill > 25) {
          data[p] -= spill * 0.8;
          data[p + 2] -= spill * 0.8;
        }
      }
    }
    for (const p of kill) data[p + 3] = 0;
  }
  return { data, w, h };
}

/** Componentes conexos atribuídos à célula da grade pelo centróide (tolera vazamentos entre células). */
function cells(img, cols, rows) {
  const { data, w, h } = img;
  const label = new Int32Array(w * h);
  const out = Array.from({ length: cols * rows }, () => []);
  const stack = [];
  let n = 0;
  for (let s = 0; s < w * h; s++) {
    if (label[s] || data[s * 4 + 3] < 30) continue;
    label[s] = ++n;
    stack.push(s);
    const px = [];
    let sx = 0;
    let sy = 0;
    while (stack.length) {
      const i = stack.pop();
      const x = i % w;
      const y = (i / w) | 0;
      px.push(i);
      sx += x;
      sy += y;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const j = ny * w + nx;
          if (!label[j] && data[j * 4 + 3] >= 30) {
            label[j] = n;
            stack.push(j);
          }
        }
      }
    }
    if (px.length < 14) continue;
    const c = Math.min(cols - 1, Math.floor((sx / px.length / w) * cols));
    const r = Math.min(rows - 1, Math.floor((sy / px.length / h) * rows));
    for (const i of px) out[r * cols + c].push(i);
  }
  return out;
}

function bounds(img, px) {
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (const i of px) {
    const x = i % img.w;
    const y = (i / img.w) | 0;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  return { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

function compose(img, px, cw, ch, offX, offY) {
  const buf = Buffer.alloc(cw * ch * 4);
  for (const i of px) {
    const x = (i % img.w) + offX;
    const y = ((i / img.w) | 0) + offY;
    if (x < 0 || y < 0 || x >= cw || y >= ch) continue;
    img.data.copy(buf, (y * cw + x) * 4, i * 4, i * 4 + 4);
  }
  return sharp(buf, { raw: { width: cw, height: ch, channels: 4 } });
}

const save = (pipe, name) => pipe.webp({ quality: 84, alphaQuality: 90, effort: 6 }).toFile(`${OUT}/${name}.webp`);

/** Linhas animadas: todos os quadros da linha compartilham o mesmo canvas (sem "pulos" de escala). */
async function animSheet(file, prefix, cols, rows, targetH) {
  const img = await loadKeyed(file);
  const cs = cells(img, cols, rows);
  for (let r = 0; r < rows; r++) {
    const frames = cs.slice(r * cols, r * cols + cols).map((px) => {
      const b = bounds(img, px);
      // eixo do corpo = centróide horizontal da silhueta
      let sum = 0;
      for (const i of px) sum += i % img.w;
      return { px, b, ax: Math.round(sum / px.length) };
    });
    const half = Math.max(...frames.map((f) => Math.max(f.ax - f.b.x0, f.b.x1 - f.ax))) + 2;
    const ch = Math.max(...frames.map((f) => f.b.h)) + 2;
    const cw = half * 2;
    const k = Math.min(1, targetH / ch);
    for (let c = 0; c < cols; c++) {
      const f = frames[c];
      const raw = await compose(img, f.px, cw, ch, half - f.ax, ch - 1 - f.b.y1).png().toBuffer();
      await save(sharp(raw).resize(Math.round(cw * k), Math.round(ch * k), { kernel: 'lanczos3' }), `${prefix}_${r}_${c}`);
    }
  }
}

async function itemSheet(file, prefix, cols, rows, maxSide, count = cols * rows) {
  const img = await loadKeyed(file);
  const cs = cells(img, cols, rows);
  for (let i = 0; i < count; i++) {
    const b = bounds(img, cs[i]);
    const raw = await compose(img, cs[i], b.w, b.h, -b.x0, -b.y0).png().toBuffer();
    await save(sharp(raw).resize(maxSide, maxSide, { fit: 'inside', withoutEnlargement: true }), `${prefix}_${i}`);
  }
}

await animSheet('art_src/hunters.png', 'hunter', 4, 4, 150);
await animSheet('art_src/ground.png', 'ground', 4, 4, 150);
await animSheet('art_src/flying.png', 'flying', 4, 4, 160);
await animSheet('art_src/bosses.png', 'boss', 4, 4, 300);
await itemSheet('art_src/weapons.png', 'weapon', 5, 5, 140, 22);
await itemSheet('art_src/props.png', 'prop', 5, 5, 230);
await itemSheet('art_src/gore.png', 'gore', 4, 4, 120);

const meta = await sharp('art_src/terrain.png').metadata();
const half = Math.floor(meta.width / 2);
for (let i = 0; i < 4; i++) {
  await sharp('art_src/terrain.png')
    .extract({ left: (i % 2) * half + 10, top: Math.floor(i / 2) * half + 10, width: half - 20, height: half - 20 })
    .resize(384, 384)
    .webp({ quality: 74 })
    .toFile(`${OUT}/terrain_${i}.webp`);
}
await sharp('art_src/keyart.jpg').resize(1600).webp({ quality: 78 }).toFile(`${OUT}/keyart.webp`);
console.log('arte processada:', fs.readdirSync(OUT).length, 'arquivos');
