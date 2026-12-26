# HELLFALL — Survivor Demon

Roguelite de sobrevivência dark fantasy (React + Vite + Canvas).

## Controles
WASD mover · mouse mirar/atirar · Espaço esquiva · 1–3 armas · Q/E/R/T poderes · **F Fúria Demoníaca** · P pausa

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
