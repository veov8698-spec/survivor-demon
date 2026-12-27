import React from 'react';
import { effectiveChance, PROFANE_RELICS, RARITY_OF, RelicSource } from '../game/data/profaneRelics';
import { artUrl } from '../game/spriteAtlas';

const SOURCES: [RelicSource, string][] = [['drop', 'Abate'], ['map', 'Mapa'], ['chest', 'Baú'], ['boss', 'Chefe']];
const fmt = (v: number) => `${Number(v.toFixed(2))}%`;

export const RelicsModal: React.FC<{ found: number[]; onClose: () => void }> = ({ found, onClose }) => (
  <div role="dialog" aria-modal="true" aria-label="Relíquias profanas" className="absolute inset-0 z-30 bg-black/92 flex p-3 sm:p-6">
    <div className="m-auto w-full max-w-5xl h-full goth"><div className="goth-in h-full p-4 flex flex-col gap-3">
      <header className="flex flex-wrap items-center gap-3">
        <h2 className="font-display text-2xl font-extrabold text-white">Relíquias Profanas</h2>
        <span className="text-sm text-amber-300">{found.length}/{PROFANE_RELICS.length} descobertas</span>
        <button type="button" onClick={onClose} className="ml-auto rounded-lg bg-red-800 hover:bg-red-700 px-5 py-2 text-sm font-bold cursor-pointer">Fechar</button>
      </header>
      <p className="text-xs text-stone-400">
        Porcentagem = chance real por evento: cada inimigo abatido, cada aparição no chão (a cada 40 s), cada relicário aberto e cada chefe morto. Repetida vira 25 almas.
      </p>
      <ul className="flex-1 overflow-y-auto grid sm:grid-cols-2 gap-2 content-start">
        {PROFANE_RELICS.map((r) => {
          const has = found.includes(r.id);
          return (
            <li key={r.id} className="flex gap-3 rounded-lg border bg-[#140e13] p-3" style={{ borderColor: `${r.color}66` }}>
              <img src={artUrl(`pr_${r.id}`)} alt="" className="h-16 w-16 object-contain shrink-0" style={{ filter: has ? `drop-shadow(0 0 8px ${r.color})` : 'saturate(0.35) brightness(0.75)' }} />
              <div className="min-w-0 flex-1">
                <p className="font-display font-bold" style={{ color: r.color }}>{r.name}</p>
                <p className="text-xs text-stone-300">{r.desc}</p>
                <p className="text-[10px] uppercase tracking-wider text-stone-500">{RARITY_OF[r.id]} · {has ? 'descoberta' : 'não encontrada'}</p>
                <dl className="grid grid-cols-4 gap-1 mt-1 text-center">
                  {SOURCES.map(([s, label]) => (
                    <div key={s} className="rounded bg-black/50 py-0.5">
                      <dt className="text-[10px] text-stone-500">{label}</dt>
                      <dd className="text-xs font-mono-num text-white">{fmt(effectiveChance(r, s))}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </li>
          );
        })}
      </ul>
    </div></div>
  </div>
);
