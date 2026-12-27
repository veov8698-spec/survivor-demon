// Crateras geradas a partir de um mapa de altura: placas de rocha radiais fraturadas,
// borda erguida irregular, camadas de solo, sombra projetada dentro do poço e detritos.

export const CRATER_SIZE = 384;
/** raio da borda dentro do sprite */
export const CRATER_RIM = 92;
const VARIANTS = 6;

const cache: (HTMLCanvasElement | null)[] = new Array(VARIANTS).fill(null);

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

function valueNoise(seed: number) {
  const r = rng(seed);
  const G = 64;
  const grid = Float32Array.from({ length: G * G }, () => r() * 2 - 1);
  return (x: number, y: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = x - xi;
    const fy = y - yi;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    const at = (i: number, j: number) => grid[((j & (G - 1)) * G) + (i & (G - 1))];
    const a = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * u;
    const b = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * u;
    return a + (b - a) * v;
  };
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function build(variant: number): HTMLCanvasElement {
  const S = CRATER_SIZE;
  const R = CRATER_RIM;
  const mid = S / 2;
  const rand = rng(7919 * (variant + 1));
  const n1 = valueNoise(variant * 31 + 5);
  const n2 = valueNoise(variant * 57 + 11);

  // setores radiais irregulares, cada um partido em anéis (as "placas")
  const N = 14 + Math.floor(rand() * 6);
  const angles = Array.from({ length: N }, (_, i) => ((i + (rand() - 0.5) * 0.7) / N) * Math.PI * 2);
  const sectors = angles.map(() => {
    const rings = [0.2, 0.46, 0.72, 0.98, 1.24, 1.55].map((k) => R * (k + (rand() - 0.5) * 0.2));
    return {
      rings,
      lift: rings.map(() => (rand() - 0.5) * 9),
      tilt: rings.map(() => 0.08 + rand() * 0.24),
      tone: rings.map(() => (rand() - 0.5) * 22),
      reach: R * (1.35 + rand() * 0.65), // até onde a rachadura radial avança
    };
  });
  const rimScale = Array.from({ length: N }, () => 0.82 + rand() * 0.36);

  const H = new Float32Array(S * S);
  const crack = new Float32Array(S * S);
  const tone = new Float32Array(S * S);
  const rad = new Float32Array(S * S);
  const TAU = Math.PI * 2;

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = y * S + x;
      const dx = x - mid;
      const dy = y - mid;
      const r0 = Math.hypot(dx, dy);
      if (r0 > R * 2.02) {
        rad[i] = 9;
        continue;
      }
      const r = r0 + n1(x / 22, y / 22) * 8 + n2(x / 7, y / 7) * 2.5;
      let th = Math.atan2(dy, dx) + n2(x / 26, y / 26) * 0.14;
      th = ((th % TAU) + TAU) % TAU;
      if (th >= angles[0] + TAU) th -= TAU;
      if (th < angles[0]) th += TAU;
      let k = N - 1;
      for (let s = 0; s < N; s++) {
        const a0 = angles[s];
        const a1 = s + 1 < N ? angles[s + 1] : angles[0] + TAU;
        if ((th >= a0 && th < a1) || (th + TAU >= a0 && th + TAU < a1)) {
          k = s;
          break;
        }
      }
      const sec = sectors[k];
      const a0 = angles[k];
      const a1 = k + 1 < N ? angles[k + 1] : angles[0] + TAU;
      let t = th;
      if (t < a0) t += TAU;
      const edge = Math.min(t - a0, a1 - t) * Math.max(8, r);
      let ring = 0;
      while (ring < sec.rings.length - 1 && r > sec.rings[ring]) ring++;
      let ringDist = 99;
      for (const rr of sec.rings) ringDist = Math.min(ringDist, Math.abs(r - rr));

      const blend = (t - a0) / (a1 - a0);
      const rimR = R * (rimScale[k] * (1 - blend) + rimScale[(k + 1) % N] * blend);
      const q = r / rimR;
      const depth = R * 0.5;
      let h = q < 1 ? -depth * (1 - q * q) : 0;
      h += R * 0.17 * Math.exp(-(((q - 1.06) / 0.17) ** 2));
      const active = 1 - smooth(1.2, 1.7, q);
      const inner = ring === 0 ? 0 : sec.rings[ring - 1];
      h += (sec.lift[ring] + (r - (inner + sec.rings[ring]) / 2) * sec.tilt[ring]) * active;
      h += n2(x / 4.5, y / 4.5) * 1.3 + n1(x / 11, y / 11) * 2.2 * active;

      const radialW = r < sec.reach ? 2.6 * (1 - smooth(R * 0.9, sec.reach, r)) + 0.8 : 0;
      const ringW = q < 1.4 ? 1.9 * active + 0.3 : 0;
      let c = 0;
      if (edge < radialW) c = 1 - edge / radialW;
      if (ringDist < ringW && ring < 6) c = Math.max(c, (1 - ringDist / ringW) * 0.9);
      h -= c * 7;

      H[i] = h;
      crack[i] = c;
      tone[i] = sec.tone[ring] * active;
      rad[i] = q;
    }
  }

  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const g = c.getContext('2d')!;
  const img = g.createImageData(S, S);
  const d = img.data;
  const L = { x: -0.52, y: -0.64, z: 0.56 };
  const depth = R * 0.5;

  for (let y = 1; y < S - 1; y++) {
    for (let x = 1; x < S - 1; x++) {
      const i = y * S + x;
      const q = rad[i];
      if (q >= 2) continue;
      const h = H[i];
      const nx = (H[i - 1] - H[i + 1]) * 0.55;
      const ny = (H[i - S] - H[i + S]) * 0.55;
      const len = Math.hypot(nx, ny, 1);
      const lambert = Math.max(0, (nx * L.x + ny * L.y + L.z) / len);
      // sombra projetada: marcha em direção à luz
      let shade = 1;
      if (q < 1.15) {
        for (let s = 3; s <= 33; s += 5) {
          const sx = x + Math.round(L.x * 1.55 * s);
          const sy = y + Math.round(L.y * 1.55 * s);
          if (sx < 0 || sy < 0) break;
          if (H[sy * S + sx] > h + s * 0.95) {
            shade = 0.5;
            break;
          }
        }
      }
      // camadas do solo conforme a profundidade
      const dk = Math.max(0, -h / depth);
      let cr: number;
      let cg: number;
      let cb: number;
      if (dk < 0.12) [cr, cg, cb] = [112, 92, 76];
      else if (dk < 0.34) [cr, cg, cb] = [132, 82, 54];
      else if (dk < 0.42) [cr, cg, cb] = [168, 122, 82];
      else if (dk < 0.66) [cr, cg, cb] = [96, 66, 52];
      else [cr, cg, cb] = [58, 46, 44];
      const tn = tone[i] + n1(x / 2.6, y / 2.6) * 13;
      const ao = 1 - smooth(0.25, 1.15, dk) * 0.72;
      const light = (0.28 + lambert * 1.12) * shade * ao;
      const k = crack[i];
      const p = i * 4;
      d[p] = Math.max(0, Math.min(255, (cr + tn) * light * (1 - k * 0.88)));
      d[p + 1] = Math.max(0, Math.min(255, (cg + tn) * light * (1 - k * 0.9)));
      d[p + 2] = Math.max(0, Math.min(255, (cb + tn) * light * (1 - k * 0.9)));
      // fora da borda só ficam rachaduras e terra espalhada
      const spread = 1 - smooth(1.14, 1.55, q + n1(x / 13, y / 13) * 0.16);
      const alpha = Math.max(spread, k * (1 - smooth(1.45, 1.98, q)));
      d[p + 3] = Math.round(alpha * 255);
    }
  }
  g.putImageData(img, 0, 0);

  // rochas arrancadas e torrões ao redor, com sombra própria
  const chunk = (x: number, y: number, s: number) => {
    const pts = Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * TAU + rand() * 0.6;
      const m = s * (0.6 + rand() * 0.6);
      return [Math.cos(a) * m, Math.sin(a) * m * 0.8];
    });
    const poly = (ox: number, oy: number, scale: number) => {
      g.beginPath();
      pts.forEach(([px, py], i) => (i ? g.lineTo(ox + px * scale, oy + py * scale) : g.moveTo(ox + px * scale, oy + py * scale)));
      g.closePath();
    };
    g.fillStyle = 'rgba(0,0,0,0.55)';
    poly(x + s * 0.5, y + s * 0.6, 1.05);
    g.fill();
    g.fillStyle = '#2e231e';
    poly(x, y, 1);
    g.fill();
    g.fillStyle = rand() < 0.5 ? '#806854' : '#6a5143';
    poly(x - s * 0.16, y - s * 0.22, 0.68);
    g.fill();
  };
  for (let i = 0; i < 80; i++) {
    const a = rand() * TAU;
    const dist = R * (1.02 + rand() * rand() * 0.82);
    chunk(mid + Math.cos(a) * dist, mid + Math.sin(a) * dist, 1.2 + rand() * rand() * 9);
  }
  for (let i = 0; i < 16; i++) {
    const a = rand() * TAU;
    const dist = R * rand() * 0.55;
    chunk(mid + Math.cos(a) * dist, mid + Math.sin(a) * dist, 1 + rand() * 4);
  }
  return c;
}

export function craterSprite(variant: number): HTMLCanvasElement {
  const v = Math.abs(Math.floor(variant)) % VARIANTS;
  return (cache[v] ??= build(v));
}

/** Gera as variações aos poucos (usado na tela de carregamento). */
export async function prewarmCraters(onStep?: (done: number, total: number) => void) {
  for (let v = 0; v < VARIANTS; v++) {
    craterSprite(v);
    onStep?.(v + 1, VARIANTS);
    await new Promise((r) => setTimeout(r, 30));
  }
}
