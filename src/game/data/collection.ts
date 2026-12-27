// Coleção de 400 relíquias: 20 conjuntos (um por chefe) × 20 peças.

export type ColRarity = 'COMUM' | 'RARA' | 'ÉPICA' | 'LENDÁRIA';
export const COL_COLORS: Record<ColRarity, string> = { COMUM: '#a8a29e', RARA: '#38bdf8', ÉPICA: '#c084fc', LENDÁRIA: '#fbbf24' };

export interface ColRelic { id: number; set: number; piece: number; name: string; rarity: ColRarity; lore: string }
export interface ColSet { id: number; boss: string; name: string; of: string; color: string }

const SETS: [string, string, string, string][] = [
  ['colosso_costelas', 'Ossário', 'do Colosso', '#f5c98a'],
  ['aranha_abissal', 'Teia Negra', 'da Aranha Abissal', '#c084fc'],
  ['carrasco_sem_rosto', 'Patíbulo', 'do Carrasco', '#a78bfa'],
  ['devorador_carne', 'Banquete', 'do Devorador', '#fb7185'],
  ['anjo_deformado', 'Queda', 'do Anjo Deformado', '#e9d5ff'],
  ['rei_espinhos', 'Corte Podre', 'do Rei dos Espinhos', '#4ade80'],
  ['gigante_sem_pele', 'Carne Viva', 'do Gigante sem Pele', '#ef4444'],
  ['parasita', 'Infestação', 'do Parasita', '#a3e635'],
  ['observador', 'Vigília', 'do Observador', '#f472b6'],
  ['deus_ruina', 'Ruína', 'do Deus da Ruína', '#ff5a3d'],
  ['gulgoth_obeso', 'Gula', 'de Gulgoth', '#d6a06b'],
  ['azazel_serafim', 'Halo Caído', 'de Azazel', '#fde047'],
  ['malakor_dragao', 'Peste Alada', 'de Malakor', '#bef264'],
  ['karnex_colosso', 'Fornalha', 'de Karnex', '#fb923c'],
  ['vexora_matriarca', 'Ninhada', 'de Vexora', '#eab308'],
  ['morvath_ceifador', 'Colheita', 'de Morvath', '#2dd4bf'],
  ['ignis_rex_dragao', 'Magma', 'de Ignis-Rex', '#ff7a18'],
  ['belial_gula_eterna', 'Fome Eterna', 'de Belial', '#e879f9'],
  ['nyxaroth_cosmico', 'Vazio', 'de Nyxaroth', '#818cf8'],
  ['draconis_abyssalis', 'Império Abissal', 'de Draconis', '#a855f7'],
];

export const PIECES = ['Dente', 'Osso', 'Moeda', 'Anel', 'Frasco', 'Chave', 'Pena', 'Vela', 'Adaga', 'Amuleto',
  'Olho', 'Pergaminho', 'Cálice', 'Máscara', 'Ampulheta', 'Crânio', 'Coração', 'Grimório', 'Coroa', 'Cetro'];

const LORE = [
  'Ainda está morno quando você o segura.',
  'Sussurra o nome de quem o carregou antes.',
  'Ninguém lembra quem o enterrou.',
  'Treme quando o céu fica vermelho.',
  'Cheira a fumaça de uma cidade que não existe mais.',
  'Foi arrancado durante a última caçada.',
  'Pesa mais à noite.',
];

export const COL_SETS: ColSet[] = SETS.map(([boss, name, of, color], id) => ({ id, boss, name, of, color }));

export const rarityOfPiece = (p: number): ColRarity => (p < 10 ? 'COMUM' : p < 15 ? 'RARA' : p < 18 ? 'ÉPICA' : 'LENDÁRIA');

export const COLLECTION: ColRelic[] = COL_SETS.flatMap((s) =>
  PIECES.map((piece, p) => ({
    id: s.id * 20 + p,
    set: s.id,
    piece: p,
    name: `${piece} ${s.of}`,
    rarity: rarityOfPiece(p),
    lore: LORE[(s.id * 3 + p) % LORE.length],
  }))
);

// desenhos de cada tipo de peça (viewBox 48x48)
const SHAPES = [
  'M14 8h20c2 10-4 14-6 32-4-6-2-14-4-14s0 8-4 14C18 22 12 18 14 8z',
  'M10 14a5 5 0 1 1 7-4l17 17a5 5 0 1 1 4 7 5 5 0 1 1-7 4L14 21a5 5 0 1 1-4-7z',
  'M24 6a18 18 0 1 1 0 36 18 18 0 0 1 0-36zm0 8l-4 10 4 10 4-10z',
  'M24 14a14 14 0 1 1 0 28 14 14 0 0 1 0-28zm0 6a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM24 3l7 7-7 6-7-6z',
  'M19 5h10v5h-2v8c14 6 14 24-3 24S7 24 21 18v-8h-2z',
  'M16 6a10 10 0 0 1 5 19v3h8v5h-8v3h6v5h-6v2h-6V25A10 10 0 0 1 16 6zm0 6a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  'M40 6C22 8 10 20 10 34l-5 8 4 2 5-8c16 0 26-12 26-30zM14 34L32 14z',
  'M24 3c8 8 4 14 0 14s-8-6 0-14zM17 20h14v22H17zM12 42h24v4H12z',
  'M24 2l7 10-3 20h9v5H27v9h-6v-9H11v-5h9l-3-20z',
  'M12 4l12 14L36 4l3 2-12 17a12 12 0 1 1-6 0L9 6zM24 29l-4 6 4 6 4-6z',
  'M3 24C12 10 36 10 45 24 36 38 12 38 3 24zm21-8a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm0 4l2 4-2 4-2-4z',
  'M10 6h26a5 5 0 0 1 0 10h-2v26H12a5 5 0 0 1-5-5h21V11H10zm4 12h10v3H14zm0 7h10v3H14z',
  'M9 6h30c0 12-6 18-12 19v12h8v5H13v-5h8V25C15 24 9 18 9 6z',
  'M7 8q17-8 34 0 2 28-17 36Q5 36 7 8zm7 12q5 5 10 0-5-6-10 0zm10 0q5 5 10 0-5-6-10 0zM17 32q7 6 14 0z',
  'M11 4h26v5h-3c0 9-7 12-7 15s7 6 7 15h3v5H11v-5h3c0-9 7-12 7-15s-7-6-7-15h-3z',
  'M24 4c11 0 19 8 19 18 0 6-3 10-7 12v8H12v-8c-4-2-7-6-7-12C5 12 13 4 24 4zm-8 16a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm16 0a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
  'M24 43C8 32 3 24 6 15s14-9 18 0c4-9 15-9 18 0s-2 17-18 28zM21 4h6l-1 10h-4z',
  'M9 6q7-4 15 2 8-6 15-2v34q-8-4-15 2-7-6-15-2zm15 9l-6 9 6 9 6-9z',
  'M5 12l10 9 9-15 9 15 10-9-4 24H9zM9 39h30v5H9z',
  'M24 2a9 9 0 0 1 4 17l-1 2h5v4h-5l-1 21h-4l-1-21h-5v-4h5l-1-2a9 9 0 0 1 4-17zm0 5l-4 4 4 4 4-4z',
];

const iconCache = new Map<number, string>();
export function relicIcon(id: number): string {
  let url = iconCache.get(id);
  if (url) return url;
  const r = COLLECTION[id];
  const set = COL_SETS[r.set];
  const rim = COL_COLORS[r.rarity];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="48" height="48"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="${set.color}"/><stop offset="1" stop-color="#2a1420"/></linearGradient></defs><path d="${SHAPES[r.piece]}" fill="url(#g)" fill-rule="evenodd" stroke="${rim}" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
  url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  iconCache.set(id, url);
  return url;
}

/** Sorteia uma relíquia; prioriza as que faltam. */
export function rollRelic(owned: Set<number>, set?: number, rng: () => number = Math.random): number {
  const x = rng();
  const rarity: ColRarity = x < 0.62 ? 'COMUM' : x < 0.85 ? 'RARA' : x < 0.95 ? 'ÉPICA' : 'LENDÁRIA';
  let pool = COLLECTION.filter((r) => r.rarity === rarity && (set === undefined || r.set === set));
  const missing = pool.filter((r) => !owned.has(r.id));
  if (missing.length && rng() < 0.85) pool = missing;
  return pool[Math.floor(rng() * pool.length)].id;
}

/** Bônus permanente: +1% de dano a cada 10 peças, +2% e +10 de vida por conjunto completo. */
export function collectionBonus(ids: number[] = []) {
  const have = new Set(ids);
  const sets = COL_SETS.filter((s) => PIECES.every((_, p) => have.has(s.id * 20 + p))).length;
  return { sets, damage: Math.floor(have.size / 10) * 0.01 + sets * 0.02, hp: sets * 10 };
}
