import React, { useState } from 'react';
import { POWERS } from '../../game/data/powers';
import { getWeaponById, WEAPONS } from '../../game/data/weapons';
import { PowerId, Rarity } from '../../game/types';
import { chip, powerArt, RARITY_COLOR, weaponArt } from '../ui';

interface Props {
  startingWeaponId: string;
  startingPowerId: PowerId;
  initialTab: 'weapons' | 'powers';
  onSelectStartingWeapon: (id: string) => void;
  onSelectStartingPower: (id: PowerId) => void;
  onClose: () => void;
}

const Bar: React.FC<{ label: string; value: number; max: number; text: string; color: string }> = ({ label, value, max, text, color }) => (
  <div>
    <div className="flex justify-between text-xs text-stone-400 mb-1">
      <span>{label}</span>
      <span className="font-mono-num text-stone-200">{text}</span>
    </div>
    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
      <div className="h-full rounded-full" style={{ width: `${Math.max(5, Math.min(100, Math.sqrt(value / max) * 100))}%`, background: color }} />
    </div>
  </div>
);

export const ArsenalModal: React.FC<Props> = (props) => {
  const [tab, setTab] = useState(props.initialTab);
  const [weaponId, setWeaponId] = useState(props.startingWeaponId);
  const [powerId, setPowerId] = useState<PowerId>(props.startingPowerId);
  const [rarity, setRarity] = useState<Rarity | 'TODAS'>('TODAS');

  const weapon = getWeaponById(weaponId);
  const power = POWERS.find((p) => p.id === powerId) ?? POWERS[0];
  const isWeapons = tab === 'weapons';
  const equipped = isWeapons ? weaponId === props.startingWeaponId : powerId === props.startingPowerId;
  const color = isWeapons ? RARITY_COLOR[weapon.rarity] : power.accentColor;
  const dmg = weapon.baseDamage * weapon.projectileCount;

  const tile = (id: string, name: string, img: string, accent: string, active: boolean, chosen: boolean, onClick: () => void, square: boolean) => (
    <button
      key={id}
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`relative rounded-xl border p-2 flex flex-col items-center gap-1 cursor-pointer transition-colors hover:bg-white/5 ${active ? 'bg-white/10' : 'bg-white/[0.02]'}`}
      style={{ borderColor: active ? accent : 'rgba(255,255,255,0.08)' }}
    >
      <img src={img} alt="" loading="lazy" className={square ? 'h-16 w-16 rounded-lg object-cover' : 'h-14 sm:h-16 w-full object-contain'} />
      <span className="text-[11px] leading-tight text-stone-300 text-center">{name}</span>
      {chosen && <span className="absolute top-1 right-1.5 text-amber-300 text-xs" title="Equipado">★</span>}
    </button>
  );

  return (
    <div role="dialog" aria-modal="true" aria-label="Arsenal" className="fixed inset-0 z-30 flex items-center justify-center bg-black/85 p-2 sm:p-6">
      <div className="w-full max-w-5xl h-full max-h-[760px] flex flex-col rounded-2xl border border-white/10 bg-[#0c0a0f] overflow-hidden">
        <header className="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-white/10">
          <div className="flex gap-2">
            {(['weapons', 'powers'] as const).map((t) => (
              <button key={t} type="button" onClick={() => setTab(t)} className={`${chip} ${tab === t ? 'bg-white text-black border-white' : 'border-white/15 text-stone-300'}`}>
                {t === 'weapons' ? `Armas · ${WEAPONS.length}` : `Poderes · ${POWERS.length}`}
              </button>
            ))}
          </div>
          {isWeapons && (
            <select aria-label="Filtrar raridade" value={rarity} onChange={(e) => setRarity(e.target.value as Rarity | 'TODAS')} className="bg-[#17131b] border border-white/15 rounded-lg px-2 py-2 text-sm">
              {['TODAS', 'COMUM', 'RARO', 'ÉPICO', 'LENDÁRIO'].map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          )}
          <button type="button" onClick={props.onClose} className={`${chip} border-white/15 text-stone-300`}>Fechar</button>
        </header>

        <div className="flex-1 min-h-0 flex flex-col-reverse md:flex-row">
          <div className="flex-1 min-h-0 overflow-y-auto custom-scroll p-3 grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-2 content-start">
            {isWeapons
              ? WEAPONS.filter((w) => rarity === 'TODAS' || w.rarity === rarity).map((w) =>
                  tile(w.id, w.name, weaponArt(w.id), RARITY_COLOR[w.rarity], w.id === weaponId, w.id === props.startingWeaponId, () => setWeaponId(w.id), false)
                )
              : POWERS.map((p) =>
                  tile(p.id, p.name, powerArt(p.id), p.accentColor, p.id === powerId, p.id === props.startingPowerId, () => setPowerId(p.id), true)
                )}
          </div>

          <aside className="md:w-80 shrink-0 p-4 border-b md:border-b-0 md:border-l border-white/10 flex flex-col gap-3 max-h-[52%] md:max-h-none overflow-y-auto">
            <div className="rounded-xl h-20 md:h-44 shrink-0 flex items-center justify-center" style={{ background: `radial-gradient(circle, ${color}33, transparent 72%)` }}>
              {isWeapons ? (
                <img src={weaponArt(weapon.id)} alt={weapon.name} className="w-full h-full object-contain p-2 float-slow" />
              ) : (
                <img src={powerArt(power.id)} alt={power.name} className="h-full aspect-square rounded-xl object-cover" />
              )}
            </div>
            <div>
              <p className="text-xs font-semibold" style={{ color }}>{isWeapons ? `${weapon.rarity} · ${weapon.tag}` : power.shortRole}</p>
              <h3 className="font-display text-xl font-bold text-white">{isWeapons ? weapon.name : power.name}</h3>
              <p className="text-sm text-stone-400 mt-1">{isWeapons ? weapon.description : power.description}</p>
            </div>
            {isWeapons ? (
              <div className="flex flex-col gap-2">
                <Bar label="Força" value={dmg} max={150} text={`${dmg}`} color={color} />
                <Bar label="Cadência" value={weapon.fireRate} max={9} text={`${weapon.fireRate}/s`} color={color} />
                <Bar label="Velocidade do tiro" value={weapon.projectileSpeed} max={1900} text={`${weapon.projectileSpeed}`} color={color} />
                <Bar label="Alcance" value={weapon.range} max={950} text={`${weapon.range}`} color={color} />
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <Bar label="Força" value={power.baseDamage} max={240} text={`${power.baseDamage}`} color={color} />
                <Bar label="Alcance" value={power.radius} max={460} text={`${power.radius}`} color={color} />
                <p className="text-xs text-stone-400">Recarga: <b className="text-stone-200">{power.cooldown}s</b></p>
              </div>
            )}
            <button
              type="button"
              disabled={equipped}
              onClick={() => (isWeapons ? props.onSelectStartingWeapon(weapon.id) : props.onSelectStartingPower(power.id))}
              className="sticky bottom-0 mt-auto shrink-0 rounded-xl py-3 font-bold cursor-pointer bg-amber-400 text-black hover:bg-amber-300 disabled:bg-[#221e27] disabled:text-stone-400 disabled:cursor-default"
            >
              {equipped ? 'Equipado' : 'Começar com este'}
            </button>
          </aside>
        </div>
      </div>
    </div>
  );
};
