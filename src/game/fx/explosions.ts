// Explosões em camadas com profundidade: clarão controlado, fogo volumétrico, fumaça,
// detritos com sombra e crateras com relevo que permanecem no chão.

interface Puff {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  grow: number;
  life: number;
  max: number;
  delay: number;
  smoke: boolean;
  color: string;
  rot: number;
}

interface Rock {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  rot: number;
  vr: number;
  life: number;
  hot: number;
}

interface Crater {
  x: number;
  y: number;
  r: number;
  age: number;
  life: number;
  variant: number;
  color: string;
}

interface Blast {
  x: number;
  y: number;
  r: number;
  age: number;
  color: string;
  light: number;
}

const MAX_PUFFS = 260;
const MAX_ROCKS = 140;
const MAX_CRATERS = 36;
const CRATER_SIZE = 256;

const puffCache = new Map<string, HTMLCanvasElement>();
let craterCache: HTMLCanvasElement[] | null = null;

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** Nuvem irregular (não é um círculo liso): vários lóbulos com luz vinda do alto. */
function puffSprite(color: string, smoke: boolean): HTMLCanvasElement {
  const key = `${color}:${smoke}`;
  let c = puffCache.get(key);
  if (c) return c;
  c = canvas(96, 96);
  const g = c.getContext('2d')!;
  const blob = (x: number, y: number, r: number, inner: string, outer: string) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, inner);
    gr.addColorStop(1, outer);
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2;
    const d = Math.random() * 27;
    const x = 48 + Math.cos(a) * d;
    const y = 48 + Math.sin(a) * d;
    const r = 9 + Math.random() * 12;
    if (smoke) {
      blob(x, y, r, 'rgba(30,24,24,0.5)', 'rgba(30,24,24,0)');
      blob(x - 3, y - 5, r * 0.55, 'rgba(110,94,86,0.28)', 'rgba(110,94,86,0)');
    } else {
      blob(x, y, r, `${color}aa`, `${color}00`);
    }
  }
  if (!smoke) blob(48, 45, 22, 'rgba(255,244,214,0.95)', 'rgba(255,200,110,0)');
  puffCache.set(key, c);
  return c;
}

/** Crateras pré-renderizadas: borda erguida iluminada por cima, poço escuro e rachaduras. */
function craterSprites(): HTMLCanvasElement[] {
  if (craterCache) return craterCache;
  craterCache = [0, 1, 2, 3].map(() => {
    const c = canvas(CRATER_SIZE, CRATER_SIZE);
    const g = c.getContext('2d')!;
    const mid = CRATER_SIZE / 2;
    const R = 66;
    const pts = Array.from({ length: 22 }, (_, i) => {
      const a = (i / 22) * Math.PI * 2;
      const m = 0.84 + Math.random() * 0.3;
      return { a, x: Math.cos(a) * R * m, y: Math.sin(a) * R * m };
    });
    const path = (k: number, dy = 0) => {
      g.beginPath();
      pts.forEach((p, i) => (i ? g.lineTo(mid + p.x * k, mid + p.y * k + dy) : g.moveTo(mid + p.x * k, mid + p.y * k + dy)));
      g.closePath();
    };

    // Fuligem ao redor
    const soot = g.createRadialGradient(mid, mid, R * 0.7, mid, mid, mid);
    soot.addColorStop(0, 'rgba(6,4,4,0.78)');
    soot.addColorStop(1, 'rgba(6,4,4,0)');
    g.fillStyle = soot;
    g.fillRect(0, 0, CRATER_SIZE, CRATER_SIZE);

    // Rachaduras
    g.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      let a = (i / 9) * Math.PI * 2 + Math.random() * 0.5;
      let x = mid + Math.cos(a) * R * 0.85;
      let y = mid + Math.sin(a) * R * 0.85;
      for (let s = 0; s < 4; s++) {
        a += (Math.random() - 0.5) * 0.9;
        const nx = x + Math.cos(a) * 14;
        const ny = y + Math.sin(a) * 14;
        g.strokeStyle = 'rgba(2,1,1,0.85)';
        g.lineWidth = 5 - s;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(nx, ny);
        g.stroke();
        g.strokeStyle = 'rgba(190,160,135,0.22)';
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(x, y + 3 - s * 0.5);
        g.lineTo(nx, ny + 3 - s * 0.5);
        g.stroke();
        x = nx;
        y = ny;
      }
    }

    // Borda erguida
    const rim = g.createLinearGradient(mid, mid - R, mid, mid + R);
    rim.addColorStop(0, '#6f5b4d');
    rim.addColorStop(0.5, '#3b2d26');
    rim.addColorStop(1, '#171010');
    g.fillStyle = rim;
    path(1.14);
    g.fill();

    // Poço: a parede de cima fica na sombra e a de baixo recebe luz
    g.save();
    path(0.88);
    g.clip();
    const bowl = g.createLinearGradient(mid, mid - R, mid, mid + R);
    bowl.addColorStop(0, '#000000');
    bowl.addColorStop(0.55, '#130c0b');
    bowl.addColorStop(1, '#5a4236');
    g.fillStyle = bowl;
    g.fillRect(0, 0, CRATER_SIZE, CRATER_SIZE);
    const pit = g.createRadialGradient(mid, mid - 6, 4, mid, mid, R * 0.75);
    pit.addColorStop(0, 'rgba(0,0,0,0.92)');
    pit.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = pit;
    g.fillRect(0, 0, CRATER_SIZE, CRATER_SIZE);
    g.restore();

    // Aresta iluminada e pedras soltas
    g.strokeStyle = 'rgba(214,180,150,0.5)';
    g.lineWidth = 2;
    path(0.88, 1.5);
    g.stroke();
    for (let i = 0; i < 34; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = R * (1 + Math.random() * 0.55);
      const x = mid + Math.cos(a) * d;
      const y = mid + Math.sin(a) * d;
      const s = 2 + Math.random() * 6;
      g.fillStyle = 'rgba(0,0,0,0.6)';
      g.fillRect(x - s / 2 + 2, y - s / 2 + 3, s, s * 0.8);
      g.fillStyle = Math.random() < 0.5 ? '#4a3a31' : '#2c211d';
      g.beginPath();
      g.moveTo(x - s, y + s * 0.4);
      g.lineTo(x - s * 0.2, y - s * 0.8);
      g.lineTo(x + s, y);
      g.lineTo(x + s * 0.3, y + s * 0.6);
      g.fill();
    }
    return c;
  });
  return craterCache;
}

export class ExplosionSystem {
  private puffs: Puff[] = [];
  private rocks: Rock[] = [];
  private craters: Crater[] = [];
  private blasts: Blast[] = [];
  /** energia luminosa recente: evita que várias explosões estourem a tela de branco */
  private lightEnergy = 0;

  clear() {
    this.puffs = [];
    this.rocks = [];
    this.craters = [];
    this.blasts = [];
    this.lightEnergy = 0;
  }

  spawn(x: number, y: number, radius: number, color: string, leaveCrater = true) {
    const R = Math.max(30, Math.min(190, radius));
    const light = 1 / (1 + this.lightEnergy);
    this.lightEnergy += 0.55;
    this.blasts.push({ x, y, r: R, age: 0, color, light });
    if (this.blasts.length > 24) this.blasts.shift();

    if (leaveCrater && R >= 44) {
      const cr = Math.min(96, R * 0.62);
      const near = this.craters.find((c) => Math.hypot(c.x - x, c.y - y) < cr * 0.55);
      if (near) {
        // Impactos repetidos aprofundam a mesma cratera em vez de empilhar manchas
        near.age = 0;
        near.r = Math.min(110, Math.max(near.r, cr) * 1.05);
        near.color = color;
      } else {
        this.craters.push({ x, y, r: cr, age: 0, life: 75, variant: (Math.random() * 4) | 0, color });
        if (this.craters.length > MAX_CRATERS) this.craters.shift();
      }
    }

    const busy = this.puffs.length > MAX_PUFFS * 0.6;
    const fire = busy ? 5 : 9;
    const smoke = busy ? 3 : 7;
    for (let i = 0; i < fire + smoke; i++) {
      const isSmoke = i >= fire;
      const a = Math.random() * Math.PI * 2;
      const d = Math.random() * R * 0.3;
      const life = isSmoke ? 0.9 + Math.random() * 0.8 : 0.22 + Math.random() * 0.24;
      this.puffs.push({
        x: x + Math.cos(a) * d,
        y: y + Math.sin(a) * d * 0.55,
        z: isSmoke ? 14 : 8 + Math.random() * 14,
        vx: Math.cos(a) * R * (isSmoke ? 0.35 : 1.5),
        vy: Math.sin(a) * R * (isSmoke ? 0.2 : 0.8),
        vz: isSmoke ? 30 + Math.random() * 46 : 30 + Math.random() * 90,
        size: R * (isSmoke ? 0.4 : 0.46) * (0.7 + Math.random() * 0.6),
        grow: isSmoke ? R * 0.55 : R * 1.3,
        life,
        max: life,
        delay: isSmoke ? 0.08 + Math.random() * 0.16 : Math.random() * 0.05,
        smoke: isSmoke,
        color,
        rot: Math.random() * 6,
      });
    }
    if (this.puffs.length > MAX_PUFFS) this.puffs.splice(0, this.puffs.length - MAX_PUFFS);

    const rocks = busy ? 4 : Math.round(6 + R / 12);
    for (let i = 0; i < rocks; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 50 + Math.random() * R * 1.8;
      this.rocks.push({
        x,
        y,
        z: 4,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.6,
        vz: 160 + Math.random() * 240,
        size: 2 + Math.random() * (R / 26),
        rot: Math.random() * 6,
        vr: (Math.random() - 0.5) * 14,
        life: 1.1 + Math.random() * 0.9,
        hot: Math.random() < 0.4 ? 1 : 0,
      });
    }
    if (this.rocks.length > MAX_ROCKS) this.rocks.splice(0, this.rocks.length - MAX_ROCKS);
  }

  update(dt: number) {
    this.lightEnergy = Math.max(0, this.lightEnergy - dt * 2.4);
    for (const b of this.blasts) b.age += dt;
    this.blasts = this.blasts.filter((b) => b.age < 0.55);
    for (const c of this.craters) c.age += dt;
    this.craters = this.craters.filter((c) => c.age < c.life);
    const drag = Math.pow(0.04, dt);
    for (const p of this.puffs) {
      if (p.delay > 0) {
        p.delay -= dt;
        continue;
      }
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vx *= drag;
      p.vy *= drag;
      p.size += p.grow * dt * (p.life / p.max);
    }
    this.puffs = this.puffs.filter((p) => p.life > 0);
    for (const r of this.rocks) {
      r.life -= dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.vz -= 780 * dt;
      r.z += r.vz * dt;
      r.rot += r.vr * dt;
      r.hot = Math.max(0, r.hot - dt * 0.9);
      if (r.z < 0) {
        r.z = 0;
        r.vz *= -0.34;
        r.vx *= 0.55;
        r.vy *= 0.55;
        r.vr *= 0.5;
      }
    }
    this.rocks = this.rocks.filter((r) => r.life > 0);
  }

  /** Crateras e brasas: desenhado abaixo dos personagens. */
  renderGround(ctx: CanvasRenderingContext2D) {
    const sprites = craterSprites();
    ctx.save();
    for (const c of this.craters) {
      const fade = Math.min(1, (c.life - c.age) / 12);
      const w = (CRATER_SIZE / 66) * c.r * 0.82;
      const h = w * 0.6;
      ctx.globalAlpha = fade;
      ctx.drawImage(sprites[c.variant], c.x - w / 2, c.y - h / 2, w, h);
      const heat = 1 - c.age / 3.5;
      if (heat > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = heat * heat * 0.55;
        ctx.drawImage(puffSprite(c.color, false), c.x - c.r * 0.55, c.y - c.r * 0.32, c.r * 1.1, c.r * 0.66);
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    ctx.restore();
  }

  /** Luz, choque, fogo, fumaça e detritos: desenhado acima dos personagens. */
  renderAir(ctx: CanvasRenderingContext2D) {
    ctx.save();
    for (const b of this.blasts) {
      const t = b.age / 0.55;
      const flash = Math.max(0, 1 - b.age / 0.2);
      if (flash > 0) {
        ctx.globalCompositeOperation = 'lighter';
        const rr = b.r * 1.7;
        const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, rr);
        g.addColorStop(0, `${b.color}cc`);
        g.addColorStop(1, `${b.color}00`);
        ctx.globalAlpha = flash * 0.5 * b.light;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.scale(1, 0.6);
        ctx.translate(-b.x, -b.y);
        ctx.fillStyle = g;
        ctx.fillRect(b.x - rr, b.y - rr, rr * 2, rr * 2);
        ctx.restore();
        ctx.globalCompositeOperation = 'source-over';
      }
      const ease = 1 - Math.pow(1 - t, 3);
      const sr = b.r * (0.25 + ease * 1.05);
      ctx.globalAlpha = (1 - t) * 0.65;
      ctx.lineWidth = Math.max(1, 9 * (1 - t));
      ctx.strokeStyle = 'rgba(30,20,18,0.8)';
      ctx.beginPath();
      ctx.ellipse(b.x, b.y + 3, sr, sr * 0.56, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = Math.max(0.6, 2.4 * (1 - t));
      ctx.strokeStyle = '#ffe7c2';
      ctx.beginPath();
      ctx.ellipse(b.x, b.y, sr, sr * 0.56, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const smokePass of [true, false]) {
      ctx.globalCompositeOperation = 'source-over';
      for (const p of this.puffs) {
        if (p.smoke !== smokePass || p.delay > 0) continue;
        const k = p.life / p.max;
        ctx.globalAlpha = p.smoke ? Math.min(0.62, k) : Math.min(1, k * 1.5) * 0.9;
        ctx.drawImage(puffSprite(p.color, p.smoke), p.x - p.size / 2, p.y - p.z - p.size / 2, p.size, p.size);
      }
    }

    for (const r of this.rocks) {
      const a = Math.min(1, r.life * 2);
      ctx.globalAlpha = a * 0.45;
      ctx.fillStyle = '#000';
      ctx.fillRect(r.x - r.size, r.y - 1, r.size * 2, r.size * 0.7);
      ctx.globalAlpha = a;
      ctx.save();
      ctx.translate(r.x, r.y - r.z);
      ctx.rotate(r.rot);
      ctx.fillStyle = '#261b17';
      ctx.beginPath();
      ctx.moveTo(-r.size, r.size * 0.5);
      ctx.lineTo(-r.size * 0.3, -r.size);
      ctx.lineTo(r.size, -r.size * 0.2);
      ctx.lineTo(r.size * 0.4, r.size);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = r.hot > 0.1 ? '#fb923c' : '#7b6557';
      ctx.beginPath();
      ctx.moveTo(-r.size * 0.3, -r.size);
      ctx.lineTo(r.size, -r.size * 0.2);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
}
