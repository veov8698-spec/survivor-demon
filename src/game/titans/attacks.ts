// Biblioteca de ataques. Cada ataque declara preparação, janela de acerto, recuperação,
// alcance, dano, força, tipo de dano, reação no alvo e a forma física do golpe.

export type AttackClass = 'leve' | 'pesado' | 'especial' | 'distancia' | 'area';
export type DamageType = 'impacto' | 'corte' | 'perfurante' | 'corrosivo' | 'sombrio' | 'fogo';
/** reação física no jogador */
export type Reaction = 'recuo' | 'derrubado' | 'agarrado' | 'preso' | 'lento' | 'queimando';
export type Pose =
  | 'punch' | 'slam' | 'claw' | 'bite' | 'kick' | 'tail' | 'charge' | 'grab' | 'leap'
  | 'throw' | 'shoot' | 'beam' | 'roar' | 'cast' | 'spin' | 'burrow' | 'blink';

export type Pattern =
  // corpo a corpo (formas presas ao chefe)
  | { kind: 'cone'; reach: number; arc: number; hits?: number }
  | { kind: 'circle'; reach: number; offset: number; hits?: number }
  | { kind: 'ring'; speed: number; maxR: number; count?: number }
  | { kind: 'charge'; speed: number; width: number }
  | { kind: 'leap'; radius: number }
  | { kind: 'dive'; speed: number; width: number }
  | { kind: 'grab'; reach: number; arc: number }
  // distância
  | { kind: 'shots'; shot: ShotKind; count: number; spread: number; speed: number; volleys?: number; homing?: number }
  | { kind: 'lob'; shot: ShotKind; count: number; radius: number; scatter: number; flight: number }
  | { kind: 'beam'; length: number; width: number; sweep: number; count?: number }
  | { kind: 'line'; spikes: number; radius: number; lanes: number; fan: number }
  | { kind: 'rain'; count: number; radius: number; spread: number; stagger: number }
  | { kind: 'cage'; count: number; radius: number; dist: number }
  | { kind: 'blink'; reach: number; arc: number }
  | { kind: 'burrow'; radius: number }
  | { kind: 'pull'; radius: number; strength: number; blast: number }
  | { kind: 'summon'; count: number };

export type ShotKind = 'orb' | 'rock' | 'pillar' | 'spike' | 'blade' | 'web' | 'bile' | 'shard' | 'feather' | 'bone' | 'flesh';

export interface AttackDef {
  id: string;
  name: string;
  cls: AttackClass;
  pose: Pose;
  pattern: Pattern;
  /** faixa de distância (px, borda do chefe → jogador) em que a IA escolhe o golpe */
  range: [number, number];
  windup: number;
  active: number;
  recover: number;
  /** multiplicador do dano base */
  dmg: number;
  force: number;
  type: DamageType;
  reaction: Reaction;
  cd: number;
  /** abre cratera / destrói cenário (raio) */
  crater?: number;
}

type Opt = Partial<Pick<AttackDef, 'crater' | 'reaction' | 'cd' | 'active'>>;

const A = (
  id: string, name: string, cls: AttackClass, pose: Pose, pattern: Pattern, range: [number, number],
  windup: number, recover: number, dmg: number, force: number, type: DamageType, opt: Opt = {}
): AttackDef => ({
  id, name, cls, pose, pattern, range, windup, recover, dmg, force, type,
  active: opt.active ?? 0.25,
  reaction: opt.reaction ?? 'recuo',
  cd: opt.cd ?? (cls === 'leve' ? 1.6 : cls === 'pesado' ? 5 : cls === 'distancia' ? 4.5 : 8),
  crater: opt.crater,
});

const LIST: AttackDef[] = [
  // ---------- leves ----------
  A('soco', 'Soco', 'leve', 'punch', { kind: 'cone', reach: 80, arc: 1.3 }, [0, 70], 0.42, 0.4, 0.8, 320, 'impacto'),
  A('combo', 'Combo de Punhos', 'leve', 'punch', { kind: 'cone', reach: 85, arc: 1.4, hits: 3 }, [0, 70], 0.45, 0.6, 0.55, 220, 'impacto', { active: 0.75, cd: 3 }),
  A('garra', 'Talho de Garras', 'leve', 'claw', { kind: 'cone', reach: 100, arc: 2.2 }, [0, 85], 0.45, 0.45, 0.85, 260, 'corte'),
  A('mordida', 'Mordida', 'leve', 'bite', { kind: 'cone', reach: 78, arc: 1.1 }, [0, 65], 0.38, 0.5, 1.05, 240, 'perfurante'),
  A('chute', 'Chute', 'leve', 'kick', { kind: 'cone', reach: 75, arc: 1.2 }, [0, 60], 0.36, 0.45, 0.7, 620, 'impacto'),
  A('cauda', 'Varredura de Cauda', 'leve', 'tail', { kind: 'cone', reach: 120, arc: 4.6 }, [0, 100], 0.6, 0.55, 0.85, 480, 'impacto', { cd: 4 }),

  // ---------- pesados ----------
  A('punho', 'Punho Cataclísmico', 'pesado', 'punch', { kind: 'circle', reach: 72, offset: 80 }, [10, 120], 0.85, 0.8, 1.5, 560, 'impacto', { crater: 74, reaction: 'derrubado', cd: 4 }),
  A('duplo', 'Golpe dos Dois Braços', 'pesado', 'slam', { kind: 'circle', reach: 105, offset: 78 }, [0, 135], 1.05, 1.0, 1.75, 620, 'impacto', { crater: 110, reaction: 'derrubado' }),
  A('pisao', 'Pisão Sísmico', 'pesado', 'slam', { kind: 'circle', reach: 135, offset: 0 }, [0, 90], 0.9, 0.8, 1.35, 540, 'impacto', { crater: 96, reaction: 'derrubado' }),
  A('investida', 'Investida', 'pesado', 'charge', { kind: 'charge', speed: 620, width: 46 }, [110, 420], 0.8, 0.85, 1.4, 700, 'impacto', { active: 0.7, reaction: 'derrubado' }),
  A('agarrao', 'Agarrão e Arremesso', 'pesado', 'grab', { kind: 'grab', reach: 92, arc: 1.2 }, [0, 80], 0.7, 1.0, 1.3, 900, 'impacto', { reaction: 'agarrado', cd: 9 }),
  A('salto', 'Salto Esmagador', 'pesado', 'leap', { kind: 'leap', radius: 130 }, [130, 560], 0.75, 0.9, 1.7, 620, 'impacto', { active: 0.75, crater: 125, reaction: 'derrubado', cd: 8 }),
  A('mergulho', 'Mergulho Aéreo', 'pesado', 'leap', { kind: 'dive', speed: 760, width: 52 }, [120, 480], 0.85, 0.75, 1.45, 640, 'impacto', { active: 0.65, crater: 70, reaction: 'derrubado', cd: 7 }),
  A('asas', 'Golpe de Asas', 'pesado', 'spin', { kind: 'cone', reach: 150, arc: 3.6 }, [0, 120], 0.7, 0.6, 1.0, 900, 'corte', { cd: 6 }),

  // ---------- distância ----------
  A('raio', 'Raio Aniquilador', 'distancia', 'beam', { kind: 'beam', length: 760, width: 58, sweep: 0 }, [80, 600], 1.15, 0.8, 1.6, 420, 'sombrio', { active: 0.6, reaction: 'queimando', cd: 7 }),
  A('varredura', 'Raio Varredor', 'distancia', 'beam', { kind: 'beam', length: 680, width: 44, sweep: 1.7 }, [60, 520], 1.0, 0.9, 1.25, 340, 'fogo', { active: 1.3, reaction: 'queimando', cd: 10 }),
  A('orbes', 'Orbes de Energia', 'distancia', 'shoot', { kind: 'shots', shot: 'orb', count: 5, spread: 0.9, speed: 270 }, [90, 560], 0.65, 0.5, 0.8, 260, 'sombrio'),
  A('rajada', 'Rajada', 'distancia', 'shoot', { kind: 'shots', shot: 'orb', count: 3, spread: 0.3, speed: 390, volleys: 4 }, [110, 560], 0.6, 0.6, 0.55, 180, 'fogo', { active: 0.9 }),
  A('perseguidor', 'Almas Perseguidoras', 'distancia', 'cast', { kind: 'shots', shot: 'orb', count: 4, spread: 2.6, speed: 175, homing: 2.1 }, [60, 600], 0.8, 0.6, 0.75, 220, 'sombrio', { cd: 9 }),
  A('espinhos', 'Lança-Espinhos', 'distancia', 'shoot', { kind: 'shots', shot: 'spike', count: 7, spread: 1.1, speed: 440 }, [80, 520], 0.6, 0.55, 0.65, 200, 'perfurante'),
  A('laminas', 'Lâminas Espectrais', 'distancia', 'throw', { kind: 'shots', shot: 'blade', count: 3, spread: 0.8, speed: 380, volleys: 2 }, [90, 520], 0.7, 0.6, 0.8, 240, 'corte', { active: 0.5 }),
  A('penas', 'Leque de Penas', 'distancia', 'spin', { kind: 'shots', shot: 'feather', count: 11, spread: 2.2, speed: 320 }, [60, 500], 0.7, 0.55, 0.6, 180, 'perfurante'),
  A('rocha', 'Arremesso de Rocha', 'distancia', 'throw', { kind: 'lob', shot: 'rock', count: 1, radius: 82, scatter: 0, flight: 1.05 }, [120, 640], 0.85, 0.75, 1.45, 520, 'impacto', { crater: 74, reaction: 'derrubado' }),
  A('pedregulhos', 'Chuva de Pedregulhos', 'distancia', 'throw', { kind: 'lob', shot: 'rock', count: 4, radius: 60, scatter: 160, flight: 1.15 }, [80, 640], 0.95, 0.8, 1.0, 380, 'impacto', { crater: 52, cd: 8 }),
  A('estrutura', 'Arremesso de Ruína', 'distancia', 'throw', { kind: 'lob', shot: 'pillar', count: 2, radius: 118, scatter: 120, flight: 1.3 }, [120, 700], 1.2, 1.0, 1.75, 700, 'impacto', { crater: 112, reaction: 'derrubado', cd: 9 }),
  A('cuspe', 'Cuspe Corrosivo', 'distancia', 'shoot', { kind: 'lob', shot: 'bile', count: 3, radius: 58, scatter: 95, flight: 0.9 }, [70, 520], 0.65, 0.6, 0.6, 80, 'corrosivo', { reaction: 'lento' }),
  A('teia', 'Teia Aprisionadora', 'distancia', 'shoot', { kind: 'shots', shot: 'web', count: 3, spread: 0.5, speed: 340 }, [70, 500], 0.6, 0.45, 0.25, 0, 'corrosivo', { reaction: 'preso', cd: 8 }),
  A('vomito', 'Projéteis Orgânicos', 'distancia', 'shoot', { kind: 'shots', shot: 'flesh', count: 8, spread: 6.28, speed: 230, volleys: 2 }, [0, 480], 0.75, 0.6, 0.65, 200, 'corrosivo', { active: 0.45 }),

  // ---------- área e especiais ----------
  A('onda', 'Onda de Choque', 'area', 'slam', { kind: 'ring', speed: 330, maxR: 480 }, [0, 380], 1.0, 0.8, 1.05, 560, 'impacto', { active: 0.3, crater: 80, reaction: 'derrubado', cd: 9 }),
  A('ondas', 'Ondas Sucessivas', 'area', 'slam', { kind: 'ring', speed: 290, maxR: 560, count: 3 }, [0, 440], 1.15, 1.0, 0.9, 480, 'impacto', { active: 1.1, crater: 90, cd: 12 }),
  A('nova', 'Explosão de Energia', 'area', 'roar', { kind: 'circle', reach: 190, offset: 0 }, [0, 130], 1.2, 0.8, 1.6, 760, 'sombrio', { crater: 120, reaction: 'derrubado', cd: 11 }),
  A('chao', 'Espinhos do Chão', 'especial', 'cast', { kind: 'line', spikes: 9, radius: 42, lanes: 1, fan: 0 }, [60, 520], 0.6, 0.7, 1.15, 420, 'perfurante', { active: 0.8, crater: 26 }),
  A('tentaculos', 'Tentáculos Multidirecionais', 'especial', 'cast', { kind: 'line', spikes: 7, radius: 36, lanes: 6, fan: 6.28 }, [0, 340], 0.85, 0.75, 1.0, 420, 'impacto', { active: 0.7 }),
  A('raizes', 'Explosão de Raízes', 'especial', 'roar', { kind: 'rain', count: 9, radius: 62, spread: 260, stagger: 0.11 }, [0, 520], 0.8, 0.7, 1.1, 400, 'perfurante', { active: 1.0, crater: 40 }),
  A('tempestade', 'Tempestade de Fragmentos', 'area', 'roar', { kind: 'rain', count: 18, radius: 58, spread: 380, stagger: 0.13 }, [0, 700], 1.3, 1.1, 1.0, 380, 'impacto', { active: 2.3, crater: 46, cd: 15 }),
  A('cerco', 'Cerco do Olhar', 'area', 'cast', { kind: 'cage', count: 14, radius: 56, dist: 190 }, [0, 560], 0.7, 0.6, 1.3, 420, 'sombrio', { active: 0.4, cd: 12 }),
  A('teleporte', 'Salto Dimensional', 'especial', 'blink', { kind: 'blink', reach: 105, arc: 2.6 }, [90, 700], 0.9, 0.7, 1.25, 460, 'corte', { active: 0.3, cd: 8 }),
  A('emboscada', 'Emboscada Subterrânea', 'especial', 'burrow', { kind: 'burrow', radius: 112 }, [60, 700], 1.4, 0.9, 1.5, 640, 'impacto', { active: 0.3, crater: 90, reaction: 'derrubado', cd: 11 }),
  A('singularidade', 'Singularidade', 'especial', 'cast', { kind: 'pull', radius: 430, strength: 150, blast: 150 }, [0, 420], 0.6, 0.9, 1.6, 700, 'sombrio', { active: 1.8, crater: 100, cd: 14 }),
  A('invocar', 'Invocar Crias', 'especial', 'roar', { kind: 'summon', count: 5 }, [60, 700], 0.9, 0.7, 0, 0, 'sombrio', { cd: 14 }),
];

export const ATTACKS: Record<string, AttackDef> = Object.fromEntries(LIST.map((a) => [a.id, a]));
