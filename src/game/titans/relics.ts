// Poder passivo que vem embutido na arma de cada chefe (ativo enquanto a arma estiver equipada).

export type RelicStat =
  | 'damageMult' | 'fireRateMult' | 'armor' | 'moveSpeed' | 'critChance' | 'lifesteal'
  | 'areaMult' | 'bonusProjectiles' | 'bonusPierce' | 'maxHp' | 'pickupRadius';

export type ProcKind = 'quake' | 'bolt' | 'thorns' | 'revive' | 'frost' | 'drain' | 'dashblast' | 'meteor' | 'beam' | 'nova';

export interface RelicDef {
  boss: string;
  id: string;
  name: string;
  icon: string;
  desc: string;
  stats?: Partial<Record<RelicStat, number>>;
  proc?: { kind: ProcKind; every: number; power: number };
}

const R = (boss: string, id: string, icon: string, name: string, desc: string, rest: Pick<RelicDef, 'stats' | 'proc'>): RelicDef => ({
  boss, id, icon, name, desc, ...rest,
});

export const RELICS: RelicDef[] = [
  R('colosso_costelas', 'costela_colossal', '🦴', 'Costela do Colosso', 'A cada 6s o chão explode em um tremor que abre crateras ao seu redor.', { proc: { kind: 'quake', every: 6, power: 90 }, stats: { armor: 3 } }),
  R('aranha_abissal', 'glandula_abissal', '🕷️', 'Glândula Abissal', 'A cada 5s teias congelantes prendem os inimigos próximos.', { proc: { kind: 'frost', every: 5, power: 30 }, stats: { moveSpeed: 22 } }),
  R('carrasco_sem_rosto', 'mascara_vazia', '🎭', 'Máscara sem Rosto', 'Um feixe sombrio executa o inimigo mais próximo a cada 4s.', { proc: { kind: 'beam', every: 4, power: 160 }, stats: { critChance: 0.1 } }),
  R('devorador_carne', 'presa_devoradora', '🦷', 'Presa do Devorador', 'Cada abate devolve vida. Sua fome nunca termina.', { proc: { kind: 'drain', every: 0, power: 2.2 }, stats: { maxHp: 30 } }),
  R('anjo_deformado', 'pena_partida', '🪶', 'Pena do Anjo Partido', 'Morreu? Levante-se uma vez com 60% de vida e uma explosão sagrada.', { proc: { kind: 'revive', every: 0, power: 0.6 }, stats: { bonusProjectiles: 1 } }),
  R('rei_espinhos', 'coroa_espinhos', '👑', 'Coroa de Espinhos', 'Ao ser ferido, raízes explodem e dilaceram tudo ao redor.', { proc: { kind: 'thorns', every: 1.2, power: 140 }, stats: { armor: 4 } }),
  R('gigante_sem_pele', 'coracao_cru', '🫀', 'Coração em Carne Viva', 'Dano brutal e vida máxima muito maior.', { stats: { damageMult: 0.28, maxHp: 50 } }),
  R('parasita', 'larva_simbionte', '🪱', 'Larva Simbionte', 'O parasita atira junto: +1 projétil, +1 perfuração e cadência.', { stats: { bonusProjectiles: 1, bonusPierce: 1, fireRateMult: 0.15 } }),
  R('observador', 'olho_eterno', '👁️', 'Olho Eterno', 'Relâmpagos do olhar caçam 3 inimigos a cada 3s.', { proc: { kind: 'bolt', every: 3, power: 70 }, stats: { pickupRadius: 80 } }),
  R('deus_ruina', 'fragmento_ruina', '☄️', 'Fragmento da Ruína', 'Meteoros da ruína caem sobre os inimigos a cada 5s.', { proc: { kind: 'meteor', every: 5, power: 190 }, stats: { damageMult: 0.15, areaMult: 0.2 } }),
  R('gulgoth_obeso', 'estomago_gulgoth', '🍖', 'Bile de Gulgoth', 'Sua esquiva deixa uma detonação corrosiva para trás.', { proc: { kind: 'dashblast', every: 1.4, power: 110 } }),
  R('azazel_serafim', 'halo_azazel', '😇', 'Halo Caído', 'Uma nova de luz profana explode a cada 7s.', { proc: { kind: 'nova', every: 7, power: 130 } }),
  R('malakor_dragao', 'escama_malakor', '🐉', 'Escama de Malakor', 'Armadura de dragão e críticos mais frequentes.', { stats: { armor: 6, critChance: 0.08 } }),
  R('karnex_colosso', 'pistao_karnex', '⚙️', 'Pistão de Karnex', 'Cadência mecânica acelerada.', { stats: { fireRateMult: 0.32 } }),
  R('vexora_matriarca', 'ovo_vexora', '🥚', 'Ovo da Matriarca', 'Roubo de vida em todos os seus golpes.', { stats: { lifesteal: 0.05, maxHp: 20 } }),
  R('morvath_ceifador', 'foice_morvath', '🌙', 'Lâmina de Morvath', 'Projéteis atravessam mais corpos e ferem mais.', { stats: { bonusPierce: 3, damageMult: 0.12 } }),
  R('ignis_rex_dragao', 'brasa_ignis', '🔥', 'Brasa de Ignis-Rex', 'Uma chuva de magma cai a cada 6s.', { proc: { kind: 'meteor', every: 6, power: 150 }, stats: { areaMult: 0.15 } }),
  R('belial_gula_eterna', 'fome_belial', '🩸', 'Fome de Belial', 'Abates curam e o alcance de coleta dispara.', { proc: { kind: 'drain', every: 0, power: 1.5 }, stats: { pickupRadius: 140, damageMult: 0.1 } }),
  R('nyxaroth_cosmico', 'nucleo_nyx', '🌌', 'Núcleo Cósmico', 'Novas gravitacionais frequentes e área ampliada.', { proc: { kind: 'nova', every: 5, power: 110 }, stats: { areaMult: 0.25 } }),
  R('draconis_abyssalis', 'alma_draconis', '💠', 'Alma do Imperador', 'Poder dracônico: dano, cadência e relâmpagos.', { proc: { kind: 'bolt', every: 2.5, power: 120 }, stats: { damageMult: 0.22, fireRateMult: 0.18 } }),
];

export type RelicRarity = 'LENDÁRIO' | 'MÍSTICO' | 'RUBRO';

export const RARITY_INFO: Record<RelicRarity, { color: string; mult: number }> = {
  LENDÁRIO: { color: '#fbbf24', mult: 1 },
  MÍSTICO: { color: '#c084fc', mult: 1.3 },
  RUBRO: { color: '#ff3040', mult: 1.75 },
};

export function rarityForTier(tier: number): RelicRarity {
  return tier >= 4 ? 'RUBRO' : tier === 3 ? 'MÍSTICO' : 'LENDÁRIO';
}

export const relicForBoss = (boss: string) => RELICS.find((r) => r.boss === boss) ?? RELICS[0];
export const relicById = (id: string) => RELICS.find((r) => r.id === id) ?? RELICS[0];

export interface HeldRelic {
  id: string;
  rarity: RelicRarity;
  awakened: boolean;
  potency: number;
}

/** Arma de chefe no chão esperando decisão (arsenal cheio). */
export interface WeaponOffer {
  weaponId: string;
  level: number;
  bossId: string;
}

/** Valores de atributo já escalados pela potência (inteiros para projéteis). */
export function scaledStats(def: RelicDef, potency: number): Partial<Record<RelicStat, number>> {
  const out: Partial<Record<RelicStat, number>> = {};
  for (const [k, v] of Object.entries(def.stats ?? {}) as [RelicStat, number][]) {
    out[k] = k === 'bonusProjectiles' || k === 'bonusPierce' ? Math.round(v * Math.min(1.6, potency)) : v * potency;
  }
  return out;
}
