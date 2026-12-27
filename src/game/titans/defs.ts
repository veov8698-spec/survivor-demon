// Os 20 chefes: os 10 originais (sprites reaproveitados) e os 10 novos (esqueletos procedurais).

import { WAVE_BOSSES } from '../bosses/bossCatalog';

export type Rig =
  | 'sprite' | 'costelas' | 'aranha' | 'carrasco' | 'devorador' | 'anjo'
  | 'espinhos' | 'sempele' | 'parasita' | 'observador' | 'ruina';

export type Entrance = 'terra' | 'ceu' | 'sombra' | 'estrutura' | 'teia' | 'fenda' | 'carne' | 'planar' | 'ossos' | 'ruina';

export interface TitanDef {
  id: string;
  name: string;
  epithet: string;
  quote: string;
  omen: string;
  color: string;
  rig: Rig;
  entrance: Entrance;
  radius: number;
  /** altura visual aproximada em px (hitboxes e efeitos) */
  height: number;
  hpMod: number;
  speed: number;
  flying?: boolean;
  minWave: number;
  weight: number;
  /** ataques liberados em cada um dos quatro níveis (cumulativos) */
  tiers: [string[], string[], string[], string[]];
  /** índice no catálogo original, para reaproveitar o sprite */
  legacyWave?: number;
  /** esferas orbitantes dos chefes originais */
  orbs?: { count: number; color: string };
}

type NewDef = Omit<TitanDef, 'weight' | 'hpMod'> & { hpMod?: number; weight?: number };
const N = (d: NewDef): TitanDef => ({ hpMod: 1, weight: 10, ...d });

export const NEW_TITANS: TitanDef[] = [
  N({ id: 'colosso_costelas', name: 'O COLOSSO DAS COSTELAS', epithet: 'OSSÁRIO QUE CAMINHA', quote: 'Algo enorme range sob a terra...', omen: 'O chão treme e ossos sobem à superfície', color: '#f5c98a', rig: 'costelas', entrance: 'terra', radius: 62, height: 190, hpMod: 1.15, speed: 78, minWave: 1,
    tiers: [['soco', 'punho', 'rocha'], ['duplo', 'investida', 'onda'], ['pedregulhos', 'salto'], ['ondas', 'combo']] }),
  N({ id: 'aranha_abissal', name: 'A ARANHA ABISSAL', epithet: 'TECELÃ DO SEM-FUNDO', quote: 'Fios negros descem da escuridão acima de você.', omen: 'Teias brotam entre as ruínas', color: '#c084fc', rig: 'aranha', entrance: 'teia', radius: 60, height: 120, hpMod: 0.9, speed: 140, minWave: 1,
    tiers: [['mordida', 'investida', 'teia'], ['espinhos', 'emboscada'], ['invocar', 'salto'], ['tentaculos', 'vomito']] }),
  N({ id: 'carrasco_sem_rosto', name: 'O CARRASCO SEM ROSTO', epithet: 'A MÃO LONGA', quote: 'Onde deveria haver um rosto, só há silêncio.', omen: 'As sombras se alongam na direção errada', color: '#a78bfa', rig: 'carrasco', entrance: 'sombra', radius: 46, height: 220, speed: 96, minWave: 2,
    tiers: [['soco', 'agarrao', 'punho'], ['investida', 'laminas'], ['raio', 'teleporte'], ['combo', 'perseguidor']] }),
  N({ id: 'devorador_carne', name: 'O DEVORADOR DE CARNE', epithet: 'MANDÍBULA SEM FIM', quote: 'Você ouve mastigar antes de ver qualquer coisa.', omen: 'Cheiro de carne podre toma o ar', color: '#84cc16', rig: 'devorador', entrance: 'carne', radius: 66, height: 140, hpMod: 1.2, speed: 84, minWave: 2,
    tiers: [['mordida', 'soco', 'cuspe'], ['investida', 'nova'], ['salto', 'vomito'], ['singularidade', 'agarrao']] }),
  N({ id: 'anjo_deformado', name: 'O ANJO DEFORMADO', epithet: 'MUITOS BRAÇOS, NENHUMA GRAÇA', quote: 'Um coro desafinado ecoa do céu partido.', omen: 'Penas cinzentas caem do céu', color: '#fde68a', rig: 'anjo', entrance: 'planar', radius: 48, height: 180, hpMod: 0.95, speed: 110, flying: true, minWave: 3,
    tiers: [['orbes', 'asas', 'mergulho'], ['penas', 'onda'], ['raio', 'tempestade'], ['varredura', 'perseguidor']] }),
  N({ id: 'rei_espinhos', name: 'O REI DOS ESPINHOS', epithet: 'COROA DE RAÍZES', quote: 'As raízes se erguem para saudar o seu rei.', omen: 'Raízes rompem o solo ao redor', color: '#4ade80', rig: 'espinhos', entrance: 'estrutura', radius: 56, height: 170, hpMod: 1.1, speed: 80, minWave: 3,
    tiers: [['garra', 'chao', 'espinhos'], ['investida', 'raizes'], ['tentaculos', 'cauda'], ['cerco', 'ondas']] }),
  N({ id: 'gigante_sem_pele', name: 'O GIGANTE SEM PELE', epithet: 'FÚRIA EM CARNE VIVA', quote: 'Cada passo dele deixa o chão vermelho.', omen: 'Passos colossais sacodem as pedras', color: '#f87171', rig: 'sempele', entrance: 'terra', radius: 62, height: 200, hpMod: 1.25, speed: 90, minWave: 4,
    tiers: [['soco', 'pisao', 'agarrao'], ['rocha', 'duplo'], ['salto', 'onda'], ['combo', 'estrutura']] }),
  N({ id: 'parasita', name: 'O PARASITA', epithet: 'CARNE QUE MUDA DE FORMA', quote: 'A massa pulsa, rasga-se e escolhe uma nova forma.', omen: 'Algo se move por baixo da sua pele... ou do chão', color: '#f472b6', rig: 'parasita', entrance: 'carne', radius: 54, height: 130, speed: 104, minWave: 4,
    tiers: [['tentaculos', 'mordida', 'vomito'], ['investida', 'cuspe'], ['emboscada', 'garra'], ['invocar', 'nova']] }),
  N({ id: 'observador', name: 'O OBSERVADOR', epithet: 'CEM OLHOS ABERTOS', quote: 'Ele já estava olhando para você há muito tempo.', omen: 'Olhos se abrem na escuridão ao redor', color: '#22d3ee', rig: 'observador', entrance: 'fenda', radius: 40, height: 230, hpMod: 0.85, speed: 92, minWave: 5,
    tiers: [['raio', 'teleporte', 'orbes'], ['investida', 'nova'], ['varredura', 'cerco'], ['perseguidor', 'singularidade']] }),
  N({ id: 'deus_ruina', name: 'O DEUS DA RUÍNA', epithet: 'O FIM DE TODAS AS COISAS', quote: 'O mundo se parte para que ele possa ficar de pé.', omen: 'O céu se racha. Algo divino e terrível desce', color: '#fb7185', rig: 'ruina', entrance: 'ruina', radius: 86, height: 280, hpMod: 1.6, speed: 68, minWave: 8, weight: 6,
    tiers: [['punho', 'pisao', 'estrutura', 'raio'], ['duplo', 'tempestade'], ['ondas', 'varredura'], ['nova', 'cerco', 'salto']] }),
];

const LEGACY: Record<string, { entrance: Entrance; omen: string; tiers: TitanDef['tiers'] }> = {
  gulgoth_obeso: { entrance: 'terra', omen: 'A terra borbulha e afunda', tiers: [['mordida', 'pisao', 'cuspe'], ['investida', 'onda'], ['vomito', 'salto'], ['singularidade', 'invocar']] },
  azazel_serafim: { entrance: 'planar', omen: 'Luz profana corta as nuvens', tiers: [['penas', 'orbes', 'asas'], ['mergulho', 'teleporte'], ['raio', 'cerco'], ['varredura', 'tempestade']] },
  malakor_dragao: { entrance: 'planar', omen: 'Um bater de asas apaga as brasas', tiers: [['orbes', 'mordida', 'mergulho'], ['rajada', 'cauda'], ['varredura', 'onda'], ['tempestade', 'perseguidor']] },
  karnex_colosso: { entrance: 'estrutura', omen: 'Pistões e metal rangem ao longe', tiers: [['punho', 'rocha', 'soco'], ['investida', 'pisao'], ['rajada', 'estrutura'], ['ondas', 'raio']] },
  vexora_matriarca: { entrance: 'carne', omen: 'Casulos pulsam pelo chão', tiers: [['garra', 'cuspe', 'invocar'], ['teia', 'tentaculos'], ['emboscada', 'vomito'], ['singularidade', 'raizes']] },
  morvath_ceifador: { entrance: 'sombra', omen: 'O ar esfria e as sombras cochicham', tiers: [['garra', 'laminas', 'teleporte'], ['agarrao', 'perseguidor'], ['cerco', 'mergulho'], ['singularidade', 'raio']] },
  ignis_rex_dragao: { entrance: 'planar', omen: 'O céu ferve e cinzas caem', tiers: [['rajada', 'mordida', 'mergulho'], ['cauda', 'varredura'], ['pedregulhos', 'nova'], ['tempestade', 'raio']] },
  belial_gula_eterna: { entrance: 'terra', omen: 'A fome de algo imenso racha o solo', tiers: [['mordida', 'pisao', 'cuspe'], ['agarrao', 'vomito', 'onda'], ['salto', 'invocar'], ['singularidade', 'ondas']] },
  nyxaroth_cosmico: { entrance: 'fenda', omen: 'A realidade trinca como vidro', tiers: [['orbes', 'teleporte', 'penas'], ['cerco', 'perseguidor'], ['raio', 'singularidade'], ['tempestade', 'varredura']] },
  draconis_abyssalis: { entrance: 'ruina', omen: 'O imperador do abismo desperta', tiers: [['orbes', 'mordida', 'mergulho', 'cauda'], ['varredura', 'onda'], ['tempestade', 'raio'], ['ondas', 'singularidade', 'cerco']] },
};

export const LEGACY_TITANS: TitanDef[] = WAVE_BOSSES.map((b) => ({
  id: b.id,
  name: b.name,
  epithet: b.epithet,
  quote: b.cutsceneQuote,
  color: b.cutsceneColor,
  rig: 'sprite' as const,
  radius: b.radius,
  height: Math.round(95 * b.scale),
  hpMod: 1,
  speed: Math.round(120 * b.speedMult),
  flying: b.isFlying,
  minWave: b.wave,
  weight: 8,
  legacyWave: b.wave,
  orbs: { count: b.orbitingOrbs, color: b.orbColor },
  ...LEGACY[b.id],
}));

export const TITANS: TitanDef[] = [...NEW_TITANS, ...LEGACY_TITANS];
export const getTitan = (id: string): TitanDef => TITANS.find((t) => t.id === id) ?? TITANS[0];

export interface TierConfig {
  tier: 1 | 2 | 3 | 4;
  name: string;
  hp: number;
  dmg: number;
  speed: number;
  cooldown: number;
  scale: number;
  color?: string;
}

export const TIERS: TierConfig[] = [
  { tier: 1, name: 'ORIGINAL', hp: 1, dmg: 1, speed: 1, cooldown: 1, scale: 1 },
  { tier: 2, name: 'EVOLUÍDO', hp: 1.4, dmg: 1.15, speed: 1.09, cooldown: 0.85, scale: 1.07 },
  { tier: 3, name: 'ABOMINÁVEL', hp: 1.9, dmg: 1.3, speed: 1.16, cooldown: 0.74, scale: 1.15 },
  { tier: 4, name: 'VERMELHO', hp: 2.6, dmg: 1.5, speed: 1.3, cooldown: 0.58, scale: 1.24, color: '#ff1f2d' },
];

export function attacksFor(def: TitanDef, tier: number): string[] {
  return def.tiers.slice(0, Math.max(1, Math.min(4, tier))).flat();
}
