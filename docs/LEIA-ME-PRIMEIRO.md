# HELLFALL — ler antes de qualquer atualização

Roguelite de sobrevivência dark fantasy (React 19 + Vite + Canvas 2D). Textos do jogo em português.

1. `docs/SISTEMAS.md` — como o jogo funciona e onde cada coisa está.
2. `docs/BALANCEAMENTO.md` — números de dificuldade, XP, baús e armas.
3. `docs/ARTE-SOM-UI.md` — regras visuais, de efeitos e de áudio.
4. `docs/CHANGELOG.md` — registre toda mudança aqui.

## Regras que não podem regredir
- A dificuldade escolhida vale desde o início (padrão: Difícil). Há calmaria curta no começo e após cada chefe.
- Baús não se acumulam: um relicário de campo por vez + o do chefe. Cenário não gera baús.
- As porcentagens dos relicários ficam visíveis no menu e na recompensa.
- Interface limpa: nada de informação nova no HUD sem remover ou justificar.
- Explosões deixam crateras; nada de bolas "fofinhas"/low poly; clarões controlados.

## Verificação
```
npm run build
npx vite-node src/game/rules.test.ts
npx vite-node src/game/titans/titans.test.ts
```
