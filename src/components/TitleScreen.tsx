import React, { useEffect } from 'react';
import { BIOMES } from '../game/data/biomes';
import { DIFFICULTIES } from '../game/data/difficulties';
import { POWERS } from '../game/data/powers';
import { getSuitById } from '../game/data/suits';
import { getWeaponById } from '../game/data/weapons';
import { artUrl } from '../game/spriteAtlas';
import { BiomeId, DifficultyId, PowerId, SaveData } from '../game/types';
import { HunterPreviewCanvas } from './SpriteCanvas';
import { ChestOddsRow, chip, panel, powerArt, weaponArt } from './ui';

export type MenuModalId =
  | null
  | 'suits'
  | 'arsenal'
  | 'powers'
  | 'forge'
  | 'upgrades'
  | 'bestiary'
  | 'settings'
  | 'exit_confirm';

interface TitleScreenProps {
  save: SaveData;
  activeModal: MenuModalId;
  startingWeaponId: string;
  startingPowerId: PowerId;
  onStartGame: () => void;
  onOpenModal: (modal: MenuModalId) => void;
  onSelectBiome: (id: BiomeId) => void;
  onSelectDifficulty: (id: DifficultyId) => void;
}

const MENU: Array<[MenuModalId, string]> = [
  ['suits', 'Trajes'],
  ['forge', 'Forja'],
  ['upgrades', 'Melhorias'],
  ['bestiary', 'Bestiário'],
  ['settings', 'Ajustes'],
];

export const TitleScreen: React.FC<TitleScreenProps> = (props) => {
  const { save, activeModal, onStartGame, onOpenModal } = props;
  const weapon = getWeaponById(props.startingWeaponId);
  const power = POWERS.find((p) => p.id === props.startingPowerId) ?? POWERS[0];
  const suit = getSuitById(save.selectedSuitId);
  const difficulty = DIFFICULTIES.find((d) => d.id === save.selectedDifficultyId) ?? DIFFICULTIES[1];

  useEffect(() => {
    if (activeModal) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.code === 'Enter' && tag !== 'BUTTON' && tag !== 'SELECT') onStartGame();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeModal, onStartGame]);

  const loadout = (label: string, name: string, img: string, square: boolean, modal: MenuModalId) => (
    <button type="button" onClick={() => onOpenModal(modal)} className={`${panel} flex-1 min-w-0 flex items-center gap-3 p-3 text-left cursor-pointer hover:border-amber-300/60`}>
      <img src={img} alt="" className={square ? 'h-14 w-14 rounded-lg object-cover' : 'h-14 w-24 object-contain'} />
      <span className="min-w-0">
        <span className="block text-xs text-stone-400">{label}</span>
        <span className="block text-sm font-bold text-white truncate">{name}</span>
        <span className="block text-xs text-amber-300">trocar</span>
      </span>
    </button>
  );

  return (
    <div className="absolute inset-0 z-20 overflow-y-auto">
      <div className="fixed inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${artUrl('keyart')})` }} />
      <div className="fixed inset-0 bg-gradient-to-r from-[#07060a] via-[#07060a]/88 to-[#07060a]/30" />

      <div className="relative min-h-full flex flex-col justify-center gap-5 px-5 sm:px-12 py-8 max-w-2xl">
        <header>
          <h1 className="font-display text-5xl sm:text-7xl font-extrabold tracking-wide text-white leading-none">HELLFALL</h1>
          <p className="text-stone-400 mt-2">Sobreviva a 10 ondas de demônios.</p>
        </header>

        <section aria-label="Dificuldade">
          <div className="flex flex-wrap gap-1.5">
            {DIFFICULTIES.map((d) => {
              const on = d.id === difficulty.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => props.onSelectDifficulty(d.id)}
                  className={`${chip} !py-1.5 ${on ? 'text-black' : 'border-white/10 text-stone-300 bg-black/40 hover:border-white/40'}`}
                  style={on ? { background: d.accentColor, borderColor: d.accentColor, color: '#fff' } : undefined}
                >
                  {d.name}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-stone-500 mt-2">Toda partida começa calma e fica mais difícil com o tempo.</p>
        </section>

        <div className="flex flex-col sm:flex-row gap-3">
          {loadout('Arma inicial', weapon.name, weaponArt(weapon.id), false, 'arsenal')}
          {loadout('Poder inicial', power.name, powerArt(power.id), true, 'powers')}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={onStartGame} className="rounded-xl bg-red-700 hover:bg-red-600 text-white font-display font-extrabold text-xl tracking-wider px-12 py-4 cursor-pointer shadow-[0_8px_32px_rgba(185,28,28,0.45)] focus-visible:outline-2 focus-visible:outline-white">
            JOGAR
          </button>
          <select
            aria-label="Cenário"
            value={save.selectedBiomeId}
            onChange={(e) => props.onSelectBiome(e.target.value as BiomeId)}
            className="bg-[#121016] border border-white/15 rounded-xl px-3 py-3 text-sm cursor-pointer"
          >
            {BIOMES.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
          <div className="w-14 h-16 flex items-center justify-center" title={suit.name}>
            <HunterPreviewCanvas suit={suit} width={56} height={64} scale={1.35} anim="idle" showWeapon={false} />
          </div>
        </div>

        <section aria-label="Chance dos baús" className={`${panel} p-3 flex flex-col gap-2`}>
          <span className="text-xs text-stone-400 text-center">Chance de cada relicário no mapa</span>
          <ChestOddsRow />
        </section>

        <nav className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          {MENU.map(([id, label]) => (
            <button key={label} type="button" onClick={() => onOpenModal(id)} className="text-stone-300 hover:text-white underline-offset-4 hover:underline cursor-pointer">
              {label}
            </button>
          ))}
          <span className="ml-auto text-xs text-stone-500 font-mono-num">{save.souls} almas · melhor onda {save.bestWave}</span>
        </nav>
      </div>
    </div>
  );
};
