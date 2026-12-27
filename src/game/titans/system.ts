// Liga os chefes ao motor: presságios, apresentações, reações físicas, crateras,
// destroços, morte com desmembramento e os poderes das relíquias.

import { craterSprite, CRATER_RIM, CRATER_SIZE } from '../fx/craterArt';
import { Reaction } from './attacks';
import { BrainHost, HitPart, PERSPECTIVE, TitanBrain, TitanEvent } from './brain';
import { TitanDef, TIERS } from './defs';
import { DIRECTOR_CONFIG, Encounter, rollEncounter, Progress } from './director';
import { HeldRelic, relicById, RelicRarity } from './relics';
import { drawEntranceFx, drawGlow, drawShot, drawZonesAir, drawZonesGround, entranceTransform } from './render';
import { poseFor, PoseState } from './rigs';
import { drawBossFrame } from '../bossSprites';

type Ctx = CanvasRenderingContext2D;

export interface TitanActor {
  id: number;
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  altitude: number;
  facingRight: boolean;
  alive: boolean;
  titan?: TitanBrain;
}

export interface SpriteInfo {
  spr: HTMLCanvasElement;
  w: number;
  h: number;
  flip: boolean;
}

export interface Arena {
  player: () => { x: number; y: number; radius: number; hp: number; maxHp: number; damageMult: number; dodgeTimer: number };
  movePlayer: (dx: number, dy: number) => void;
  hurtPlayer: (damage: number) => boolean;
  burnPlayer: (damage: number) => void;
  healPlayer: (amount: number) => void;
  revivePlayer: (fraction: number) => void;
  queryEnemies: (x: number, y: number, r: number) => TitanActor[];
  damage: (actor: TitanActor, amount: number, kx: number, ky: number, color: string) => void;
  freeze: (actor: TitanActor, seconds: number) => void;
  summon: (count: number, x: number, y: number) => void;
  shake: (amount: number) => void;
  burst: (x: number, y: number, r: number, color: string) => void;
  lightning: (x1: number, y1: number, x2: number, y2: number, color: string) => void;
  sound: (id: string, gain?: number) => void;
  /** destrói cenário no raio; devolve true se algo quebrou */
  smash: (x: number, y: number, r: number) => boolean;
  splat: (x: number, y: number, size: number) => void;
  corpse: (actor: TitanActor, sprite: HTMLCanvasElement, w: number, h: number) => void;
}

interface Crater {
  x: number;
  y: number;
  r: number;
  variant: number;
  rot: number;
  age: number;
}
interface Debris {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  s: number;
  rot: number;
  vr: number;
  life: number;
  color: string;
}
interface Dust {
  x: number;
  y: number;
  r: number;
  life: number;
  max: number;
}
interface Bloom {
  actor: TitanActor;
  ox: number;
  oy: number;
  nx: number;
  ny: number;
  t: number;
  size: number;
  color: string;
  part: HitPart;
}
interface Corpse {
  actor: TitanActor;
  brain: TitanBrain;
  t: number;
  next: number;
  sprite: SpriteInfo | null;
}

const MAX_CRATERS = 30;
const MAX_DEBRIS = 240;
const MAX_DUST = 60;
const MAX_BLOOMS = 18;

let dustSprite: HTMLCanvasElement | null = null;
function dust(): HTMLCanvasElement {
  if (dustSprite) return dustSprite;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  for (let i = 0; i < 22; i++) {
    const x = 64 + Math.cos(i * 2.4) * (i % 7) * 5;
    const y = 64 + Math.sin(i * 2.4) * (i % 5) * 6;
    const gr = g.createRadialGradient(x, y, 0, x, y, 28);
    gr.addColorStop(0, 'rgba(132,112,94,0.34)');
    gr.addColorStop(1, 'rgba(132,112,94,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  }
  return (dustSprite = c);
}

export class TitanSystem {
  craters: Crater[] = [];
  private debris: Debris[] = [];
  private dusts: Dust[] = [];
  private blooms: Bloom[] = [];
  private corpses: Corpse[] = [];
  private time = 0;

  omen: { enc: Encounter; t: number; roaming: boolean; x: number; y: number } | null = null;
  history: string[] = [];
  private lastEncounterPos = { x: 256, y: 256 };

  // efeitos sobre o jogador
  private kbx = 0;
  private kby = 0;
  private stun = 0;
  private stunImmune = 0;
  private root = 0;
  private slow = 0;
  private burn = 0;
  private burnTick = 0;
  private burnDmg = 0;
  private grab: { actor: TitanActor; t: number } | null = null;

  relics: HeldRelic[] = [];
  private procCd = new Map<string, number>();
  private revived = false;
  private lastDodge = 0;

  constructor(private arena: Arena) {}

  reset() {
    this.craters = [];
    this.debris = [];
    this.dusts = [];
    this.blooms = [];
    this.corpses = [];
    this.omen = null;
    this.history = [];
    this.lastEncounterPos = { x: 256, y: 256 };
    this.clearPlayerEffects();
    this.relics = [];
    this.procCd.clear();
    this.revived = false;
  }

  clearPlayerEffects() {
    this.kbx = this.kby = 0;
    this.stun = this.stunImmune = this.root = this.slow = this.burn = 0;
    this.grab = null;
  }

  // ---------- sorteio e presságio ----------

  beginOmen(progress: Progress, roaming: boolean, forced?: Encounter) {
    const enc = forced ?? rollEncounter(progress, this.history, Math.random);
    const p = this.arena.player();
    this.omen = { enc, t: forced ? DIRECTOR_CONFIG.omenSeconds - 1.2 : 0, roaming, x: p.x, y: p.y };
    this.arena.sound('rumble');
  }

  registerSpawn(def: TitanDef) {
    this.history = [...this.history.slice(-7), def.id];
    const p = this.arena.player();
    this.lastEncounterPos = { x: p.x, y: p.y };
  }

  /** Encontro errante em áreas exploradas. */
  shouldRoam(dt: number, wave: number): boolean {
    if (this.omen || wave < DIRECTOR_CONFIG.roamMinWave) return false;
    const p = this.arena.player();
    if (Math.hypot(p.x - this.lastEncounterPos.x, p.y - this.lastEncounterPos.y) < DIRECTOR_CONFIG.roamDistance) return false;
    return Math.random() < DIRECTOR_CONFIG.roamChancePerSec * dt;
  }

  /** devolve o encontro quando o presságio termina */
  updateOmen(dt: number): { enc: Encounter; roaming: boolean } | null {
    const o = this.omen;
    if (!o) return null;
    const before = o.t;
    o.t += dt;
    const p = this.arena.player();
    if (Math.floor(o.t / 0.28) !== Math.floor(before / 0.28)) {
      const a = Math.random() * Math.PI * 2;
      this.addDust(p.x + Math.cos(a) * 240, p.y + Math.sin(a) * 160, 30 + o.t * 8);
      this.addDebris(p.x + Math.cos(a) * 240, p.y + Math.sin(a) * 160, 2, o.enc.tier === 4 ? '#8a1c22' : '#6b5343', 120);
      this.arena.shake(0.04 + o.t * 0.014);
    }
    if (Math.floor(o.t / 1.6) !== Math.floor(before / 1.6)) this.arena.sound(o.enc.tier === 4 ? 'heartbeat' : 'rumble', 0.7);
    if (o.t >= DIRECTOR_CONFIG.omenSeconds) {
      this.omen = null;
      return { enc: o.enc, roaming: o.roaming };
    }
    return null;
  }

  // ---------- partículas ----------

  addDust(x: number, y: number, r: number) {
    if (this.dusts.length >= MAX_DUST) this.dusts.shift();
    this.dusts.push({ x, y, r, life: 1.6, max: 1.6 });
  }

  addDebris(x: number, y: number, n: number, color: string, power = 260) {
    for (let i = 0; i < n; i++) {
      if (this.debris.length >= MAX_DEBRIS) this.debris.shift();
      const a = Math.random() * Math.PI * 2;
      const sp = 30 + Math.random() * power;
      this.debris.push({
        x, y, z: 4, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * PERSPECTIVE, vz: 120 + Math.random() * power * 1.3,
        s: 2 + Math.random() * 6, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 16, life: 1.4 + Math.random(), color,
      });
    }
  }

  addCrater(x: number, y: number, r: number) {
    if (r < 20) return;
    const near = this.craters.find((c) => Math.hypot(c.x - x, c.y - y) < Math.min(c.r, r) * 0.75);
    if (near) {
      near.r = Math.min(170, Math.max(near.r, r) * 1.03);
      near.age = 0;
      return;
    }
    this.craters.push({ x, y, r: Math.min(170, r), variant: (Math.random() * 6) | 0, rot: (Math.random() - 0.5) * 0.3, age: 0 });
    if (this.craters.length > MAX_CRATERS) this.craters.shift();
  }

  impact(x: number, y: number, r: number, crater: number, color: string) {
    if (crater > 0) {
      this.addCrater(x, y, crater);
      this.arena.smash(x, y, crater * 1.15);
      this.addDebris(x, y, Math.min(16, 3 + crater / 10), '#5c473a', 120 + crater * 2);
      this.addDust(x, y, crater * 1.1);
    }
    this.arena.burst(x, y, Math.min(170, r), color);
    this.arena.shake(Math.min(0.4, 0.06 + crater / 320));
  }

  // ---------- chefe ----------

  host(actor: TitanActor): BrainHost {
    const a = this.arena;
    return {
      player: a.player,
      hurt: (d) => a.hurtPlayer(d),
      react: (reaction, x, y, force) => this.react(actor, reaction, x, y, force),
      pull: (x, y, strength, dt) => {
        const p = a.player();
        const d = Math.hypot(x - p.x, y - p.y) || 1;
        if (d > actor.radius + 30 && p.dodgeTimer <= 0) a.movePlayer(((x - p.x) / d) * strength * dt, ((y - p.y) / d) * strength * dt);
        if (Math.random() < dt * 30) {
          const g = Math.random() * Math.PI * 2;
          this.debris.push({ x: x + Math.cos(g) * 300, y: y + Math.sin(g) * 210, z: 30, vx: -Math.cos(g) * 420, vy: -Math.sin(g) * 290, vz: 40, s: 3, rot: 0, vr: 8, life: 0.7, color: actor.titan?.color ?? '#aaa' });
        }
      },
      emit: (ev) => this.onEvent(actor, ev),
      random: Math.random,
    };
  }

  private onEvent(actor: TitanActor, ev: TitanEvent) {
    switch (ev.t) {
      case 'impact':
        this.impact(ev.x, ev.y, ev.r, ev.crater, ev.color);
        if (ev.crater > 30) this.arena.sound('heavy_hit', 0.8);
        break;
      case 'sound':
        this.arena.sound(ev.id, ev.gain);
        break;
      case 'shake':
        this.arena.shake(ev.amount);
        break;
      case 'dust':
        this.addDust(ev.x, ev.y, ev.r);
        break;
      case 'summon':
        this.arena.summon(ev.count, ev.x, ev.y);
        break;
      case 'rip':
        // arranca pedra ou coluna do cenário para arremessar
        this.arena.smash(ev.x, ev.y, actor.radius * 3);
        this.addDebris(ev.x, ev.y, 10, '#6b5343', 180);
        break;
      case 'transform':
        this.addDebris(actor.x, actor.y, 24, actor.titan?.color ?? '#f00', 360);
        this.arena.shake(0.5);
        break;
      case 'attack':
        if (ev.attack.pose === 'bite') this.arena.sound('bite');
        break;
    }
  }

  updateBoss(actor: TitanActor, dt: number) {
    const b = actor.titan!;
    b.update(dt, this.host(actor));
    // corpo colossal destrói o que atropela
    if (b.state === 'active' && b.attack?.pose === 'charge') this.arena.smash(actor.x, actor.y, actor.radius * 1.2);
    // corpo físico: o jogador não atravessa o chefe
    if (!b.hidden && b.lift < 30 && actor.altitude < 20 && b.state !== 'intro') {
      const p = this.arena.player();
      const dx = p.x - actor.x;
      const dy = (p.y - actor.y) / PERSPECTIVE;
      const d = Math.hypot(dx, dy);
      const min = actor.radius * 0.8 + p.radius;
      if (d < min && d > 0.1 && p.dodgeTimer <= 0 && !this.grab) {
        const push = (min - d) * Math.min(1, dt * 10);
        this.arena.movePlayer((dx / d) * push, (dy / d) * push);
      }
    }
  }

  private react(actor: TitanActor, reaction: Reaction, fromX: number, fromY: number, force: number) {
    const p = this.arena.player();
    let dx = p.x - fromX;
    let dy = p.y - fromY;
    const d = Math.hypot(dx, dy) || 1;
    dx /= d;
    dy /= d;
    if (reaction === 'agarrado') {
      this.grab = { actor, t: 0.85 };
      this.arena.sound('bone_break', 0.7);
      return;
    }
    this.kbx = dx * force;
    this.kby = dy * force;
    if (reaction === 'derrubado' && this.stunImmune <= 0) {
      this.stun = 0.55;
      this.stunImmune = 2.5;
    } else if (reaction === 'preso' && this.stunImmune <= 0) {
      this.root = 1.3;
      this.stunImmune = 2.5;
    } else if (reaction === 'lento') this.slow = 2.2;
    else if (reaction === 'queimando' && actor.titan) {
      this.burn = 2.4;
      this.burnDmg = Math.max(1, Math.round(actor.titan.baseDamage * 0.12));
    }
  }

  get grabbed() {
    return this.grab !== null;
  }

  /** multiplicador de movimento do caçador (teias, lentidão, crateras) */
  moveFactor(): number {
    if (this.grab || this.stun > 0 || this.root > 0) return 0;
    const p = this.arena.player();
    let f = this.slow > 0 ? 0.55 : 1;
    if (this.craterDepth(p.x, p.y) > 0.45) f *= 0.82;
    return f;
  }

  /** profundidade 0..1 da cratera sob um ponto */
  craterDepth(x: number, y: number): number {
    let depth = 0;
    for (const c of this.craters) {
      const d = Math.hypot(x - c.x, (y - c.y) / 0.66) / c.r;
      if (d < 1) depth = Math.max(depth, (1 - d * d) * Math.min(1, c.r / 90));
    }
    return depth;
  }

  // ---------- acertos no chefe ----------

  onBossHit(actor: TitanActor, x: number, y: number, dirX: number, dirY: number, part: HitPart, color: string, damage: number) {
    const armored = part.mult < 0.7;
    const weak = part.mult > 1.4;
    // normal da superfície atingida (elipse da parte do corpo)
    let nx = (x - actor.x - part.dx) / (part.rx * part.rx);
    let ny = (y - actor.y - part.dy) / (part.ry * part.ry);
    const len = Math.hypot(nx, ny) || 1;
    nx /= len;
    ny /= len;
    if (Math.hypot(nx, ny) < 0.1) {
      nx = -dirX;
      ny = -dirY;
    }
    if (this.blooms.length >= MAX_BLOOMS) this.blooms.shift();
    this.blooms.push({
      actor,
      ox: x - actor.x,
      oy: y - actor.y,
      nx,
      ny,
      t: 0,
      size: Math.min(46, 13 + Math.sqrt(damage) * 2.2),
      color: armored ? '#dbe4ee' : weak ? '#ffe066' : color,
      part,
    });
    if (Math.random() < (armored ? 0.5 : 0.25)) this.addDebris(x, y + 30, armored ? 2 : 3, armored ? '#9aa4ae' : '#7f1d1d', 90);
    this.arena.sound(armored ? 'armor_hit' : weak ? 'bone_break' : 'flesh_hit', armored ? 0.7 : 0.55);
  }

  onBossDeath(actor: TitanActor, sprite: SpriteInfo | null) {
    const brain = actor.titan!;
    brain.die();
    this.blooms = this.blooms.filter((b) => b.actor !== actor);
    this.clearPlayerEffects();
    this.corpses.push({ actor, brain, t: 0, next: 0, sprite });
    this.arena.sound('death_roar');
    if (brain.red) this.impact(actor.x, actor.y, 170, 140, '#ff1f2d');
  }

  // ---------- atualização ----------

  update(dt: number) {
    this.time += dt;
    const p = this.arena.player();
    this.stun = Math.max(0, this.stun - dt);
    this.stunImmune = Math.max(0, this.stunImmune - dt);
    this.root = Math.max(0, this.root - dt);
    this.slow = Math.max(0, this.slow - dt);
    if (Math.abs(this.kbx) + Math.abs(this.kby) > 4) {
      this.arena.movePlayer(this.kbx * dt, this.kby * dt);
      const drag = Math.pow(0.0025, dt);
      this.kbx *= drag;
      this.kby *= drag;
    }
    if (this.grab) {
      const { actor } = this.grab;
      this.grab.t -= dt;
      const dir = actor.facingRight ? 1 : -1;
      const tx = actor.x + dir * actor.radius * 1.3;
      const ty = actor.y + 6;
      this.arena.movePlayer((tx - p.x) * Math.min(1, dt * 14), (ty - p.y) * Math.min(1, dt * 14));
      if (this.grab.t <= 0 || !actor.alive) {
        this.kbx = dir * 1150;
        this.kby = (Math.random() - 0.5) * 500;
        this.stun = 0.45;
        this.grab = null;
        this.arena.sound('heavy_hit');
        this.addDust(p.x, p.y, 40);
      }
    }
    if (this.burn > 0) {
      this.burn -= dt;
      this.burnTick -= dt;
      if (this.burnTick <= 0) {
        this.burnTick = 0.6;
        this.arena.burnPlayer(this.burnDmg);
      }
    }
    this.updateRelics(dt);
    this.updateFx(dt);
  }

  updateFx(dt: number) {
    for (const c of this.craters) c.age += dt;
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.life -= dt;
      if (d.life <= 0) {
        this.debris.splice(i, 1);
        continue;
      }
      if (d.z <= 0 && Math.abs(d.vz) < 20) continue;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vz -= 760 * dt;
      d.z += d.vz * dt;
      d.rot += d.vr * dt;
      if (d.z < 0) {
        d.z = 0;
        d.vz *= -0.32;
        d.vx *= 0.5;
        d.vy *= 0.5;
        d.vr *= 0.4;
      }
    }
    for (const d of this.dusts) d.life -= dt;
    this.dusts = this.dusts.filter((d) => d.life > 0);
    for (const b of this.blooms) b.t += dt;
    this.blooms = this.blooms.filter((b) => b.t < 0.55 && b.actor.alive);
    for (let i = this.corpses.length - 1; i >= 0; i--) {
      const c = this.corpses[i];
      c.t += dt;
      c.brain.time += dt;
      const a = c.actor;
      a.altitude = Math.max(0, a.altitude - dt * 90);
      if (c.t >= c.next && c.t < 2) {
        c.next = c.t + 0.3;
        const x = a.x + (Math.random() - 0.5) * a.radius * 2;
        const y = a.y - Math.random() * c.brain.def.height * 0.8;
        this.arena.splat(x, a.y + (Math.random() - 0.3) * a.radius, 30 + Math.random() * 40);
        this.addDebris(x, y + 40, 6, Math.random() < 0.5 ? '#7f1d1d' : '#d9cbb0', 220);
        this.arena.sound(Math.random() < 0.5 ? 'bone_break' : 'flesh_hit');
      }
      if (c.t >= 2.3) {
        // desaba: vira cadáver permanente e desmembrado
        const snap = c.sprite ?? this.snapshot(c.brain, a);
        this.arena.corpse(a, snap.spr, snap.w, snap.h);
        this.impact(a.x, a.y, a.radius * 2, a.radius * 1.25, c.brain.color);
        this.corpses.splice(i, 1);
      }
    }
  }

  // ---------- relíquias ----------

  addRelic(id: string, rarity: RelicRarity, awakened: boolean, potency: number): HeldRelic {
    this.relics = this.relics.filter((r) => r.id !== id);
    const held = { id, rarity, awakened, potency };
    this.relics.push(held);
    return held;
  }

  removeRelic(id: string) {
    this.relics = this.relics.filter((r) => r.id !== id);
  }

  private blast(x: number, y: number, r: number, damage: number, color: string) {
    for (const e of [...this.arena.queryEnemies(x, y, r)]) {
      const d = Math.hypot(e.x - x, e.y - y) || 1;
      this.arena.damage(e, damage, (e.x - x) / d, (e.y - y) / d, color);
    }
    this.arena.burst(x, y, r * 0.7, color);
  }

  private updateRelics(dt: number) {
    const p = this.arena.player();
    const dodgeStarted = p.dodgeTimer > 0 && this.lastDodge <= 0;
    this.lastDodge = p.dodgeTimer;
    for (const held of this.relics) {
      if (!held.awakened) continue;
      const def = relicById(held.id);
      const proc = def.proc;
      if (!proc) continue;
      const cd = (this.procCd.get(held.id) ?? proc.every) - dt;
      this.procCd.set(held.id, cd);
      if (cd > 0) continue;
      const dmg = Math.round(proc.power * held.potency * p.damageMult);
      const targets = () =>
        [...this.arena.queryEnemies(p.x, p.y, 480)].sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
      let fired = false;
      if (proc.kind === 'quake') {
        this.addCrater(p.x, p.y, 62);
        this.addDust(p.x, p.y, 90);
        this.addDebris(p.x, p.y, 10, '#5c473a', 300);
        this.blast(p.x, p.y, 210, dmg, '#f5c98a');
        this.arena.shake(0.2);
        fired = true;
      } else if (proc.kind === 'nova') {
        this.blast(p.x, p.y, 230, dmg, '#fde68a');
        fired = true;
      } else if (proc.kind === 'bolt' || proc.kind === 'beam') {
        for (const e of targets().slice(0, proc.kind === 'bolt' ? 3 : 1)) {
          this.arena.lightning(p.x, p.y - 26, e.x, e.y - 30, proc.kind === 'bolt' ? '#22d3ee' : '#a78bfa');
          this.arena.damage(e, dmg, 0, 0, '#a78bfa');
          fired = true;
        }
      } else if (proc.kind === 'meteor') {
        for (const e of targets().slice(0, 3)) {
          this.arena.lightning(e.x + 90, e.y - 420, e.x, e.y, '#f97316');
          this.addCrater(e.x, e.y, 44);
          this.blast(e.x, e.y, 90, dmg, '#f97316');
          fired = true;
        }
      } else if (proc.kind === 'frost') {
        for (const e of targets()) {
          if (Math.hypot(e.x - p.x, e.y - p.y) > 240) continue;
          this.arena.freeze(e, 1.3);
          this.arena.lightning(p.x, p.y - 20, e.x, e.y - 14, '#e9d5ff');
          this.arena.damage(e, dmg, 0, 0, '#c084fc');
          fired = true;
        }
      } else if (proc.kind === 'dashblast' && dodgeStarted) {
        this.blast(p.x, p.y, 140, dmg, '#a3e635');
        fired = true;
      }
      if (fired) this.procCd.set(held.id, proc.every);
    }
  }

  private awakened(kind: string): HeldRelic | undefined {
    return this.relics.find((r) => r.awakened && relicById(r.id).proc?.kind === kind);
  }

  onPlayerHurt() {
    const held = this.awakened('thorns');
    if (!held || (this.procCd.get(held.id) ?? 0) > 0) return;
    const proc = relicById(held.id).proc!;
    const p = this.arena.player();
    this.procCd.set(held.id, proc.every);
    this.blast(p.x, p.y, 180, Math.round(proc.power * held.potency * p.damageMult), '#4ade80');
  }

  onKill() {
    for (const held of this.relics) {
      const proc = relicById(held.id).proc;
      if (held.awakened && proc?.kind === 'drain') this.arena.healPlayer(proc.power * held.potency);
    }
  }

  tryRevive(): boolean {
    const held = this.awakened('revive');
    if (!held || this.revived) return false;
    this.revived = true;
    const p = this.arena.player();
    this.arena.revivePlayer(Math.min(1, 0.6 * held.potency));
    this.blast(p.x, p.y, 320, Math.round(260 * held.potency), '#fde68a');
    return true;
  }

  // ---------- desenho ----------

  drawGround(ctx: Ctx, camX: number, camY: number, vw: number, vh: number) {
    for (const c of this.craters) {
      if (Math.abs(c.x - camX) > vw / 2 + c.r * 2 || Math.abs(c.y - camY) > vh / 2 + c.r * 2) continue;
      const w = (CRATER_SIZE / CRATER_RIM) * c.r * 0.9;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(1, 0.68);
      ctx.rotate(c.rot);
      ctx.drawImage(craterSprite(c.variant), -w / 2, -w / 2, w, w);
      ctx.restore();
      if (c.age < 3) drawGlow(ctx, c.x, c.y, c.r * 0.8, '#ff5a1a', (1 - c.age / 3) * 0.45, 0.6);
    }
  }

  drawBossGround(ctx: Ctx, actor: TitanActor) {
    if (actor.titan) drawZonesGround(ctx, actor.titan);
  }

  private body(ctx: Ctx, brain: TitanBrain, radius: number, pose: PoseState) {
    drawBossFrame(ctx, brain, radius, pose);
  }

  private snapshot(brain: TitanBrain, actor: TitanActor): SpriteInfo {
    const h = brain.def.height * brain.tier.scale;
    const c = document.createElement('canvas');
    c.width = Math.ceil(Math.max(actor.radius * 6, h * 2));
    c.height = Math.ceil(h * 1.7);
    const g = c.getContext('2d')!;
    g.translate(c.width / 2, c.height - actor.radius * 0.4);
    this.body(g, brain, actor.radius, { ...poseFor(brain), fall: 0, shake: 0, mouth: 0.8 });
    return { spr: c, w: c.width, h: c.height, flip: true };
  }

  drawBoss(ctx: Ctx, actor: TitanActor, introK: number) {
    const b = actor.titan!;
    if (b.state === 'dead') return;
    const r = actor.radius;
    const h = b.def.height * b.tier.scale;
    const pose = poseFor(b);
    const intro = b.state === 'intro';
    const xf = intro ? entranceTransform(b.def.entrance, introK, h) : { dy: 0, alpha: 1, sx: 1, sy: 1, clip: false };
    if (intro) {
      pose.mouth = introK > 0.62 ? Math.min(1, (introK - 0.62) * 8) : 0;
      pose.raise = introK > 0.62 ? Math.sin(Math.min(1, (introK - 0.62) * 2.8) * Math.PI) * 1.1 : 0;
      pose.spread = pose.raise;
      pose.shake = introK > 0.64 && introK < 0.9 ? Math.sin(this.time * 80) * 4 : 0;
    }
    if (b.hidden) {
      // montículo de terra que persegue o jogador
      for (let i = 0; i < 4; i++) drawGlow(ctx, actor.x + Math.sin(this.time * 17 + i * 2) * 20, actor.y + Math.cos(this.time * 13 + i) * 10, 14, b.color, 0.35);
      ctx.drawImage(dust(), actor.x - r, actor.y - r * 0.7, r * 2, r * 1.4);
      return;
    }
    const air = actor.altitude + b.lift;
    ctx.fillStyle = `rgba(0,0,0,${0.55 * xf.alpha / (1 + air / 200)})`;
    ctx.beginPath();
    ctx.ellipse(actor.x, actor.y + 4, r * 1.35, r * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    // identificador do nível sob os pés
    ctx.strokeStyle = b.color;
    ctx.globalAlpha = 0.45 + Math.sin(this.time * 6) * 0.2;
    ctx.lineWidth = b.red ? 4 : 2;
    ctx.beginPath();
    ctx.ellipse(actor.x, actor.y + 4, r * 1.45, r * 0.66, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    if (intro) drawEntranceFx(ctx, b.def.entrance, introK, actor.x, actor.y, r, h, b.color, false);
    const sink = air < 10 ? this.craterDepth(actor.x, actor.y) * 10 : 0;
    const orbs = (front: boolean) => {
      const o = b.def.orbs;
      if (!o) return;
      for (let i = 0; i < o.count; i++) {
        const a = this.time * (b.enraged ? 3.2 : 2.15) + (i / o.count) * Math.PI * 2;
        if (Math.sin(a) >= 0 !== front) continue;
        drawGlow(ctx, actor.x + Math.cos(a) * r * 1.7, actor.y - air - h * 0.45 + Math.sin(a) * h * 0.22, front ? 22 : 16, b.red ? '#ff1f2d' : o.color, xf.alpha);
      }
    };
    orbs(false);
    ctx.save();
    if (xf.clip) {
      ctx.beginPath();
      ctx.rect(actor.x - r * 6, actor.y - 1400, r * 12, 1400 + r * 0.45);
      ctx.clip();
    }
    ctx.globalAlpha = xf.alpha;
    ctx.translate(actor.x + pose.shake, actor.y - air + xf.dy + sink);
    const dir = actor.facingRight ? 1 : -1;
    ctx.scale(dir * xf.sx, xf.sy);
    ctx.rotate(pose.lean * 0.6 - pose.fall * 1.15);
    ctx.translate(0, pose.bob * 0.5 + pose.crouch * r * 0.3);
    if (b.state === 'transform') ctx.scale(1 + Math.sin(Math.PI * b.progress) * 0.16, 1 + Math.sin(Math.PI * b.progress) * 0.16);
    this.body(ctx, b, r, pose);
    ctx.restore();
    orbs(true);
    if (intro) drawEntranceFx(ctx, b.def.entrance, introK, actor.x, actor.y, r, h, b.color, true);

    // estrelas de atordoamento / queda
    if (b.state === 'stagger' || b.state === 'down') {
      for (let i = 0; i < 4; i++) {
        const a = this.time * 5 + (i * Math.PI) / 2;
        drawGlow(ctx, actor.x + Math.cos(a) * r * 0.7, actor.y - air - h * (b.state === 'down' ? 0.45 : 1.02) + Math.sin(a) * 10, 11, '#fde047', 1);
      }
    }
    if (b.invulnerable && b.state === 'transform') {
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(actor.x, actor.y - h * 0.5, r * 1.6, h * 0.66, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawAir(ctx: Ctx, bosses: TitanActor[]) {
    for (const d of this.debris) {
      ctx.globalAlpha = Math.min(1, d.life * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(d.x - d.s / 2, d.y, d.s, d.s * 0.4);
      ctx.save();
      ctx.translate(d.x, d.y - d.z);
      ctx.rotate(d.rot);
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.moveTo(-d.s, d.s * 0.4);
      ctx.lineTo(-d.s * 0.2, -d.s * 0.8);
      ctx.lineTo(d.s, -d.s * 0.1);
      ctx.lineTo(d.s * 0.3, d.s * 0.7);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    for (const c of this.corpses) {
      const a = c.actor;
      const fall = Math.min(1, c.t / 1.8);
      ctx.save();
      ctx.translate(a.x + Math.sin(c.t * 45) * 5 * (1 - fall), a.y - a.altitude + fall * 8);
      ctx.scale(a.facingRight ? 1 : -1, 1 - fall * 0.25);
      ctx.rotate(-fall * fall * 1.25);
      const pose = { ...poseFor(c.brain), fall: 0, mouth: 1, raise: 1 - fall * 1.6, shake: 0 };
      this.body(ctx, c.brain, a.radius, pose);
      ctx.restore();
    }
    for (const actor of bosses) {
      const b = actor.titan!;
      drawZonesAir(ctx, b);
      for (const s of b.shots) drawShot(ctx, s, this.time);
    }
    // impactos que se espalham pela superfície atingida e dissipam
    for (const bl of this.blooms) {
      const k = bl.t / 0.55;
      const x = bl.actor.x + bl.ox;
      const y = bl.actor.y + bl.oy;
      const tang = Math.atan2(bl.ny, bl.nx);
      drawGlow(ctx, x, y, bl.size * (0.7 + k * 1.1), bl.color, (1 - k) * 0.9);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tang);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = bl.color;
      ctx.lineWidth = 4 * (1 - k) + 1;
      ctx.beginPath();
      ctx.ellipse(0, 0, bl.size * 0.3 * (1 + k), bl.size * (0.4 + k * 1.3), 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = -3; i <= 3; i++) {
        const a = i * 0.38;
        const d0 = bl.size * (0.3 + k * 1.2);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * d0, Math.sin(a) * d0);
        ctx.lineTo(Math.cos(a) * (d0 + 12 * (1 - k)), Math.sin(a) * (d0 + 12 * (1 - k)));
        ctx.stroke();
      }
      ctx.restore();
      if (k < 0.5 && (bl.part.mult > 1.4 || bl.part.mult < 0.7)) {
        ctx.font = '700 12px Manrope, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = bl.color;
        ctx.fillText(bl.part.mult < 0.7 ? `${bl.part.name} · resistente` : `${bl.part.name}!`, x, y - 26 - k * 20);
      }
    }
    for (const d of this.dusts) {
      const k = 1 - d.life / d.max;
      const r = d.r * (0.8 + k * 1.3);
      ctx.globalAlpha = (1 - k) * 0.85;
      ctx.drawImage(dust(), d.x - r, d.y - r * 0.7 - k * 26, r * 2, r * 1.4);
    }
    ctx.globalAlpha = 1;
    // estados do caçador
    const p = this.arena.player();
    if (this.root > 0) {
      ctx.strokeStyle = 'rgba(235,230,255,0.85)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - 20);
        ctx.lineTo(p.x + Math.cos(a) * 34, p.y - 10 + Math.sin(a) * 24);
        ctx.stroke();
      }
    }
    if (this.burn > 0) drawGlow(ctx, p.x, p.y - 22 + Math.sin(this.time * 20) * 4, 30, '#ff6a1a', 0.7);
    if (this.stun > 0) for (let i = 0; i < 3; i++) drawGlow(ctx, p.x + Math.cos(this.time * 8 + i * 2.1) * 18, p.y - 62, 8, '#fde047', 1);
  }

  /** luzes dinâmicas dos poderes */
  lights(add: (x: number, y: number, r: number, color: string, power: number, glow: number) => void, bosses: TitanActor[]) {
    for (const actor of bosses) {
      const b = actor.titan!;
      const color = b.color.length === 7 ? b.color : '#ff2a2a';
      add(actor.x, actor.y - b.def.height * 0.5, b.red ? 340 : 270, color, 0.9, b.red ? 0.22 : 0.12);
      let n = 0;
      for (const z of b.zones) {
        if (z.t < z.delay || n++ > 8) continue;
        if (z.style === 'beam') for (let i = 1; i <= 4; i++) add(z.x + Math.cos(z.ang) * z.len * (i / 4), z.y + Math.sin(z.ang) * z.len * (i / 4) * PERSPECTIVE, 150, color, 0.8, 0.15);
        else if (z.shape === 'circle') add(z.x, z.y, z.r * 2.2, color, 0.8, 0.16);
      }
      for (const s of b.shots.slice(0, 16)) add(s.x, s.y, 80, color, 0.6, 0.16);
    }
  }

  /** véu de presságio e escurecimento cinematográfico (coordenadas de tela) */
  drawScreen(ctx: Ctx, w: number, h: number, intro: { x: number; y: number; k: number; red: boolean } | null) {
    const o = this.omen;
    if (o) {
      const k = Math.min(1, o.t / DIRECTOR_CONFIG.omenSeconds);
      const red = o.enc.tier === 4;
      const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * (0.55 - k * 0.3), w / 2, h / 2, Math.max(w, h) * 0.75);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, red ? `rgba(110,0,8,${0.35 + k * 0.45})` : `rgba(0,0,0,${0.3 + k * 0.5})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.textAlign = 'center';
      ctx.globalAlpha = Math.min(1, o.t) * (0.8 + Math.sin(o.t * 7) * 0.2);
      ctx.font = `700 ${Math.max(14, Math.min(22, w / 40))}px Cinzel, serif`;
      ctx.fillStyle = red ? '#ff5560' : '#e8dfd5';
      ctx.fillText(red ? `ECLIPSE RUBRO — ${o.enc.def.omen}` : `${o.enc.def.omen}...`, w / 2, h * 0.24);
      ctx.globalAlpha = 1;
    }
    if (intro) {
      const a = Math.min(1, intro.k * 5) * Math.min(1, (1 - intro.k) * 6);
      const g = ctx.createRadialGradient(intro.x, intro.y, 90, intro.x, intro.y, Math.max(w, h) * 0.6);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, intro.red ? `rgba(60,0,4,${0.86 * a})` : `rgba(0,0,0,${0.82 * a})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
  }
}

export { TIERS };
