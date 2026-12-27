import React, { useEffect } from 'react';
import { getWeaponById, WEAPONS } from '../game/data/weapons';
import { CHEST_ODDS, ChestOdds, CHEST_INFO } from '../game/rules';
import { artUrl } from '../game/spriteAtlas';
import { ChestTier, PowerId, Rarity } from '../game/types';

export const RARITY_COLOR: Record<Rarity, string> = {
  COMUM: '#d6d3d1',
  RARO: '#38bdf8',
  ÉPICO: '#c084fc',
  LENDÁRIO: '#fbbf24',
};

export const weaponArt = (id: string) => id.startsWith('dark_') ? artUrl(`dw_${id.slice(5)}`) : id.startsWith('boss_') ? artUrl(`bw_${id.slice(5)}`) : artUrl(`weapon_${WEAPONS.findIndex((w) => w.id === getWeaponById(id).id)}`);
export const powerArt = (id: PowerId | 'stat_eye' | 'stat_blades') => artUrl(`icon_${id}`);

export const panel = 'bg-[#0d0b10]/90 border border-white/10 rounded-xl';
export const chip =
  'px-3 py-2 rounded-lg text-sm font-semibold border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300';

/** Porcentagens de baú: sempre visíveis para o jogador. */
export const ChestOddsRow: React.FC<{ odds?: ChestOdds; className?: string }> = ({ odds = CHEST_ODDS, className = '' }) => (
  <div className={`flex flex-wrap items-center justify-center gap-x-4 gap-y-1 ${className}`}>
    {(Object.keys(CHEST_INFO) as ChestTier[]).map((tier) => (
      <span key={tier} className="flex items-center gap-1.5 text-xs text-stone-300">
        <img src={artUrl(`chest_${CHEST_INFO[tier].art}_0`)} alt="" className="h-5 w-5 object-contain" />
        <span style={{ color: CHEST_INFO[tier].color }}>{CHEST_INFO[tier].name}</span>
        <b className="font-mono-num text-white">{odds[tier]}%</b>
      </span>
    ))}
  </div>
);

export function useNumberKeys(count: number, onPick: (index: number) => void) {
  useEffect(() => {
    // Pequeno atraso: evita escolher sem querer com a tecla de arma que estava pressionada
    const openedAt = performance.now();
    const handler = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (!e.repeat && n >= 1 && n <= count && performance.now() - openedAt > 350) onPick(n - 1);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [count, onPick]);
}
