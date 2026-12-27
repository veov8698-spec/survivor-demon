// Mercador das Sombras: surge do nada a partir da dificuldade Difícil.
import { DARK_WEAPONS } from './data/weapons';
import { getArt, getOutlinedSprite } from './spriteAtlas';

export const MERCHANT_MIN_TIER = 3;
export const MERCHANT_LIFE = 45;
export const MERCHANT_REACH = 92;

export interface MerchantActor {
  x: number;
  y: number;
  t: number;
  life: number;
}

/** Segundos até a visita única na partida; Infinity nas dificuldades sem mercador ou após a 1ª aparição. */
export function merchantDelay(tier: number, first: boolean, _rng: () => number = Math.random): number {
  if (!first || tier < MERCHANT_MIN_TIER) return Infinity;
  return tier >= 4 ? 28 : 40;
}

export function merchantOffers(owned: string[], rng: () => number = Math.random): string[] {
  const pool = DARK_WEAPONS.map((w) => w.id).filter((id) => !owned.includes(id));
  const out: string[] = [];
  while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  return out;
}

export function drawMerchant(ctx: CanvasRenderingContext2D, m: MerchantActor, time: number, label = true) {
  const art = getArt('merchant_0');
  const appear = Math.min(1, m.t / 1.4);
  const leaving = Math.min(1, m.life / 2);
  const H = 118;
  ctx.save();
  ctx.globalAlpha = 0.7 * appear * leaving;
  ctx.fillStyle = '#05010a';
  ctx.beginPath();
  ctx.ellipse(m.x, m.y, 46, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  // círculo ritual girando sob os pés
  ctx.strokeStyle = '#b91c1c';
  ctx.lineWidth = 2;
  ctx.setLineDash([9, 7]);
  ctx.lineDashOffset = -time * 22;
  ctx.beginPath();
  ctx.ellipse(m.x, m.y, MERCHANT_REACH * 0.8, MERCHANT_REACH * 0.45, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // fumaça negra
  ctx.fillStyle = '#0b0610';
  for (let i = 0; i < 9; i++) {
    const p = (time * 0.35 + i / 9) % 1;
    ctx.globalAlpha = (1 - p) * 0.55 * leaving;
    ctx.beginPath();
    ctx.ellipse(m.x + Math.sin(i * 2.4 + time) * 30, m.y - p * 80, 8 + p * 14, 5 + p * 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // aura rubra: separa o manto negro do chão escuro
  const aura = ctx.createRadialGradient(m.x, m.y - H * 0.5, 6, m.x, m.y - H * 0.5, H * 0.75);
  aura.addColorStop(0, 'rgba(220,38,38,0.6)');
  aura.addColorStop(1, 'rgba(220,38,38,0)');
  ctx.globalAlpha = appear * leaving * (0.8 + Math.sin(time * 3) * 0.2);
  ctx.fillStyle = aura;
  ctx.fillRect(m.x - H, m.y - H * 1.35, H * 2, H * 1.7);
  if (art) {
    const rim = getOutlinedSprite(art, 'merchant_rim', '#ef4444', { rimAlpha: 0.9 });
    const w = (art.width / art.height) * H;
    ctx.globalAlpha = appear * leaving;
    // só o quadro fechado: recorta o excesso lateral da tela comum aos 4 quadros
    ctx.drawImage(rim, m.x - w / 2, m.y - H * appear + Math.sin(time * 1.8) * 2, w, H * appear);
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 12px serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#000';
  ctx.fillStyle = '#fca5a5';
  if (label) {
    ctx.strokeText('MERCADOR DAS SOMBRAS', m.x, m.y - H - 10);
    ctx.fillText('MERCADOR DAS SOMBRAS', m.x, m.y - H - 10);
  }
  ctx.restore();
}
