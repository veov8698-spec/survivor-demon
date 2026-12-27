import React, { useEffect } from 'react';
import { Anvil, BookOpen, Crown, Flame, Gem, HardHat, Play, RefreshCw, Settings, Skull, Sparkles, Star, Swords, Users, Zap } from 'lucide-react';
import { DIFFICULTIES } from '../game/data/difficulties';
import { getHunter } from '../game/data/hunters';
import { POWERS } from '../game/data/powers';
import { getWeaponById } from '../game/data/weapons';
import { artUrl } from '../game/spriteAtlas';
import { DifficultyId, PowerId, SaveData } from '../game/types';
import { HunterCanvas } from './Hunters';
import { ChestOddsRow, powerArt, weaponArt } from './ui';

export type MenuModalId =
  | 'skins'
  | 'arena'
  | null
  | 'suits'
  | 'arsenal'
  | 'powers'
  | 'forge'
  | 'upgrades'
  | 'bestiary'
  | 'settings'
  | 'exit_confirm'
  | 'collection'
  | 'relics'
  | 'ports';

interface TitleScreenProps {
  save: SaveData;
  activeModal: MenuModalId;
  startingWeaponId: string;
  startingPowerId: PowerId;
  onStartGame: () => void;
  onOpenModal: (modal: MenuModalId) => void;
  onSelectDifficulty: (id: DifficultyId) => void;
}

const MENU: Array<[MenuModalId, string, typeof Skull]> = [
  ['suits', 'Trajes', HardHat],
  ['skins', 'Caçadores', Users],
  ['arena', 'Arena dos Chefes', Swords],
  ['forge', 'Forja', Anvil],
  ['upgrades', 'Melhorias', Star],
  ['relics', 'Relíquias', Gem],
  ['bestiary', 'Bestiário', BookOpen],
  ['settings', 'Ajustes', Settings],
];

const DIFF_ICON: Record<DifficultyId, typeof Skull> = {
  easy: Skull, medium: Crown, hard: Zap, hardcore: Flame, ultra: Star, extreme: Sparkles, inferno: Flame, abyss: Skull, apocalypse: Crown,
};

export const TitleScreen: React.FC<TitleScreenProps> = (props) => {
  const { save, activeModal, onStartGame, onOpenModal } = props;
  const weapon = getWeaponById(props.startingWeaponId);
  const power = POWERS.find((p) => p.id === props.startingPowerId) ?? POWERS[0];
  const hunter = getHunter(save.selectedSkinId);
  const difficulty = DIFFICULTIES.find((d) => d.id === save.selectedDifficultyId) ?? DIFFICULTIES[2];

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
    <button type="button" onClick={() => onOpenModal(modal)} className="goth goth-btn flex-1 min-w-0 cursor-pointer text-left">
      <span className="goth-in flex items-center gap-4 px-4 py-2.5">
        <img src={img} alt="" className={square ? 'h-16 w-16 object-cover' : 'h-16 w-28 object-contain'} />
        <span className="min-w-0">
          <span className="block text-xs text-stone-400">{label}</span>
          <span className="block font-display text-base sm:text-lg font-bold text-[#f3e7dc] leading-tight">{name}</span>
          <span className="flex items-center gap-1 text-sm text-red-500">Trocar <RefreshCw size={13} /></span>
        </span>
      </span>
    </button>
  );

  return (
    <div className="absolute inset-0 z-20 overflow-y-auto">
      <div className="fixed inset-0 bg-cover" style={{ backgroundImage: `url(${artUrl('keyart_menu')})`, backgroundPosition: '70% center' }} />
      <div className="fixed inset-0 bg-gradient-to-r from-[#0a0506]/95 via-[#0a0506]/70 to-transparent" />
      <div className="fixed inset-0 pointer-events-none menu-embers" />

      <div className="relative min-h-full flex flex-col justify-center gap-3.5 px-4 sm:px-8 py-5 w-full max-w-[780px]">
        <header>
          <h1 className="hell-logo">HELLFALL</h1>
          <p className="flex items-center gap-2 text-xs sm:text-sm uppercase tracking-wide text-stone-300 mt-1">
            <span className="h-px w-6 bg-red-700" />Sobreviva a 10 ondas de demônios e 20 chefes colossais.<span className="h-px w-6 bg-red-700" />
          </p>
        </header>

        <section aria-label="Dificuldade">
          <div className="flex flex-wrap gap-2">
            {DIFFICULTIES.map((d) => {
              const on = d.id === difficulty.id;
              const Icon = DIFF_ICON[d.id];
              return (
                <span key={d.id} className={on ? 'drop-shadow-[0_0_10px_rgba(239,68,68,0.85)]' : ''}>
                  <button type="button" aria-pressed={on} onClick={() => props.onSelectDifficulty(d.id)} className={`goth goth-btn cursor-pointer ${on ? 'goth-on' : ''}`}>
                    <span className={`goth-in flex items-center gap-2 px-3.5 py-2 text-sm font-semibold ${on ? 'text-red-300' : 'text-stone-300'}`}>
                      <Icon size={17} />{d.name}
                    </span>
                  </button>
                </span>
              );
            })}
          </div>
          <p className="text-xs text-stone-400 mt-2 border-l-4 border-red-700 pl-2">
            {difficulty.tier < 3
              ? 'Modo de treino. O Mercador das Sombras não aparece aqui.'
              : difficulty.tier === 3
                ? 'A partida já começa difícil. O Mercador das Sombras pode surgir do nada.'
                : 'Sem piedade desde o início. O Mercador das Sombras aparece com mais frequência.'}
          </p>
        </section>

        <div className="flex flex-col sm:flex-row gap-3">
          {loadout('Arma inicial', weapon.name, weaponArt(weapon.id), false, 'arsenal')}
          {loadout('Poder inicial', power.name, powerArt(power.id), true, 'powers')}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-stretch">
          <button type="button" onClick={onStartGame} className="play-btn goth goth-btn goth-on sm:w-64 cursor-pointer">
            <span className="goth-in h-full flex items-center justify-center gap-3 py-4 font-display text-3xl font-extrabold tracking-widest text-[#f6d9c8]">
              <Play className="fill-red-500 text-red-500" size={28} />JOGAR
            </span>
          </button>
          <button type="button" onClick={() => onOpenModal('skins')} className="goth goth-btn flex-1 cursor-pointer text-left">
            <span className="goth-in h-full flex items-center gap-3 px-3 py-1" style={{ background: `linear-gradient(90deg, ${hunter.color}30, #120c10 55%)` }}>
              <HunterCanvas id={hunter.id} weaponId={weapon.id} run size={84} />
              <span className="min-w-0">
                <span className="block text-xs text-stone-400">Caçador · {hunter.title}</span>
                <span className="block font-display text-lg font-bold" style={{ color: hunter.color }}>{hunter.name}</span>
                <span className="block text-xs text-stone-300">{hunter.skill.name} <span className="text-red-500">· Trocar</span></span>
              </span>
            </span>
          </button>
        </div>

        <section aria-label="Chance dos baús" className="goth mt-1">
          <div className="goth-in py-3 px-3 flex flex-col gap-2">
            <span className="text-xs text-stone-300 text-center">Chance de cada relicário no mapa</span>
            <ChestOddsRow />
          </div>
        </section>

        <nav className="grid grid-cols-4 sm:grid-cols-8 gap-0.5 bg-[#4a3a3c] p-0.5">
          {MENU.map(([id, label, Icon]) => (
            <button key={label} type="button" onClick={() => onOpenModal(id)} className="flex flex-col items-center justify-center gap-1 bg-[#120c10] hover:bg-[#2a1217] px-1 py-2.5 text-[11px] text-stone-300 hover:text-white cursor-pointer text-center leading-tight">
              <Icon size={22} />{label}
            </button>
          ))}
        </nav>

        <footer className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500">
          <span className="font-mono-num">{save.souls} almas · melhor onda {save.bestWave}</span>
          <button type="button" onClick={() => onOpenModal('collection')} className="hover:text-amber-300 cursor-pointer">Coleção {save.collection?.length ?? 0}/400</button>
          <button type="button" onClick={() => onOpenModal('ports')} className="hover:text-sky-300 cursor-pointer">Unity / Godot (C#)</button>
          <span className="ml-auto text-red-500 font-mono-num">v2.0.0</span>
        </footer>
      </div>
    </div>
  );
};
