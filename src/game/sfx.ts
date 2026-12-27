// Síntese offline de efeitos sonoros: cada som é renderizado uma vez em um AudioBuffer e reaproveitado.

export interface Layer {
  /** s = senoide, q = quadrada, w = serra, n = ruído */
  w: 's' | 'q' | 'w' | 'n';
  a: number;
  f0?: number;
  f1?: number;
  /** constante de decaimento em segundos */
  d: number;
  at?: number;
  /** ataque em segundos */
  atk?: number;
  /** passa-baixa / passa-alta do ruído (Hz, inicial → final) */
  lp?: [number, number];
  hp?: number;
  fm?: [number, number];
}

export interface Recipe {
  dur: number;
  drive?: number;
  room?: number;
  vol: number;
  layers: Layer[];
}

const n = (a: number, d: number, lp0: number, lp1: number, extra: Partial<Layer> = {}): Layer => ({ w: 'n', a, d, lp: [lp0, lp1], ...extra });
const s = (a: number, d: number, f0: number, f1: number, extra: Partial<Layer> = {}): Layer => ({ w: 's', a, d, f0, f1, ...extra });
const q = (a: number, d: number, f0: number, f1: number, extra: Partial<Layer> = {}): Layer => ({ w: 'q', a, d, f0, f1, ...extra });
const w = (a: number, d: number, f0: number, f1: number, extra: Partial<Layer> = {}): Layer => ({ w: 'w', a, d, f0, f1, ...extra });
const click = (a: number, at = 0): Layer => ({ w: 'n', a, d: 0.004, at, hp: 2500 });
const bell = (a: number, f: number, d: number, at = 0): Layer => s(a, d, f, f, { at, fm: [2.76, 1.4] });

export const RECIPES: Record<string, Recipe> = {
  // ---------- Armas ----------
  shotgun: { dur: 0.55, drive: 2.6, room: 0.3, vol: 0.55, layers: [click(1), s(1, 0.09, 150, 38), n(1, 0.07, 6000, 500), n(0.35, 0.18, 1400, 200), click(0.25, 0.3), click(0.3, 0.37)] },
  shotgun_fire: { dur: 0.6, drive: 2.4, room: 0.3, vol: 0.5, layers: [click(0.8), s(1, 0.08, 135, 40), n(1, 0.1, 5000, 700), n(0.5, 0.22, 2600, 500, { atk: 0.05 })] },
  cannon: { dur: 0.8, drive: 2.2, room: 0.4, vol: 0.6, layers: [click(0.8), s(1.2, 0.18, 98, 28), n(0.8, 0.09, 2600, 200), n(0.3, 0.2, 7000, 3000, { at: 0.07, hp: 1500, atk: 0.04 })] },
  rifle: { dur: 0.25, drive: 2.2, room: 0.2, vol: 0.3, layers: [click(1), s(0.8, 0.03, 220, 70), n(0.9, 0.028, 7000, 1200), q(0.1, 0.02, 1300, 500)] },
  revolver: { dur: 0.6, drive: 2.8, room: 0.45, vol: 0.45, layers: [click(1.2), s(1, 0.07, 190, 45), n(1, 0.05, 9000, 900), bell(0.12, 1900, 0.09, 0.01)] },
  minigun: { dur: 0.14, drive: 2, room: 0.1, vol: 0.22, layers: [click(0.8), s(0.8, 0.022, 170, 80), n(0.9, 0.018, 4200, 900)] },
  smg: { dur: 0.16, drive: 1.8, room: 0.15, vol: 0.22, layers: [click(1), s(0.6, 0.02, 320, 110), n(0.8, 0.02, 8000, 2000)] },
  sniper: { dur: 1.2, drive: 3, room: 0.65, vol: 0.6, layers: [click(1.4), s(1.1, 0.12, 170, 30), n(1.2, 0.05, 11000, 800), n(0.35, 0.3, 2000, 200)] },
  flame: { dur: 0.22, room: 0.05, vol: 0.13, layers: [n(1, 0.09, 1500, 700, { atk: 0.03 }), n(0.25, 0.05, 5000, 3000, { hp: 1800 })] },
  flame_heavy: { dur: 0.7, drive: 1.6, room: 0.2, vol: 0.45, layers: [s(0.8, 0.12, 100, 45), n(1, 0.22, 2400, 300, { atk: 0.02 }), w(0.25, 0.18, 90, 55)] },
  plasma: { dur: 0.5, drive: 1.5, room: 0.3, vol: 0.36, layers: [s(0.8, 0.12, 620, 90, { fm: [1.5, 4] }), s(0.7, 0.08, 120, 50), n(0.25, 0.07, 6000, 1000)] },
  bow: { dur: 0.3, room: 0.2, vol: 0.38, layers: [s(0.7, 0.05, 240, 95, { fm: [3.1, 1.2] }), n(0.6, 0.06, 5000, 1500, { hp: 900, atk: 0.012 }), click(0.5)] },
  acid: { dur: 0.4, room: 0.15, vol: 0.35, layers: [s(0.8, 0.07, 130, 420), s(0.5, 0.05, 250, 700, { at: 0.05 }), n(0.5, 0.1, 1800, 400)] },
  thunk: { dur: 0.35, drive: 1.6, room: 0.2, vol: 0.42, layers: [s(1, 0.06, 190, 60), n(0.6, 0.04, 1200, 300), bell(0.12, 520, 0.05)] },
  mortar: { dur: 0.6, drive: 2, room: 0.35, vol: 0.55, layers: [s(1.2, 0.11, 130, 36), n(0.7, 0.08, 900, 150), s(0.1, 0.25, 900, 420, { at: 0.08, atk: 0.1 })] },
  zap: { dur: 0.3, drive: 3, room: 0.2, vol: 0.28, layers: [w(0.5, 0.06, 1500, 180, { fm: [0.37, 9] }), n(0.7, 0.05, 10000, 3000, { hp: 2000 }), s(0.4, 0.04, 160, 70)] },
  thunder: { dur: 1.1, drive: 2.8, room: 0.55, vol: 0.55, layers: [click(1.2), n(1, 0.05, 11000, 2000), w(0.4, 0.07, 900, 80, { fm: [0.41, 8] }), s(1, 0.22, 75, 28), n(0.5, 0.3, 700, 90, { at: 0.06 })] },
  ice: { dur: 0.45, room: 0.4, vol: 0.3, layers: [bell(0.4, 2350, 0.08), bell(0.3, 3150, 0.06, 0.02), n(0.55, 0.05, 9000, 4000, { hp: 3000 }), s(0.4, 0.04, 200, 80)] },
  bone: { dur: 0.25, drive: 1.6, room: 0.2, vol: 0.34, layers: [bell(0.45, 640, 0.025), bell(0.3, 880, 0.02, 0.025), n(0.6, 0.02, 3000, 800), s(0.5, 0.03, 180, 80)] },
  blood: { dur: 0.35, drive: 2, room: 0.2, vol: 0.34, layers: [s(1, 0.06, 210, 55), n(0.8, 0.05, 2200, 250), s(0.3, 0.07, 500, 180, { fm: [0.5, 2] })] },
  void: { dur: 0.9, room: 0.6, vol: 0.4, layers: [s(0.8, 0.22, 80, 240, { fm: [2.01, 3], atk: 0.05 }), s(0.6, 0.2, 55, 35), n(0.2, 0.2, 800, 3000, { atk: 0.15 })] },
  apocalypse: { dur: 1.4, drive: 3, room: 0.55, vol: 0.65, layers: [click(1), s(1.4, 0.3, 85, 22), n(1, 0.16, 3500, 120), w(0.35, 0.25, 160, 40, { fm: [1.01, 2] })] },
  laser: { dur: 0.16, room: 0.1, vol: 0.14, layers: [w(0.4, 0.07, 880, 760, { fm: [1.5, 1.5], atk: 0.01 }), s(0.5, 0.07, 220, 210)] },
  laser_heavy: { dur: 0.2, room: 0.15, vol: 0.16, layers: [w(0.45, 0.09, 440, 400, { fm: [2.5, 2], atk: 0.01 }), s(0.7, 0.09, 110, 100), n(0.15, 0.06, 6000, 4000, { hp: 2500 })] },
  whoosh: { dur: 0.45, room: 0.25, vol: 0.34, layers: [n(1, 0.12, 600, 3500, { atk: 0.11, hp: 300 }), bell(0.14, 1250, 0.1, 0.04)] },
  saw: { dur: 0.45, drive: 2.5, room: 0.2, vol: 0.24, layers: [w(0.5, 0.14, 700, 520, { fm: [0.13, 6] }), n(0.4, 0.08, 8000, 3000, { hp: 2200 }), s(0.5, 0.04, 150, 70)] },
  horn: { dur: 0.8, drive: 1.6, room: 0.5, vol: 0.4, layers: [w(0.4, 0.22, 147, 139, { atk: 0.04 }), w(0.35, 0.22, 221, 208, { atk: 0.04 }), s(0.8, 0.14, 74, 62), n(0.3, 0.1, 1500, 500)] },
  needle: { dur: 0.12, room: 0.1, vol: 0.2, layers: [n(0.9, 0.012, 9000, 4000, { hp: 2800 }), s(0.35, 0.02, 1500, 650)] },
  rocket: { dur: 0.8, drive: 1.8, room: 0.3, vol: 0.42, layers: [s(0.8, 0.08, 120, 50), n(1, 0.28, 900, 4200, { atk: 0.09 }), w(0.14, 0.2, 180, 420)] },
  swarm: { dur: 0.35, room: 0.1, vol: 0.18, layers: [w(0.5, 0.12, 185, 240, { fm: [0.19, 7], atk: 0.03 }), w(0.35, 0.12, 196, 170, { atk: 0.03 })] },
  holy: { dur: 0.9, room: 0.6, vol: 0.34, layers: [bell(0.4, 784, 0.2), bell(0.3, 1175, 0.18, 0.015), s(0.7, 0.07, 160, 60), n(0.3, 0.06, 7000, 1500)] },
  heart: { dur: 0.5, drive: 2, room: 0.2, vol: 0.5, layers: [s(1.2, 0.06, 90, 40), s(1, 0.07, 75, 34, { at: 0.13 }), n(0.4, 0.05, 900, 200, { at: 0.13 })] },
  crystal: { dur: 0.45, room: 0.45, vol: 0.28, layers: [bell(0.4, 1760, 0.07), bell(0.3, 2640, 0.05, 0.03), n(0.5, 0.025, 10000, 5000, { hp: 3500 }), s(0.45, 0.03, 260, 110)] },
  clock: { dur: 0.6, room: 0.5, vol: 0.34, layers: [click(1), bell(0.35, 990, 0.09), click(0.7, 0.11), s(0.5, 0.15, 330, 82)] },

  // ---------- Chefes e combate orgânico ----------
  titan_roar: { dur: 1.5, drive: 3.4, room: 0.55, vol: 0.55, layers: [w(0.6, 0.5, 110, 55, { atk: 0.1, fm: [0.31, 4] }), w(0.4, 0.45, 74, 40, { atk: 0.14 }), n(0.6, 0.4, 1400, 250, { atk: 0.12 })] },
  colossal_roar: { dur: 2.4, drive: 3.8, room: 0.7, vol: 0.65, layers: [w(0.7, 0.9, 58, 31, { atk: 0.25, fm: [0.23, 3] }), s(1, 0.9, 42, 26, { atk: 0.2 }), n(0.5, 0.8, 700, 140, { atk: 0.3 })] },
  screech: { dur: 1.1, drive: 3, room: 0.6, vol: 0.4, layers: [w(0.4, 0.35, 1100, 420, { atk: 0.06, fm: [1.41, 5] }), n(0.6, 0.3, 7000, 2000, { hp: 1500, atk: 0.05 })] },
  death_roar: { dur: 2.6, drive: 3, room: 0.7, vol: 0.65, layers: [w(0.7, 1, 130, 28, { atk: 0.05, fm: [0.29, 4] }), n(0.7, 0.6, 1800, 90), s(1.2, 0.5, 60, 22, { at: 0.9 })] },
  titan_grunt: { dur: 0.45, drive: 2.6, room: 0.3, vol: 0.34, layers: [w(0.6, 0.12, 140, 70, { atk: 0.03, fm: [0.4, 3] }), n(0.3, 0.1, 900, 300)] },
  titan_charge: { dur: 0.9, drive: 1.6, room: 0.4, vol: 0.34, layers: [s(0.7, 0.5, 90, 480, { atk: 0.4, fm: [2.01, 2] }), n(0.3, 0.5, 600, 5000, { atk: 0.5 })] },
  titan_shot: { dur: 0.6, drive: 2.4, room: 0.3, vol: 0.34, layers: [s(1, 0.1, 340, 60, { fm: [1.5, 3] }), n(0.6, 0.08, 5000, 600)] },
  titan_blink: { dur: 0.7, room: 0.5, vol: 0.34, layers: [s(0.6, 0.15, 1400, 90, { fm: [2.7, 4] }), n(0.4, 0.2, 8000, 600, { hp: 500 })] },
  heavy_hit: { dur: 0.7, drive: 2.8, room: 0.35, vol: 0.55, layers: [click(0.8), s(1.4, 0.12, 82, 28), n(1, 0.08, 2000, 120)] },
  flesh_hit: { dur: 0.22, drive: 2, room: 0.12, vol: 0.28, layers: [n(1, 0.04, 1500, 220), s(0.8, 0.04, 140, 55), n(0.4, 0.05, 600, 1800, { at: 0.03 })] },
  armor_hit: { dur: 0.28, room: 0.3, vol: 0.24, layers: [click(1), bell(0.45, 1180, 0.05), bell(0.3, 1730, 0.035), n(0.3, 0.02, 9000, 5000, { hp: 3000 })] },
  bone_break: { dur: 0.45, drive: 2.6, room: 0.2, vol: 0.4, layers: [click(1.2), click(1, 0.05), click(0.8, 0.09), n(0.8, 0.03, 3800, 900), n(0.6, 0.05, 2200, 500, { at: 0.07 }), s(0.6, 0.05, 160, 60)] },
  bite: { dur: 0.35, drive: 2.4, room: 0.1, vol: 0.4, layers: [n(1, 0.05, 900, 2600, { atk: 0.03 }), click(1.2, 0.09), s(0.8, 0.04, 200, 60, { at: 0.09 }), n(0.7, 0.06, 1400, 200, { at: 0.1 })] },
  rumble: { dur: 2, drive: 2, room: 0.5, vol: 0.5, layers: [n(1, 0.9, 190, 70, { atk: 0.5 }), s(0.8, 0.8, 38, 30, { atk: 0.4 })] },
  heartbeat: { dur: 0.8, drive: 2, room: 0.3, vol: 0.55, layers: [s(1.3, 0.08, 70, 35), s(1, 0.09, 62, 30, { at: 0.22 })] },
  relic: { dur: 2, room: 0.75, vol: 0.4, layers: [s(1, 0.2, 80, 40), bell(0.35, 392, 0.45, 0.1), bell(0.35, 466, 0.45, 0.25), bell(0.35, 622, 0.5, 0.4), n(0.3, 0.6, 400, 6000, { atk: 0.6 })] },

  // ---------- Jogo ----------
  reload: { dur: 0.3, room: 0.15, vol: 0.3, layers: [click(0.8), bell(0.25, 430, 0.02), click(1, 0.14), s(0.5, 0.025, 220, 110, { at: 0.14 }), bell(0.2, 700, 0.025, 0.15)] },
  hit: { dur: 0.12, drive: 1.6, vol: 0.16, layers: [n(1, 0.018, 2600, 500), s(0.7, 0.022, 170, 70)] },
  kill: { dur: 0.3, drive: 2, room: 0.12, vol: 0.3, layers: [n(1, 0.05, 2200, 180), s(0.9, 0.05, 130, 45), n(0.4, 0.07, 900, 300, { at: 0.04 })] },
  xp: { dur: 0.18, room: 0.25, vol: 0.14, layers: [s(0.7, 0.04, 1320, 1330), s(0.4, 0.05, 1980, 1990, { at: 0.035 })] },
  xp_rare: { dur: 0.45, room: 0.4, vol: 0.22, layers: [bell(0.5, 880, 0.09), bell(0.45, 1320, 0.09, 0.06)] },
  dodge: { dur: 0.3, vol: 0.28, layers: [n(1, 0.09, 1200, 4500, { atk: 0.04, hp: 500 }), s(0.3, 0.05, 140, 70)] },
  hurt: { dur: 0.4, drive: 2.4, room: 0.15, vol: 0.5, layers: [s(1, 0.09, 120, 45), n(0.8, 0.05, 1600, 250), w(0.3, 0.1, 210, 130, { fm: [0.5, 2] })] },
  levelup: { dur: 1.1, room: 0.5, vol: 0.3, layers: [bell(0.5, 523, 0.2), bell(0.45, 659, 0.2, 0.09), bell(0.45, 784, 0.22, 0.18), bell(0.5, 1047, 0.35, 0.28)] },
  explosion: { dur: 1.3, drive: 2.6, room: 0.45, vol: 0.55, layers: [click(1), s(1.3, 0.2, 95, 24), n(1.1, 0.12, 4200, 160), n(0.5, 0.35, 500, 70), n(0.2, 0.25, 5000, 1500, { at: 0.08, hp: 1200 })] },
  vulto: { dur: 0.7, room: 0.35, vol: 0.32, layers: [n(1, 0.18, 300, 2400, { atk: 0.25, hp: 150 }), w(0.15, 0.2, 320, 150, { atk: 0.2, fm: [0.3, 3] })] },
  slam: { dur: 1.6, drive: 2.5, room: 0.6, vol: 0.65, layers: [s(1.5, 0.35, 70, 20), n(1, 0.18, 2500, 100), n(0.4, 0.4, 600, 80, { at: 0.05 })] },
  roar: { dur: 1.6, drive: 3.5, room: 0.55, vol: 0.5, layers: [w(0.6, 0.55, 92, 52, { atk: 0.15, fm: [0.27, 3] }), w(0.45, 0.5, 61, 44, { atk: 0.2, fm: [0.53, 2] }), n(0.5, 0.45, 900, 250, { atk: 0.2 })] },
  slice: { dur: 0.16, room: 0.1, vol: 0.16, layers: [n(0.9, 0.025, 9000, 3000, { hp: 2000 }), bell(0.2, 1500, 0.03)] },
  beacon: { dur: 1.4, room: 0.7, vol: 0.3, layers: [bell(0.45, 392, 0.4), bell(0.35, 587, 0.35, 0.18), s(0.35, 0.5, 98, 98, { atk: 0.2 })] },
  channel: { dur: 0.15, room: 0.25, vol: 0.14, layers: [bell(0.6, 660, 0.04)] },
  warning: { dur: 0.9, room: 0.5, vol: 0.3, layers: [w(0.35, 0.2, 196, 196, { atk: 0.03 }), w(0.3, 0.25, 185, 185, { at: 0.28, atk: 0.03 })] },
  chest_demonic: { dur: 1, room: 0.45, drive: 1.5, vol: 0.4, layers: [s(1, 0.08, 120, 50), n(0.6, 0.12, 1200, 300), bell(0.35, 523, 0.2, 0.14), bell(0.3, 784, 0.2, 0.22)] },
  chest_mystic: { dur: 1.3, room: 0.6, vol: 0.4, layers: [s(1, 0.08, 120, 50), bell(0.35, 440, 0.25, 0.08), bell(0.35, 554, 0.25, 0.18), bell(0.35, 659, 0.3, 0.28), bell(0.35, 880, 0.35, 0.38)] },
  chest_legendary: { dur: 1.8, room: 0.65, vol: 0.42, layers: [s(1.1, 0.14, 100, 40), n(0.4, 0.3, 300, 6000, { atk: 0.3 }), bell(0.35, 523, 0.3, 0.1), bell(0.35, 659, 0.3, 0.2), bell(0.35, 784, 0.3, 0.3), bell(0.4, 1047, 0.55, 0.42), bell(0.25, 1568, 0.5, 0.55)] },
  chest_celestial: { dur: 2.4, room: 0.75, vol: 0.42, layers: [s(1.2, 0.2, 90, 36), n(0.5, 0.5, 300, 9000, { atk: 0.5 }), bell(0.3, 587, 0.5, 0.1), bell(0.3, 740, 0.5, 0.22), bell(0.3, 880, 0.55, 0.34), bell(0.35, 1175, 0.6, 0.46), bell(0.3, 1480, 0.7, 0.6), bell(0.25, 2349, 0.8, 0.75)] },
};

export function renderRecipe(ctx: BaseAudioContext, recipe: Recipe): AudioBuffer {
  const sr = ctx.sampleRate;
  const len = Math.ceil(recipe.dur * sr);
  const buf = ctx.createBuffer(1, len, sr);
  const out = buf.getChannelData(0);

  for (const L of recipe.layers) {
    const start = Math.floor((L.at ?? 0) * sr);
    const end = Math.min(len, start + Math.ceil((L.d * 7 + (L.atk ?? 0)) * sr));
    let phase = 0;
    let lp = 0;
    let hpPrev = 0;
    let hpOut = 0;
    for (let i = start; i < end; i++) {
      const t = (i - start) / sr;
      const env = (L.atk && t < L.atk ? t / L.atk : Math.exp(-(t - (L.atk ?? 0)) / L.d)) * L.a;
      const k = Math.min(1, t / (L.d * 3));
      let v: number;
      if (L.w === 'n') {
        v = Math.random() * 2 - 1;
        if (L.lp) {
          const fc = L.lp[0] * Math.pow(L.lp[1] / L.lp[0], k);
          lp += (1 - Math.exp((-2 * Math.PI * fc) / sr)) * (v - lp);
          v = lp * 1.6;
        }
        if (L.hp) {
          const a = 1 / (1 + (2 * Math.PI * L.hp) / sr);
          hpOut = a * (hpOut + v - hpPrev);
          hpPrev = v;
          v = hpOut;
        }
      } else {
        const f = L.f0! * Math.pow(L.f1! / L.f0!, k);
        const mod = L.fm ? Math.sin(2 * Math.PI * f * L.fm[0] * t) * L.fm[1] * Math.exp(-t / L.d) : 0;
        phase += f / sr;
        const x = phase + mod / (2 * Math.PI);
        const frac = x - Math.floor(x);
        v = L.w === 's' ? Math.sin(2 * Math.PI * x) : L.w === 'q' ? (frac < 0.5 ? 0.7 : -0.7) : frac * 2 - 1;
      }
      out[i] += v * env;
    }
  }

  const drive = recipe.drive ?? 1;
  for (let i = 0; i < len; i++) out[i] = Math.tanh(out[i] * drive * 0.8);

  if (recipe.room) {
    // Reflexões curtas e abafadas: dão peso e espaço sem um convolver por tiro.
    const dry = out.slice();
    const taps = [0.029, 0.047, 0.071, 0.103, 0.149, 0.211];
    let damp = 0;
    for (let i = 0; i < len; i++) {
      let wet = 0;
      for (let j = 0; j < taps.length; j++) {
        const idx = i - Math.floor(taps[j] * sr);
        if (idx >= 0) wet += dry[idx] * Math.pow(0.72, j) * (j % 2 ? -1 : 1);
      }
      damp += 0.25 * (wet - damp);
      out[i] += damp * recipe.room;
    }
  }

  // Normaliza e aplica fade final para evitar estalos
  let peak = 0.001;
  for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(out[i]));
  const fade = Math.floor(sr * 0.02);
  for (let i = 0; i < len; i++) out[i] = (out[i] / peak) * 0.92 * Math.min(1, (len - i) / fade);
  return buf;
}
