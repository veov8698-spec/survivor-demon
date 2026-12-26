import React, { useCallback } from 'react';
import { LevelUpChoice } from '../game/types';
import { powerArt, RARITY_COLOR, useNumberKeys, weaponArt } from './ui';

interface Props {
  level: number;
  choices: LevelUpChoice[];
  onSelect: (id: string) => void;
}

export function choiceImage(c: { weaponId?: string; powerId?: LevelUpChoice['powerId']; statKey?: string }) {
  if (c.weaponId) return weaponArt(c.weaponId);
  if (c.powerId) return powerArt(c.powerId);
  return powerArt(c.statKey === 'crit' || c.statKey === 'lifesteal' ? 'stat_eye' : 'stat_blades');
}

export const RewardCard: React.FC<{
  index: number;
  image: string;
  isWeapon: boolean;
  title: string;
  subtitle: string;
  description: string;
  color: string;
  onClick: () => void;
}> = ({ index, image, isWeapon, title, subtitle, description, color, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="group flex sm:flex-col items-center gap-3 sm:gap-4 w-full sm:w-60 rounded-2xl border bg-[#100d14]/95 p-4 sm:p-5 text-left sm:text-center cursor-pointer transition-transform hover:-translate-y-1.5 focus-visible:-translate-y-1.5 focus-visible:outline-2 focus-visible:outline-white"
    style={{ borderColor: `${color}66`, boxShadow: `0 12px 36px ${color}22` }}
  >
    <div
      className="shrink-0 flex items-center justify-center w-24 h-20 sm:w-full sm:h-32 rounded-xl overflow-hidden"
      style={{ background: `radial-gradient(circle, ${color}30, transparent 70%)` }}
    >
      <img
        src={image}
        alt=""
        className={isWeapon ? 'w-full h-full object-contain p-1 transition-transform group-hover:scale-110' : 'h-full aspect-square rounded-xl object-cover'}
      />
    </div>
    <div className="min-w-0">
      <p className="text-xs font-semibold" style={{ color }}>{subtitle}</p>
      <h3 className="font-display text-lg font-bold text-white leading-tight mt-0.5">{title}</h3>
      <p className="text-xs text-stone-400 mt-1.5 leading-relaxed">{description}</p>
      <span className="hidden sm:inline-block mt-3 text-[11px] text-stone-500 border border-white/10 rounded px-2 py-0.5">tecla {index + 1}</span>
    </div>
  </button>
);

export const LevelUpModal: React.FC<Props> = ({ level, choices, onSelect }) => {
  const pick = useCallback((i: number) => choices[i] && onSelect(choices[i].id), [choices, onSelect]);
  useNumberKeys(choices.length, pick);
  return (
    <div role="dialog" aria-modal="true" aria-label="Subiu de nível" className="fixed inset-0 z-30 flex flex-col items-center justify-center gap-5 bg-black/75 p-4 overflow-y-auto">
      <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">Nível {level}</h2>
      <div className="flex flex-col sm:flex-row items-stretch gap-3 sm:gap-4 w-full sm:w-auto max-w-sm sm:max-w-none">
        {choices.map((c, i) => (
          <RewardCard
            key={c.id}
            index={i}
            image={choiceImage(c)}
            isWeapon={Boolean(c.weaponId)}
            title={c.title}
            subtitle={c.subtitle}
            description={c.description}
            color={RARITY_COLOR[c.rarity]}
            onClick={() => onSelect(c.id)}
          />
        ))}
      </div>
    </div>
  );
};
