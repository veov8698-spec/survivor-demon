import React, { useEffect, useRef, useState } from 'react';
import { getHunter, HunterId, HUNTERS } from '../game/data/hunters';
import { getPowerById } from '../game/data/powers';
import { getWeaponById } from '../game/data/weapons';
import { drawHunterSprite } from '../game/hunterRender';
import { onAtlasReady } from '../game/spriteAtlas';

/** Caçador animado, correndo ou parado, já com a arma na mão. */
export const HunterCanvas: React.FC<{ id: string; weaponId?: string; run?: boolean; size?: number; className?: string }> = ({ id, weaponId, run = false, size = 160, className }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(0);
  useEffect(() => onAtlasReady(() => setReady((r) => r + 1)), []);
  const w = Math.round(size * 1.15);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    const weapon = getWeaponById(weaponId ?? getHunter(id).weaponId);
    let raf = 0;
    let last = -1;
    const draw = (now: number) => {
      const t = now / 1000;
      ctx.clearRect(0, 0, w, size);
      drawHunterSprite(ctx, id, {
        x: w * 0.46, y: size - 6, scale: (size - 14) / 43, anim: run ? 'run' : 'idle',
        gaitPhase: t * 13, idleTime: t, facingRight: true, weapon,
      });
      last = now;
      raf = requestAnimationFrame(draw);
    };
    draw(performance.now());
    return () => { cancelAnimationFrame(raf); void last; };
  }, [id, weaponId, run, size, w, ready]);
  return <canvas ref={ref} width={w} height={size} className={className} />;
};

export const HunterSelect: React.FC<{ selected: string; onSelect: (id: HunterId) => void }> = ({ selected, onSelect }) => {
  const h = getHunter(selected);
  const weapon = getWeaponById(h.weaponId);
  const power = getPowerById(h.powerId);
  const pct = (v: number) => `${v >= 0 ? '+' : ''}${Math.round(v * 100)}%`;
  return (
    <div className="flex flex-col lg:flex-row gap-4 w-full">
      <div className="lg:w-80 shrink-0 goth"><div className="goth-in h-full p-4 flex flex-col items-center gap-2" style={{ background: `radial-gradient(ellipse at 50% 25%, ${h.color}30, #100b0f 65%)` }}>
        <HunterCanvas id={h.id} run size={240} className="max-w-full h-auto" />
        <p className="font-display text-2xl font-extrabold text-center" style={{ color: h.color }}>{h.name}</p>
        <p className="text-xs uppercase tracking-widest text-stone-400">{h.title}</p>
        <p className="text-sm italic text-stone-300 text-center">{h.lore}</p>
        <dl className="w-full text-sm space-y-1.5 mt-1">
          <div><dt className="inline font-bold text-white">Habilidade [V / botão direito]: </dt><dd className="inline text-stone-300"><b style={{ color: h.color }}>{h.skill.name}</b> — {h.skill.desc} ({h.skill.cooldown}s)</dd></div>
          <div><dt className="inline font-bold text-white">Arma: </dt><dd className="inline text-stone-300">{weapon.name}</dd></div>
          <div><dt className="inline font-bold text-white">Poder: </dt><dd className="inline text-stone-300">{power.name}</dd></div>
          <div className="text-xs text-stone-400">Vida {h.hp >= 0 ? '+' : ''}{h.hp} · Velocidade {pct(h.speed - 1)} · Dano {pct(h.damage - 1)} · Armadura +{h.armor} · Crítico {pct(h.crit)}</div>
        </dl>
      </div></div>
      <div className="flex-1 grid grid-cols-2 sm:grid-cols-5 gap-2 content-start">
        {HUNTERS.map((x) => (
          <button key={x.id} type="button" aria-pressed={x.id === h.id} onClick={() => onSelect(x.id)}
            className="rounded-lg border bg-[#130d11] hover:bg-[#21141a] p-1.5 flex flex-col items-center cursor-pointer"
            style={{ borderColor: x.id === h.id ? x.color : '#3a2a2e', boxShadow: x.id === h.id ? `0 0 22px ${x.color}66` : undefined }}>
            <HunterCanvas id={x.id} size={100} run={x.id === h.id} className="max-w-full h-auto" />
            <span className="text-xs font-bold text-white text-center">{x.name}</span>
            <span className="text-[10px] text-stone-500">{x.gender === 'M' ? 'Caçador' : 'Caçadora'}</span>
          </button>
        ))}
      </div>
    </div>
  );
};
