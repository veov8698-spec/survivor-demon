# Changelog

## 2.1 — HUD Fluido Rubro, Mercador Único e Chefes Fortalecidos (Difícil+)
- Suporte completo no motor e render (`types.ts`, `hunterRender.ts`, `engine.ts`, `Hunters.tsx`, `scripts/process-hunters-v5.cjs`) para 3 estados de animação dedicados por caçador: corrida (6 quadros), idle respirando segurando arma (4 quadros ping-pong) e queda/pouso na entrada do mapa (`airdrop`/`land`, 4 quadros).
- Animações de corrida reconstruídas em 6 quadros reais (`scripts/process-hunters-v5.cjs`, sem deformação artificial das pernas, `hands.json` estabilizado) para Kael Varn, Lyra Frost, Nyx, Victor Hale, Ryu Kagemori e Raven Volt; demais 4 caçadores pendentes de cota/Flow.
- Arte completa restaurada e gerada: reprocessados os 128 sprites de `src/assets/v3` (20 chefes animados, armas de chefe e mapas) e os 87 sprites de `src/assets/v4` (10 caçadores animados, mercador, 6 armas sombrias, 16 relíquias profanas e keyart do menu); geradas via Nano Banana e recortadas (`scripts/process-generated-weapons.cjs`) as 38 armas regulares faltantes (`weapon_1`–`weapon_31`, `weapon_33`–`weapon_39`) e os 3 terrenos faltantes (`terrain_1`–`terrain_3`).
- HUD redesenhado no estilo gótico rubro dinâmico (`CrimsonFluidBar`): barra de vida, fúria (com ponta de rubi), XP e vida do chefe com moldura metálica chanfrada, fluido carmesim animado com preenchimento lento viscoso, respingos/gotas e selo luminoso do Pacto.
- Mercador das Sombras limitado a 1 aparição por partida (`merchantDelay` + trava `merchantSpawned` na engine).
- Chefes fortalecidos a partir da dificuldade Difícil (`computeBossDifficultyScaling` + `TitanBrain`): vida bem mais forte, maior dano, velocidade, resistência a dano/atordoamento e ataques/combos mais agressivos.

## 2.0 — Caçadores, Mercador e Relíquias Profanas
- 10 caçadores novos (5 homens, 5 mulheres), cada um com arma, poder e habilidade (V / Shift / botão direito); corrida de 6 quadros com a arma na mão. Substituem os visuais antigos.
- Mercador das Sombras (Difícil+): surge do nada, zoom cinematográfico, casaco abrindo, 6 armas obscuras; custa uma arma e toda a recuperação de vida.
- 16 Relíquias Profanas com chance própria por abate, mapa, relicário e chefe.
- Menu refeito; roleta substituída pela Roda do Abismo.
- Mudança de regra pedida: padrão é Difícil e a dificuldade vale desde o início (+20% ao longo de 6 min); calmaria inicial de 3 s.
- Regeneração passiva de 1,5/s após 5 s sem dano (é o que o Mercador tira).
- Restaurada `src/assets/v3` (faltava no pacote): sprites de chefes, armas de chefe e mapas.
- Arte nova: `art_src/v4` → `node scripts/process-v4.cjs`.

## Expansão dos chefes
- 10 chefes novos e os 10 originais sob uma IA comum, com 4 níveis e 40 ataques; sorteio controlado e chefe errante.
- Entradas próprias, presságios, colisão por partes do corpo, reações físicas e morte com desmembramento.
- 20 relíquias com altar de sacrifício; novas crateras; cenário destrutível; opção de gore.
- Seleção de mapa e de visual antes da partida, tela de carregamento com dicas, Arena dos Chefes.
- Mudança de regra: o chefe da onda agora é sorteado (antes era fixo por onda); o final (onda 10) é o Deus da Ruína ou Draconis.

## Atualização geral
- Ritmo refeito: calmaria inicial, rampa de dificuldade, menos inimigos, mais vida por inimigo, XP mais lenta.
- Baús aleatórios do cenário removidos; novo sistema de relicários com 4 raridades e % visíveis.
- 40 armas e 18 poderes, com arte nova.
- Novas explosões com crateras; raios na abertura de baús removidos.
- Efeitos sonoros refeitos.
- Menu, arsenal, HUD e cartas redesenhados; corrida mais lenta; mais contraste.
