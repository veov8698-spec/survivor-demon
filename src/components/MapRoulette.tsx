// Roda do Abismo: o ponteiro infernal gira entre os 8 mapas até o destino ser selado.
import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../game/audio';
import { BIOMES } from '../game/data/biomes';
import { BiomeId } from '../game/types';

const IMG = import.meta.glob('../assets/v3/map_*.webp', { eager: true, query: '?inline', import: 'default' }) as Record<string, string>;
const img = (n: string) => IMG[`../assets/v3/map_${n}.webp`];

const COLORS: Record<BiomeId, string> = {
  bio_forest: '#22c55e', blood_swamp: '#dc2626', demon_graveyard: '#8b5cf6', steampunk_ruins: '#ea7a1a',
  flesh_woods: '#e11d68', corpse_plains: '#9ca3af', infernal_lava: '#ff5a00', infestation_craters: '#a3b51a',
};
const STEP = 360 / BIOMES.length;
const DURATION = 5200;

export const MapRoulette: React.FC<{ onDone: (biome: BiomeId) => void }> = ({ onDone }) => {
  const [target] = useState(() => Math.floor(Math.random() * BIOMES.length));
  const finalAngle = 360 * 5 + target * STEP;
  const [angle, setAngle] = useState(0);
  const [locked, setLocked] = useState(false);
  const skip = useRef(false);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    let lastSlot = -1;
    const frame = (now: number) => {
      const t = skip.current ? 1 : Math.min(1, (now - start) / DURATION);
      const a = finalAngle * (1 - Math.pow(1 - t, 4));
      const slot = Math.round(a / STEP);
      if (slot !== lastSlot) {
        lastSlot = slot;
        soundEngine.play3('armor_hit', 0.3);
      }
      setAngle(a);
      if (t < 1) raf = requestAnimationFrame(frame);
      else {
        setLocked(true);
        soundEngine.play3('relic');
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [finalAngle]);

  const current = BIOMES[((Math.round(angle / STEP) % BIOMES.length) + BIOMES.length) % BIOMES.length];
  const color = COLORS[current.id];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Enter' && e.code !== 'Space') return;
      e.preventDefault();
      if (locked) done.current(BIOMES[target].id);
      else skip.current = true;
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [locked, target]);

  return (
    <div className="absolute inset-0 z-40 overflow-y-auto bg-black select-none">
      <div className="fixed inset-0 bg-cover bg-center transition-[background-image] duration-300" style={{ backgroundImage: `url(${img(current.id)})`, filter: 'blur(8px) brightness(0.35)' }} />
      <div className="fixed inset-0" style={{ background: `radial-gradient(circle at center, ${color}33, transparent 40%, #000e 85%)` }} />
      <div className="relative min-h-full flex flex-col items-center justify-center gap-4 py-4 px-3">
        <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-white text-center" style={{ textShadow: `0 0 24px ${color}` }}>
          {locked ? 'O destino está selado' : 'A Roda do Abismo'}
        </h2>

        <div className={`relative ${locked ? 'wheel-slam' : ''}`} style={{ width: 'min(94vw, 68vh, 640px)', aspectRatio: '1' }}>
          <div className="absolute inset-[7%] rounded-full border-4 border-[#3b1519] shadow-[0_0_60px_rgba(185,28,28,0.45),inset_0_0_60px_#000]" />
          <div className="absolute inset-[17%] rounded-full border border-dashed border-red-800/70 wheel-runes" />

          {/* ponteiro */}
          <div className="absolute inset-0 pointer-events-none" style={{ transform: `rotate(${angle}deg)` }}>
            <div className="absolute left-1/2 -translate-x-1/2" style={{ top: '18%', height: '12%', width: '7%', background: color, clipPath: 'polygon(50% 0, 100% 100%, 50% 70%, 0 100%)', filter: `drop-shadow(0 0 10px ${color})` }} />
          </div>

          {BIOMES.map((b, i) => {
            const rad = (i * STEP - 90) * (Math.PI / 180);
            const on = b.id === current.id;
            return (
              <div key={b.id} className="absolute rounded-full overflow-hidden border-[3px] transition-transform duration-150"
                style={{
                  width: '19%', height: '19%',
                  left: `${50 + Math.cos(rad) * 39.5 - 9.5}%`, top: `${50 + Math.sin(rad) * 39.5 - 9.5}%`,
                  borderColor: on ? COLORS[b.id] : '#4a2b2f',
                  transform: `scale(${on ? (locked ? 1.22 : 1.12) : 0.9})`,
                  boxShadow: on ? `0 0 30px ${COLORS[b.id]}` : undefined,
                  filter: on ? undefined : 'brightness(0.5) saturate(0.6)',
                }}>
                <img src={img(b.id)} alt={b.name} className="h-full w-full object-cover" draggable={false} />
              </div>
            );
          })}

          <div className="absolute inset-[31%] rounded-full overflow-hidden border-4" style={{ borderColor: color }}>
            <img src={img(current.id)} alt="" className="h-full w-full object-cover" />
            <div className="absolute inset-0 shadow-[inset_0_0_40px_#000]" />
          </div>
        </div>

        <div className="min-h-32 flex flex-col items-center gap-2 text-center">
          <p className="font-display text-xl sm:text-2xl font-bold" style={{ color }}>{current.name}</p>
          <p className="text-sm text-stone-400">{current.subtitle}</p>
          {locked ? (
            <button type="button" autoFocus onClick={() => done.current(BIOMES[target].id)} className="rounded-lg bg-red-800 hover:bg-red-700 px-10 py-3 font-display font-extrabold text-white cursor-pointer">
              ENCARAR O INFERNO
            </button>
          ) : (
            <button type="button" onClick={() => (skip.current = true)} className="text-xs text-stone-400 hover:text-white cursor-pointer">Pular [Espaço]</button>
          )}
        </div>
      </div>
    </div>
  );
};
