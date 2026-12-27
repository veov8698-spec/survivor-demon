import { WEAPONS } from './data/weapons';
import { BiomeId, CreatureDefinition, PowerId, SuitDefinition } from './types';

// Todos os sprites são arte nova, pré-recortada por scripts/process-art.mjs e embutida no build.
const ART = import.meta.glob(['../assets/art/*.webp', '../assets/v3/tb_*.webp', '../assets/v3/bw_*.webp', '../assets/v4/*.webp'], {
  eager: true, query: '?inline', import: 'default',
}) as Record<string, string>;

export function artUrl(name: string): string {
  return ART[`../assets/art/${name}.webp`] ?? ART[`../assets/v3/${name}.webp`] ?? ART[`../assets/v4/${name}.webp`] ?? '';
}

export type UiFrameKind = 'portrait' | 'weapon' | 'power' | 'crest';
export type PowerIconKey = PowerId | 'steam_dash' | 'soul_elixir';

export interface RealisticTerrainBank {
  forestFloor: HTMLCanvasElement;
  gothicStone: HTMLCanvasElement;
  steampunkIron: HTMLCanvasElement;
  volcanicBasalt: HTMLCanvasElement;
}

export interface HunterRunAnimSet {
  idle: HTMLCanvasElement;
  run: HTMLCanvasElement[];
}

const images = new Map<string, HTMLCanvasElement>();
let loaded = false;
let loading = false;
const listeners = new Set<() => void>();
const tintedCache = new Map<string, HTMLCanvasElement>();
const outlinedCache = new Map<string, HTMLCanvasElement>();
const MAX_TINT_CACHE = 520;
const MAX_OUTLINE_CACHE = 900;

function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

export function preloadAllAtlases(): void {
  if (loaded || loading) return;
  loading = true;
  Promise.all(
    Object.entries(ART).map(
      ([path, url]) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => {
            const c = makeCanvas(img.width, img.height);
            c.getContext('2d')!.drawImage(img, 0, 0);
            images.set(path.slice(path.lastIndexOf('/') + 1, -5), c);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = url;
        })
    )
  ).then(() => {
    loaded = true;
    loading = false;
    listeners.forEach((cb) => cb());
  });
}

export function onAtlasReady(cb: () => void): () => void {
  if (loaded) cb();
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function isAtlasReady(): boolean {
  return loaded;
}

export function getArt(name: string): HTMLCanvasElement | null {
  return images.get(name) ?? null;
}

export function getRealisticTerrainBank(): RealisticTerrainBank | null {
  if (!loaded) return null;
  return {
    forestFloor: images.get('terrain_0')!,
    gothicStone: images.get('terrain_1')!,
    steampunkIron: images.get('terrain_2')!,
    volcanicBasalt: images.get('terrain_3')!,
  };
}

export function getAtlasGroundTile(): HTMLCanvasElement | null {
  return getArt('terrain_0');
}

const WEAPON_INDEX_MAP: Record<string, number> = Object.fromEntries(WEAPONS.map((w, i) => [w.id, i]));

const UNARMED_ARCHETYPE_MAP: Record<string, { row: number; tint?: string; tintAlpha?: number }> = {
  cacador_enferrujado: { row: 0 },
  executor_infernal: { row: 0, tint: '#dc2626', tintAlpha: 0.24 },
  vagabundo_inferno: { row: 0, tint: '#ea580c', tintAlpha: 0.2 },
  peregrino_caos: { row: 0, tint: '#9333ea', tintAlpha: 0.28 },

  guardiao_sangue: { row: 1 },
  sombra_vermelha: { row: 1, tint: '#7f1d1d', tintAlpha: 0.2 },
  senhor_abismo: { row: 1, tint: '#7e22ce', tintAlpha: 0.32 },
  demonio_mecanico: { row: 1, tint: '#b91c1c', tintAlpha: 0.28 },

  soldado_apocaliptico: { row: 2 },
  maquina_guerra: { row: 2, tint: '#b45309', tintAlpha: 0.16 },
  engenheiro_trevas: { row: 2, tint: '#d97706', tintAlpha: 0.22 },
  cacador_eletrico: { row: 2, tint: '#0284c7', tintAlpha: 0.3 },
  conquistador_sombrio: { row: 2, tint: '#991b1b', tintAlpha: 0.24 },
  guerreiro_demoniaco: { row: 2, tint: '#ea580c', tintAlpha: 0.26 },

  cavaleiro_ossos: { row: 3 },
  sacerdote_morte: { row: 3, tint: '#475569', tintAlpha: 0.18 },
  exterminador_biologico: { row: 3, tint: '#65a30d', tintAlpha: 0.3 },
  senhor_peste: { row: 3, tint: '#4d7c0f', tintAlpha: 0.28 },
  cacador_celestial: { row: 3, tint: '#facc15', tintAlpha: 0.26 },
  cacador_almas: { row: 3, tint: '#06b6d4', tintAlpha: 0.3 },
};

function pickCreatureRowIndex(def: CreatureDefinition, isBoss: boolean): number {
  if (isBoss) return 7; // Colossal Horned Demon Boss
  if (def.category === 'flying') {
    if (def.family === 'sky_parasite' || def.family === 'wraith_spitter' || def.traits.hasSpines) {
      return 5; // Skeletal Gargoyle / Abyssal Winged Fiend
    }
    return 4; // Flying Winged Skinwalker Bat Demon
  }
  if (def.ai === 'ranged' || def.ai === 'summoner' || def.traits.hasTentacles) {
    return 6; // Cursed Tentacle Cultist Horror
  }
  if (def.category === 'large') {
    return 3; // Large Hulking Horned Brute
  }
  if (def.category === 'small') {
    return 0; // Small Fast Crawler Ghoul
  }
  // Medium creatures split between classic bloodied Skinwalker (1) and skeletal/toxic bio-horror (2)
  if (def.family === 'skinwalker' || def.family === 'hell_soldier' || def.family === 'corrupted_hunter') {
    return 1;
  }
  return 2;
}

/**
 * Applies a subtle cached palette tint overlay so all 200 creature variants keep crisp Nano Banana
 * pixel art shading while visually reflecting toxic, infernal, bone, cursed, or abyssal variants.
 */
function getTintedSprite(
  base: HTMLCanvasElement,
  cacheKey: string,
  tintColor: string,
  alpha: number
): HTMLCanvasElement {
  if (alpha <= 0.02) return base;
  const existing = tintedCache.get(cacheKey);
  if (existing) return existing;

  if (tintedCache.size >= MAX_TINT_CACHE) {
    const oldest = tintedCache.keys().next().value;
    if (oldest) tintedCache.delete(oldest);
  }

  const out = makeCanvas(base.width, base.height);
  const ctx = out.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(base, 0, 0);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = alpha;
  ctx.fillStyle = tintColor;
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;

  tintedCache.set(cacheKey, out);
  return out;
}

function parseHexRgb(hex: string): [number, number, number] {
  const c = hex.replace('#', '');
  const n = parseInt(c.length === 3 ? c.split('').map((x) => x + x).join('') : c, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Generates a cached crisp silhouette contour + directional rim-light & luminance boost
 * around any character or creature sprite so actors NEVER blend invisibly into dark terrain!
 */
export function getOutlinedSprite(
  base: HTMLCanvasElement,
  cacheKey: string,
  rimHex: string,
  options: { brightnessBoost?: number; rimAlpha?: number; darkOuter?: boolean } = {}
): HTMLCanvasElement {
  const existing = outlinedCache.get(cacheKey);
  if (existing) return existing;

  if (outlinedCache.size >= MAX_OUTLINE_CACHE) {
    const oldest = outlinedCache.keys().next().value;
    if (oldest) outlinedCache.delete(oldest);
  }

  const pad = 2;
  const w = base.width + pad * 2;
  const h = base.height + pad * 2;
  const out = makeCanvas(w, h);
  const ctx = out.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(base, pad, pad);

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const origAlpha = new Uint8Array(w * h);
  const boost = options.brightnessBoost ?? 1.0;

  // 1. Copy alpha mask & optionally lift dark-creature contrast/brightness against ground
  for (let i = 0; i < w * h; i++) {
    const p = i * 4;
    origAlpha[i] = d[p + 3];
    if (boost > 1.01 && d[p + 3] > 24) {
      d[p] = Math.min(255, Math.round(d[p] * boost + 9));
      d[p + 1] = Math.min(255, Math.round(d[p + 1] * boost + 7));
      d[p + 2] = Math.min(255, Math.round(d[p + 2] * boost + 7));
    }
  }

  const [rr, rg, rb] = parseHexRgb(rimHex);
  const rimAlpha = Math.round(Math.max(0, Math.min(1, options.rimAlpha ?? 0.85)) * 255);
  const darkOuter = options.darkOuter !== false;

  // 2. Single-pass 8-neighbor silhouette rim (luminous rim on 1px halo, crisp dark ink anchor on 2px halo)
  for (let y = 1; y < h - 1; y++) {
    const row = y * w;
    for (let x = 1; x < w - 1; x++) {
      const idx = row + x;
      if (origAlpha[idx] > 24) continue;

      const near1 =
        origAlpha[idx - 1] > 24 ||
        origAlpha[idx + 1] > 24 ||
        origAlpha[idx - w] > 24 ||
        origAlpha[idx + w] > 24;

      if (near1) {
        // Directional emphasis: upper & side edges glow crisper like moonlight/rim lighting
        const topOrSide = origAlpha[idx + w] > 24 || origAlpha[idx + 1] > 24 || origAlpha[idx - 1] > 24;
        const p = idx * 4;
        d[p] = rr;
        d[p + 1] = rg;
        d[p + 2] = rb;
        d[p + 3] = topOrSide ? rimAlpha : Math.round(rimAlpha * 0.72);
        continue;
      }

      if (darkOuter) {
        const nearDiag =
          origAlpha[idx - w - 1] > 24 ||
          origAlpha[idx - w + 1] > 24 ||
          origAlpha[idx + w - 1] > 24 ||
          origAlpha[idx + w + 1] > 24;
        if (nearDiag) {
          const p = idx * 4;
          d[p] = 8;
          d[p + 1] = 6;
          d[p + 2] = 10;
          d[p + 3] = 210;
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  outlinedCache.set(cacheKey, out);
  return out;
}


const unarmedCache = new Map<string, HunterRunAnimSet>();
let hunterSkin = 'kael';
export const getHunterSkinId = () => hunterSkin;

/** Troca o visual do caçador ('' volta ao traje). Limpa os quadros em cache. */
export function setHunterSkin(id: string) {
  if (id === hunterSkin) return;
  hunterSkin = id;
  unarmedCache.clear();
  for (const key of [...outlinedCache.keys()]) if (key.startsWith('h_')) outlinedCache.delete(key);
}

export function getAtlasHunterUnarmedAnim(suit: SuitDefinition): HunterRunAnimSet | null {
  if (!loaded) return null;
  const cached = unarmedCache.get(suit.id);
  if (cached) return cached;
  const cfg = UNARMED_ARCHETYPE_MAP[suit.id] ?? { row: 0 };
  const frame = (i: number) => {
    const skinned = hunterSkin ? images.get(`skin_${hunterSkin}_${i}`) : undefined;
    if (skinned) return skinned;
    const src = images.get(`hunter_${cfg.row}_${i}`)!;
    return cfg.tint && cfg.tintAlpha ? getTintedSprite(src, `hunter:${suit.id}:${i}`, cfg.tint, cfg.tintAlpha) : src;
  };
  const run = [frame(0), frame(1), frame(2), frame(3)];
  const set: HunterRunAnimSet = { idle: run[1], run };
  unarmedCache.set(suit.id, set);
  return set;
}

export function getUiFrameDataUrl(_kind: UiFrameKind): string | null {
  return null;
}

export function getPowerIconUrl(key: PowerIconKey): string | null {
  return artUrl(`icon_${key}`) || null;
}

export function getAtlasEpicChest(tier: 'demonic' | 'legendary', open: boolean): HTMLCanvasElement | null {
  const art = tier === 'legendary' ? 2 : 0;
  return getArt(`chest_${art}_${open ? 1 : 0}`);
}

export function getAtlasWeaponSprite(weaponId: string): HTMLCanvasElement | null {
  return getArt(weaponId.startsWith('dark_') ? `dw_${weaponId.slice(5)}` : weaponId.startsWith('boss_') ? `bw_${weaponId.slice(5)}` : `weapon_${WEAPON_INDEX_MAP[weaponId] ?? 0}`);
}

export function getAtlasCreatureFrame(
  def: CreatureDefinition,
  isAttacking: boolean,
  frame2: 0 | 1,
  isBoss: boolean
): HTMLCanvasElement | null {
  if (!loaded) return null;
  const row = pickCreatureRowIndex(def, isBoss);
  const sheet = row < 4 ? 'ground' : 'flying';
  const col = (isAttacking ? 2 : 0) + frame2;
  const base = images.get(`${sheet}_${row % 4}_${col}`)!;

  // Variação de paleta entre as 200 criaturas
  const variant = (def.id - 1) % 10;
  const colored =
    variant === 0 || isBoss
      ? base
      : getTintedSprite(base, `ct:${row}:${col}:${def.palette.accent}:${variant}`, def.palette.accent, variant % 3 === 1 ? 0.14 : 0.22);
  // Contorno discreto para separar a silhueta do chão escuro
  return getOutlinedSprite(colored, `col:${row}:${col}:${variant}:${def.palette.accent}`, '#a8323a', {
    brightnessBoost: 1.08,
    rimAlpha: 0.5,
    darkOuter: true,
  });
}

export function getAtlasBossSprite(
  archetype: string,
  frame: number,
  tintHex?: string,
  glowHex = '#fbbf24'
): HTMLCanvasElement | null {
  if (!loaded) return null;
  const row = archetype.startsWith('dragon') ? 0 : archetype === 'seraphim' ? 1 : archetype.startsWith('reaper') ? 2 : 3;
  const col = ((Math.floor(frame) % 4) + 4) % 4;
  const base = images.get(`boss_${row}_${col}`)!;
  const tinted = tintHex ? getTintedSprite(base, `boss-t:${row}:${col}:${tintHex}`, tintHex, 0.18) : base;
  return getOutlinedSprite(tinted, `boss-ol:${row}:${col}:${tintHex ?? '-'}:${glowHex}`, glowHex, {
    brightnessBoost: 1.08,
    rimAlpha: 0.6,
    darkOuter: true,
  });
}

export function getAtlasSceneryProp(
  biomeId: BiomeId,
  kind: 'bio_tree' | 'buried_rock' | 'ribcage' | 'altar' | 'torch' | 'ruin_pillar' | 'destructible',
  variant: number,
  destructibleType?: 'crate' | 'barrel' | 'chest'
): HTMLCanvasElement | null {
  if (!loaded) return null;
  // Índices na folha de cenários (5x5)
  const TREES: Record<BiomeId, number[]> = {
    bio_forest: [0, 4, 1],
    blood_swamp: [4, 2, 0],
    demon_graveyard: [12, 1, 0, 11],
    steampunk_ruins: [17, 18, 16],
    flesh_woods: [2, 2, 0],
    corpse_plains: [1, 0, 14],
    infernal_lava: [3, 8, 6],
    infestation_craters: [2, 8, 3],
  };
  const ROCKS: Record<BiomeId, number[]> = {
    bio_forest: [5, 5, 7],
    blood_swamp: [5, 7, 10],
    demon_graveyard: [7, 11, 5],
    steampunk_ruins: [18, 14, 19],
    flesh_woods: [7, 10, 9],
    corpse_plains: [7, 14, 9],
    infernal_lava: [6, 8, 6],
    infestation_craters: [6, 7, 9],
  };
  const PILLARS: Record<BiomeId, number[]> = {
    bio_forest: [11, 13],
    blood_swamp: [13, 9],
    demon_graveyard: [12, 11],
    steampunk_ruins: [17, 18],
    flesh_woods: [13, 9],
    corpse_plains: [11, 14],
    infernal_lava: [13, 8],
    infestation_craters: [13, 9],
  };
  const pick = (list: number[]) => getArt(`prop_${list[Math.abs(variant) % list.length]}`);
  switch (kind) {
    case 'bio_tree':
      return pick(TREES[biomeId]);
    case 'buried_rock':
      return pick(ROCKS[biomeId]);
    case 'ribcage':
      return pick(biomeId === 'steampunk_ruins' ? [17, 14] : [10, 9, 10]);
    case 'ruin_pillar':
    case 'altar':
      return pick(PILLARS[biomeId]);
    case 'torch':
      return getArt(
        biomeId === 'demon_graveyard' || biomeId === 'steampunk_ruins' || biomeId === 'corpse_plains'
          ? 'prop_16'
          : 'prop_15'
      );
    case 'destructible':
      return getArt(destructibleType === 'chest' ? 'prop_21' : destructibleType === 'barrel' ? 'prop_19' : 'prop_20');
  }
}
