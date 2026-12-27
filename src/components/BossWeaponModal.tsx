import React from 'react';
import { getWeaponById } from '../game/data/weapons';
import { relicForBoss, WeaponOffer } from '../game/titans/relics';
import { EquippedWeaponState } from '../game/types';
import { weaponArt } from './ui';

interface Props { offer: WeaponOffer; weapons: EquippedWeaponState[]; onResolve: (slot: number | null) => void }

export const BossWeaponModal: React.FC<Props> = ({ offer, weapons, onResolve }) => {
  const def = getWeaponById(offer.weaponId);
  const passive = relicForBoss(offer.bossId);
  return (
    <div role="dialog" aria-modal="true" aria-label="Arma do chefe" className="absolute inset-0 z-30 bg-black/85 flex p-4 overflow-y-auto">
      <div className="m-auto w-full max-w-xl rounded-2xl border-2 border-amber-400 bg-[#120d0a] p-6 text-center shadow-[0_0_60px_rgba(251,191,36,0.35)]">
        <p className="text-xs tracking-[0.3em] font-bold text-amber-300">ARMA DO CHEFE · NÍVEL {offer.level}</p>
        <img src={weaponArt(def.id)} alt="" className="h-36 mx-auto my-2 object-contain drop-shadow-[0_0_24px_rgba(251,191,36,0.6)]" />
        <h2 className="font-display text-3xl font-extrabold text-white">{def.name}</h2>
        <p className="text-stone-300 text-sm">{def.description}</p>
        <p className="text-amber-200 text-xs mt-1">{passive.icon} Passivo: {passive.desc}</p>
        <p className="mt-4 text-sm text-stone-400">Seu arsenal está cheio. Qual arma sai?</p>
        <div className="grid grid-cols-3 gap-2 mt-2">
          {weapons.map((w, i) => (
            <button key={i} type="button" onClick={() => onResolve(i)} className="rounded-xl border border-white/15 hover:border-amber-300 p-2 cursor-pointer">
              <img src={weaponArt(w.weaponId)} alt="" className="h-12 w-full object-contain" />
              <span className="block text-xs text-white font-bold">{getWeaponById(w.weaponId).name}</span>
              <span className="block text-[11px] text-stone-500">nv.{w.level}</span>
            </button>
          ))}
        </div>
        <button type="button" onClick={() => onResolve(null)} className="mt-4 text-sm text-stone-400 hover:text-white underline cursor-pointer">Ficar com as atuais (+60 almas)</button>
      </div>
    </div>
  );
};
