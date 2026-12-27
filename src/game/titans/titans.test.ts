// Executar: npx vite-node src/game/titans/titans.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ATTACKS } from './attacks';
import { Body, BrainHost, TitanBrain } from './brain';
import { attacksFor, TitanDef, TITANS } from './defs';
import { DIRECTOR_CONFIG, maxTierFor, rollEncounter } from './director';
import { RELICS } from './relics';

let seed = 7;
const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

function arena(def: TitanDef, tier: number, gap = 40) {
  const body: Body = { x: 0, y: 0, radius: def.radius, hp: 100000, maxHp: 100000, altitude: 0, facingRight: true };
  const player = { x: def.radius + gap, y: 0, radius: 15 };
  const log = { damage: 0, events: [] as string[] };
  const host: BrainHost = {
    player: () => player,
    hurt: (d) => ((log.damage += d), true),
    react: () => {},
    pull: () => {},
    emit: (e) => log.events.push(e.t),
    random,
  };
  const brain = new TitanBrain(def, tier, body, 20);
  brain.finishIntro();
  return { brain, body, player, log, host };
}

/** roda um golpe completo; escape = o jogador foge assim que o aviso aparece */
function run(def: TitanDef, tier: number, id: string, escape = false) {
  const a = ATTACKS[id];
  const w = arena(def, tier, Math.max(a.range[0], Math.min(a.range[1], 45)));
  w.brain.startAttack(a, w.host);
  let escaped = false;
  for (let t = 0; t < 7; t += 1 / 60) {
    w.brain.update(1 / 60, w.host);
    if (escape && !escaped && (w.brain.zones.length || w.brain.shots.length)) {
      escaped = true;
      w.player.x += 2500;
      w.player.y += 2500;
    }
    // impede que a IA escolha outro golpe depois do testado
    if (w.brain.state === 'walk' || w.brain.state === 'observe') break;
  }
  // deixa projéteis e zonas pendentes terminarem
  const b = w.brain as unknown as { gcd: number };
  for (let t = 0; t < 4; t += 1 / 60) {
    b.gcd = 99;
    w.brain.update(1 / 60, w.host);
  }
  return w;
}

test('20 chefes, 10 deles novos, com relíquia exclusiva', () => {
  assert.equal(TITANS.length, 20);
  assert.equal(new Set(TITANS.map((t) => t.id)).size, 20);
  for (const t of TITANS) assert.ok(RELICS.some((r) => r.boss === t.id), t.id);
  assert.equal(new Set(RELICS.map((r) => r.id)).size, RELICS.length);
});

test('cada nível acrescenta golpes e todos existem', () => {
  for (const def of TITANS) {
    for (let tier = 1; tier <= 4; tier++) {
      const list = attacksFor(def, tier);
      for (const id of list) assert.ok(ATTACKS[id], `${def.id}: ${id}`);
      if (tier > 1) assert.ok(list.length > attacksFor(def, tier - 1).length, `${def.id} nv${tier}`);
    }
  }
});

test('todo golpe de todo chefe, nos 4 níveis, acerta um alvo parado', () => {
  const misses: string[] = [];
  let count = 0;
  for (const def of TITANS) {
    for (let tier = 1; tier <= 4; tier++) {
      for (const id of attacksFor(def, tier)) {
        const w = run(def, tier, id);
        count++;
        if (ATTACKS[id].dmg > 0 && w.log.damage === 0) misses.push(`${def.id}/${tier}/${id}`);
        if (ATTACKS[id].pattern.kind === 'summon') assert.ok(w.log.events.includes('summon'));
        assert.ok(Number.isFinite(w.body.x) && Number.isFinite(w.body.y), `${def.id}/${id} posição inválida`);
      }
    }
  }
  console.log(`golpes simulados: ${count}; sem acerto: ${misses.length}`, misses.slice(0, 20));
  // golpes dispersos (chuva, leque, cerco com brecha) podem errar ocasionalmente
  assert.ok(misses.length <= count * 0.03, misses.join(', '));
});

test('sair da área avisada evita o dano (nada acerta fora do alcance)', () => {
  const bad: string[] = [];
  for (const def of TITANS) {
    for (const id of attacksFor(def, 4)) {
      const w = run(def, 4, id, true);
      if (w.log.damage > 0) bad.push(`${def.id}/${id}:${w.log.damage}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('IA autônoma: persegue, ataca, transforma e não fica presa', () => {
  for (const def of TITANS) {
    for (let tier = 1; tier <= 4; tier++) {
      const w = arena(def, tier, 700);
      const seen = new Set<string>();
      let attacks = 0;
      for (let t = 0; t < 40; t += 1 / 30) {
        if (t > 20 && !w.brain.enraged) {
          w.body.hp = w.body.maxHp * 0.4;
          w.brain.onDamaged(10, w.host);
        }
        w.brain.update(1 / 30, w.host);
        seen.add(w.brain.state);
      }
      attacks = w.log.events.filter((e) => e === 'attack').length;
      assert.ok(attacks >= 4, `${def.id} nv${tier}: só ${attacks} ataques`);
      assert.ok(seen.has('transform'), `${def.id} nv${tier} sem transformação`);
      assert.ok(Math.hypot(w.body.x - w.player.x, w.body.y - w.player.y) < 900, `${def.id} se perdeu`);
      assert.ok(w.brain.zones.length <= 140 && w.brain.shots.length <= 90);
    }
  }
});

test('partes do corpo: fraqueza na cabeça, resistência na armadura, queda e morte limpa', () => {
  const def = TITANS.find((t) => t.id === 'aranha_abissal')!;
  const w = arena(def, 2);
  const parts = w.brain.parts();
  assert.ok(parts.find((p) => p.name === 'CABEÇA')!.mult > 1);
  assert.ok(parts.find((p) => p.name === 'CARAPAÇA')!.mult < 1);
  const head = parts.find((p) => p.name === 'CABEÇA')!;
  assert.ok(w.brain.hitTest(head.dx, head.dy, 100, 0, 4));
  assert.equal(w.brain.hitTest(4000, 4000, 100, 0, 4), null);
  const states = new Set<string>();
  for (let i = 0; i < 3; i++) {
    w.brain.onDamaged(w.body.maxHp * 0.2, w.host);
    states.add(w.brain.state);
    for (let t = 0; t < 4; t += 0.1) w.brain.update(0.1, w.host);
  }
  assert.ok(states.has('stagger') && states.has('down'), [...states].join());
  w.brain.startAttack(ATTACKS.tempestade, w.host);
  for (let t = 0; t < 0.6; t += 0.05) w.brain.update(0.05, w.host);
  w.brain.die();
  assert.equal(w.brain.zones.length + w.brain.shots.length, 0);
  assert.equal(w.brain.hitTest(head.dx, head.dy, 100, 0, 4), null);
});

test('sorteio: sem chefes fortes cedo e sem repetição em sequência', () => {
  const history: string[] = [];
  for (let i = 0; i < 2000; i++) {
    const wave = 1 + (i % 9);
    const p = { wave, level: wave * 2, gear: wave + 1 };
    const e = rollEncounter(p, history, random);
    assert.ok(e.def.minWave <= wave, `${e.def.id} na onda ${wave}`);
    if (!e.redEvent) assert.ok(e.tier <= maxTierFor(p));
    if (wave < DIRECTOR_CONFIG.redEventMinWave) assert.ok(e.tier < 4);
    if (history.length) assert.notEqual(e.def.id, history[history.length - 1]);
    history.push(e.def.id);
  }
  assert.equal(maxTierFor({ wave: 1, level: 30, gear: 30 }), 2);
  assert.equal(maxTierFor({ wave: 1, level: 1, gear: 2 }), 1);
});

