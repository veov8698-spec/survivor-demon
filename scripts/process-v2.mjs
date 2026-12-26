// Recorta a arte v2 (armas, poderes, baús). Uso: npm i --no-save sharp && node scripts/process-v2.mjs
import sharp from 'sharp';
import fs from 'fs';
const OUT = 'src/assets/art';

async function loadKeyed(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const kr = data[0], kg = data[1], kb = data[2];
  for (let i = 0; i < w * h; i++) {
    const p = i * 4;
    const d = Math.hypot(data[p] - kr, data[p + 1] - kg, data[p + 2] - kb);
    if (d < 48) data[p + 3] = 0;
    else if (d < 90) data[p + 3] = Math.round(((d - 48) / 42) * 255);
  }
  return { data, w, h };
}

async function sheet(file, cols, rows, names, size) {
  const img = await loadKeyed(file);
  const { data, w, h } = img;
  const label = new Uint8Array(w * h);
  const cells = Array.from({ length: cols * rows }, () => []);
  for (let s = 0; s < w * h; s++) {
    if (label[s] || data[s * 4 + 3] < 60) continue;
    const stack = [s], px = [];
    label[s] = 1;
    let sx = 0, sy = 0;
    while (stack.length) {
      const i = stack.pop(), x = i % w, y = (i / w) | 0;
      px.push(i); sx += x; sy += y;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (j >= 0 && j < w * h && !label[j] && data[j * 4 + 3] >= 60) { label[j] = 1; stack.push(j); }
      }
    }
    if (px.length < 40) continue;
    const c = Math.min(cols - 1, Math.floor((sx / px.length / w) * cols));
    const r = Math.min(rows - 1, Math.floor((sy / px.length / h) * rows));
    for (const i of px) cells[r * cols + c].push(i);
  }
  for (let n = 0; n < names.length; n++) {
    let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0;
    for (const i of cells[n]) {
      const x = i % w, y = (i / w) | 0;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    const buf = Buffer.alloc(bw * bh * 4);
    for (const i of cells[n]) {
      data.copy(buf, ((((i / w) | 0) - y0) * bw + ((i % w) - x0)) * 4, i * 4, i * 4 + 4);
    }
    const png = await sharp(buf, { raw: { width: bw, height: bh, channels: 4 } }).png().toBuffer();
    await sharp(png).resize(size, size, { fit: 'inside' }).webp({ quality: 86, effort: 6 }).toFile(`${OUT}/${names[n]}.webp`);
  }
}

for (const f of fs.readdirSync(OUT)) if (/^weapon_\d+\.webp$/.test(f)) fs.unlinkSync(`${OUT}/${f}`);
await sheet('art_src/v2_weapons_a.png', 4, 5, Array.from({ length: 20 }, (_, i) => `weapon_${i}`), 150);
await sheet('art_src/v2_weapons_b.png', 4, 5, Array.from({ length: 20 }, (_, i) => `weapon_${i + 20}`), 150);
await sheet('art_src/v2_chests.png', 4, 2, ['chest_0_0', 'chest_1_0', 'chest_2_0', 'chest_3_0', 'chest_0_1', 'chest_1_1', 'chest_2_1', 'chest_3_1'], 180);

const ids = ['fire_nova','electric_aura','meteor_rain','blood_burst','mech_shield','hunter_drones','auto_turret','land_mines','gravity_field','mech_summon','spinning_saws','orbital_skulls','blade_sentinel','frost_nova','storm_call','toxic_cloud','holy_pillar','time_freeze','stat_eye','stat_blades'];
const meta = await sharp('art_src/v2_powers.png').metadata();
const k = meta.width / 1260;
const xs = [35, 342, 648, 954], ys = [40, 346, 649, 954, 1259];
for (let i = 0; i < ids.length; i++) {
  await sharp('art_src/v2_powers.png')
    .extract({ left: Math.round((xs[i % 4] + 4) * k), top: Math.round((ys[(i / 4) | 0] + 4) * k), width: Math.round(262 * k), height: Math.round(254 * k) })
    .resize(128, 128).webp({ quality: 80 }).toFile(`${OUT}/icon_${ids[i]}.webp`);
}
console.log('ok');
