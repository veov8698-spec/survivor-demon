import React, { useEffect, useId, useRef } from 'react';

export type CrimsonBarVariant = 'hp' | 'rage' | 'xp' | 'boss';

interface CrimsonFluidBarProps {
  /** Normalized fill ratio 0..1 */
  value: number;
  variant: CrimsonBarVariant;
  height?: number;
  className?: string;
  /** Optional shield bar ratio (0..1) rendered along the bottom inner rim */
  shieldValue?: number;
  /** Render wet crimson splashes and slow drips around the obsidian frame */
  splashes?: boolean;
  /** Render the faceted ruby arrowhead crystal on the right tip */
  arrowhead?: boolean;
  /** Intensify glow and flow (rage ready/active or boss enraged) */
  intense?: boolean;
  /** Start visual fluid from 0 on mount so it pours smoothly in */
  pourOnMount?: boolean;
  /** Override viscous upward fill speed (smaller = slower liquid fill) */
  fillSpeed?: number;
  children?: React.ReactNode;
}

interface FluidParticle {
  x: number;
  y: number;
  r: number;
  speed: number;
  phase: number;
  bright: boolean;
}

const PARTICLE_COUNT = 18;

function makeParticles(): FluidParticle[] {
  const out: FluidParticle[] = [];
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const s = Math.sin(i * 12.9898 + 4.1414) * 43758.5453;
    const f1 = s - Math.floor(s);
    const s2 = Math.sin(i * 78.233 + 1.618) * 24634.6345;
    const f2 = s2 - Math.floor(s2);
    out.push({
      x: f1,
      y: 0.14 + f2 * 0.72,
      r: 0.7 + (i % 3) * 0.55,
      speed: 0.045 + f2 * 0.075,
      phase: f1 * Math.PI * 2,
      bright: i % 3 === 0,
    });
  }
  return out;
}

/**
 * High-craft dark-fantasy crimson fluid bar:
 * beveled obsidian-steel pointed housing + live procedural molten-blood fluid canvas
 * with slow viscous filling, swirling internal currents, glowing meniscus, optional
 * glossy splashes/drips and faceted ruby arrowhead tip.
 */
export const CrimsonFluidBar: React.FC<CrimsonFluidBarProps> = ({
  value,
  variant,
  height,
  className = '',
  shieldValue = 0,
  splashes = false,
  arrowhead = false,
  intense = false,
  pourOnMount = true,
  fillSpeed,
  children,
}) => {
  const uid = useId().replace(/:/g, '');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const clamped = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  const targetRef = useRef(clamped);
  const shieldRef = useRef(Math.max(0, Math.min(1, shieldValue)));
  const intenseRef = useRef(intense);

  targetRef.current = clamped;
  shieldRef.current = Math.max(0, Math.min(1, shieldValue));
  intenseRef.current = intense;

  const h = height ?? (variant === 'hp' ? 28 : variant === 'boss' ? 20 : variant === 'rage' ? 12 : 7);
  const isFlat = variant === 'xp';
  const tipPx = isFlat ? 0 : variant === 'hp' ? 13 : variant === 'boss' ? 10 : 6;
  const riseRate = fillSpeed ?? (variant === 'xp' ? 1.15 : variant === 'rage' ? 1.35 : variant === 'boss' ? 1.8 : 1.4);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const W = variant === 'xp' ? 640 : variant === 'boss' ? 420 : 300;
    const H = Math.max(14, Math.round(h * 2));
    canvas.width = W;
    canvas.height = H;

    const particles = makeParticles();
    let display = pourOnMount && !reducedMotion ? 0 : targetRef.current;
    let trail = display;
    let surge = pourOnMount && targetRef.current > 0.05 ? 0.85 : 0;
    let prevTarget = targetRef.current;
    let t = (uid.charCodeAt(0) || 1) * 0.7;
    let lastTs = performance.now();
    let rafId = 0;

    const drawFluid = (dt: number) => {
      const target = targetRef.current;
      const hot = intenseRef.current;
      const shield = shieldRef.current;

      if (target > prevTarget + 0.002) {
        surge = Math.min(1, surge + Math.min(0.95, (target - prevTarget) * 3.4 + 0.25));
      }
      prevTarget = target;

      if (reducedMotion) {
        display = target;
        trail = target;
        surge = 0;
      } else {
        // Slow viscous liquid rise; crisp drain with trailing ember-blood wave
        if (target >= display) {
          const k = 1 - Math.exp(-riseRate * dt);
          display += (target - display) * k;
          if (Math.abs(target - display) < 0.0008) display = target;
          trail = Math.max(trail, display);
        } else {
          const k = 1 - Math.exp(-5.2 * dt);
          display += (target - display) * k;
          if (Math.abs(target - display) < 0.0008) display = target;
        }
        if (trail > display) {
          const tk = 1 - Math.exp(-1.55 * dt);
          trail += (display - trail) * tk;
          if (trail - display < 0.001) trail = display;
        } else {
          trail = display;
        }
        surge = Math.max(0, surge - dt * 0.75);
        t += dt * (hot ? 1.55 : 1 + surge * 0.65);
      }

      // 1. Deep obsidian interior trough
      ctx.globalCompositeOperation = 'source-over';
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#090305');
      bg.addColorStop(0.45, '#040102');
      bg.addColorStop(1, '#120508');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Subtle metallic brushed horizontal grain in empty well
      ctx.fillStyle = 'rgba(255, 190, 185, 0.035)';
      ctx.fillRect(0, H * 0.18, W, Math.max(1, H * 0.12));

      const fillX = W * display;
      const trailX = W * trail;

      // 2. Receding molten-ember damage lag trail
      if (trailX > fillX + 1.5) {
        const lagGrad = ctx.createLinearGradient(fillX, 0, trailX, 0);
        lagGrad.addColorStop(0, 'rgba(255, 86, 36, 0.72)');
        lagGrad.addColorStop(0.6, 'rgba(185, 22, 24, 0.45)');
        lagGrad.addColorStop(1, 'rgba(110, 8, 12, 0.08)');
        ctx.fillStyle = lagGrad;
        ctx.fillRect(fillX - 1, 0, trailX - fillX + 2, H);
      }

      // 3. Soft crimson light spilling ahead of the liquid front into the dark well
      if (fillX > 1 && display < 0.995) {
        const bleedW = Math.min(W - fillX, 34 + surge * 18);
        const bleed = ctx.createLinearGradient(fillX, 0, fillX + bleedW, 0);
        bleed.addColorStop(0, `rgba(255, 52, 24, ${(0.34 + surge * 0.22 + (hot ? 0.16 : 0)).toFixed(3)})`);
        bleed.addColorStop(1, 'rgba(180, 10, 14, 0)');
        ctx.fillStyle = bleed;
        ctx.fillRect(fillX, 0, bleedW, H);
      }

      // 4. Living molten crimson fluid body
      if (fillX > 0.8) {
        ctx.save();
        // Clip to fluid silhouette with organic liquid wave at the meniscus
        const waveAmp = display > 0.985 || display < 0.02 ? 0.4 : 2.3 + surge * 1.6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(fillX, 0);
        const steps = 10;
        for (let i = 0; i <= steps; i++) {
          const py = (i / steps) * H;
          const wave = Math.sin(py * 0.26 - t * 3.8) * waveAmp + Math.cos(py * 0.14 + t * 2.1) * (waveAmp * 0.45);
          ctx.lineTo(Math.max(0.5, fillX + wave), py);
        }
        ctx.lineTo(0, H);
        ctx.closePath();
        ctx.clip();

        // Deep arterial crimson base gradient
        const baseGrad = ctx.createLinearGradient(0, 0, Math.max(40, fillX), 0);
        baseGrad.addColorStop(0, '#ff3518');
        baseGrad.addColorStop(0.14, '#c40b12');
        baseGrad.addColorStop(0.52, '#8b060c');
        baseGrad.addColorStop(0.84, '#d91218');
        baseGrad.addColorStop(1, '#ff3a1c');
        ctx.fillStyle = baseGrad;
        ctx.fillRect(0, 0, fillX + 6, H);

        // Vertical depth shading (dark top/bottom edges for liquid volume)
        const depthGrad = ctx.createLinearGradient(0, 0, 0, H);
        depthGrad.addColorStop(0, 'rgba(25, 0, 3, 0.55)');
        depthGrad.addColorStop(0.28, 'rgba(255, 60, 30, 0.05)');
        depthGrad.addColorStop(0.58, 'rgba(140, 4, 10, 0.08)');
        depthGrad.addColorStop(1, 'rgba(18, 0, 2, 0.68)');
        ctx.fillStyle = depthGrad;
        ctx.fillRect(0, 0, fillX + 6, H);

        // Dark arterial marbling eddies (creates the rich lava-blood texture)
        ctx.fillStyle = 'rgba(42, 2, 6, 0.58)';
        for (let band = 0; band < 2; band++) {
          ctx.beginPath();
          const speed = 26 + band * 16;
          const freq = 0.022 + band * 0.011;
          const yBase = H * (0.35 + band * 0.34);
          const thick = H * (0.18 + band * 0.06);
          ctx.moveTo(0, yBase);
          for (let x = 0; x <= fillX + 12; x += 12) {
            const y = yBase + Math.sin(x * freq - t * (1.25 + band * 0.5) + band * 2.1) * (H * 0.22);
            ctx.lineTo(x, y);
          }
          for (let x = fillX + 12; x >= 0; x -= 12) {
            const y =
              yBase +
              thick +
              Math.sin(x * freq * 1.15 - t * (1.0 + band * 0.4) + band * 3.4 - speed * 0.01) * (H * 0.16);
            ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.fill();
        }

        // Luminous swirling crimson/scarlet/molten-orange liquid silk currents
        ctx.globalCompositeOperation = 'lighter';
        const ribbons = [
          { color: 'rgba(235, 22, 24, 0.62)', yFrac: 0.42, amp: 0.24, freq: 0.024, spd: 1.85, thick: 0.24 },
          { color: 'rgba(255, 76, 22, 0.54)', yFrac: 0.54, amp: 0.22, freq: 0.031, spd: 2.45, thick: 0.15 },
          {
            color: `rgba(255, 168, 92, ${(0.34 + surge * 0.28 + (hot ? 0.2 : 0)).toFixed(3)})`,
            yFrac: 0.34,
            amp: 0.19,
            freq: 0.038,
            spd: 3.1,
            thick: 0.08,
          },
        ];

        for (let rIdx = 0; rIdx < ribbons.length; rIdx++) {
          const rb = ribbons[rIdx];
          ctx.beginPath();
          const y0 = H * rb.yFrac;
          const th = Math.max(1.5, H * rb.thick);
          for (let x = 0; x <= fillX + 10; x += 10) {
            const wave =
              Math.sin(x * rb.freq - t * rb.spd + rIdx * 1.7) * (H * rb.amp) +
              Math.cos(x * rb.freq * 0.55 - t * rb.spd * 0.65) * (H * rb.amp * 0.45);
            if (x === 0) ctx.moveTo(x, y0 + wave);
            else ctx.lineTo(x, y0 + wave);
          }
          for (let x = fillX + 10; x >= 0; x -= 10) {
            const wave =
              Math.sin(x * rb.freq - t * rb.spd + rIdx * 1.7 + 0.6) * (H * rb.amp * 0.85) +
              Math.cos(x * rb.freq * 0.55 - t * rb.spd * 0.65) * (H * rb.amp * 0.4);
            ctx.lineTo(x, y0 + wave + th);
          }
          ctx.closePath();
          ctx.fillStyle = rb.color;
          ctx.fill();
        }

        // Left hot molten origin flare (matches intense crimson-orange glow at left tip in reference)
        const leftFlare = ctx.createRadialGradient(14, H * 0.45, 2, 24, H * 0.48, Math.min(82, Math.max(36, fillX * 0.55)));
        leftFlare.addColorStop(0, 'rgba(255, 215, 175, 0.72)');
        leftFlare.addColorStop(0.28, 'rgba(255, 80, 24, 0.58)');
        leftFlare.addColorStop(0.65, 'rgba(220, 16, 22, 0.18)');
        leftFlare.addColorStop(1, 'rgba(220, 16, 22, 0)');
        ctx.fillStyle = leftFlare;
        ctx.fillRect(0, 0, Math.min(fillX + 4, 110), H);

        // Moving surge shimmer pulse flowing left-to-right during slow fill
        if (surge > 0.04) {
          const pulsePos = ((t * 165) % (fillX + 90)) - 45;
          const pulseGrad = ctx.createLinearGradient(pulsePos - 36, 0, pulsePos + 36, 0);
          pulseGrad.addColorStop(0, 'rgba(255, 120, 50, 0)');
          pulseGrad.addColorStop(0.5, `rgba(255, 195, 130, ${(surge * 0.55).toFixed(3)})`);
          pulseGrad.addColorStop(1, 'rgba(255, 120, 50, 0)');
          ctx.fillStyle = pulseGrad;
          ctx.fillRect(Math.max(0, pulsePos - 36), 0, 72, H);
        }

        // Micro molten droplets / rising internal fluid bubbles
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          const px = ((p.x + t * p.speed) % 1) * fillX;
          const py = p.y * H + Math.sin(t * 2.8 + p.phase) * (H * 0.12);
          ctx.fillStyle = p.bright ? 'rgba(255, 215, 165, 0.52)' : 'rgba(255, 88, 36, 0.42)';
          ctx.beginPath();
          ctx.arc(px, py, p.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Top glossy wet highlight specular band
        ctx.globalCompositeOperation = 'source-over';
        const gloss = ctx.createLinearGradient(0, 0, 0, H * 0.36);
        gloss.addColorStop(0, 'rgba(255, 228, 216, 0.24)');
        gloss.addColorStop(0.55, 'rgba(255, 140, 110, 0.06)');
        gloss.addColorStop(1, 'rgba(255, 120, 100, 0)');
        ctx.fillStyle = gloss;
        ctx.fillRect(0, 0, fillX + 4, H * 0.38);

        // Glowing hot liquid meniscus seam at right edge
        ctx.globalCompositeOperation = 'lighter';
        const menGrad = ctx.createLinearGradient(Math.max(0, fillX - 18), 0, fillX + 4, 0);
        menGrad.addColorStop(0, 'rgba(255, 40, 20, 0)');
        menGrad.addColorStop(0.65, `rgba(255, 92, 34, ${(0.65 + surge * 0.3).toFixed(3)})`);
        menGrad.addColorStop(0.92, 'rgba(255, 220, 175, 0.92)');
        menGrad.addColorStop(1, 'rgba(255, 250, 240, 0.95)');
        ctx.fillStyle = menGrad;
        ctx.fillRect(Math.max(0, fillX - 18), 0, 22, H);

        ctx.restore();
      }

      // 5. Optional bottom shield vein (molten amber-gold)
      if (shield > 0.005) {
        const sw = W * shield;
        const shGrad = ctx.createLinearGradient(0, 0, sw, 0);
        shGrad.addColorStop(0, '#fef08a');
        shGrad.addColorStop(0.5, '#f59e0b');
        shGrad.addColorStop(1, '#fffbeb');
        ctx.fillStyle = shGrad;
        ctx.fillRect(0, H - Math.max(3, Math.round(H * 0.14)), sw, Math.max(3, Math.round(H * 0.14)));
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      drawFluid(dt);
      if (!reducedMotion) {
        rafId = requestAnimationFrame(tick);
      }
    };

    drawFluid(0.016);
    if (!reducedMotion) {
      rafId = requestAnimationFrame(tick);
    }
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [h, pourOnMount, riseRate, uid, variant]);

  const outerClip = isFlat
    ? undefined
    : `polygon(${tipPx}px 0, calc(100% - ${tipPx}px) 0, 100% 50%, calc(100% - ${tipPx}px) 100%, ${tipPx}px 100%, 0 50%)`;
  const innerTip = Math.max(0, tipPx - 2);
  const innerClip = isFlat
    ? undefined
    : `polygon(${innerTip}px 0, calc(100% - ${innerTip}px) 0, 100% 50%, calc(100% - ${innerTip}px) 100%, ${innerTip}px 100%, 0 50%)`;

  return (
    <div
      className={`relative select-none ${className}`}
      style={{
        height: h,
        filter: intense
          ? 'drop-shadow(0 0 11px rgba(239, 28, 28, 0.72)) drop-shadow(0 2px 6px rgba(0, 0, 0, 0.92))'
          : isFlat
            ? 'drop-shadow(0 1px 6px rgba(220, 20, 28, 0.55))'
            : 'drop-shadow(0 0 8px rgba(190, 18, 24, 0.42)) drop-shadow(0 2px 5px rgba(0, 0, 0, 0.9))',
      }}
    >
      {/* Glossy crimson blood splashes & animated viscous drips around HP/Boss bar */}
      {splashes && !isFlat && (
        <svg
          aria-hidden="true"
          viewBox="0 0 320 66"
          preserveAspectRatio="none"
          className="pointer-events-none absolute -left-[3%] -right-[3%] -top-[14px] w-[106%] overflow-visible"
          style={{ height: h + 30 }}
        >
          <defs>
            <linearGradient id={`drip-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8a060b" />
              <stop offset="45%" stopColor="#dc141c" />
              <stop offset="85%" stopColor="#ff3b22" />
              <stop offset="100%" stopColor="#ffb38a" />
            </linearGradient>
            <radialGradient id={`splat-${uid}`} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#ff5e3a" />
              <stop offset="45%" stopColor="#cc0e16" />
              <stop offset="100%" stopColor="#4f0206" />
            </radialGradient>
          </defs>

          {/* Upper crimson crown splashes */}
          <g className="crimson-splash-pulse" opacity={(0.55 + clamped * 0.4).toFixed(2)}>
            <path
              d="M36 22 C42 10 51 11 56 15 C61 12 66 7 73 10 C78 12 80 15 86 15 C92 15 95 7 101 8 C106 9 107 15 113 22 Z"
              fill={`url(#splat-${uid})`}
            />
            <path
              d="M150 22 C158 11 166 13 172 15 C177 10 184 9 188 14 C194 15 201 11 208 22 Z"
              fill={`url(#splat-${uid})`}
              opacity="0.82"
            />
            <path
              d="M214 22 C220 11 228 12 234 22 Z"
              fill={`url(#splat-${uid})`}
              opacity="0.65"
            />
            {/* Tiny airborne wet blood droplets */}
            <circle cx="52" cy="7" r="1.8" fill="#ff3b24" />
            <circle cx="96" cy="5.5" r="2.2" fill="#e1161e" />
            <circle cx="114" cy="9" r="1.3" fill="#ff6a3d" />
            <circle cx="182" cy="6.5" r="1.5" fill="#dc141c" />
            <circle cx="226" cy="9" r="1.2" fill="#ff4526" />
            {/* Gloss highlights on top splash crests */}
            <path d="M97 9.5 Q100 8 103 10.5" stroke="#ffd8c4" strokeWidth="1" fill="none" strokeLinecap="round" opacity="0.7" />
            <path d="M68 10.5 Q71 9 74 11" stroke="#ffd8c4" strokeWidth="0.9" fill="none" strokeLinecap="round" opacity="0.65" />
          </g>

          {/* Slow viscous bottom blood drips */}
          <g opacity={(0.6 + clamped * 0.36).toFixed(2)}>
            <path
              className="crimson-drip-a"
              d="M98 40 C101 47 103 54 103 58 C103 61.2 100.2 62.5 98.5 60.5 C97 58.6 99 50 95 40 Z"
              fill={`url(#drip-${uid})`}
            />
            <path
              className="crimson-drip-b"
              d="M167 40 C170 46 172 52 172 55.5 C172 58.2 169.3 59 168 57.2 C166.8 55.4 168.5 48 164 40 Z"
              fill={`url(#drip-${uid})`}
            />
            <path
              className="crimson-drip-c"
              d="M188 40 C191 48 193 56 193 60.5 C193 63.5 190 64.5 188.6 62.2 C187.2 60 189.4 51 185 40 Z"
              fill={`url(#drip-${uid})`}
            />
            {/* Wet specular dots on drips */}
            <circle className="crimson-drip-a" cx="100.8" cy="57.5" r="0.85" fill="#ffe2d1" opacity="0.75" />
            <circle className="crimson-drip-c" cx="190.8" cy="59.8" r="0.85" fill="#ffe2d1" opacity="0.75" />
          </g>
        </svg>
      )}

      {/* Outer beveled obsidian metallic frame */}
      <div
        className="relative w-full h-full"
        style={{
          clipPath: outerClip,
          padding: isFlat ? '0 0 1px 0' : '2px',
          background: isFlat
            ? 'linear-gradient(180deg, #1b0a0e 0%, #3a191f 100%)'
            : 'linear-gradient(180deg, #9d8e93 0%, #4b3e43 26%, #181316 52%, #594a4f 84%, #20181c 100%)',
        }}
      >
        {/* Inner dark forged steel bevel */}
        <div
          className="relative w-full h-full"
          style={{
            clipPath: innerClip,
            padding: isFlat ? 0 : '1.5px',
            background: isFlat
              ? '#090305'
              : 'linear-gradient(180deg, #14080b 0%, #050203 50%, #241014 100%)',
          }}
        >
          {/* Fluid chamber */}
          <div
            className="relative w-full h-full overflow-hidden"
            style={{ clipPath: innerClip }}
          >
            <canvas ref={canvasRef} className="block w-full h-full" />
            {/* Inner subtle crimson border sheen */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                boxShadow: intense
                  ? 'inset 0 0 8px rgba(255, 62, 34, 0.55), inset 0 1px 1px rgba(255, 220, 200, 0.22)'
                  : 'inset 0 0 6px rgba(220, 24, 28, 0.35), inset 0 1px 1px rgba(255, 210, 195, 0.16)',
              }}
            />
          </div>
        </div>
      </div>

      {/* Left corner crimson lens gleam (matches bright hot glare on left bevel in reference) */}
      {!isFlat && clamped > 0.02 && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-[2px] left-[4%] w-10 h-[4px] rounded-full"
          style={{
            background: 'radial-gradient(ellipse at center, rgba(255,244,230,0.95) 0%, rgba(255,68,28,0.65) 45%, transparent 100%)',
            filter: 'blur(0.6px)',
          }}
        />
      )}

      {/* Faceted glowing crimson-ruby arrowhead crystal (for Rage bar) */}
      {arrowhead && !isFlat && (
        <svg
          aria-hidden="true"
          viewBox="0 0 36 32"
          className={`pointer-events-none absolute -right-[22px] top-1/2 -translate-y-1/2 w-[30px] h-[28px] overflow-visible ${intense ? 'crimson-arrow-flare' : ''}`}
        >
          <defs>
            <linearGradient id={`ruby-a-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ff7448" />
              <stop offset="45%" stopColor="#e1151d" />
              <stop offset="100%" stopColor="#6e050a" />
            </linearGradient>
            <linearGradient id={`ruby-b-${uid}`} x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor="#5c0307" />
              <stop offset="55%" stopColor="#b90c14" />
              <stop offset="100%" stopColor="#ff3b22" />
            </linearGradient>
          </defs>
          {/* Dark obsidian steel bezel */}
          <polygon
            points="3,2 34,16 11,30 14,16"
            fill="#120c10"
            stroke="#8c7d82"
            strokeWidth="1.5"
            strokeLinejoin="miter"
          />
          {/* Upper glowing ruby facet */}
          <polygon points="7,6 29,16 15.5,16" fill={`url(#ruby-a-${uid})`} />
          {/* Lower deep crimson facet */}
          <polygon points="15.5,16 29,16 12.5,26.5" fill={`url(#ruby-b-${uid})`} />
          {/* Sharp specular edge highlight */}
          <polyline
            points="8.5,7.2 27.5,16 15.8,16"
            fill="none"
            stroke="#ffd4be"
            strokeWidth="0.9"
            opacity="0.8"
          />
        </svg>
      )}

      {/* Overlay label (e.g. HP numbers) */}
      {children && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          {children}
        </div>
      )}
    </div>
  );
};
