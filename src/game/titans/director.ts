// Sorteio controlado de chefes: pesos configuráveis, progressão e sem repetições.

import { NEW_TITANS, TitanDef, TITANS } from './defs';

export const DIRECTOR_CONFIG = {
  /** quantos chefes recentes ficam bloqueados */
  historyBlock: 4,
  /** onda mínima para cada nível de evolução (1..4) */
  tierMinWave: [1, 3, 5, 7],
  /** peso base de cada nível */
  tierWeights: [10, 7, 4.5, 1.6],
  /** chance de "evento rubro" (antecipa a versão vermelha) a partir da onda 4 */
  redEventChance: 0.05,
  redEventMinWave: 4,
  /** bônus de peso para os chefes novos */
  newBossBonus: 1.6,
  /** encontro errante: distância explorada e chance por segundo */
  roamDistance: 2800,
  roamChancePerSec: 0.035,
  roamMinWave: 3,
  omenSeconds: 5,
};

export interface Progress {
  wave: number;
  level: number;
  /** soma dos níveis de armas e poderes */
  gear: number;
}

export interface Encounter {
  def: TitanDef;
  tier: 1 | 2 | 3 | 4;
  redEvent: boolean;
}

export function progressionScore(p: Progress): number {
  return p.wave + Math.max(0, p.level - p.wave * 2) * 0.15 + Math.max(0, p.gear - p.wave - 2) * 0.12;
}

export function maxTierFor(p: Progress): number {
  const score = progressionScore(p);
  let max = 1;
  DIRECTOR_CONFIG.tierMinWave.forEach((w, i) => {
    if (score >= w) max = i + 1;
  });
  // equipamento sozinho nunca antecipa mais de um nível
  const byWave = DIRECTOR_CONFIG.tierMinWave.filter((w) => p.wave >= w).length;
  return Math.min(max, byWave + 1);
}

function weighted<T>(items: T[], weight: (t: T) => number, rand: () => number): T {
  const total = items.reduce((s, i) => s + weight(i), 0);
  let r = rand() * total;
  for (const i of items) {
    r -= weight(i);
    if (r <= 0) return i;
  }
  return items[items.length - 1];
}

export function rollEncounter(p: Progress, history: string[], rand: () => number): Encounter {
  const recent = history.slice(-DIRECTOR_CONFIG.historyBlock);
  let pool = TITANS.filter((t) => p.wave >= t.minWave && !recent.includes(t.id));
  if (!pool.length) pool = TITANS.filter((t) => p.wave >= t.minWave);
  // o chefe final da campanha é sempre um dos dois encontros supremos
  if (p.wave >= 10) pool = TITANS.filter((t) => t.id === 'deus_ruina' || t.id === 'draconis_abyssalis');
  const isNew = new Set(NEW_TITANS.map((t) => t.id));
  const def = weighted(pool, (t) => t.weight * (isNew.has(t.id) ? DIRECTOR_CONFIG.newBossBonus : 1), rand);

  const max = maxTierFor(p);
  const redEvent = p.wave >= DIRECTOR_CONFIG.redEventMinWave && rand() < DIRECTOR_CONFIG.redEventChance;
  if (redEvent) return { def, tier: 4, redEvent };
  const tiers = [1, 2, 3, 4].slice(0, max) as (1 | 2 | 3 | 4)[];
  // quanto mais avançado, mais os níveis altos pesam
  const tier = weighted(tiers, (t) => DIRECTOR_CONFIG.tierWeights[t - 1] * (t === max ? 1 + p.wave * 0.2 : 1), rand);
  return { def, tier, redEvent: false };
}
