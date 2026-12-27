// Gera ports/core/GameData.cs a partir dos dados do jogo web. Uso: node scripts/gen-csharp.mjs
import { build } from 'esbuild';
import fs from 'fs';
const out = '/tmp/hf-data.mjs';
await build({
  stdin: { contents: "export * from './src/game/titans/defs'; export * from './src/game/data/weapons'; export * from './src/game/data/biomes'; export * from './src/game/data/collection'; export * from './src/game/titans/relics';", resolveDir: '.', loader: 'ts' },
  bundle: true, format: 'esm', outfile: out,
});
const d = await import(out);
const q = (s) => JSON.stringify(s);
const f = (n) => `${+n.toFixed(2)}f`;
const bosses = d.TITANS.map((t) => {
  const w = d.BOSS_WEAPONS.find((x) => x.id === `boss_${t.id}`);
  return `        new BossDef(${q(t.id)}, ${q(t.name)}, ${q(t.color)}, ${f(t.radius)}, ${f(t.height)}, ${f(t.speed)}, ${f(t.hpMod)}, ${!!t.flying ? 'true' : 'false'},
            new WeaponDef(${q(w.id)}, ${q(w.name)}, ${f(w.baseDamage)}, ${f(w.fireRate)}, ${f(w.projectileSpeed)}, ${w.projectileCount}, ${f(w.spreadDeg)}, ${w.pierce}, ${f(w.range)}, ${f(w.areaRadius)}, ${f(w.fx?.homing ?? 0)}, ${q(w.palette.vfxPrimary)})),`;
}).join('\n');
fs.writeFileSync('ports/core/GameData.cs', `// GERADO por scripts/gen-csharp.mjs — não edite à mão.
#if UNITY_2021_2_OR_NEWER
// o Unity não traz este tipo, exigido por "record"
namespace System.Runtime.CompilerServices { internal static class IsExternalInit { } }
#endif

namespace Hellfall
{
    public sealed record WeaponDef(string Id, string Name, float Damage, float FireRate, float Speed, int Count, float Spread, int Pierce, float Range, float Area, float Homing, string Color);
    public sealed record BossDef(string Id, string Name, string Color, float Radius, float Height, float Speed, float HpMod, bool Flying, WeaponDef Weapon);
    public sealed record MapDef(string Id, string Name);

    public static class GameData
    {
        public static readonly BossDef[] Bosses =
        {
${bosses}
        };

        public static readonly MapDef[] Maps =
        {
${d.BIOMES.map((b) => `        new MapDef(${q(b.id)}, ${q(b.name)}),`).join('\n')}
        };

        public static readonly string[] RelicSets = { ${d.COL_SETS.map((s) => q(s.of)).join(', ')} };
        public static readonly string[] RelicPieces = { ${d.PIECES.map(q).join(', ')} };
    }
}
`);
