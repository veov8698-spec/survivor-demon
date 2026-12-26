import { ProjectileShape, WeaponFx } from '../types';

interface Shot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  secondaryColor: string;
  rangeLeft: number;
  lobDistance?: number;
  fx?: WeaponFx;
}

function poly(ctx: CanvasRenderingContext2D, pts: number[], fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
  ctx.fill();
}

function glow(ctx: CanvasRenderingContext2D, color: string, r: number, alpha: number) {
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, color);
  g.addColorStop(1, `${color}00`);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.globalAlpha = 1;
}

/** Cada formato de projétil tem silhueta própria para a arma ser reconhecida em jogo. */
export function drawArcaneShot(ctx: CanvasRenderingContext2D, p: Shot, time: number) {
  const shape = p.fx!.shape as ProjectileShape;
  const c = p.color;
  const c2 = p.secondaryColor;
  const lobZ = p.lobDistance ? Math.sin(Math.max(0, Math.min(1, 1 - p.rangeLeft / p.lobDistance)) * Math.PI) * 80 : 0;

  ctx.save();
  if (lobZ > 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.translate(p.x, p.y - lobZ);
  ctx.rotate(Math.atan2(p.vy, p.vx));

  switch (shape) {
    case 'arrow':
      poly(ctx, [-30, -1, -4, -1.6, -4, 1.6, -30, 1], c);
      poly(ctx, [-4, -5, 10, 0, -4, 5, 0, 0], c2);
      poly(ctx, [-30, 0, -36, -5, -26, 0, -36, 5], c);
      break;
    case 'sniper': {
      const g = ctx.createLinearGradient(-90, 0, 10, 0);
      g.addColorStop(0, `${c}00`);
      g.addColorStop(1, c);
      ctx.fillStyle = g;
      ctx.fillRect(-90, -2.5, 96, 5);
      poly(ctx, [0, -3.5, 16, 0, 0, 3.5], '#ffffff');
      break;
    }
    case 'blade':
    case 'saw': {
      ctx.rotate(time * (shape === 'saw' ? 26 : 16));
      glow(ctx, c, 24, 0.35);
      const teeth = shape === 'saw' ? 10 : 3;
      const pts: number[] = [];
      for (let i = 0; i < teeth * 2; i++) {
        const a = (i / (teeth * 2)) * Math.PI * 2;
        const r = i % 2 ? (shape === 'saw' ? 10 : 5) : 16;
        pts.push(Math.cos(a) * r, Math.sin(a) * r);
      }
      poly(ctx, pts, shape === 'saw' ? '#d6d3d1' : c);
      ctx.fillStyle = shape === 'saw' ? c : c2;
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'orb': {
      const pulse = 1 + Math.sin(time * 14) * 0.12;
      glow(ctx, c, p.radius * 2.4 * pulse, 0.7);
      ctx.fillStyle = '#0b0710';
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 0.7 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = c2;
      ctx.lineWidth = 2;
      ctx.stroke();
      if (p.fx!.aura) {
        ctx.globalAlpha = 0.28;
        ctx.strokeStyle = c;
        ctx.setLineDash([8, 10]);
        ctx.beginPath();
        ctx.arc(0, 0, p.fx!.aura, time * 3, time * 3 + Math.PI * 2);
        ctx.stroke();
      }
      break;
    }
    case 'wave':
      for (let i = 0; i < 3; i++) {
        ctx.globalAlpha = 0.85 - i * 0.26;
        ctx.strokeStyle = i ? c : c2;
        ctx.lineWidth = 5 - i;
        ctx.beginPath();
        ctx.arc(-i * 13 - 24, 0, p.radius, -0.95, 0.95);
        ctx.stroke();
      }
      break;
    case 'needle':
      poly(ctx, [-16, 0, 0, -1.8, 9, 0, 0, 1.8], c);
      poly(ctx, [-2, -0.8, 9, 0, -2, 0.8], c2);
      break;
    case 'ice':
      glow(ctx, c, 18, 0.5);
      poly(ctx, [-22, 0, -6, -5, 16, 0, -6, 5], c);
      poly(ctx, [-6, -2, 16, 0, -6, 0], c2);
      break;
    case 'crystal':
      poly(ctx, [-10, 0, -2, -5, 11, 0, -2, 5], c);
      poly(ctx, [-2, -5, 11, 0, -2, 0], c2);
      break;
    case 'shell':
      ctx.rotate(time * 9);
      glow(ctx, c, 18, 0.5);
      poly(ctx, [-9, -5, 2, -10, 10, -2, 7, 8, -6, 9], '#292524');
      poly(ctx, [2, -10, 10, -2, 0, 0], c);
      break;
    case 'rocket':
      poly(ctx, [-28 - Math.random() * 8, 0, -10, -4, -10, 4], '#fb923c');
      poly(ctx, [-10, -4, 6, -4, 13, 0, 6, 4, -10, 4], '#cbd5e1');
      poly(ctx, [-10, -8, -3, -4, -10, -4], c);
      poly(ctx, [-10, 8, -3, 4, -10, 4], c);
      poly(ctx, [6, -4, 13, 0, 6, 4], c2);
      break;
    case 'bee': {
      const flap = Math.sin(time * 60 + p.x) * 3;
      poly(ctx, [-2, 0, -6, -5 - flap, 2, -3], 'rgba(255,255,255,0.6)');
      poly(ctx, [-2, 0, -6, 5 + flap, 2, 3], 'rgba(255,255,255,0.6)');
      poly(ctx, [-6, 0, -1, -3, 6, 0, -1, 3], c);
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(-2, -2.5, 2, 5);
      break;
    }
    case 'cross':
      glow(ctx, c, 20, 0.55);
      poly(ctx, [-13, -2.5, 13, -2.5, 13, 2.5, -13, 2.5], c2);
      poly(ctx, [1, -10, 6, -10, 6, 10, 1, 10], c2);
      break;
  }
  ctx.restore();
}
