import test from 'node:test';
import assert from 'node:assert/strict';
import { HUNTERS } from './data/hunters';
import { effectiveChance, PROFANE_RELICS, rollProfane, RelicSource } from './data/profaneRelics';
import { DARK_WEAPONS, getWeaponById } from './data/weapons';
import { merchantDelay, merchantOffers } from './merchant';
import { computeWaveComposition } from './rules';
import { createDefaultSave } from './storage';

test('10 caçadores (5 e 5) com arma e habilidade próprias', () => {
  assert.equal(HUNTERS.filter((h) => h.gender === 'M').length, 5);
  assert.equal(HUNTERS.filter((h) => h.gender === 'F').length, 5);
  assert.equal(new Set(HUNTERS.map((h) => h.weaponId)).size, 10);
  assert.equal(new Set(HUNTERS.map((h) => h.skill.name)).size, 10);
  for (const h of HUNTERS) assert.equal(getWeaponById(h.weaponId).id, h.weaponId);
});

test('relíquias: a porcentagem exibida é a sorteada', () => {
  assert.equal(PROFANE_RELICS.length, 16);
  for (const source of ['drop', 'map', 'chest', 'boss'] as RelicSource[]) {
    const n = 200000;
    const hits = new Array(16).fill(0);
    for (let i = 0; i < n; i++) {
      const r = rollProfane(source, (i + 0.5) / n);
      if (r) hits[r.id]++;
    }
    for (const r of PROFANE_RELICS) assert.ok(Math.abs((hits[r.id] / n) * 100 - effectiveChance(r, source)) < 0.01);
  }
});

test('mercador: só do Difícil pra cima, apenas 1 aparição por partida', () => {
  assert.equal(merchantDelay(1, true), Infinity);
  assert.equal(merchantDelay(2, true), Infinity);
  assert.ok(Number.isFinite(merchantDelay(3, true)));
  assert.ok(merchantDelay(4, true) < merchantDelay(3, true));
  assert.equal(merchantDelay(3, false), Infinity);
  assert.equal(merchantDelay(4, false), Infinity);
  assert.equal(merchantDelay(9, false), Infinity);
  const offers = merchantOffers(['dark_0']);
  assert.equal(new Set(offers).size, 3);
  assert.ok(!offers.includes('dark_0'));
  assert.equal(DARK_WEAPONS.length, 6);
});

test('o jogo começa no Difícil e já com força total', () => {
  assert.equal(createDefaultSave().selectedDifficultyId, 'hard');
  const first = computeWaveComposition(1, 'hard', 0);
  assert.ok(first.damageScale >= 1.2);
  assert.ok(first.targetEnemyCap >= 25);
});
