// Núcleo do HELLFALL em C# puro (sem dependência de engine). Unity e Godot só desenham e leem o teclado.
using System;
using System.Collections.Generic;

namespace Hellfall
{
    public struct Input
    {
        public float MoveX, MoveY, AimX, AimY;   // mira em pixels de tela
        public bool Fire, Dodge, Confirm, ToggleCollection;
        public int Slot;                          // 1..3 ao apertar, senão 0
    }

    public enum Kind { Image, Circle, Rect, Text }

    public struct Cmd
    {
        public Kind Kind;
        public string Key;      // nome da textura ou texto
        public float X, Y, W, H, Alpha;
        public bool Flip;
        public string Color;
    }

    public enum State { Title, Roulette, Playing, Dead }

    class Enemy
    {
        public float X, Y, Hp, MaxHp, Radius, Speed, Damage, T, AttackT;
        public BossDef Boss;     // null = demônio comum
        public int Art, Phase;   // Phase: 0 anda, 1 prepara, 2 golpeia, 3 conjura
        public float DirX, DirY;
    }

    class Bullet
    {
        public float X, Y, Vx, Vy, Life, Damage, Area, Homing, Radius;
        public int Pierce;
        public bool Hostile;
        public string Color;
        public HashSet<Enemy> Hit = new HashSet<Enemy>();
    }

    class Held { public WeaponDef Def; public float Cooldown; }
    class Drop { public float X, Y, T; public BossDef Boss; public int Relic = -1; }

    public sealed class Game
    {
        public readonly HashSet<int> Relics = new HashSet<int>();
        public Action RelicsChanged;
        public State State { get; private set; } = State.Title;
        public int MapIndex { get; private set; }
        public int WeaponCount => weapons.Count;

        readonly Random rng;
        readonly List<Enemy> enemies = new List<Enemy>();
        readonly List<Bullet> bullets = new List<Bullet>();
        readonly List<Drop> drops = new List<Drop>();
        readonly List<Held> weapons = new List<Held>();
        readonly List<BossDef> bossBag = new List<BossDef>();
        static readonly WeaponDef Starter = new WeaponDef("start", "Espingarda Infernal", 13, 1.6f, 760, 6, 28, 1, 380, 0, 0, "#f97316");

        float px, py, hp, maxHp = 160, dodge, dodgeCd, spawnT, bossT, time, stateT, msgT;
        int active, bossesDown, collectionPage;
        bool showCollection, facingLeft;
        string msg = "";

        public Game(int seed = 0) { rng = seed == 0 ? new Random() : new Random(seed); }

        float Rand(float a, float b) => a + (float)rng.NextDouble() * (b - a);
        float DamageBonus => 1 + Relics.Count / 10 * 0.01f;

        public void StartRoulette() { State = State.Roulette; stateT = 0; MapIndex = rng.Next(GameData.Maps.Length); }

        public void StartRun()
        {
            State = State.Playing;
            enemies.Clear(); bullets.Clear(); drops.Clear(); weapons.Clear(); bossBag.Clear();
            weapons.Add(new Held { Def = Starter });
            px = py = 0; hp = maxHp; time = 0; bossT = 25; spawnT = 1; active = 0; bossesDown = 0;
            Say("Tenha uma Má sorte haha");
        }

        void Say(string s) { msg = s; msgT = 3; }

        public void Update(float dt, Input input)
        {
            dt = Math.Min(dt, 0.05f);
            stateT += dt;
            msgT -= dt;
            if (input.ToggleCollection) showCollection = !showCollection;
            if (showCollection) { if (input.Confirm) collectionPage = (collectionPage + 1) % 20; return; }
            switch (State)
            {
                case State.Title: if (input.Confirm) StartRoulette(); break;
                case State.Roulette: if (stateT > 9.5f || (input.Confirm && stateT > 7.5f)) StartRun(); break;
                case State.Dead: if (input.Confirm && stateT > 1) State = State.Title; break;
                default: Play(dt, input); break;
            }
        }

        void Play(float dt, Input input)
        {
            time += dt;
            float len = (float)Math.Sqrt(input.MoveX * input.MoveX + input.MoveY * input.MoveY);
            dodge -= dt; dodgeCd -= dt;
            if (input.Dodge && dodgeCd <= 0) { dodge = 0.22f; dodgeCd = 1.2f; }
            float speed = dodge > 0 ? 620 : 230;
            if (len > 0) { px += input.MoveX / len * speed * dt; py += input.MoveY / len * speed * dt; }
            if (input.MoveX != 0) facingLeft = input.MoveX < 0;
            if (input.Slot > 0 && input.Slot <= weapons.Count) active = input.Slot - 1;

            spawnT -= dt;
            if (spawnT <= 0 && enemies.Count < 60) { spawnT = Math.Max(0.25f, 1.2f - time / 300); Spawn(null); }
            bossT -= dt;
            if (bossT <= 0 && !enemies.Exists(e => e.Boss != null))
            {
                if (bossBag.Count == 0) bossBag.AddRange(GameData.Bosses);
                int i = rng.Next(bossBag.Count);
                Spawn(bossBag[i]);
                Say(bossBag[i].Name);
                bossBag.RemoveAt(i);
            }

            Shoot(dt, input);
            UpdateEnemies(dt);
            UpdateBullets(dt);
            UpdateDrops(dt);
            if (hp <= 0) { State = State.Dead; stateT = 0; }
        }

        void Spawn(BossDef boss)
        {
            float a = Rand(0, 6.283f), d = boss == null ? Rand(520, 700) : 430;
            var e = new Enemy { X = px + (float)Math.Cos(a) * d, Y = py + (float)Math.Sin(a) * d * 0.7f, Boss = boss, Art = rng.Next(16) };
            if (boss == null) { e.MaxHp = 26 + time * 0.35f; e.Radius = 17; e.Speed = Rand(70, 120); e.Damage = 9; }
            else { e.MaxHp = 1400 * boss.HpMod * (1 + bossesDown * 0.45f); e.Radius = boss.Radius * 0.8f; e.Speed = boss.Speed * 0.9f; e.Damage = 24 + bossesDown * 3; e.AttackT = 2; }
            e.Hp = e.MaxHp;
            enemies.Add(e);
        }

        void Shoot(float dt, Input input)
        {
            for (int i = 0; i < weapons.Count; i++)
            {
                var w = weapons[i];
                w.Cooldown -= dt;
                if (w.Cooldown > 0) continue;
                Enemy near = null; float best = 640 * 640;
                foreach (var e in enemies) { float dd = (e.X - px) * (e.X - px) + (e.Y - py) * (e.Y - py); if (dd < best) { best = dd; near = e; } }
                bool manual = i == active && input.Fire;
                if (!manual && near == null) continue;
                float ang = manual ? (float)Math.Atan2(input.AimY - lastH / 2, input.AimX - lastW / 2) : (float)Math.Atan2(near.Y - py, near.X - px);
                var def = w.Def;
                for (int k = 0; k < def.Count; k++)
                {
                    float off = def.Count == 1 ? 0 : (-def.Spread / 2 + def.Spread * k / (def.Count - 1)) * 0.01745f;
                    bullets.Add(new Bullet
                    {
                        X = px, Y = py - 18, Vx = (float)Math.Cos(ang + off) * def.Speed, Vy = (float)Math.Sin(ang + off) * def.Speed,
                        Life = def.Range / def.Speed, Damage = def.Damage * DamageBonus, Area = def.Area, Homing = def.Homing,
                        Pierce = def.Pierce, Color = def.Color, Radius = def.Area > 0 ? 9 : 5,
                    });
                }
                w.Cooldown = 1 / (def.FireRate * (i == active ? 1f : 0.55f));
            }
        }

        void UpdateEnemies(float dt)
        {
            foreach (var e in enemies)
            {
                e.T += dt;
                float dx = px - e.X, dy = py - e.Y, d = Math.Max(1, (float)Math.Sqrt(dx * dx + dy * dy));
                if (e.Boss == null)
                {
                    e.X += dx / d * e.Speed * dt; e.Y += dy / d * e.Speed * dt;
                    if (d < e.Radius + 14 && dodge <= 0) hp -= e.Damage * dt;
                    continue;
                }
                e.AttackT -= dt;
                switch (e.Phase)
                {
                    case 0:
                        e.X += dx / d * e.Speed * dt; e.Y += dy / d * e.Speed * dt;
                        if (e.AttackT <= 0)
                        {
                            e.Phase = d < e.Radius + 190 ? 1 : 3;
                            e.AttackT = e.Phase == 1 ? 0.75f : 1.0f;
                            e.DirX = dx / d; e.DirY = dy / d;
                        }
                        break;
                    case 1: // preparação visível, depois investida
                        if (e.AttackT <= 0) { e.Phase = 2; e.AttackT = 0.4f; }
                        break;
                    case 2:
                        e.X += e.DirX * 520 * dt; e.Y += e.DirY * 520 * dt;
                        if (d < e.Radius + 24 && dodge <= 0) { hp -= e.Damage; dodge = 0.5f; }
                        if (e.AttackT <= 0) { e.Phase = 0; e.AttackT = Rand(1.2f, 2.2f); }
                        break;
                    default: // conjuração: anel de projéteis
                        if (e.AttackT <= 0)
                        {
                            int n = 12 + bossesDown * 2;
                            float aim = (float)Math.Atan2(dy, dx);
                            for (int k = 0; k < n; k++)
                            {
                                float a = aim + k * 6.283f / n;
                                bullets.Add(new Bullet { X = e.X, Y = e.Y - 30, Vx = (float)Math.Cos(a) * 230, Vy = (float)Math.Sin(a) * 230, Life = 3, Damage = e.Damage * 0.6f, Hostile = true, Color = e.Boss.Color, Radius = 9 });
                            }
                            e.Phase = 0; e.AttackT = Rand(1.5f, 2.6f);
                        }
                        break;
                }
            }
        }

        void UpdateBullets(float dt)
        {
            for (int i = bullets.Count - 1; i >= 0; i--)
            {
                var b = bullets[i];
                b.Life -= dt;
                if (b.Homing > 0 && enemies.Count > 0)
                {
                    var t = enemies[0];
                    float dx = t.X - b.X, dy = t.Y - 20 - b.Y, d = Math.Max(1, (float)Math.Sqrt(dx * dx + dy * dy));
                    b.Vx += dx / d * b.Homing * 400 * dt; b.Vy += dy / d * b.Homing * 400 * dt;
                }
                b.X += b.Vx * dt; b.Y += b.Vy * dt;
                if (b.Hostile)
                {
                    if (dodge <= 0 && Math.Abs(b.X - px) < 18 && Math.Abs(b.Y - (py - 18)) < 24) { hp -= b.Damage; b.Life = 0; }
                }
                else
                {
                    for (int j = 0; j < enemies.Count && b.Pierce > 0; j++)
                    {
                        var e = enemies[j];
                        float dx = e.X - b.X, dy = e.Y - e.Radius - b.Y, r = e.Radius + b.Radius + (e.Boss != null ? 24 : 4);
                        if (dx * dx + dy * dy > r * r || !b.Hit.Add(e)) continue;
                        e.Hp -= b.Damage; b.Pierce--;
                        if (b.Area > 0)
                            foreach (var o in enemies)
                                if (o != e && (o.X - b.X) * (o.X - b.X) + (o.Y - b.Y) * (o.Y - b.Y) < b.Area * b.Area) o.Hp -= b.Damage * 0.5f;
                    }
                }
                if (b.Life <= 0 || (!b.Hostile && b.Pierce <= 0)) bullets.RemoveAt(i);
            }
            for (int i = enemies.Count - 1; i >= 0; i--)
            {
                var e = enemies[i];
                if (e.Hp > 0) continue;
                enemies.RemoveAt(i);
                if (e.Boss != null)
                {
                    bossesDown++; bossT = 30;
                    drops.Add(new Drop { X = e.X, Y = e.Y, Boss = e.Boss });
                    int set = Array.IndexOf(GameData.Bosses, e.Boss);
                    for (int k = 0; k < 5; k++) drops.Add(new Drop { X = e.X + Rand(-90, 90), Y = e.Y + Rand(-60, 60), Relic = RollRelic(set) });
                }
                else if (rng.NextDouble() < 0.03) drops.Add(new Drop { X = e.X, Y = e.Y, Relic = RollRelic(rng.Next(20)) });
            }
        }

        public int RollRelic(int set)
        {
            double x = rng.NextDouble();
            int piece = x < 0.62 ? rng.Next(10) : x < 0.85 ? 10 + rng.Next(5) : x < 0.95 ? 15 + rng.Next(3) : 18 + rng.Next(2);
            return set * 20 + piece;
        }

        void UpdateDrops(float dt)
        {
            for (int i = drops.Count - 1; i >= 0; i--)
            {
                var d = drops[i];
                d.T += dt;
                float dx = px - d.X, dy = py - d.Y, dist = (float)Math.Sqrt(dx * dx + dy * dy);
                if (d.T > 0.6f && (dist < 110 || d.T > 7)) { float s = Math.Min(dist, 420 * dt) / Math.Max(1, dist); d.X += dx * s; d.Y += dy * s; }
                if (d.T < 1 || dist > 36) continue;
                drops.RemoveAt(i);
                if (d.Boss != null) Equip(d.Boss.Weapon);
                else if (Relics.Add(d.Relic)) { Say("Relíquia: " + RelicName(d.Relic)); RelicsChanged?.Invoke(); }
            }
        }

        // arma de chefe: entra direto; com 3 armas substitui a que está na mão
        void Equip(WeaponDef def)
        {
            int have = weapons.FindIndex(w => w.Def.Id == def.Id);
            if (have >= 0) active = have;
            else if (weapons.Count < 3) { weapons.Add(new Held { Def = def }); active = weapons.Count - 1; }
            else weapons[active] = new Held { Def = def };
            Say("ARMA DO CHEFE: " + def.Name);
        }

        public static string RelicName(int id) => GameData.RelicPieces[id % 20] + " " + GameData.RelicSets[id / 20];

        // ---------------- desenho ----------------
        float lastW = 1280, lastH = 720;
        readonly List<Cmd> cmds = new List<Cmd>();

        void Img(string key, float x, float y, float w, float h, bool flip = false, float alpha = 1) => cmds.Add(new Cmd { Kind = Kind.Image, Key = key, X = x, Y = y, W = w, H = h, Flip = flip, Alpha = alpha, Color = "#ffffff" });
        void Circle(float x, float y, float r, string color, float alpha = 1) => cmds.Add(new Cmd { Kind = Kind.Circle, X = x, Y = y, W = r, Alpha = alpha, Color = color });
        void Rect(float x, float y, float w, float h, string color, float alpha = 1) => cmds.Add(new Cmd { Kind = Kind.Rect, X = x, Y = y, W = w, H = h, Alpha = alpha, Color = color });
        /// <summary>Texto centralizado em (x, y); H = tamanho da fonte.</summary>
        void Text(string s, float x, float y, float size, string color = "#ffffff") => cmds.Add(new Cmd { Kind = Kind.Text, Key = s, X = x, Y = y, H = size, Alpha = 1, Color = color });

        public List<Cmd> Draw(float vw, float vh)
        {
            lastW = vw; lastH = vh;
            cmds.Clear();
            if (showCollection) DrawCollection(vw, vh);
            else if (State == State.Title)
            {
                Rect(0, 0, vw, vh, "#09080a");
                Text("HELLFALL", vw / 2, vh * 0.35f, 72, "#ef4444");
                Text("ENTER para girar a roleta de mapas  ·  C coleção de relíquias", vw / 2, vh * 0.55f, 22);
            }
            else if (State == State.Roulette) DrawRoulette(vw, vh);
            else DrawWorld(vw, vh);
            return cmds;
        }

        void DrawRoulette(float vw, float vh)
        {
            // 0-6s gira; 6-7.5s para no mapa lindo; depois troca pelo terrível
            var n = GameData.Maps.Length;
            const int happyAt = 20;
            float t = Math.Min(1, stateT / 6);
            float pos = happyAt * (1 - (float)Math.Pow(1 - t, 4));
            bool betrayed = stateT > 7.5f;
            int center = (int)Math.Round(pos);
            string Key(int i) => i == happyAt ? (betrayed ? "map_" + GameData.Maps[MapIndex].Id : "map_happy_0") : i == 9 ? "map_happy_1" : "map_" + GameData.Maps[((i % n) + n) % n].Id;
            Img(Key(center), 0, 0, vw, vh, false, 0.35f);
            float cw = vw * 0.24f, ch = cw * 1.2f;
            for (int i = center - 3; i <= center + 3; i++)
            {
                if (i < 0) continue;
                float x = vw / 2 + (i - pos) * cw - cw / 2;
                Img(Key(i), x + 8, vh / 2 - ch / 2, cw - 16, ch);
            }
            Text("▼", vw / 2, vh / 2 - ch / 2 - 24, 32);
            Text(betrayed ? "Tenha uma Má sorte haha" : stateT > 6 ? "Que sorte! Um paraíso!" : "Sorteando o seu destino...", vw / 2, vh * 0.1f, 36, betrayed ? "#ef4444" : "#ffffff");
            if (betrayed) Text(GameData.Maps[MapIndex].Name + "  —  ENTER", vw / 2, vh * 0.92f, 24);
        }

        void DrawWorld(float vw, float vh)
        {
            string map = "map_" + GameData.Maps[MapIndex].Id;
            float tw = 900, th = 900;
            float ox = -((px % tw) + tw) % tw, oy = -((py % th) + th) % th;
            for (float x = ox - tw; x < vw + tw; x += tw)
                for (float y = oy - th; y < vh + th; y += th) Img(map, x, y, tw, th);
            Rect(0, 0, vw, vh, "#000000", 0.55f);
            float cx = vw / 2 - px, cy = vh / 2 - py;

            foreach (var d in drops)
            {
                float bob = (float)Math.Sin(time * 4 + d.X) * 4;
                if (d.Boss != null) { Circle(d.X + cx, d.Y + cy, 46, "#fbbf24", 0.35f); Img("bw_" + d.Boss.Id, d.X + cx - 48, d.Y + cy - 44 + bob, 96, 52); }
                else Circle(d.X + cx, d.Y + cy - 8 + bob, 7, d.Relic % 20 >= 18 ? "#fbbf24" : d.Relic % 20 >= 15 ? "#c084fc" : "#38bdf8");
            }
            enemies.Sort((a, b) => a.Y.CompareTo(b.Y));
            foreach (var e in enemies)
            {
                bool left = px < e.X;
                Circle(e.X + cx, e.Y + cy, e.Radius * 0.7f, "#000000", 0.4f);
                if (e.Boss == null)
                {
                    Img($"ground_{e.Art / 4}_{e.Art % 4}", e.X + cx - 30, e.Y + cy - 58, 60, 62, left);
                    continue;
                }
                int frame = e.Phase == 1 ? 2 : e.Phase == 2 ? 3 : e.Phase == 3 ? 4 : (int)(e.T * 4) % 2;
                float h = Math.Max(e.Boss.Height * 1.3f, e.Boss.Radius * 3.3f), w = h * 1.12f;
                Img($"tb_{e.Boss.Id}_{frame}", e.X + cx - w / 2, e.Y + cy - h * 0.95f, w, h, left);
            }
            var move = (int)(time * 8) % 4;
            Img($"hunter_0_{move}", px + cx - 28, py + cy - 58, 56, 64, facingLeft, dodge > 0 ? 0.5f : 1);
            foreach (var b in bullets) Circle(b.X + cx, b.Y + cy, b.Radius, b.Color);

            Rect(16, 16, 260, 18, "#3f0d0d");
            Rect(16, 16, 260 * Math.Max(0, hp) / maxHp, 18, "#dc2626");
            for (int i = 0; i < weapons.Count; i++) Text($"{i + 1}. {weapons[i].Def.Name}", 146, 56 + i * 22, 16, i == active ? "#fde047" : "#a8a29e");
            Text($"Relíquias {Relics.Count}/400 (C)", vw - 120, 26, 16, "#fbbf24");
            var boss = enemies.Find(e => e.Boss != null);
            if (boss != null)
            {
                Rect(vw * 0.25f, vh - 34, vw * 0.5f, 14, "#1c1917");
                Rect(vw * 0.25f, vh - 34, vw * 0.5f * Math.Max(0, boss.Hp) / boss.MaxHp, 14, boss.Boss.Color);
                Text(boss.Boss.Name, vw / 2, vh - 48, 18, boss.Boss.Color);
            }
            if (msgT > 0) Text(msg, vw / 2, vh * 0.18f, 28, "#fbbf24");
            if (State == State.Dead) { Rect(0, 0, vw, vh, "#200000", 0.7f); Text("VOCÊ MORREU — ENTER", vw / 2, vh / 2, 40, "#ef4444"); }
        }

        void DrawCollection(float vw, float vh)
        {
            Rect(0, 0, vw, vh, "#0d0a10");
            Text($"Coleção {Relics.Count}/400 — conjunto {collectionPage + 1}/20 {GameData.RelicSets[collectionPage]}", vw / 2, 40, 24, "#fbbf24");
            for (int p = 0; p < 20; p++)
            {
                int id = collectionPage * 20 + p;
                float x = vw * (0.3f + 0.4f * (p / 10)), y = 90 + (p % 10) * (vh - 160) / 10;
                Text(Relics.Contains(id) ? RelicName(id) : "???", x, y, 18, Relics.Contains(id) ? "#ffffff" : "#57534e");
            }
            Text("ENTER próxima página · C fechar", vw / 2, vh - 30, 18);
        }
    }
}
