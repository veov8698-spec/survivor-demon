import React, { useCallback } from 'react';
import { CHEST_INFO } from '../game/rules';
import { artUrl } from '../game/spriteAtlas';
import { ChestRewardModalState } from '../game/types';
import { RewardCard } from './LevelUpModal';
import { ChestOddsRow, powerArt, useNumberKeys, weaponArt } from './ui';

interface Props {
  chest: ChestRewardModalState;
  onSelect: (id: string) => void;
}

export const ChestRewardModal: React.FC<Props> = ({ chest, onSelect }) => {
  const info = CHEST_INFO[chest.tier];
  const pick = useCallback((i: number) => chest.choices[i] && onSelect(chest.choices[i].id), [chest, onSelect]);
  useNumberKeys(chest.choices.length, pick);
  return (
    <div role="dialog" aria-modal="true" aria-label={chest.title} className="fixed inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-black/78 p-4 overflow-y-auto">
      <img src={artUrl(`chest_${info.art}_1`)} alt="" className="h-28 sm:h-36 object-contain chest-pop" style={{ filter: `drop-shadow(0 0 28px ${info.color}88)` }} />
      <h2 className="font-display text-2xl font-extrabold" style={{ color: info.color }}>Relicário {info.name}</h2>
      <div className="flex flex-col sm:flex-row items-stretch gap-3 sm:gap-4 w-full sm:w-auto max-w-sm sm:max-w-none">
        {chest.choices.map((c, i) => (
          <RewardCard
            key={c.id}
            index={i}
            image={c.weaponId ? weaponArt(c.weaponId) : c.powerId ? powerArt(c.powerId) : artUrl(`chest_${info.art}_1`)}
            isWeapon={!c.powerId}
            title={c.title}
            subtitle={c.subtitle}
            description={c.description}
            color={info.color}
            onClick={() => onSelect(c.id)}
          />
        ))}
      </div>
      <ChestOddsRow className="opacity-80" />
    </div>
  );
};
