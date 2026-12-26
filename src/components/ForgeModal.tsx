import React from 'react';
import { WEAPONS } from '../game/data/weapons';
import { FORGE_MAX_RANK, getForgeBonus, getForgeCost } from '../game/rules';
import { artUrl } from '../game/spriteAtlas';
import { SaveData } from '../game/types';

interface ForgeModalProps {
  save: SaveData;
  onClose: () => void;
  onForge: (weaponId: string) => void;
}

// A ordem das armas no catálogo é a mesma da folha de sprites
export const ForgeModal: React.FC<ForgeModalProps> = ({ save, onClose, onForge }) => (
  <div
    role="dialog"
    aria-modal="true"
    aria-label="Forja Infernal"
    className="fixed inset-0 z-30 flex items-center justify-center bg-[#050305]/90 p-3 sm:p-6"
  >
    <div className="w-full max-w-[1040px] max-h-[90vh] steampunk-crimson-plate flex flex-col overflow-hidden">
      <header className="px-5 py-4 border-b border-[#7f1d1d]/60 flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#f7eee4]">FORJA INFERNAL</h2>
          <p className="text-xs text-[#b8aba0] mt-0.5">
            Tempere suas armas com almas. Nível 5 concede +1 perfuração; nível 10, +1 projétil.
          </p>
          <p className="text-xs text-[#f59e0b] font-mono-num mt-1">Almas disponíveis: {save.souls}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-xs font-bold tracking-wider bg-[#22191e] hover:bg-[#3a1d22] border border-[#8c5d36]/55 cursor-pointer"
        >
          FECHAR
        </button>
      </header>

      <div className="p-4 overflow-y-auto custom-scroll grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {WEAPONS.map((w, index) => {
          const rank = save.weaponForge[w.id] ?? 0;
          const maxed = rank >= FORGE_MAX_RANK;
          const cost = getForgeCost(rank);
          const canAfford = !maxed && save.souls >= cost;
          const bonus = getForgeBonus(rank);
          return (
            <article
              key={w.id}
              className={`p-3 bg-[#100b0f] border flex flex-col gap-2 ${
                rank >= 10 ? 'border-[#ef4444]' : rank >= 5 ? 'border-[#fbbf24]/70' : 'border-[#5c4333]/55'
              }`}
            >
              <div className="h-16 flex items-center justify-center bg-[radial-gradient(ellipse_at_center,#3b1214_0%,transparent_70%)]">
                <img
                  src={artUrl(`weapon_${index}`)}
                  alt=""
                  className="max-h-14 max-w-[150px]"
                  style={rank > 0 ? { filter: `drop-shadow(0 0 ${3 + rank}px ${rank >= 10 ? '#ef4444' : '#f59e0b'})` } : undefined}
                />
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-[#f7eee4]">{w.name}</h3>
                <span className="font-mono-num text-xs text-[#f59e0b]">+{rank}</span>
              </div>
              <div className="flex gap-0.5" aria-label={`Nível de forja ${rank} de ${FORGE_MAX_RANK}`}>
                {Array.from({ length: FORGE_MAX_RANK }, (_, i) => (
                  <span key={i} className={`h-1.5 flex-1 ${i < rank ? 'bg-[#dc2626]' : 'bg-[#2a2024]'}`} />
                ))}
              </div>
              <p className="text-[11px] font-mono-num text-[#a3e635]">
                Dano +{Math.round((bonus.damageMult - 1) * 100)}% · Cadência +{Math.round((bonus.fireRateMult - 1) * 100)}%
              </p>
              <button
                type="button"
                disabled={!canAfford}
                onClick={() => onForge(w.id)}
                className={`py-2 text-xs font-bold tracking-wider border ${
                  canAfford
                    ? 'bg-[#991b1b] hover:bg-[#dc2626] border-[#f87171]/60 text-white cursor-pointer'
                    : 'bg-[#1a1519] border-[#3d312e] text-[#8a7b72] cursor-not-allowed'
                }`}
              >
                {maxed ? 'OBRA-PRIMA' : `FORJAR · ${cost} ALMAS`}
              </button>
            </article>
          );
        })}
      </div>
    </div>
  </div>
);
