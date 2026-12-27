# HELLFALL — Survivor Demon

Roguelite de sobrevivência dark fantasy (React + Vite + Canvas).

## Novidades
- 20 chefes com 4 níveis de evolução, entradas cinematográficas, relíquias — ver `docs/CHEFES-E-DESTRUICAO.md`
- Crateras realistas, cenário destrutível,  10 visuais de caçador, carregamento com dicas
- Arena dos Chefes no menu (treino)

## Versão atual
- 20 chefes com sprites gerados por IA (2 passos, preparação, golpe, magia) — `art_src/v3/`, recorte: `npm i --no-save sharp && node scripts/process-v3.cjs`
- Sem sacrifício: cada chefe dropa a própria arma (passivo embutido)
- Roda do Abismo (`src/components/MapRoulette.tsx`) e coleção de 400 relíquias (`src/game/data/collection.ts`)
- Port do núcleo em C# para Unity e Godot em `ports/` (dados: `node scripts/gen-csharp.mjs`)

## Controles
WASD mover · mouse mirar/atirar · Espaço esquiva · 1–3 armas · Q/E/R/T poderes · **V / Shift / botão direito habilidade do caçador** · **F Fúria Demoníaca** · P pausa

## Documentação
Leia `docs/LEIA-ME-PRIMEIRO.md` antes de atualizar o jogo.

## Arte
- `art_src/`  folhas originais geradas (fundo magenta)
- `src/assets/art/`  sprites recortados usados pelo jogo
- Para reprocessar: `npm i --no-save sharp && node scripts/process-art.mjs`

## Sistemas principais
- `src/game/gore.ts`  desmembramento, cadáveres e sangue permanente
- `src/game/cinematic.ts`  iluminação, névoa, brasas, letreiros
- `src/game/spriteAtlas.ts`  carregamento e mapeamento dos sprites
- `src/game/rules.ts`  Forja de armas e Ascensão de poderes (nível 6)
