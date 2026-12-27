// Unity 2021+: copie a pasta Assets para o seu projeto e aperte Play. Não precisa montar cena.
// Usa o Input Manager clássico (Project Settings > Player > Active Input Handling = Both ou Old).
using System.Collections.Generic;
using System.Linq;
using UnityEngine;
using Hellfall;

public class HellfallUnity : MonoBehaviour
{
    const string SaveKey = "hellfall_relics";
    readonly Game game = new Game();
    readonly Dictionary<string, Texture2D> textures = new Dictionary<string, Texture2D>();
    Texture2D disc;
    GUIStyle style;
    bool confirm, dodge, toggle;
    int slot;

    [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
    static void Boot() => DontDestroyOnLoad(new GameObject("Hellfall").AddComponent<HellfallUnity>());

    void Awake()
    {
        foreach (var s in PlayerPrefs.GetString(SaveKey, "").Split(','))
            if (int.TryParse(s, out var id)) game.Relics.Add(id);
        game.RelicsChanged = () => { PlayerPrefs.SetString(SaveKey, string.Join(",", game.Relics.Select(i => i.ToString()))); PlayerPrefs.Save(); };
        disc = new Texture2D(64, 64, TextureFormat.RGBA32, false);
        for (int x = 0; x < 64; x++)
            for (int y = 0; y < 64; y++)
                disc.SetPixel(x, y, new Color(1, 1, 1, Mathf.Clamp01(31.5f - Vector2.Distance(new Vector2(x, y), new Vector2(31.5f, 31.5f)))));
        disc.Apply();
    }

    void Update()
    {
        confirm |= UnityEngine.Input.GetKeyDown(KeyCode.Return);
        dodge |= UnityEngine.Input.GetKeyDown(KeyCode.Space);
        toggle |= UnityEngine.Input.GetKeyDown(KeyCode.C);
        for (int i = 0; i < 3; i++) if (UnityEngine.Input.GetKeyDown(KeyCode.Alpha1 + i)) slot = i + 1;
        var mouse = UnityEngine.Input.mousePosition;
        game.Update(Time.deltaTime, new Hellfall.Input
        {
            MoveX = UnityEngine.Input.GetAxisRaw("Horizontal"),
            MoveY = -UnityEngine.Input.GetAxisRaw("Vertical"),
            AimX = mouse.x, AimY = Screen.height - mouse.y,
            Fire = UnityEngine.Input.GetMouseButton(0),
            Confirm = confirm, Dodge = dodge, ToggleCollection = toggle, Slot = slot,
        });
        confirm = dodge = toggle = false;
        slot = 0;
    }

    Texture2D Tex(string key)
    {
        if (!textures.TryGetValue(key, out var t)) textures[key] = t = Resources.Load<Texture2D>("Hellfall/" + key);
        return t;
    }

    void OnGUI()
    {
        if (Event.current.type != EventType.Repaint) return;
        if (style == null) style = new GUIStyle(GUI.skin.label) { alignment = TextAnchor.MiddleCenter, fontStyle = FontStyle.Bold };
        foreach (var c in game.Draw(Screen.width, Screen.height))
        {
            ColorUtility.TryParseHtmlString(c.Color, out var color);
            color.a = c.Alpha;
            GUI.color = color;
            switch (c.Kind)
            {
                case Kind.Image:
                    var t = Tex(c.Key);
                    if (t != null) GUI.DrawTextureWithTexCoords(new Rect(c.X, c.Y, c.W, c.H), t, c.Flip ? new Rect(1, 0, -1, 1) : new Rect(0, 0, 1, 1));
                    break;
                case Kind.Circle: GUI.DrawTexture(new Rect(c.X - c.W, c.Y - c.W, c.W * 2, c.W * 2), disc); break;
                case Kind.Rect: GUI.DrawTexture(new Rect(c.X, c.Y, c.W, c.H), Texture2D.whiteTexture); break;
                case Kind.Text:
                    style.fontSize = (int)c.H;
                    style.normal.textColor = Color.white;
                    GUI.Label(new Rect(c.X - 600, c.Y - c.H, 1200, c.H * 2), c.Key, style);
                    break;
            }
        }
        GUI.color = Color.white;
    }
}
