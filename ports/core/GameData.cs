// GERADO por scripts/gen-csharp.mjs — não edite à mão.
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
        new BossDef("colosso_costelas", "O COLOSSO DAS COSTELAS", "#f5c98a", 62f, 190f, 78f, 1.15f, false,
            new WeaponDef("boss_colosso_costelas", "Canhão Ossário", 95f, 1.3f, 700f, 3, 18f, 6, 620f, 70f, 0f, "#f5c98a")),
        new BossDef("aranha_abissal", "A ARANHA ABISSAL", "#c084fc", 60f, 120f, 140f, 0.9f, false,
            new WeaponDef("boss_aranha_abissal", "Tecelã da Viúva", 30f, 7f, 880f, 3, 16f, 4, 600f, 0f, 0f, "#c084fc")),
        new BossDef("carrasco_sem_rosto", "O CARRASCO SEM ROSTO", "#a78bfa", 46f, 220f, 96f, 1f, false,
            new WeaponDef("boss_carrasco_sem_rosto", "Cutelo do Carrasco", 110f, 1.8f, 640f, 2, 20f, 12, 480f, 0f, 0f, "#a78bfa")),
        new BossDef("devorador_carne", "O DEVORADOR DE CARNE", "#84cc16", 66f, 140f, 84f, 1.2f, false,
            new WeaponDef("boss_devorador_carne", "Bocarra Faminta", 34f, 1.7f, 780f, 11, 46f, 3, 420f, 0f, 0f, "#fb7185")),
        new BossDef("anjo_deformado", "O ANJO DEFORMADO", "#fde68a", 48f, 180f, 110f, 0.95f, true,
            new WeaponDef("boss_anjo_deformado", "Arco da Asa Partida", 62f, 3.2f, 760f, 3, 30f, 4, 700f, 0f, 4f, "#e9d5ff")),
        new BossDef("rei_espinhos", "O REI DOS ESPINHOS", "#4ade80", 56f, 170f, 80f, 1.1f, false,
            new WeaponDef("boss_rei_espinhos", "Cetro de Espinhos", 70f, 2.4f, 620f, 2, 14f, 3, 560f, 55f, 0f, "#4ade80")),
        new BossDef("gigante_sem_pele", "O GIGANTE SEM PELE", "#f87171", 62f, 200f, 90f, 1.25f, false,
            new WeaponDef("boss_gigante_sem_pele", "Metralha Visceral", 32f, 14f, 1000f, 1, 9f, 3, 640f, 0f, 0f, "#ef4444")),
        new BossDef("parasita", "O PARASITA", "#f472b6", 54f, 130f, 104f, 1f, false,
            new WeaponDef("boss_parasita", "Pistola Simbionte", 34f, 6f, 520f, 3, 70f, 2, 720f, 0f, 7f, "#a3e635")),
        new BossDef("observador", "O OBSERVADOR", "#22d3ee", 40f, 230f, 92f, 0.85f, false,
            new WeaponDef("boss_observador", "Olhar do Vigia", 36f, 9f, 900f, 1, 4f, 1, 560f, 0f, 0f, "#f472b6")),
        new BossDef("deus_ruina", "O DEUS DA RUÍNA", "#fb7185", 86f, 280f, 68f, 1.6f, false,
            new WeaponDef("boss_deus_ruina", "Meteoro da Ruína", 230f, 0.9f, 560f, 2, 16f, 2, 640f, 140f, 0f, "#ff3d3d")),
        new BossDef("gulgoth_obeso", "GULGOTH, O DEVORADOR OBESO", "#84cc16", 50f, 138f, 86f, 1f, false,
            new WeaponDef("boss_gulgoth_obeso", "Morteiro de Bile", 90f, 1.8f, 500f, 3, 30f, 1, 500f, 100f, 0f, "#84cc16")),
        new BossDef("azazel_serafim", "AZAZEL, O SERAFIM CAÍDO", "#f59e0b", 44f, 131f, 115f, 1f, true,
            new WeaponDef("boss_azazel_serafim", "Lança Seráfica", 170f, 1.6f, 1300f, 1, 4f, 40, 900f, 0f, 0f, "#fde047")),
        new BossDef("malakor_dragao", "MALAKOR, DRAGÃO DOS ABISMOS", "#ef4444", 54f, 154f, 122f, 1f, true,
            new WeaponDef("boss_malakor_dragao", "Mandíbulas de Malakor", 72f, 2.6f, 640f, 2, 24f, 4, 540f, 62f, 0f, "#bef264")),
        new BossDef("karnex_colosso", "KARNEX, COLOSSO DE VAPOR", "#fb923c", 52f, 144f, 101f, 1f, false,
            new WeaponDef("boss_karnex_colosso", "Serra-Pistão de Karnex", 66f, 3.4f, 780f, 2, 22f, 8, 620f, 0f, 0f, "#fb923c")),
        new BossDef("vexora_matriarca", "VEXORA, MATRIARCA PROFANA", "#c084fc", 52f, 147f, 110f, 1f, false,
            new WeaponDef("boss_vexora_matriarca", "Ninho da Matriarca", 27f, 5f, 460f, 6, 120f, 1, 760f, 0f, 8f, "#fbbf24")),
        new BossDef("morvath_ceifador", "MORVATH, CARRASCO DO VAZIO", "#a855f7", 46f, 138f, 130f, 1f, true,
            new WeaponDef("boss_morvath_ceifador", "Foice-Fuzil de Morvath", 125f, 1.7f, 680f, 1, 4f, 30, 620f, 0f, 0f, "#2dd4bf")),
        new BossDef("ignis_rex_dragao", "IGNIS-REX, DRAGÃO VULCÂNICO", "#f97316", 58f, 163f, 134f, 1f, true,
            new WeaponDef("boss_ignis_rex_dragao", "Fornalha de Ignis-Rex", 22f, 13f, 560f, 3, 30f, 10, 420f, 34f, 0f, "#ff6a00")),
        new BossDef("belial_gula_eterna", "BELIAL, OBESO DA GULA ETERNA", "#dc2626", 58f, 163f, 103f, 1f, false,
            new WeaponDef("boss_belial_gula_eterna", "Língua de Belial", 120f, 1.5f, 460f, 2, 18f, 6, 560f, 90f, 0f, "#c026d3")),
        new BossDef("nyxaroth_cosmico", "NYXAROTH, ARCANO DO FIM", "#e879f9", 50f, 150f, 139f, 1f, true,
            new WeaponDef("boss_nyxaroth_cosmico", "Trilho do Vazio", 165f, 1.4f, 520f, 2, 26f, 8, 700f, 130f, 0f, "#818cf8")),
        new BossDef("draconis_abyssalis", "DRACONIS ABYSSALIS", "#ff2e55", 62f, 179f, 142f, 1f, true,
            new WeaponDef("boss_draconis_abyssalis", "Canhão do Imperador", 260f, 1.7f, 900f, 3, 20f, 20, 820f, 120f, 0f, "#a855f7")),
        };

        public static readonly MapDef[] Maps =
        {
        new MapDef("bio_forest", "Floresta Biológica Contaminada"),
        new MapDef("blood_swamp", "Pântano de Sangue"),
        new MapDef("demon_graveyard", "Cemitério Demoníaco"),
        new MapDef("steampunk_ruins", "Ruínas Industriais Steampunk"),
        new MapDef("flesh_woods", "Floresta de Carne e Ossos"),
        new MapDef("corpse_plains", "Planície de Cadáveres"),
        new MapDef("infernal_lava", "Território Infernal com Rios de Lava"),
        new MapDef("infestation_craters", "Crateras de Infestação Demoníaca"),
        };

        public static readonly string[] RelicSets = { "do Colosso", "da Aranha Abissal", "do Carrasco", "do Devorador", "do Anjo Deformado", "do Rei dos Espinhos", "do Gigante sem Pele", "do Parasita", "do Observador", "do Deus da Ruína", "de Gulgoth", "de Azazel", "de Malakor", "de Karnex", "de Vexora", "de Morvath", "de Ignis-Rex", "de Belial", "de Nyxaroth", "de Draconis" };
        public static readonly string[] RelicPieces = { "Dente", "Osso", "Moeda", "Anel", "Frasco", "Chave", "Pena", "Vela", "Adaga", "Amuleto", "Olho", "Pergaminho", "Cálice", "Máscara", "Ampulheta", "Crânio", "Coração", "Grimório", "Coroa", "Cetro" };
    }
}
