import React, { useState } from 'react';
import { ATTACKS } from '../game/titans/attacks';
import { attacksFor, TIERS, TITANS } from '../game/titans/defs';
import { artUrl } from '../game/spriteAtlas';
import { getWeaponById } from '../game/data/weapons';
import { weaponArt } from './ui';
import { relicForBoss } from '../game/titans/relics';

/** Arena dos Chefes: treinar qualquer um dos 20 chefes em qualquer nível. */
export const ArenaModal: React.FC<{ onClose: () => void; onFight: (bossId: string, tier: 1 | 2 | 3 | 4) => void }> = ({ onClose, onFight }) => {
  const [bossId, setBossId] = useState(TITANS[0].id);
  const [tier, setTier] = useState<1 | 2 | 3 | 4>(1);
  const boss = TITANS.find((t) => t.id === bossId) ?? TITANS[0];
  const relic = relicForBoss(boss.id);

  return (
    <div role="dialog" aria-modal="true" aria-label="Arena dos chefes" className="absolute inset-0 z-30 bg-black/90 overflow-y-auto flex p-4">
      <div className="m-auto w-full max-w-4xl rounded-2xl border border-red-900/60 bg-[#0d0a10] p-5 flex flex-col gap-4">
        <header className="flex justify-between items-center">
          <h2 className="font-display text-2xl font-extrabold text-white">Arena dos Chefes</h2>
          <button type="button" onClick={onClose} className="text-stone-400 hover:text-white cursor-pointer">Fechar ✕</button>
        </header>
        <div className="grid md:grid-cols-[1fr_1fr] gap-4">
          <div className="grid grid-cols-2 gap-1.5 max-h-96 overflow-y-auto pr-1">
            {TITANS.map((t) => (
              <button key={t.id} type="button" aria-pressed={t.id === bossId} onClick={() => setBossId(t.id)}
                className={`rounded-lg border px-2 py-2 text-left text-[11px] font-bold cursor-pointer ${t.id === bossId ? 'bg-white/10' : 'border-white/10 hover:border-white/30'}`}
                style={{ borderColor: t.id === bossId ? t.color : undefined }}>
                <span style={{ color: t.color }}>{t.legacyWave ? `Onda ${t.legacyWave}` : 'NOVO'}</span>
                <span className="block text-white">{t.name}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-3">
            <div>
              <p className="font-display font-extrabold text-xl" style={{ color: boss.color }}>{boss.name}</p>
              <p className="text-xs text-stone-400">{boss.epithet} — {boss.quote}</p>
            </div>
            <img src={artUrl(`tb_${boss.id}_2`)} alt={boss.name} className="h-40 object-contain" />
            <div className="flex items-center gap-2 text-xs text-amber-300">
              <img src={weaponArt(`boss_${boss.id}`)} alt="" className="h-10 w-20 object-contain" />
              Dropa: <b>{getWeaponById(`boss_${boss.id}`).name}</b>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {TIERS.map((t) => (
                <button key={t.tier} type="button" aria-pressed={t.tier === tier} onClick={() => setTier(t.tier)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer ${t.tier === tier ? (t.tier === 4 ? 'bg-red-700 border-red-400 text-white' : 'bg-white text-black') : 'border-white/15 text-stone-300'}`}>
                  {t.tier} · {t.name}
                </button>
              ))}
            </div>
            <p className="text-xs text-stone-300"><b>Golpes neste nível:</b> {attacksFor(boss, tier).map((a) => ATTACKS[a].name).join(' · ')}</p>
            <p className="text-xs text-amber-300">{relic.icon} Passivo da arma: <span className="text-stone-400">{relic.desc}</span></p>
            <button type="button" onClick={() => onFight(boss.id, tier)} className="mt-auto rounded-xl bg-red-700 hover:bg-red-600 text-white font-display font-extrabold tracking-wider py-3 cursor-pointer">
              ENFRENTAR
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
