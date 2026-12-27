# Balanceamento (fonte: `src/game/rules.ts`)

- `START_GRACE_SEC` 3 · `WAVE_BREAK_SEC` 10 · `RAMP_FULL_SEC` 360 · chefe: `WAVE_BOSS_TRIGGER_SEC` 80.
- A dificuldade escolhida vale desde o início e cresce até +20% durante `RAMP_FULL_SEC`.
- Chefes (Difícil+): escalam com `computeBossDifficultyScaling` — vida extra (+65% no Difícil até +265% no Apocalipse), maior dano, velocidade, resistência, postura e combos progressivos.
- Criaturas raras só depois de 60 s. Voadores em enxame só da onda 3.
- XP do nível L: `45 + 36(L-1) + 13(L-1)^1.7`.
- Evolução de arma nv5: dano x2,1, cadência x1,18, +1 projétil, +2 perfuração.
- Arma secundária atira a 55% da cadência.

## Relicários
| Raridade | Campo | Chefe | Níveis | Almas | Cura |
|---|---|---|---|---|---|
| Demoníaco | 70% | 0% | 1 | 40 | 30% |
| Místico | 21% | 60% | 1 | 80 | 50% |
| Lendário | 8% | 32% | 2 | 150 | 75% |
| Celestial | 1% | 8% | 3 | 300 | 100% |

Os níveis valem para arma ou poder já equipado; item novo entra no nível 1.

## Mercador das Sombras (`src/game/merchant.ts`)
Aparece apenas 1 vez por partida a partir do Difícil (Difícil: aos 40 s; Hardcore+: aos 28 s). Fica 45 s.

## Relíquias Profanas (`src/game/data/profaneRelics.ts`)
Chances por evento e raridade ficam em `CHANCES`; a tela lê os mesmos números.
