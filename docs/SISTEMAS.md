# Sistemas

## Mapa do código
| Arquivo | Conteúdo |
|---|---|
| `src/game/engine.ts` | loop, jogador, inimigos, armas, poderes, relicários, render |
| `src/game/rules.ts` | ondas, rampa, XP, escolhas de nível, odds e recompensas de baú |
| `src/game/data/weapons.ts` | 40 armas (uma linha cada) |
| `src/game/data/powers.ts` | 18 poderes e melhorias permanentes |
| `src/game/data/difficulties.ts` | 9 dificuldades |
| `src/game/fx/explosions.ts` | explosões e crateras |
| `src/game/titans/` | chefes, IA, relíquias (ver `CHEFES-E-DESTRUICAO.md`) |
| `src/game/fx/arcaneShots.ts` | desenho dos projéteis especiais |
| `src/game/sfx.ts` / `audio.ts` | síntese dos efeitos / música e reprodução |
| `src/components/` | menu, arsenal, HUD, cartas |

## Partida
Intro → 8 s de calmaria → criaturas → chefe aos 80 s da onda → relicário do chefe → 10 s de calmaria → próxima onda (10 ondas).
O jogador começa com 1 arma e 1 poder escolhidos no menu; limite de 3 armas e 4 poderes.

## Relicários
O primeiro surge aos 45 s; depois, 70 s após o anterior sair. Abre ficando 2,2 s dentro do círculo (sair drena o progresso).
Atirar não abre. O de campo some em 45 s se ignorado; o do chefe não some.

## Nova arma
Adicione uma linha em `weapons.ts` (mecânica `arcane` + `fx`), a arte na mesma posição (`weapon_N.webp`) e, se preciso,
um perfil em `sfx.ts`. Efeitos `fx`: burn, poison, slow, freeze, chain, bounce, split, homing, boomerang, aura, lob, execute.

## Novo poder
`PowerId` em `types.ts`, entrada em `powers.ts`, `case` em `activatePower`, nome em `ASCENSION_NAMES`, ícone `icon_<id>.webp`.
