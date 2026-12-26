# Arte, som e interface

## Arte
- Folhas originais em `art_src/` (fundo magenta); recorte com `npm i --no-save sharp && node scripts/process-v2.mjs`.
  `process-art.mjs` é o recorte antigo: depois dele rode o v2, que substitui armas e ícones.
- Contraste: terreno escurecido em 22%; personagens com contorno claro.

## Animação
- Corrida do herói: `gaitPhase += distância * 0.064` (~9 quadros/s). Não acelerar.

## Efeitos
- Explosões em `fx/explosions.ts`: clarão curto com orçamento de luz, choque em perspectiva, fogo, fumaça, rochas e cratera (75 s).

## Som
- Cada arma tem um `sound` (receita em `sfx.ts`), renderizado uma vez e reaproveitado; há limite de vozes e intervalo mínimo.

## Interface
- HUD: vida/nível, onda/tempo, armas, poderes. Detalhes ficam no menu e na pausa.
