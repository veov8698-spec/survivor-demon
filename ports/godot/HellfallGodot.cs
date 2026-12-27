// Godot 4.3+ (versão .NET/C#). Abra a pasta do projeto e aperte F5.
using System.Collections.Generic;
using System.Linq;
using Godot;
using Hellfall;

public partial class HellfallGodot : Node2D
{
    const string SavePath = "user://hellfall_relics.txt";
    readonly Game game = new Game();
    readonly Dictionary<string, Texture2D> textures = new Dictionary<string, Texture2D>();
    bool confirm, dodge, toggle;
    int slot;

    public override void _Ready()
    {
        if (FileAccess.FileExists(SavePath))
        {
            using var f = FileAccess.Open(SavePath, FileAccess.ModeFlags.Read);
            foreach (var s in f.GetAsText().Split(','))
                if (int.TryParse(s, out var id)) game.Relics.Add(id);
        }
        game.RelicsChanged = () =>
        {
            using var f = FileAccess.Open(SavePath, FileAccess.ModeFlags.Write);
            f.StoreString(string.Join(",", game.Relics.Select(i => i.ToString())));
        };
    }

    public override void _UnhandledKeyInput(InputEvent e)
    {
        if (e is not InputEventKey { Pressed: true, Echo: false } k) return;
        if (k.Keycode == Key.Enter) confirm = true;
        if (k.Keycode == Key.Space) dodge = true;
        if (k.Keycode == Key.C) toggle = true;
        if (k.Keycode >= Key.Key1 && k.Keycode <= Key.Key3) slot = (int)(k.Keycode - Key.Key1) + 1;
    }

    static float Axis(Key negative, Key positive) =>
        (Godot.Input.IsPhysicalKeyPressed(positive) ? 1 : 0) - (Godot.Input.IsPhysicalKeyPressed(negative) ? 1 : 0);

    public override void _Process(double delta)
    {
        var mouse = GetViewport().GetMousePosition();
        game.Update((float)delta, new Hellfall.Input
        {
            MoveX = Axis(Key.A, Key.D), MoveY = Axis(Key.W, Key.S),
            AimX = mouse.X, AimY = mouse.Y,
            Fire = Godot.Input.IsMouseButtonPressed(MouseButton.Left),
            Confirm = confirm, Dodge = dodge, ToggleCollection = toggle, Slot = slot,
        });
        confirm = dodge = toggle = false;
        slot = 0;
        QueueRedraw();
    }

    Texture2D Tex(string key)
    {
        if (!textures.TryGetValue(key, out var t)) textures[key] = t = GD.Load<Texture2D>($"res://art/{key}.png");
        return t;
    }

    public override void _Draw()
    {
        var size = GetViewportRect().Size;
        var font = ThemeDB.FallbackFont;
        foreach (var c in game.Draw(size.X, size.Y))
        {
            var color = new Color(c.Color) { A = c.Alpha };
            switch (c.Kind)
            {
                case Kind.Image:
                    var t = Tex(c.Key);
                    if (t == null) break;
                    var src = new Rect2(0, 0, t.GetWidth(), t.GetHeight());
                    // largura negativa na origem espelha a textura
                    if (c.Flip) src.Size = new Vector2(-src.Size.X, src.Size.Y);
                    DrawTextureRectRegion(t, new Rect2(c.X, c.Y, c.W, c.H), src, new Color(1, 1, 1, c.Alpha));
                    break;
                case Kind.Circle: DrawCircle(new Vector2(c.X, c.Y), c.W, color); break;
                case Kind.Rect: DrawRect(new Rect2(c.X, c.Y, c.W, c.H), color); break;
                case Kind.Text:
                    DrawString(font, new Vector2(c.X - 600, c.Y + c.H * 0.35f), c.Key, HorizontalAlignment.Center, 1200, (int)c.H, color);
                    break;
            }
        }
    }
}
