// Recorta art_src/v4 (fundo magenta) para src/assets/v4 e gera o ciclo de corrida de 6 quadros.
// Uso: npm i --no-save sharp && node scripts/process-v4.cjs
const fs = require('node:fs');
const sharp = require('sharp');

const OUT = 'src/assets/v4';
fs.mkdirSync(OUT, { recursive: true });

async function keyed(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const [br, bg, bb] = [data[(W * 6 + 6) * 4], data[(W * 6 + 6) * 4 + 1], data[(W * 6 + 6) * 4 + 2]];
  const dist = (p) => Math.hypot(data[p] - br, data[p + 1] - bg, data[p + 2] - bb);
  for (let i = 0; i < W * H; i++) if (dist(i * 4) < 72) data[i * 4 + 3] = 0;
  // remove a franja rosada da borda
  for (let pass = 0; pass < 2; pass++) {
    const kill = [];
    for (let y = 1; y < H - 1; y++)
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x, p = i * 4;
        if (!data[p + 3]) continue;
        const edge = !data[p - 1] || !data[p + 7] || !data[p - W * 4 + 3] || !data[p + W * 4 + 3];
        if (edge && dist(p) < 140) kill.push(p);
      }
    for (const p of kill) data[p + 3] = 0;
  }
  // tira o tom magenta que sobrou nos pixels junto da transparência
  const near = [];
  for (let y = 3; y < H - 3; y++)
    for (let x = 3; x < W - 3; x++) {
      const p = (y * W + x) * 4;
      if (!data[p + 3]) continue;
      const r = data[p], g = data[p + 1], b = data[p + 2];
      if (Math.min(r, b) - g < 22 || r < b * 0.9) continue;
      if ([-12, -8, -4, 4, 8, 12, -W * 12, -W * 8, -W * 4, W * 4, W * 8, W * 12].some((o) => !data[p + o + 3])) near.push(p);
    }
  for (const p of near) {
    data[p] = Math.round(data[p + 1] + (data[p] - data[p + 1]) * 0.3);
    data[p + 2] = data[p + 1];
  }
  return { data, W, H };
}

/** Os `n` maiores blocos conectados (com peças soltas anexadas), ordenados em leitura. */
function figures({ data, W, H }, n, rows) {
  const label = new Int32Array(W * H);
  const comps = [];
  const stack = [];
  for (let s = 0; s < W * H; s++) {
    if (label[s] || data[s * 4 + 3] < 40) continue;
    const c = { id: comps.length + 1, n: 0, x0: W, y0: H, x1: 0, y1: 0 };
    label[s] = c.id;
    stack.push(s);
    while (stack.length) {
      const q = stack.pop();
      const x = q % W, y = (q / W) | 0;
      c.n++;
      if (x < c.x0) c.x0 = x;
      if (x > c.x1) c.x1 = x;
      if (y < c.y0) c.y0 = y;
      if (y > c.y1) c.y1 = y;
      for (const nb of [x > 0 ? q - 1 : -1, x < W - 1 ? q + 1 : -1, q - W, q + W]) {
        if (nb >= 0 && nb < W * H && !label[nb] && data[nb * 4 + 3] >= 40) {
          label[nb] = c.id;
          stack.push(nb);
        }
      }
    }
    comps.push(c);
  }
  const main = [...comps].sort((a, b) => b.n - a.n).slice(0, n);
  const owner = new Map(main.map((m, i) => [m.id, i]));
  const boxes = main.map((m) => ({ ...m, ids: new Set([m.id]) }));
  for (const c of comps) {
    if (owner.has(c.id) || c.n < 12) continue;
    const cx = (c.x0 + c.x1) / 2, cy = (c.y0 + c.y1) / 2;
    let best = 0, bd = 1e9;
    main.forEach((m, i) => {
      const dx = Math.max(m.x0 - cx, 0, cx - m.x1), dy = Math.max(m.y0 - cy, 0, cy - m.y1);
      const d = Math.hypot(dx, dy);
      if (d < bd) { bd = d; best = i; }
    });
    if (bd > 60) continue;
    const b = boxes[best];
    b.ids.add(c.id);
    b.x0 = Math.min(b.x0, c.x0); b.x1 = Math.max(b.x1, c.x1);
    b.y0 = Math.min(b.y0, c.y0); b.y1 = Math.max(b.y1, c.y1);
  }
  boxes.sort((a, b) => {
    const ra = Math.floor(((a.y0 + a.y1) / 2 / H) * rows), rb = Math.floor(((b.y0 + b.y1) / 2 / H) * rows);
    return ra - rb || a.x0 - b.x0;
  });
  return boxes.map((b) => {
    const w = b.x1 - b.x0 + 1, h = b.y1 - b.y0 + 1;
    const buf = Buffer.alloc(w * h * 4);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const src = (y + b.y0) * W + x + b.x0;
        if (b.ids.has(label[src])) data.copy(buf, (y * w + x) * 4, src * 4, src * 4 + 4);
      }
    return { buf, w, h };
  });
}

const png = (f) => sharp(f.buf, { raw: { width: f.w, height: f.h, channels: 4 } });
const webp = (f, name, q = 88) => png(f).webp({ quality: q }).toFile(`${OUT}/${name}.webp`);

/** Encosta todos os quadros na mesma tela (pés alinhados, centrados pelo tronco). */
async function canvasFrame(fig, targetH, scale, cw, center) {
  const fw = Math.round(fig.w * scale), fh = Math.min(targetH, Math.round(fig.h * scale));
  const img = await png(fig).resize(fw, fh, { kernel: 'lanczos3' }).png().toBuffer();
  const left = Math.max(0, Math.min(cw - fw, Math.round(cw / 2 - center * scale)));
  const { data } = await sharp({ create: { width: cw, height: targetH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: img, left, top: targetH - fh }])
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { buf: data, w: cw, h: targetH };
}

/** Centro do tronco: média horizontal da faixa 25%–50% da altura. */
function torsoX(f) {
  let sum = 0, n = 0;
  for (let y = Math.floor(f.h * 0.28); y < f.h * 0.55; y++)
    for (let x = 0; x < f.w; x++) if (f.buf[(y * f.w + x) * 4 + 3] > 80) { sum += x; n++; }
  return n ? sum / n : f.w / 2;
}

/** Passada: abaixo do quadril, aproxima/afasta as pernas e levanta o pé de trás. */
function gait(f, spread, lift, bob) {
  const out = Buffer.alloc(f.w * f.h * 4);
  const hipY = f.h * 0.6;
  const hipX = f.w / 2;
  for (let y = 0; y < f.h; y++) {
    const depth = Math.max(0, (y - hipY) / (f.h - hipY));
    const k = 1 - Math.min(1, depth * 1.25) * (1 - spread);
    for (let x = 0; x < f.w; x++) {
      const sx = Math.round(hipX + (x - hipX) / k);
      const rear = sx < hipX ? 1 : 0;
      const sy = Math.round(y + bob + rear * lift * depth * f.h);
      if (sx < 0 || sx >= f.w || sy < 0 || sy >= f.h) continue;
      f.buf.copy(out, (y * f.w + x) * 4, (sy * f.w + sx) * 4, (sy * f.w + sx) * 4 + 4);
    }
  }
  return { buf: out, w: f.w, h: f.h };
}

/** Punho da frente: pixel mais à direita na faixa do peito/cintura. */
function hand(f) {
  let mx = 0;
  const y0 = Math.floor(f.h * 0.3), y1 = Math.floor(f.h * 0.6);
  for (let y = y0; y < y1; y++)
    for (let x = f.w - 1; x > mx; x--) if (f.buf[(y * f.w + x) * 4 + 3] > 120) { mx = x; break; }
  let sy = 0, n = 0;
  for (let y = y0; y < y1; y++)
    for (let x = mx - 8; x <= mx; x++) if (f.buf[(y * f.w + x) * 4 + 3] > 120) { sy += y; n++; }
  return [+((mx - 8) / f.w).toFixed(3), +(sy / n / f.h).toFixed(3)];
}

const HUNTERS = [
  ['kael', 'lyra'], ['brutus', 'nyx'], ['victor', 'seraphine'], ['ryu', 'morgana'], ['dorian', 'raven'],
];
// [quadro de origem, abertura das pernas, levantar pé, deslocamento vertical]
const CYCLE = [[0, 1, 0, 0], [1, 0.72, 0.05, 0], [2, 0.38, 0.11, 2], [3, 0.62, 0.09, 1], [0, 1.02, 0.02, 0], [2, 0.55, 0.07, 2]];

(async () => {
  const hands = {};
  for (let s = 0; s < 5; s++) {
    const figs = figures(await keyed(`art_src/v4/hunters_${s + 1}.png`), 8, 2);
    for (let r = 0; r < 2; r++) {
      const id = HUNTERS[s][r];
      const row = figs.slice(r * 4, r * 4 + 4);
      const H = 160;
      const scale = (H - 4) / Math.max(...row.map((f) => f.h));
      const cw = Math.ceil(Math.max(...row.map((f) => f.w)) * scale) + 24;
      const base = [];
      for (const f of row) base.push(await canvasFrame(f, H, scale, cw, torsoX(f)));
      hands[id] = [];
      for (let i = 0; i < CYCLE.length; i++) {
        const [src, spread, lift, bob] = CYCLE[i];
        const fr = gait(base[src], spread, lift, bob);
        hands[id].push(hand(fr));
        await webp(fr, `hunter_${id}_${i}`);
      }
    }
    console.log('caçadores', s + 1, figs.length);
  }
  fs.writeFileSync(`${OUT}/hands.json`, JSON.stringify(hands));

  const merchant = figures(await keyed('art_src/v4/merchant.png'), 4, 1);
  const mh = Math.max(...merchant.map((f) => f.h));
  const mw = Math.max(...merchant.map((f) => f.w));
  for (let i = 0; i < 4; i++) {
    const f = merchant[i];
    await webp(await canvasFrame(f, mh, 1, mw, f.w / 2), `merchant_${i}`, 90);
  }
  console.log('comerciante', merchant.length, mw, mh);

  const weapons = figures(await keyed('art_src/v4/darkweapons.png'), 6, 2);
  for (let i = 0; i < 6; i++) {
    const f = weapons[i];
    await png(f).resize({ width: 220 }).webp({ quality: 90 }).toFile(`${OUT}/dw_${i}.webp`);
  }
  const relics = figures(await keyed('art_src/v4/relics.png'), 16, 4);
  for (let i = 0; i < 16; i++)
    await png(relics[i]).resize(96, 96, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 88 }).toFile(`${OUT}/pr_${i}.webp`);
  console.log('armas', weapons.length, 'relíquias', relics.length);

  if (fs.existsSync('public/keyart_menu.jpg')) fs.renameSync('public/keyart_menu.jpg', 'art_src/v4/keyart_menu.jpg');
  await sharp('art_src/v4/keyart_menu.jpg').resize({ width: 1600 }).webp({ quality: 80 }).toFile(`${OUT}/keyart_menu.webp`);

  // prévia para conferência
  const comp = [];
  const ids = HUNTERS.flat();
  for (let r = 0; r < ids.length; r++)
    for (let i = 0; i < 6; i++)
      comp.push({ input: await sharp(`${OUT}/hunter_${ids[r]}_${i}.webp`).resize(130, 150, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer(), left: i * 130, top: r * 150 });
  await sharp({ create: { width: 780, height: 1500, channels: 3, background: '#4a4a55' } }).composite(comp).jpeg().toFile('_preview.jpg');
})();
