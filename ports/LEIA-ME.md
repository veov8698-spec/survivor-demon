# HELLFALL em C# — Unity e Godot

É um port do **núcleo** do jogo, não uma cópia 1:1 da versão web.

Inclui: roleta de mapas com a pegadinha, movimento/esquiva/tiro, demônios, os 20 chefes com sprites
(passos, preparação, golpe, magia), a arma forte de cada chefe, as 400 relíquias com save e coleção.
Não inclui: poderes, níveis/XP, forja, trajes, relicários, cenário destrutível, gore, sons e cutscenes.

## Unity (2021 ou mais novo)
1. Crie um projeto 2D ou 3D vazio.
2. Copie a pasta `Assets` deste pacote para dentro do projeto.
3. Em Project Settings > Player > Active Input Handling, escolha **Both**.
4. Aperte Play.

## Godot (4.3+, versão .NET)
1. Importe o `project.godot` desta pasta.
2. Aperte F5 (o Godot compila o C# na primeira vez; precisa do .NET 8 SDK).

Controles: WASD · mouse · Espaço · 1-3 · C coleção · Enter.
