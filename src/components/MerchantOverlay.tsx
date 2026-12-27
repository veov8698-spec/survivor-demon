import React, { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../game/audio';
import { getWeaponById } from '../game/data/weapons';
import { artUrl } from '../game/spriteAtlas';
import { EquippedWeaponState } from '../game/types';
import { weaponArt } from './ui';

interface Props {
  stock: string[];
  weapons: EquippedWeaponState[];
  cursed: boolean;
  onResolve: (deal: { weaponId: string; slot: number } | null) => void;
}

type Stage = 'arrive' | 'opening' | 'shop' | 'closing';
/** altura das três tiras no forro do casaco (fração da imagem) */
const STRAPS = [33, 45.5, 58];

export const MerchantOverlay: React.FC<Props> = ({ stock, weapons, cursed, onResolve }) => {
  const [stage, setStage] = useState<Stage>('arrive');
  const [frame, setFrame] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const [slot, setSlot] = useState<number | null>(null);
  const deal = useRef<{ weaponId: string; slot: number } | null>(null);
  const done = useRef(onResolve);
  done.current = onResolve;

  useEffect(() => {
    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
    if (stage === 'arrive') at(1300, () => setStage('opening'));
    if (stage === 'opening') {
      at(900, () => { setFrame(1); soundEngine.play3('armor_hit', 0.5); });
      at(1400, () => setFrame(2));
      at(1850, () => { setFrame(3); soundEngine.play3('relic'); });
      at(2350, () => setStage('shop'));
    }
    if (stage === 'closing') {
      at(150, () => setFrame(2));
      at(350, () => setFrame(1));
      at(550, () => setFrame(0));
      at(1300, () => done.current(deal.current));
    }
    return () => timers.forEach(window.clearTimeout);
  }, [stage]);

  const leave = useCallback((value: { weaponId: string; slot: number } | null) => {
    deal.current = value;
    setStage('closing');
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (stage !== 'shop') return;
      if (e.code === 'Escape') leave(null);
      const n = Number(e.key);
      if (n >= 1 && n <= stock.length) setPick(stock[n - 1]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stage, stock, leave]);

  const chosen = pick ? getWeaponById(pick) : null;
  const visible = stage !== 'arrive';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mercador das Sombras"
      className={`absolute inset-0 z-40 overflow-y-auto transition-opacity duration-1000 ${visible ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
      style={{ background: 'radial-gradient(ellipse at 40% 50%, rgba(40,3,8,0.93), rgba(0,0,0,0.98) 65%)' }}
    >
      <div className="min-h-full flex flex-col lg:flex-row items-center justify-center gap-6 p-4">
        <div className={`relative shrink-0 transition-all duration-700 ${stage === 'closing' && frame === 0 ? 'opacity-0 scale-90' : 'opacity-100'}`}
          style={{ width: 'min(94vw, 82vh, 760px)', aspectRatio: '471 / 477' }}>
          <div className="absolute inset-x-[10%] bottom-0 h-16 rounded-full bg-red-900/50 blur-2xl merchant-pulse" />
          {[0, 1, 2, 3].map((i) => (
            <img key={i} src={artUrl(`merchant_${i}`)} alt="" draggable={false}
              className="absolute inset-0 h-full w-full object-contain transition-opacity duration-300"
              style={{ opacity: frame === i ? 1 : 0 }} />
          ))}
          {stage === 'shop' && stock.map((id, i) => {
            const w = getWeaponById(id);
            const on = pick === id;
            return (
              <button key={id} type="button" onClick={() => setPick(id)} aria-pressed={on} aria-label={w.name} title={w.name}
                className="merchant-weapon absolute left-1/2 cursor-pointer rounded-lg border-2 outline-none focus-visible:border-white"
                style={{
                  top: `${STRAPS[i]}%`, width: '40%', height: '12%', animationDelay: `${i * 180}ms`,
                  borderColor: on ? w.palette.vfxPrimary : 'transparent',
                  background: on ? 'rgba(0,0,0,0.55)' : 'transparent',
                  boxShadow: on ? `0 0 28px ${w.palette.vfxPrimary}` : undefined,
                }}>
                <img src={weaponArt(id)} alt="" className="h-full w-full object-contain transition-transform hover:scale-125"
                  style={{ filter: `drop-shadow(0 0 8px ${w.palette.vfxPrimary})` }} />
              </button>
            );
          })}
        </div>

        <div className={`w-full max-w-sm flex flex-col gap-3 transition-all duration-700 ${stage === 'shop' ? 'opacity-100' : 'opacity-0 translate-x-6 pointer-events-none'}`}>
          <h2 className="font-display text-3xl font-extrabold text-red-500">Mercador das Sombras</h2>
          <p className="italic text-stone-400 text-sm">"Só eu carrego estas. Um ferro seu... e o descanso da sua carne."</p>

          <div className="goth"><div className="goth-in p-3 min-h-32">
            {chosen ? (
              <>
                <p className="font-display text-xl font-bold" style={{ color: chosen.palette.vfxPrimary }}>{chosen.name}</p>
                <p className="text-sm text-stone-300">{chosen.description}</p>
                <p className="mt-2 text-xs font-mono-num text-stone-400">
                  Dano {chosen.baseDamage}{chosen.projectileCount > 1 ? `×${chosen.projectileCount}` : ''} · {chosen.fireRate}/s · Perfura {chosen.pierce} · chega no nível 3
                </p>
              </>
            ) : <p className="text-sm text-stone-400">Escolha uma das três armas dentro do casaco (clique ou teclas 1–3).</p>}
          </div></div>

          <div>
            <p className="text-sm font-bold text-white mb-1">Sacrifique uma arma sua:</p>
            <div className="flex gap-2">
              {weapons.map((w, i) => (
                <button key={w.weaponId} type="button" onClick={() => setSlot(i)} aria-pressed={slot === i}
                  className={`flex-1 min-w-0 rounded-lg border p-2 cursor-pointer ${slot === i ? 'border-red-500 bg-red-950/70' : 'border-white/15 bg-black/50 hover:border-white/40'}`}>
                  <img src={weaponArt(w.weaponId)} alt="" className="h-10 w-full object-contain" />
                  <span className="block truncate text-[11px] text-stone-300">{getWeaponById(w.weaponId).name} · Nv{w.level}</span>
                </button>
              ))}
            </div>
          </div>

          <p className="text-xs text-red-300 border-l-2 border-red-600 pl-2">
            {cursed ? 'Sua regeneração já pertence a ele. Desta vez o preço é só a arma.' : 'O preço: a arma escolhida é destruída e sua vida NUNCA mais se recupera nesta partida (nada de cura, roubo de vida ou regeneração).'}
          </p>
          <button type="button" disabled={!pick || slot === null} onClick={() => pick && slot !== null && leave({ weaponId: pick, slot })}
            className="rounded-lg bg-red-800 py-3 font-display font-extrabold text-white cursor-pointer hover:bg-red-700 disabled:opacity-35 disabled:cursor-not-allowed">
            SELAR O PACTO
          </button>
          <button type="button" onClick={() => leave(null)} className="text-sm text-stone-400 hover:text-white cursor-pointer">Recusar e sair [Esc]</button>
        </div>
      </div>
    </div>
  );
};
