# Balanceamento (fonte: `src/game/rules.ts`)

- `START_GRACE_SEC` 8 · `WAVE_BREAK_SEC` 10 · `RAMP_FULL_SEC` 360 · chefe: `WAVE_BOSS_TRIGGER_SEC` 80.
- A dificuldade escolhida entra aos poucos durante `RAMP_FULL_SEC`; nos primeiros 2 min há ainda um alívio extra.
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
