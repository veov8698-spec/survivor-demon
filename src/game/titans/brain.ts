// IA, golpes, projéteis e zonas de perigo dos chefes. Lógica pura (sem DOM), testável.
// Regra central: o que é desenhado como aviso é exatamente o que colide.

import { AttackDef, ATTACKS, DamageType, Reaction, ShotKind } from './attacks';
import { attacksFor, TitanDef, TierConfig, TIERS } from './defs';

export const PERSPECTIVE = 0.72;

export type TitanStateName =
  | 'intro' | 'idle' | 'observe' | 'walk' | 'run' | 'chase' | 'windup' | 'active' | 'recover'
  | 'stagger' | 'down' | 'getup' | 'transform' | 'dead';

export interface Body {
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  altitude: number;
  facingRight: boolean;
}

export type ZoneStyle = 'slam' | 'spike' | 'root' | 'tentacle' | 'beam' | 'rock' | 'pool' | 'rain' | 'eye' | 'ring' | 'claw' | 'mark' | 'fire' | 'web';

export interface Zone {
  shape: 'circle' | 'line' | 'ring' | 'cone';
  style: ZoneStyle;
  x: number;
  y: number;
  r: number;
  ang: number;
  arc: number;
  len: number;
  width: number;
  delay: number;
  dur: number;
  t: number;
  dmg: number;
  force: number;
  type: DamageType;
  reaction: Reaction;
  /** intervalo para repetir dano (poças, raios); 0 = acerta uma vez */
  tick: number;
  nextHit: number;
  crater: number;
  landed: boolean;
  /** velocidade angular (raio varredor) ou radial (onda) */
  speed: number;
  color: string;
  seq: number;
  seed: number;
}

export interface Shot {
  kind: ShotKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  dmg: number;
  force: number;
  type: DamageType;
  reaction: Reaction;
  life: number;
  t: number;
  homing: number;
  lob?: { sx: number; sy: number; tx: number; ty: number; flight: number; radius: number; crater: number };
  color: string;
}

export type TitanEvent =
  | { t: 'impact'; x: number; y: number; r: number; crater: number; color: string; style: ZoneStyle }
  | { t: 'sound'; id: string; gain?: number }
  | { t: 'shake'; amount: number }
  | { t: 'dust'; x: number; y: number; r: number }
  | { t: 'summon'; count: number; x: number; y: number }
  | { t: 'transform' }
  | { t: 'attack'; attack: AttackDef }
  /** o chefe arranca um objeto do cenário para arremessar */
  | { t: 'rip'; x: number; y: number };

export interface BrainHost {
  player: () => { x: number; y: number; radius: number };
  /** devolve false se o jogador estava invulnerável (esquiva) */
  hurt: (damage: number, type: DamageType) => boolean;
  react: (reaction: Reaction, fromX: number, fromY: number, force: number) => void;
  pull: (x: number, y: number, strength: number, dt: number) => void;
  emit: (ev: TitanEvent) => void;
  random: () => number;
}

export interface HitPart {
  name: string;
  dx: number;
  dy: number;
  rx: number;
  ry: number;
  mult: number;
}

const WEAK: Partial<Record<TitanDef['rig'], string>> = {
  costelas: 'CORAÇÃO EXPOSTO', ruina: 'NÚCLEO DA RUÍNA', observador: 'OLHO CENTRAL', devorador: 'GOELA',
  parasita: 'MÃE-PARASITA', sempele: 'CORAÇÃO', aranha: 'SACO DE VENENO', sprite: 'PONTO FRACO',
};
const ARMORED: Partial<Record<TitanDef['rig'], string>> = {
  aranha: 'CARAPAÇA', espinhos: 'CASCA ESPINHOSA', costelas: 'PLACAS DE OSSO', ruina: 'ARMADURA DIVINA', carrasco: 'MANTO BLINDADO',
};

export interface TitanDifficultyTuning {
  speedMult: number;
  windupMult: number;
  recoverMult: number;
  poiseMult: number;
  comboChance: number;
  comboBeforeEnrage: boolean;
  enrageThreshold: number;
}

const DEFAULT_TITAN_TUNING: TitanDifficultyTuning = {
  speedMult: 1,
  windupMult: 1,
  recoverMult: 1,
  poiseMult: 1,
  comboChance: 0,
  comboBeforeEnrage: false,
  enrageThreshold: 0.5,
};

export class TitanBrain {
  readonly def: TitanDef;
  readonly tier: TierConfig;
  body: Body;
  baseDamage: number;
  attackRate: number;
  readonly tuning: TitanDifficultyTuning;

  state: TitanStateName = 'intro';
  stateT = 0;
  stateDur = 0;
  attack: AttackDef | null = null;
  zones: Zone[] = [];
  shots: Shot[] = [];
  enraged = false;
  hidden = false;
  hurtT = 0;
  walkPhase = 0;
  time = 0;
  aim = 0;
  /** altitude extra usada por saltos */
  lift = 0;
  lastPart = '';

  private cds = new Map<string, number>();
  private gcd = 1.2;
  private history: string[] = [];
  private seq = 0;
  private locked = false;
  private poise = 0;
  private breaks = 0;
  private from = { x: 0, y: 0 };
  private to = { x: 0, y: 0 };
  private hitThisAttack = false;
  private trail = 0;
  private windupDur = 1;
  private comboLeft = 0;

  constructor(
    def: TitanDef,
    tier: number,
    body: Body,
    baseDamage: number,
    attackRate = 1,
    tuning?: Partial<TitanDifficultyTuning>
  ) {
    this.def = def;
    this.tier = TIERS[Math.max(0, Math.min(3, tier - 1))];
    this.body = body;
    this.baseDamage = baseDamage;
    this.attackRate = attackRate;
    this.tuning = { ...DEFAULT_TITAN_TUNING, ...tuning };
  }

  get red() {
    return this.tier.tier === 4;
  }
  get color() {
    return this.tier.color ?? this.def.color;
  }
  get scale() {
    return this.body.radius / 56;
  }
  get speed() {
    return this.def.speed * this.tier.speed * this.tuning.speedMult * (this.enraged ? 1.15 : 1);
  }
  get attackIds(): string[] {
    return attacksFor(this.def, this.tier.tier + (this.enraged && this.tier.tier >= 2 ? 1 : 0));
  }
  get progress() {
    return this.stateDur > 0 ? Math.min(1, this.stateT / this.stateDur) : 0;
  }
  get invulnerable() {
    return this.state === 'intro' || this.state === 'transform' || this.state === 'dead' || this.hidden;
  }

  private set(state: TitanStateName, dur = 0) {
    this.state = state;
    this.stateT = 0;
    this.stateDur = dur;
  }

  finishIntro() {
    if (this.state !== 'intro') return;
    this.set('observe', 0.6);
  }

  die() {
    this.set('dead');
    this.zones = [];
    this.shots = [];
    this.attack = null;
    this.hidden = false;
    this.lift = 0;
  }

  // ---------- zonas e acerto ----------

  private zone(p: Partial<Zone> & Pick<Zone, 'shape' | 'style' | 'x' | 'y'>): Zone {
    const a = this.attack;
    const z: Zone = {
      r: 0, ang: 0, arc: 0, len: 0, width: 0, delay: 0, dur: 0.18, t: 0,
      dmg: a ? this.baseDamage * a.dmg * this.tier.dmg : 0,
      force: a?.force ?? 0,
      type: a?.type ?? 'impacto',
      reaction: a?.reaction ?? 'recuo',
      tick: 0, nextHit: 0, crater: 0, landed: false, speed: 0,
      color: this.color, seq: this.seq, seed: this.seq * 17 + this.zones.length,
      ...p,
    };
    this.zones.push(z);
    return z;
  }

  static zoneHits(z: Zone, px: number, py: number, pr: number): boolean {
    const dx = px - z.x;
    const dy = (py - z.y) / PERSPECTIVE;
    if (z.shape === 'circle') return Math.hypot(dx, dy) <= z.r + pr;
    if (z.shape === 'ring') return Math.abs(Math.hypot(dx, dy) - z.r) <= z.width / 2 + pr * 0.6;
    if (z.shape === 'cone') {
      const d = Math.hypot(dx, dy);
      if (d > z.r + pr) return false;
      if (d < z.width + pr) return true;
      const diff = Math.atan2(Math.sin(Math.atan2(dy, dx) - z.ang), Math.cos(Math.atan2(dy, dx) - z.ang));
      return Math.abs(diff) <= z.arc / 2 + Math.atan2(pr, d);
    }
    const ux = Math.cos(z.ang);
    const uy = Math.sin(z.ang);
    const t = Math.max(0, Math.min(z.len, dx * ux + dy * uy));
    return Math.hypot(dx - ux * t, dy - uy * t) <= z.width / 2 + pr;
  }

  private strike(z: Zone, host: BrainHost) {
    const p = host.player();
    if (z.dmg <= 0 || !TitanBrain.zoneHits(z, p.x, p.y, p.radius)) return;
    if (host.hurt(Math.round(z.dmg), z.type)) {
      host.react(z.reaction, z.x, z.y, z.force);
      if (z.tick <= 0) z.dmg = 0;
    }
  }

  // ---------- dano recebido ----------

  parts(): HitPart[] {
    const r = this.body.radius;
    const h = this.def.height * this.tier.scale;
    const f = this.body.facingRight ? 1 : -1;
    const lift = -(this.body.altitude + this.lift);
    const list: HitPart[] = [];
    const weak = WEAK[this.def.rig];
    if (weak) list.push({ name: weak, dx: f * r * 0.08, dy: lift - h * 0.48, rx: r * 0.24, ry: r * 0.24, mult: 2 });
    list.push({ name: 'CABEÇA', dx: f * r * 0.22, dy: lift - h * 0.82, rx: r * 0.45, ry: h * 0.16, mult: 1.6 });
    const armor = ARMORED[this.def.rig];
    if (armor) list.push({ name: armor, dx: -f * r * 0.55, dy: lift - h * 0.52, rx: r * 0.55, ry: h * 0.26, mult: 0.45 });
    list.push({ name: 'TRONCO', dx: 0, dy: lift - h * 0.5, rx: r * 0.9, ry: h * 0.3, mult: 1 });
    list.push({ name: 'PERNAS', dx: 0, dy: lift - h * 0.14, rx: r, ry: h * 0.18, mult: 0.8 });
    return list;
  }

  /** Testa um projétil contra o corpo. A mira importa: segue a trajetória para dentro do corpo. */
  hitTest(x: number, y: number, vx: number, vy: number, pr: number): HitPart | null {
    if (this.hidden || this.state === 'dead') return null;
    const parts = this.parts();
    const inside = (p: HitPart, px: number, py: number, pad: number) =>
      ((px - this.body.x - p.dx) / (p.rx + pad)) ** 2 + ((py - this.body.y - p.dy) / (p.ry + pad)) ** 2 <= 1;
    const first = parts.find((p) => inside(p, x, y, pr));
    if (!first) return null;
    const sp = Math.hypot(vx, vy) || 1;
    for (const p of parts) {
      for (let k = 0; k <= this.body.radius * 1.6; k += 6) {
        if (inside(p, x + (vx / sp) * k, y + (vy / sp) * k, pr * 0.5)) return p;
      }
    }
    return first;
  }

  /** Registra o dano: desequilíbrio, atordoamento, queda e transformação. */
  onDamaged(amount: number, host: BrainHost) {
    if (this.state === 'dead') return;
    if (amount > this.body.maxHp * 0.008) this.hurtT = 0.16;
    if (!this.enraged && this.body.hp > 0 && this.body.hp < this.body.maxHp * this.tuning.enrageThreshold) {
      this.enraged = true;
      this.cancelPending();
      this.hidden = false;
      this.lift = 0;
      this.attack = null;
      this.set('transform', 1.7);
      this.zone({ shape: 'ring', style: 'ring', x: this.body.x, y: this.body.y, r: this.body.radius, width: 34, speed: 300, delay: 1.25, dur: 1.2, dmg: this.baseDamage * 0.7, force: 700 });
      host.emit({ t: 'transform' });
      host.emit({ t: 'sound', id: 'titan_roar' });
      return;
    }
    if (this.state === 'stagger' || this.state === 'down' || this.state === 'getup' || this.invulnerable) return;
    this.poise += amount;
    if (this.poise > this.body.maxHp * (0.11 + this.tier.tier * 0.015) * this.tuning.poiseMult) {
      this.poise = 0;
      this.breaks++;
      this.cancelPending();
      this.attack = null;
      this.lift = 0;
      this.hidden = false;
      if (this.breaks % 3 === 0) {
        this.set('down', 2.3);
        host.emit({ t: 'impact', x: this.body.x, y: this.body.y, r: this.body.radius * 1.3, crater: this.body.radius * 0.9, color: this.color, style: 'slam' });
      } else this.set('stagger', 1.25);
      host.emit({ t: 'sound', id: 'bone_break' });
    }
  }

  /** golpes interrompidos não continuam ativos */
  private cancelPending() {
    this.zones = this.zones.filter((z) => z.seq !== this.seq || z.t >= z.delay);
  }

  // ---------- ataques ----------

  private choose(dist: number, host: BrainHost): AttackDef | null {
    const pool: AttackDef[] = [];
    for (const id of this.attackIds) {
      const a = ATTACKS[id];
      if (!a || (this.cds.get(id) ?? 0) > 0) continue;
      const reachScale = Math.max(1, this.scale);
      if (dist < a.range[0] || dist > a.range[1] * reachScale) continue;
      const repeats = this.history.filter((h) => h === id).length;
      const weight = repeats ? 1 : 4;
      for (let i = 0; i < weight; i++) pool.push(a);
    }
    return pool.length ? pool[Math.floor(host.random() * pool.length)] : null;
  }

  /** Força um ataque (usado em testes e na arena). */
  startAttack(a: AttackDef, host: BrainHost, windupMult = 1) {
    this.attack = a;
    this.seq++;
    this.locked = false;
    this.hitThisAttack = false;
    this.history = [...this.history.slice(-2), a.id];
    this.cds.set(a.id, (a.cd * this.tier.cooldown) / this.attackRate);
    this.windupDur = a.windup * windupMult * this.tuning.windupMult * (this.tier.tier >= 3 ? 0.9 : 1);
    this.set('windup', this.windupDur);
    if (a.pattern.kind === 'burrow') {
      this.hidden = true;
      host.emit({ t: 'impact', x: this.body.x, y: this.body.y, r: this.body.radius, crater: this.body.radius * 0.8, color: this.color, style: 'rock' });
    }
    if (a.pattern.kind === 'lob' && (a.pattern.shot === 'rock' || a.pattern.shot === 'pillar')) {
      host.emit({ t: 'rip', x: this.body.x, y: this.body.y });
    }
    host.emit({ t: 'attack', attack: a });
    host.emit({ t: 'sound', id: a.cls === 'leve' ? 'titan_grunt' : a.cls === 'distancia' ? 'titan_charge' : 'titan_roar', gain: a.cls === 'leve' ? 0.6 : 0.8 });
  }

  /** Trava a mira e cria os avisos; o dano acontece nas mesmas formas. */
  private lock(host: BrainHost) {
    const a = this.attack!;
    const b = this.body;
    const p = host.player();
    const s = Math.max(0.8, this.scale);
    this.locked = true;
    this.aim = Math.atan2((p.y - b.y) / PERSPECTIVE, p.x - b.x);
    const ux = Math.cos(this.aim);
    const uy = Math.sin(this.aim) * PERSPECTIVE;
    const left = Math.max(0.05, this.windupDur - this.stateT);
    const pt = a.pattern;
    this.from = { x: b.x, y: b.y };
    this.to = { x: p.x, y: p.y };

    switch (pt.kind) {
      case 'cone':
      case 'grab': {
        const hits = pt.kind === 'cone' ? pt.hits ?? 1 : 1;
        for (let i = 0; i < hits; i++) {
          this.zone({ shape: 'cone', style: 'claw', x: b.x, y: b.y, r: b.radius + pt.reach * s, width: b.radius * 0.7, ang: this.aim, arc: pt.arc, delay: left + i * 0.26, dur: 0.14 });
        }
        break;
      }
      case 'circle': {
        const off = pt.offset * s;
        this.zone({ shape: 'circle', style: 'slam', x: b.x + ux * off, y: b.y + uy * off, r: pt.reach * s, delay: left, crater: (a.crater ?? 0) * s });
        break;
      }
      case 'ring': {
        for (let i = 0; i < (pt.count ?? 1); i++) {
          this.zone({ shape: 'ring', style: 'ring', x: b.x, y: b.y, r: b.radius, width: 30, speed: pt.speed, delay: left + i * 0.45, dur: (pt.maxR * s - b.radius) / pt.speed });
        }
        this.zone({ shape: 'circle', style: 'slam', x: b.x, y: b.y, r: b.radius * 1.15, delay: left, crater: (a.crater ?? 0) * s });
        break;
      }
      case 'charge':
      case 'dive': {
        const len = pt.speed * a.active;
        this.zone({ shape: 'line', style: 'mark', x: b.x, y: b.y, len, width: pt.width * 2 * s, ang: this.aim, delay: left, dur: 0, dmg: 0 });
        this.to = { x: b.x + ux * len, y: b.y + uy * len };
        break;
      }
      case 'leap': {
        this.zone({ shape: 'circle', style: 'slam', x: p.x, y: p.y, r: pt.radius * s, delay: left + a.active, crater: (a.crater ?? 0) * s });
        break;
      }
      case 'line': {
        for (let lane = 0; lane < pt.lanes; lane++) {
          const ang = this.aim + (pt.lanes > 1 ? (lane / pt.lanes) * pt.fan : 0);
          for (let i = 0; i < pt.spikes; i++) {
            const d = b.radius + 30 + i * pt.radius * 1.45;
            this.zone({ shape: 'circle', style: a.id === 'tentaculos' ? 'tentacle' : 'spike', x: b.x + Math.cos(ang) * d, y: b.y + Math.sin(ang) * d * PERSPECTIVE, r: pt.radius, delay: left + i * 0.07, dur: 0.22, crater: a.crater ?? 0 });
          }
        }
        break;
      }
      case 'rain': {
        for (let i = 0; i < pt.count; i++) {
          const ang = host.random() * Math.PI * 2;
          const d = i % 5 === 0 ? 0 : Math.sqrt(host.random()) * pt.spread;
          this.zone({ shape: 'circle', style: a.id === 'raizes' ? 'root' : 'rain', x: p.x + Math.cos(ang) * d, y: p.y + Math.sin(ang) * d * PERSPECTIVE, r: pt.radius, delay: left + i * pt.stagger, crater: a.crater ?? 0 });
        }
        break;
      }
      case 'cage': {
        const gap = Math.floor(host.random() * pt.count);
        for (let i = 0; i < pt.count; i++) {
          if (i === gap || i === (gap + 1) % pt.count) continue;
          const ang = (i / pt.count) * Math.PI * 2;
          this.zone({ shape: 'circle', style: 'eye', x: p.x + Math.cos(ang) * pt.dist, y: p.y + Math.sin(ang) * pt.dist * PERSPECTIVE, r: pt.radius, delay: left, dur: 1.8, tick: 0.5 });
        }
        this.zone({ shape: 'circle', style: 'eye', x: p.x, y: p.y, r: pt.dist * 0.55, delay: left + 1.1, dur: 0.25 });
        break;
      }
      case 'beam': {
        this.zone({ shape: 'line', style: 'beam', x: b.x, y: b.y, len: pt.length * s, width: pt.width * s, ang: this.aim - pt.sweep / 2, speed: pt.sweep / a.active, delay: left, dur: a.active, tick: 0.45 });
        break;
      }
      case 'blink': {
        const behind = this.aim;
        this.to = { x: p.x + Math.cos(behind) * 90, y: p.y + Math.sin(behind) * 90 * PERSPECTIVE };
        this.zone({ shape: 'cone', style: 'claw', x: this.to.x, y: this.to.y, r: b.radius + pt.reach * s, width: b.radius * 0.6, ang: behind + Math.PI, arc: pt.arc, delay: left + 0.12 });
        break;
      }
      case 'burrow': {
        this.to = { x: p.x, y: p.y };
        this.zone({ shape: 'circle', style: 'slam', x: p.x, y: p.y, r: pt.radius * s, delay: left, crater: (a.crater ?? 0) * s });
        break;
      }
      case 'pull': {
        this.zone({ shape: 'circle', style: 'slam', x: b.x, y: b.y, r: pt.blast * s, delay: left + a.active, crater: (a.crater ?? 0) * s });
        break;
      }
      case 'lob': {
        for (let i = 0; i < pt.count; i++) {
          const ang = host.random() * Math.PI * 2;
          const d = i === 0 ? 0 : (0.4 + host.random() * 0.6) * pt.scatter;
          const tx = p.x + Math.cos(ang) * d;
          const ty = p.y + Math.sin(ang) * d * PERSPECTIVE;
          const flight = pt.flight + i * 0.14;
          this.zone({ shape: 'circle', style: 'mark', x: tx, y: ty, r: pt.radius * s, delay: left + flight, dur: 0, dmg: 0 });
          this.shots.push({
            kind: pt.shot, x: b.x, y: b.y, vx: 0, vy: 0, r: 14 * s,
            dmg: this.baseDamage * a.dmg * this.tier.dmg, force: a.force, type: a.type, reaction: a.reaction,
            life: flight, t: -left, homing: 0, color: this.color,
            lob: { sx: b.x, sy: b.y - this.def.height * 0.75, tx, ty, flight, radius: pt.radius * s, crater: (a.crater ?? 0) * s },
          });
        }
        break;
      }
      default:
        break;
    }
  }

  private fire(host: BrainHost, volley: number) {
    const a = this.attack!;
    const pt = a.pattern;
    if (pt.kind !== 'shots') return;
    const b = this.body;
    const p = host.player();
    const s = Math.max(0.8, this.scale);
    const oy = b.y - this.def.height * 0.3;
    const aim = Math.atan2(p.y - oy, p.x - b.x);
    const count = pt.count + (this.tier.tier >= 3 ? 2 : 0);
    const full = pt.spread > 6;
    for (let i = 0; i < count; i++) {
      const off = full ? (i / count) * Math.PI * 2 + volley * 0.3 : count > 1 ? (i / (count - 1) - 0.5) * pt.spread : 0;
      const ang = aim + off;
      this.shots.push({
        kind: pt.shot, x: b.x + Math.cos(ang) * b.radius * 0.7, y: oy + Math.sin(ang) * b.radius * 0.5,
        vx: Math.cos(ang) * pt.speed, vy: Math.sin(ang) * pt.speed,
        r: (pt.shot === 'spike' || pt.shot === 'feather' ? 9 : 15) * s,
        dmg: this.baseDamage * a.dmg * this.tier.dmg, force: a.force, type: a.type, reaction: a.reaction,
        life: 3.2, t: 0, homing: pt.homing ?? 0, color: this.color,
      });
    }
    if (this.shots.length > 90) this.shots.splice(0, this.shots.length - 90);
    host.emit({ t: 'sound', id: 'titan_shot' });
  }

  private volleysFired = 0;

  private beginActive(host: BrainHost) {
    const a = this.attack!;
    const pt = a.pattern;
    const b = this.body;
    this.set('active', a.active);
    this.volleysFired = 0;
    if (pt.kind === 'blink') {
      host.emit({ t: 'dust', x: b.x, y: b.y, r: b.radius });
      b.x = this.to.x;
      b.y = this.to.y;
      host.emit({ t: 'sound', id: 'titan_blink' });
    } else if (pt.kind === 'burrow') {
      b.x = this.to.x;
      b.y = this.to.y;
      this.hidden = false;
    } else if (pt.kind === 'summon') {
      host.emit({ t: 'summon', count: pt.count + this.tier.tier - 1, x: b.x, y: b.y });
    }
  }

  private updateActive(dt: number, host: BrainHost) {
    const a = this.attack!;
    const pt = a.pattern;
    const b = this.body;
    const k = this.progress;
    if (pt.kind === 'charge' || pt.kind === 'dive') {
      b.x = this.from.x + (this.to.x - this.from.x) * k;
      b.y = this.from.y + (this.to.y - this.from.y) * k;
      this.lift = pt.kind === 'dive' ? Math.sin(Math.PI * k) * 30 - (k > 0.3 && k < 0.7 ? b.altitude * 0.8 : 0) : 0;
      const p = host.player();
      if (!this.hitThisAttack && Math.hypot(p.x - b.x, (p.y - b.y) / PERSPECTIVE) < pt.width * Math.max(0.8, this.scale) + p.radius) {
        if (host.hurt(Math.round(this.baseDamage * a.dmg * this.tier.dmg), a.type)) {
          this.hitThisAttack = true;
          host.react(a.reaction, b.x, b.y, a.force);
        }
      }
      if (Math.floor(this.stateT / 0.09) !== Math.floor((this.stateT - dt) / 0.09)) host.emit({ t: 'dust', x: b.x, y: b.y, r: b.radius * 0.8 });
    } else if (pt.kind === 'leap') {
      b.x = this.from.x + (this.to.x - this.from.x) * k;
      b.y = this.from.y + (this.to.y - this.from.y) * k;
      this.lift = Math.sin(Math.PI * k) * 240;
    } else if (pt.kind === 'pull') {
      host.pull(b.x, b.y, pt.strength, dt);
    } else if (pt.kind === 'shots') {
      const volleys = pt.volleys ?? 1;
      const due = Math.min(volleys, 1 + Math.floor(k * volleys));
      while (this.volleysFired < due) this.fire(host, this.volleysFired++);
    }
  }

  private finishAttack() {
    const a = this.attack!;
    this.lift = 0;
    // níveis altos: golpes pesados ganham uma segunda onda de energia
    if (this.red && a.cls === 'pesado' && a.pattern.kind !== 'grab') {
      this.zone({ shape: 'ring', style: 'fire', x: this.body.x, y: this.body.y, r: this.body.radius, width: 26, speed: 260, delay: 0.3, dur: 1.1, dmg: this.baseDamage * 0.55, force: 380, type: 'fogo', reaction: 'queimando' });
    }
    this.set('recover', a.recover * this.tuning.recoverMult * (this.tier.tier >= 3 ? 0.8 : 1));
  }

  // ---------- atualização ----------

  update(dt: number, host: BrainHost) {
    if (this.state === 'dead') return;
    this.time += dt;
    this.stateT += dt;
    this.gcd -= dt;
    this.hurtT = Math.max(0, this.hurtT - dt);
    this.poise = Math.max(0, this.poise - this.body.maxHp * 0.012 * dt);
    for (const [k, v] of this.cds) this.cds.set(k, v - dt);
    this.updateZones(dt, host);
    this.updateShots(dt, host);
    if (this.state === 'intro') return;

    const b = this.body;
    const p = host.player();
    const dx = p.x - b.x;
    const dy = p.y - b.y;
    const centerDist = Math.hypot(dx, dy) || 1;
    const dist = Math.max(0, centerDist - b.radius);
    if (this.state !== 'active' && this.state !== 'down' && !(this.state === 'windup' && this.locked)) b.facingRight = dx >= 0;

    switch (this.state) {
      case 'windup': {
        const a = this.attack!;
        // o chefe segue o alvo no início da preparação e depois se compromete
        const lockAt = a.pattern.kind === 'burrow' ? 0.5 : a.pattern.kind === 'shots' ? 0.9 : 0.35;
        if (a.pattern.kind === 'burrow' && !this.locked) {
          b.x += (dx / centerDist) * 240 * dt;
          b.y += (dy / centerDist) * 240 * dt;
          if (Math.floor(this.stateT / 0.12) !== Math.floor((this.stateT - dt) / 0.12)) host.emit({ t: 'dust', x: b.x, y: b.y, r: 30 });
        }
        if (!this.locked && this.progress >= lockAt) this.lock(host);
        if (this.progress >= 1) this.beginActive(host);
        break;
      }
      case 'active':
        this.updateActive(dt, host);
        if (this.progress >= 1) this.finishAttack();
        break;
      case 'recover':
        if (this.progress >= 1) {
          this.attack = null;
          // nível vermelho ou dificuldade Difícil+ encadeia combinações
          if ((this.tier.tier === 4 || this.tuning.comboChance > 0) && this.comboLeft > 0) {
            const next = this.choose(dist, host);
            this.comboLeft--;
            if (next) {
              this.startAttack(next, host, 0.75);
              break;
            }
          }
          this.gcd = (0.9 * this.tier.cooldown * (this.enraged ? 0.75 : 1)) / this.attackRate;
          if (host.random() < 0.3 - this.tier.tier * 0.05 && dist > 130) this.set('observe', 0.7);
          else this.set('walk');
        }
        break;
      case 'stagger':
      case 'observe':
      case 'getup':
      case 'transform':
        if (this.progress >= 1) this.set('walk');
        break;
      case 'down':
        if (this.progress >= 1) this.set('getup', 0.8);
        break;
      default: {
        if (this.gcd <= 0) {
          const next = this.choose(dist, host);
          if (next) {
            const canDiffCombo = this.tuning.comboChance > 0 && (this.enraged || this.tuning.comboBeforeEnrage);
            const comboRollChance = this.tier.tier === 4 ? Math.max(0.55, this.tuning.comboChance) : canDiffCombo ? this.tuning.comboChance : 0;
            this.comboLeft = comboRollChance > 0 && host.random() < comboRollChance ? 1 : 0;
            this.startAttack(next, host);
            break;
          }
        }
        // chefes sem golpe de perto recuam para reabrir a distância em vez de travar
        const tooClose = this.attackIds.every((id) => ATTACKS[id].range[0] > dist);
        const mode: TitanStateName = tooClose ? 'run' : dist > 420 ? 'chase' : dist > 200 ? 'run' : dist > 24 ? 'walk' : 'idle';
        this.state = mode;
        const mult = tooClose ? -1.4 : mode === 'chase' ? 2.3 : mode === 'run' ? 1.5 : mode === 'walk' ? 1 : 0;
        b.x += (dx / centerDist) * this.speed * mult * dt;
        b.y += (dy / centerDist) * this.speed * mult * dt;
        this.walkPhase += this.speed * Math.abs(mult) * dt * 0.06;
        if (this.red && mult > 0) {
          this.trail -= dt;
          if (this.trail <= 0) {
            this.trail = 0.35;
            this.zone({ shape: 'circle', style: 'fire', x: b.x, y: b.y, r: b.radius * 0.6, delay: 0.5, dur: 2.2, tick: 0.7, dmg: this.baseDamage * 0.3, force: 0, type: 'fogo', reaction: 'queimando' });
          }
        }
        // nunca fica para trás: salta de volta para a arena
        if (centerDist > 1000) {
          b.x = p.x - (dx / centerDist) * 460;
          b.y = p.y - (dy / centerDist) * 460;
          host.emit({ t: 'impact', x: b.x, y: b.y, r: b.radius * 1.4, crater: b.radius, color: this.color, style: 'slam' });
        }
      }
    }
  }

  private updateZones(dt: number, host: BrainHost) {
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const z = this.zones[i];
      z.t += dt;
      if (z.t < z.delay) {
        // o raio acompanha o corpo enquanto carrega
        if (z.style === 'beam') {
          z.x = this.body.x;
          z.y = this.body.y;
        }
        continue;
      }
      if (!z.landed) {
        z.landed = true;
        if (z.dmg > 0 && z.shape !== 'ring' && z.style !== 'fire' && z.style !== 'eye') {
          host.emit({ t: 'impact', x: z.x, y: z.y, r: z.r, crater: z.crater, color: z.color, style: z.style });
        }
      }
      const age = z.t - z.delay;
      if (z.shape === 'ring') z.r += z.speed * dt;
      if (z.style === 'beam') z.ang += z.speed * dt;
      if (z.tick > 0) {
        if (z.t >= z.nextHit) {
          const p = host.player();
          if (TitanBrain.zoneHits(z, p.x, p.y, p.radius)) {
            this.strike(z, host);
            z.nextHit = z.t + z.tick;
          }
        }
      } else if (age <= z.dur + 1e-6 || age - dt <= 0) this.strike(z, host);
      if (age >= z.dur) this.zones.splice(i, 1);
    }
    if (this.zones.length > 140) this.zones.splice(0, this.zones.length - 140);
  }

  private updateShots(dt: number, host: BrainHost) {
    const p = host.player();
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      s.t += dt;
      if (s.lob) {
        if (s.t < 0) continue;
        const k = Math.min(1, s.t / s.lob.flight);
        s.x = s.lob.sx + (s.lob.tx - s.lob.sx) * k;
        s.y = s.lob.sy + (s.lob.ty - s.lob.sy) * k - Math.sin(Math.PI * k) * 190;
        if (k >= 1) {
          const z = this.zone({ shape: 'circle', style: s.kind === 'bile' ? 'pool' : 'rock', x: s.lob.tx, y: s.lob.ty, r: s.lob.radius, dur: s.kind === 'bile' ? 4 : 0.1, tick: s.kind === 'bile' ? 0.8 : 0, dmg: s.dmg, force: s.force, type: s.type, reaction: s.reaction, crater: s.lob.crater, color: s.color });
          z.landed = true;
          host.emit({ t: 'impact', x: z.x, y: z.y, r: z.r, crater: z.crater, color: s.color, style: z.style });
          this.strike(z, host);
          this.shots.splice(i, 1);
        }
        continue;
      }
      if (s.homing && s.t < 2.2) {
        const sp = Math.hypot(s.vx, s.vy);
        const cur = Math.atan2(s.vy, s.vx);
        let diff = Math.atan2(p.y - 14 - s.y, p.x - s.x) - cur;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        const a = cur + Math.max(-s.homing * dt, Math.min(s.homing * dt, diff));
        s.vx = Math.cos(a) * sp;
        s.vy = Math.sin(a) * sp;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (Math.hypot(p.x - s.x, p.y - 14 - s.y) < s.r + p.radius) {
        if (host.hurt(Math.round(s.dmg), s.type)) {
          host.react(s.reaction, s.x - s.vx, s.y - s.vy, s.force);
          host.emit({ t: 'dust', x: s.x, y: s.y, r: s.r });
          this.shots.splice(i, 1);
          continue;
        }
      }
      if (s.life <= 0) this.shots.splice(i, 1);
    }
  }
}
