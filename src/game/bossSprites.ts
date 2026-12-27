// Animação por quadros dos chefes (arte gerada por IA, recortada em scripts/process-v3.cjs).
// Quadros: 0 passo A · 1 passo B · 2 preparando golpe · 3 golpe · 4 rugido/magia.
import { getArt } from './spriteAtlas';
import type { TitanBrain } from './titans/brain';
import type { PoseState } from './titans/rigs';

const RANGED = new Set(['shoot', 'beam', 'roar', 'cast', 'throw']);
const redCache = new Map<string, HTMLCanvasElement>();

export function bossFrame(b: TitanBrain, pose: PoseState): number {
  const s = b.state;
  const a = b.attack;
  if (a && (s === 'windup' || s === 'active' || s === 'recover')) {
    const ranged = RANGED.has(a.pose);
    if (s === 'windup') return ranged && b.progress > 0.55 ? 4 : 2;
    if (s === 'active') return ranged ? 4 : 3;
    return b.progress < 0.5 ? (ranged ? 4 : 3) : 0;
  }
  if (s === 'transform') return 4;
  if (s === 'intro') return pose.mouth > 0.2 ? 4 : 0;
  if (s === 'stagger' || s === 'down') return 2;
  if (pose.moving > 0) return Math.floor(b.walkPhase / Math.PI) % 2 === 0 ? 0 : 1;
  return 0;
}

function reddened(name: string, img: HTMLCanvasElement) {
  let c = redCache.get(name);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext('2d')!;
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = 'rgba(200,0,20,0.34)';
  g.fillRect(0, 0, c.width, c.height);
  redCache.set(name, c);
  return c;
}

/** Desenha o quadro atual com a origem nos pés, olhando para +x. */
export function drawBossFrame(ctx: CanvasRenderingContext2D, b: TitanBrain, radius: number, pose: PoseState) {
  const name = `tb_${b.def.id}_${bossFrame(b, pose)}`;
  let img = getArt(name);
  if (!img) return;
  if (b.red) img = reddened(name, img);
  const h = Math.max(b.def.height * b.tier.scale * 1.3, radius * 3.3);
  const w = (img.width / img.height) * h;
  ctx.save();
  ctx.translate(pose.swing * radius * 0.25, -Math.max(0, pose.raise) * radius * 0.12);
  const breathe = Math.sin(pose.time * 2.6) * 0.018;
  ctx.scale(1 - breathe + Math.max(0, pose.swing) * 0.06, 1 + breathe - pose.crouch * 0.18);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(img, -w / 2, -h * 0.95, w, h);
  ctx.restore();
}
