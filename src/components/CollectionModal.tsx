import React, { useState } from 'react';
import { collectionBonus, COL_COLORS, COL_SETS, COLLECTION, ColRarity, relicIcon } from '../game/data/collection';
import { BOSS_WEAPONS } from '../game/data/weapons';
import { relicForBoss } from '../game/titans/relics';
import { weaponArt, chip } from './ui';

interface Props { owned: number[]; weapons: string[]; onClose: () => void }

export const CollectionModal: React.FC<Props> = ({ owned, weapons, onClose }) => {
  const have = new Set(owned);
  const [tab, setTab] = useState<'relics' | 'weapons'>('relics');
  const [set, setSet] = useState(0);
  const [rarity, setRarity] = useState<ColRarity | 'TODAS'>('TODAS');
  const [sel, setSel] = useState<number | null>(null);
  const bonus = collectionBonus(owned);
  const list = COLLECTION.filter((r) => (rarity === 'TODAS' ? r.set === set : r.rarity === rarity));
  const selected = sel === null ? null : COLLECTION[sel];

  return (
    <div role="dialog" aria-modal="true" aria-label="Coleção" className="absolute inset-0 z-30 bg-black/90 flex p-3 sm:p-6">
      <div className="m-auto w-full max-w-5xl h-full rounded-2xl border border-amber-400/30 bg-[#0d0a10] p-4 flex flex-col gap-3 text-stone-200">
        <header className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-2xl font-extrabold text-white">Coleção</h2>
          <button type="button" onClick={() => setTab('relics')} className={`${chip} ${tab === 'relics' ? 'bg-amber-400 text-black' : 'border-white/15'}`}>Relíquias {have.size}/{COLLECTION.length}</button>
          <button type="button" onClick={() => setTab('weapons')} className={`${chip} ${tab === 'weapons' ? 'bg-amber-400 text-black' : 'border-white/15'}`}>Armas de chefe {weapons.length}/{BOSS_WEAPONS.length}</button>
          <span className="text-xs text-amber-300">Bônus: +{Math.round(bonus.damage * 100)}% dano · +{bonus.hp} vida · {bonus.sets}/20 conjuntos</span>
          <button type="button" onClick={onClose} className="ml-auto rounded-xl bg-red-700 hover:bg-red-600 px-5 py-2 text-sm font-bold cursor-pointer">Fechar</button>
        </header>
        <div className="h-2 rounded-full bg-white/10 overflow-hidden"><div className="h-full bg-amber-400" style={{ width: `${(have.size / COLLECTION.length) * 100}%` }} /></div>

        {tab === 'relics' ? (
          <>
            <div className="flex flex-wrap gap-2">
              <select aria-label="Conjunto" value={set} onChange={(e) => { setSet(Number(e.target.value)); setRarity('TODAS'); }} className="bg-[#17131c] border border-white/15 rounded-lg px-2 py-1.5 text-sm">
                {COL_SETS.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} ({COLLECTION.filter((r) => r.set === s.id && have.has(r.id)).length}/20)</option>
                ))}
              </select>
              {(['TODAS', 'COMUM', 'RARA', 'ÉPICA', 'LENDÁRIA'] as const).map((r) => (
                <button key={r} type="button" onClick={() => setRarity(r)} className={`${chip} ${rarity === r ? 'bg-white text-black' : 'border-white/15'}`}>{r === 'TODAS' ? 'Conjunto' : r}</button>
              ))}
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-4 sm:grid-cols-7 md:grid-cols-10 gap-2 content-start">
              {list.map((r) => {
                const got = have.has(r.id);
                return (
                  <button key={r.id} type="button" onClick={() => setSel(r.id)} title={got ? r.name : '???'} className="aspect-square rounded-lg border bg-black/40 p-1.5 cursor-pointer hover:bg-white/10"
                    style={{ borderColor: got ? COL_COLORS[r.rarity] : '#2a2630', boxShadow: sel === r.id ? `0 0 14px ${COL_COLORS[r.rarity]}` : undefined }}>
                    <img loading="lazy" src={relicIcon(r.id)} alt="" className="w-full h-full" style={got ? undefined : { filter: 'brightness(0) invert(0.18)' }} />
                  </button>
                );
              })}
            </div>
            <footer className="min-h-16 rounded-xl border border-white/10 p-3 text-sm">
              {selected ? (
                have.has(selected.id) ? (
                  <><b style={{ color: COL_COLORS[selected.rarity] }}>#{selected.id + 1} {selected.name} · {selected.rarity}</b><p className="text-stone-400">{selected.lore}</p></>
                ) : (
                  <p className="text-stone-500">#{selected.id + 1} ??? ({selected.rarity}) — caia em demônios, objetos destruídos ou no chefe do conjunto {COL_SETS[selected.set].name}.</p>
                )
              ) : (
                <p className="text-stone-500">Relíquias caem de demônios, objetos quebrados e principalmente dos chefes. +1% de dano a cada 10; conjunto completo: +2% dano e +10 vida.</p>
              )}
            </footer>
          </>
        ) : (
          <div className="flex-1 min-h-0 overflow-y-auto grid sm:grid-cols-2 lg:grid-cols-4 gap-2 content-start">
            {BOSS_WEAPONS.map((w) => {
              const got = weapons.includes(w.id);
              const passive = relicForBoss(w.id.slice(5));
              return (
                <article key={w.id} className="rounded-xl border p-3 bg-black/40" style={{ borderColor: got ? '#fbbf24' : '#2a2630' }}>
                  <img src={weaponArt(w.id)} alt="" className="h-20 w-full object-contain" style={got ? undefined : { filter: 'brightness(0) invert(0.2)' }} />
                  <h3 className="font-display font-bold text-white text-sm">{w.name}</h3>
                  <p className="text-xs text-stone-400">{w.description}</p>
                  <p className="text-[11px] text-amber-300 mt-1">{passive.icon} {passive.desc}</p>
                  <p className="text-[11px] text-stone-500 mt-1">{got ? 'Já obtida' : 'Derrote o chefe para obter'}</p>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
