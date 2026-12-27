// Caçadores v4/v5: corrida (6 quadros), idle respirando (4 quadros) e pouso na entrada (4 quadros);
// a arma equipada é encaixada diretamente na mão com rotação de mira.
import HANDS from '../assets/v4/hands.json';
import { getArt, getAtlasWeaponSprite, getOutlinedSprite } from './spriteAtlas';
import type { HunterAnimState, WeaponDefinition } from './types';

export const RUN_FRAMES = 6;
export const IDLE_FRAMES = 4;
export const LAND_FRAMES = 4;
const FALLBACK_IDLE_FRAME = 2;

export interface HunterDrawOpts {
  x: number;
  y: number;
  scale?: number;
  anim: HunterAnimState;
  gaitPhase: number;
  idleTime: number;
  facingRight: boolean;
  aimAngle?: number;
  recoilOffset?: number;
  reloadProgress?: number;
  /** Progresso 0..1 da animação de pouso na entrada do mapa (0=impacto agachado -> 1=levantando). */
  landProgress?: number;
  weapon?: WeaponDefinition | null;
  hitFlash?: boolean;
  squashX?: number;
  squashY?: number;
}

/** comprimento da arma em relação à altura do caçador */
const LENGTH: Record<WeaponDefinition['silhouette'], number> = {
  pistol: 0.36, shotgun: 0.66, rifle: 0.7, heavy: 0.72, launcher: 0.7, organic: 0.68,
};

const flashCache = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
function whiteOf(src: HTMLCanvasElement) {
  let c = flashCache.get(src);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const g = c.getContext('2d')!;
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = '#fff1e6';
  g.fillRect(0, 0, c.width, c.height);
  flashCache.set(src, c);
  return c;
}

const HANDS_MAP = HANDS as unknown as Record<string, number[][]>;

function resolveFrame(id: string, o: HunterDrawOpts): {
  artKey: string;
  base: HTMLCanvasElement;
  hand: number[];
  hasDedicatedIdle: boolean;
  isAirOrLand: boolean;
} | null {
  // 1. Entrada no mapa: queda no feixe ('airdrop') e pouso/levantar ('land')
  if (o.anim === 'airdrop' || o.anim === 'land') {
    const landIdx =
      o.anim === 'airdrop'
        ? 0
        : Math.min(LAND_FRAMES - 1, 1 + Math.floor(Math.max(0, Math.min(0.999, o.landProgress ?? 0)) * (LAND_FRAMES - 1)));
    const landKey = `hunter_${id}_land_${landIdx}`;
    const landBase = getArt(landKey);
    if (landBase) {
      const hand = HANDS_MAP[`${id}_land`]?.[landIdx] ?? HANDS_MAP[id]?.[FALLBACK_IDLE_FRAME] ?? [0.7, 0.48];
      return { artKey: landKey, base: landBase, hand, hasDedicatedIdle: true, isAirOrLand: true };
    }
  }

  // 2. Corrida / caminhada / esquiva (6 quadros reais)
  const moving = o.anim === 'run' || o.anim === 'walk' || o.anim === 'dodge';
  if (moving) {
    const frame = Math.floor(Math.abs(o.gaitPhase) * 0.7) % RUN_FRAMES;
    const key = `hunter_${id}_${frame}`;
    const base = getArt(key);
    if (!base) return null;
    const hand = HANDS_MAP[id]?.[frame] ?? [0.7, 0.48];
    return { artKey: key, base, hand, hasDedicatedIdle: false, isAirOrLand: false };
  }

  // 3. Parado / recarga / tiro parado / poder: usa ciclo Idle respirando (4 quadros ping-pong) se existir
  const pingPong = [0, 1, 2, 3, 2, 1];
  const idleIdx = pingPong[Math.floor(Math.max(0, o.idleTime) * 4.2) % pingPong.length];
  const idleKey = `hunter_${id}_idle_${idleIdx}`;
  const idleBase = getArt(idleKey);
  if (idleBase) {
    const hand = HANDS_MAP[`${id}_idle`]?.[idleIdx] ?? HANDS_MAP[id]?.[FALLBACK_IDLE_FRAME] ?? [0.7, 0.48];
    return { artKey: idleKey, base: idleBase, hand, hasDedicatedIdle: true, isAirOrLand: false };
  }

  // Fallback seguro enquanto algum caçador ainda não tem folha idle/land dedicada
  const key = `hunter_${id}_${FALLBACK_IDLE_FRAME}`;
  const base = getArt(key);
  if (!base) return null;
  const hand = HANDS_MAP[id]?.[FALLBACK_IDLE_FRAME] ?? [0.7, 0.48];
  return { artKey: key, base, hand, hasDedicatedIdle: false, isAirOrLand: o.anim === 'airdrop' || o.anim === 'land' };
}

export function drawHunterSprite(ctx: CanvasRenderingContext2D, id: string, o: HunterDrawOpts): boolean {
  const resolved = resolveFrame(id, o);
  if (!resolved) return false;
  const { artKey, base, hand, hasDedicatedIdle, isAirOrLand } = resolved;
  const moving = o.anim === 'run' || o.anim === 'walk' || o.anim === 'dodge';

  const spr = getOutlinedSprite(base, `h_${artKey}`, '#e7b9a0', { rimAlpha: 0.55, brightnessBoost: 1.08 });
  const H = 43 * (o.scale ?? 1.65);
  const k = H / base.height;
  const W = base.width * k;
  const [hx, hy] = hand;
  const handX = (hx - 0.5) * W;
  const handY = -(1 - hy) * H;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.translate(o.x, o.y);
  ctx.scale((o.facingRight ? 1 : -1) * (o.squashX ?? 1), o.squashY ?? 1);
  if (o.anim === 'death') {
    ctx.translate(0, -6);
    ctx.rotate(-Math.PI * 0.47);
  } else if (!isAirOrLand) {
    if (!moving && !hasDedicatedIdle) ctx.scale(1, 1 + Math.sin(o.idleTime * 2.6) * 0.015);
    if (moving) ctx.rotate(o.anim === 'dodge' ? 0.28 : 0.03);
    if (o.anim === 'hurt') ctx.rotate(-0.14);
  }
  const body = () => ctx.drawImage(spr, -W / 2 - 2 * k, -H - 2 * k, spr.width * k, spr.height * k);
  body();

  const art = o.weapon && o.anim !== 'death' ? getAtlasWeaponSprite(o.weapon.id) : null;
  if (art && o.weapon) {
    let pitch = 0;
    if (o.aimAngle !== undefined && !isAirOrLand) {
      pitch = o.facingRight ? o.aimAngle : Math.PI - o.aimAngle;
      pitch = Math.atan2(Math.sin(pitch), Math.cos(pitch));
      pitch = Math.max(-1.05, Math.min(1.05, pitch));
    } else if (o.anim === 'airdrop') {
      pitch = 0.32;
    } else if (o.anim === 'land') {
      pitch = 0.22 * (1 - Math.min(1, o.landProgress ?? 0));
    }
    let len = H * LENGTH[o.weapon.silhouette];
    let wh = (art.height / art.width) * len;
    const maxH = H * 0.4;
    if (wh > maxH) {
      len *= maxH / wh;
      wh = maxH;
    }
    const pistol = o.weapon.silhouette === 'pistol';
    const reload = o.reloadProgress ? Math.sin(o.reloadProgress * Math.PI) * 0.7 : 0;
    ctx.save();
    ctx.translate(handX, handY);
    ctx.rotate(pitch + reload);
    ctx.drawImage(art, -len * (pistol ? 0.2 : 0.42) - (o.recoilOffset ?? 0) * 0.5, -wh * (pistol ? 0.45 : 0.55), len, wh);
    ctx.restore();
    // os dedos voltam para cima da empunhadura
    ctx.save();
    ctx.beginPath();
    ctx.arc(handX, handY + H * 0.012, H * 0.042, 0, Math.PI * 2);
    ctx.clip();
    body();
    ctx.restore();
  }

  if (o.hitFlash) {
    ctx.globalAlpha = 0.6;
    ctx.drawImage(whiteOf(base), -W / 2, -H, W, H);
  }
  ctx.restore();
  return true;
}
