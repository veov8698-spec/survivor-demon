// 16 relíquias profanas. Cada porcentagem é a chance REAL por evento:
// drop = por abate · map = por aparição no chão · chest = por relicário aberto · boss = por chefe morto.

export type RelicSource = 'drop' | 'map' | 'chest' | 'boss';
export type RelicStat =
  | 'maxHp' | 'damageMult' | 'fireRateMult' | 'reloadMult' | 'moveSpeed' | 'armor' | 'critChance'
  | 'lifesteal' | 'pickupRadius' | 'bonusProjectiles' | 'bonusPierce' | 'areaMult' | 'rangeMult' | 'soulMult' | 'skillHaste';

export interface ProfaneRelic {
  id: number;
  name: string;
  color: string;
  desc: string;
  stats: Partial<Record<RelicStat, number>>;
  chance: Record<RelicSource, number>;
}

export const RELIC_TIERS = { comum: '#a8a29e', rara: '#38bdf8', épica: '#c084fc', lendária: '#fbbf24' } as const;
type Tier = keyof typeof RELIC_TIERS;

const CHANCES: Record<Tier, Record<RelicSource, number>> = {
  comum: { drop: 0.12, map: 11, chest: 6, boss: 7 },
  rara: { drop: 0.07, map: 6, chest: 4, boss: 7 },
  épica: { drop: 0.03, map: 3, chest: 2.5, boss: 6 },
  lendária: { drop: 0.01, map: 1, chest: 1, boss: 4 },
};

export const RARITY_OF: Tier[] = [
  'lendária', 'épica', 'rara', 'épica', // coração, coroa, ampulheta, pena
  'rara', 'rara', 'comum', 'épica', // olho, cálice, anel, lanterna
  'lendária', 'comum', 'épica', 'comum', // grimório, presa, espelho, vela
  'comum', 'rara', 'lendária', 'comum', // chave, adaga, máscara, runa
];

const DATA: [string, string, ProfaneRelic['stats']][] = [
  ['Coração do Abismo', '+60 de vida e +12% de dano', { maxHp: 60, damageMult: 0.12 }],
  ['Coroa de Chifres', '+22% de dano', { damageMult: 0.22 }],
  ['Ampulheta Rubra', 'Habilidade recarrega 25% mais rápido', { skillHaste: 0.25 }],
  ['Pena do Caído', '+14% de velocidade', { moveSpeed: 30 }],
  ['Olho Engarrafado', '+12% de chance crítica', { critChance: 0.12 }],
  ['Cálice Sangrento', '+4% de roubo de vida', { lifesteal: 0.04 }],
  ['Anel do Sepulcro', '+4 de armadura', { armor: 4 }],
  ['Lanterna de Almas', '+40% de almas e coleta ampliada', { soulMult: 0.4, pickupRadius: 40 }],
  ['Grimório Selado', '+1 projétil em todas as armas', { bonusProjectiles: 1 }],
  ['Presa do Lobo', '+12% de cadência', { fireRateMult: 0.12 }],
  ['Espelho Partido', '+2 de perfuração', { bonusPierce: 2 }],
  ['Vela de Ossos', '+20% de área das explosões', { areaMult: 0.2 }],
  ['Chave Enferrujada', 'Coleta muito ampliada', { pickupRadius: 70 }],
  ['Adaga de Obsidiana', '+10% de dano e +6% crítico', { damageMult: 0.1, critChance: 0.06 }],
  ['Máscara de Marfim', '+30 de vida, +3 de armadura e +10% de cadência', { maxHp: 30, armor: 3, fireRateMult: 0.1 }],
  ['Runa Gélida', '+25% de recarga e +12% de alcance', { reloadMult: 0.25, rangeMult: 0.12 }],
];

export const PROFANE_RELICS: ProfaneRelic[] = DATA.map(([name, desc, stats], id) => ({
  id, name, desc, stats, color: RELIC_TIERS[RARITY_OF[id]], chance: CHANCES[RARITY_OF[id]],
}));

export const sourceTotal = (s: RelicSource) => PROFANE_RELICS.reduce((n, r) => n + r.chance[s], 0);

/**
 * Sorteia uma relíquia para o evento. Retorna null se nada caiu.
 * `roll` vai de 0 a 1. Se a soma da fonte passar de 100%, ela é normalizada.
 */
export function rollProfane(source: RelicSource, roll: number = Math.random()): ProfaneRelic | null {
  let x = roll * Math.max(100, sourceTotal(source));
  for (const r of PROFANE_RELICS) {
    x -= r.chance[source];
    if (x < 0) return r;
  }
  return null;
}

/** Chance efetiva por evento, já normalizada (é a que aparece na tela). */
export const effectiveChance = (r: ProfaneRelic, s: RelicSource) => (r.chance[s] * 100) / Math.max(100, sourceTotal(s));
