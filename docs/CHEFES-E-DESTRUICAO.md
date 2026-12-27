# Chefes, relíquias, destruição e visuais

## Arquitetura (o jogo é React + Canvas 2D; não há modelos 3D nem shaders)
| Arquivo | Função |
|---|---|
| `src/game/titans/attacks.ts` | 40 ataques: preparação, janela ativa, recuperação, alcance, dano, força, tipo, reação, forma |
| `src/game/titans/defs.ts` | 20 chefes e os 4 níveis (golpes cumulativos) |
| `src/game/titans/brain.ts` | IA e colisão (lógica pura, testável). O aviso desenhado é a própria área de acerto |
| `src/game/titans/director.ts` | sorteio, pesos (`DIRECTOR_CONFIG`), trava de repetição, evento rubro, chefe errante |
| `src/game/titans/system.ts` | presságios, reações no jogador, crateras, destroços, morte, poderes das relíquias |
| `src/game/titans/rigs.ts` | esqueletos e animações dos 10 chefes novos + anatomia extra por nível |
| `src/game/titans/render.ts` | avisos, raios, ondas, projéteis e entradas |
| `src/game/titans/relics.ts` | 20 relíquias, raridades e sacrifício |
| `src/game/fx/craterArt.ts` | crateras geradas por mapa de altura |

## Chefes
**Novos (esqueleto procedural):** Colosso das Costelas, Aranha Abissal, Carrasco sem Rosto, Devorador de Carne,
Anjo Deformado, Rei dos Espinhos, Gigante sem Pele, Parasita, Observador, Deus da Ruína.

**Originais (sprites reaproveitados, agora com a nova IA):** Gulgoth, Azazel, Malakor, Karnex, Vexora, Morvath,
Ignis-Rex, Belial, Nyxaroth, Draconis.

### Níveis
| Nível | Vida | Dano | Recarga | Mudanças |
|---|---|---|---|---|
| 1 Original | x1 | x1 | x1 | golpes base |
| 2 Evoluído | x1,4 | x1,15 | x0,85 | novos golpes, cristas nas costas; ao cair a 50% libera os golpes do nível seguinte |
| 3 Abominável | x1,9 | x1,3 | x0,74 | membros extras, preparação 10% mais rápida, mais projéteis |
| 4 Vermelho | x2,6 | x1,5 | x0,58 | anatomia rubra, coroa e fendas de energia, combos encadeados, rastro de fogo, segunda onda após golpes pesados, entrada mais longa |

## Animações
Repouso, observação, caminhada, corrida, perseguição, preparação/golpe/recuperação para 17 poses
(soco, pancada, garra, mordida, chute, cauda, investida, agarrão, salto, arremesso, disparo, raio, rugido,
conjuração, giro, escavação, teleporte), dano, atordoamento, queda, levantar, transformação e morte.
Nos chefes originais, as poses são aplicadas ao sprite inteiro (inclinação, recuo, investida, esmagamento),
pois a arte não tem membros separados.

## Entradas
Saindo da terra, caindo do céu, das sombras, de um monólito que racha, por fio de teia, por fenda dimensional,
massa de carne que se monta, planando e descida divina. Espaço/Enter/Esc pula.

## Combate
- Partes do corpo: cabeça x1,6 · tronco x1 · pernas x0,8 · armadura/carapaça x0,45 · ponto fraco x2.
- O disparo para na superfície e o impacto se espalha e dissipa ali (perfuração 4+ atravessa).
- Desequilíbrio: atordoa; a cada terceira vez o chefe cai (recebe +30%).
- Reações no caçador: recuo, derrubado, agarrado e arremessado, preso em teia, lento, queimando
  (com intervalo de imunidade contra controle em sequência).

## Armas de chefe
O chefe deixa cair a própria arma (nível = nível do chefe + 1). Com 3 armas, o jogador escolhe qual trocar. O passivo vale enquanto a arma estiver equipada. Não existe mais sacrifício.

## Destruição
Crateras com mapa de altura (placas radiais, camadas de solo, sombra projetada, rochas), limite de 30,
impactos repetidos ampliam a mesma cratera. Crateras fundas reduzem a velocidade do caçador.
Árvores, rochas, colunas, costelas, altares, tochas, caixas e barris quebram (tiros, explosões e chefes).

## Visuais do caçador
10 folhas em `art_src/skins/` (geradas por IA). Reprocessar: `npm i --no-save sharp && node scripts/process-skins.mjs`.
Usam os mesmos 4 quadros e o mesmo código de animação do herói original.

## Como testar
```
npx vite-node src/game/rules.test.ts
npx vite-node src/game/titans/titans.test.ts
```
No jogo: menu **Arena dos Chefes**. Por URL: `?autostart=1&titan=deus_ruina&tier=4`.

## Limitações conhecidas
- Motor 2D: não há deformação de malha nem física 3D. A cratera é arte com relevo sobre o chão, com efeito de
  lentidão; não há queda nem parede.
- Sem distorção real do ar (não há shaders); é sugerida por filamentos e brilho.
- Sons são sintetizados por código (variação de tom); não há gravações.
- A música usa as duas faixas existentes, com entrada gradual; não há faixa exclusiva por chefe.
- O cenário destruído volta ao original se o jogador se afastar o bastante para o trecho ser descartado e regerado.
- Não há multijogador nem inventário de itens além de armas, poderes e relíquias.
