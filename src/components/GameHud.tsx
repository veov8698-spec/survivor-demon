import React, { useRef, useState } from 'react';
import { getPowerById } from '../game/data/powers';
import { getWeaponById } from '../game/data/weapons';
import { formatTimeMMSS } from '../game/rules';
import { HudSnapshot } from '../game/types';
import { CrimsonFluidBar } from './hud/CrimsonFluidBar';
import { RageMeter } from './hud/RageMeter';
import { powerArt, weaponArt } from './ui';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onSelectWeapon: (index: number) => void;
  onTriggerPower: (key: 'Q' | 'E' | 'R' | 'T') => void;
  onSkipIntro: () => void;
  onSkill: () => void;
  onActivateRage: () => void;
  onVirtualStick: (x: number, y: number) => void;
  onMobileDodge: () => void;
}

const iconBtn = 'pointer-events-auto w-9 h-9 rounded-lg bg-black/60 border border-white/10 hover:border-white/40 flex items-center justify-center text-sm cursor-pointer';

/** Ornate glowing crimson vortex sigil matching the dark-fantasy pact mark */
const PactSigil: React.FC = () => (
  <svg aria-hidden="true" viewBox="0 0 28 28" className="w-5 h-5 shrink-0 drop-shadow-[0_0_8px_rgba(255,36,28,0.85)]">
    <defs>
      <radialGradient id="pact-core" cx="50%" cy="50%" r="55%">
        <stop offset="0%" stopColor="#ffb494" />
        <stop offset="40%" stopColor="#ff2424" />
        <stop offset="100%" stopColor="#7f080e" />
      </radialGradient>
    </defs>
    <path
      d="M14 2.5 C17.8 5.2 17.5 10 14.5 12.2 C19.5 10.2 24 12.2 25.2 16.5 C21.2 15.2 17.6 16.2 16 14.8 C19.2 18.6 18.6 23.8 14 25.5 C10.4 22.8 10.6 18 13.5 15.8 C8.5 17.8 4 15.8 2.8 11.5 C6.8 12.8 10.4 11.8 12 13.2 C8.8 9.4 9.4 4.2 14 2.5 Z"
      fill="url(#pact-core)"
      stroke="#ff7a59"
      strokeWidth="0.7"
    />
    <circle cx="14" cy="14" r="2.2" fill="#2b0205" stroke="#ff5e3a" strokeWidth="0.8" />
  </svg>
);

const Stick: React.FC<{ onMove: (x: number, y: number) => void }> = ({ onMove }) => {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const move = (e: React.PointerEvent) => {
    const r = base.current!.getBoundingClientRect();
    let x = (e.clientX - r.left - r.width / 2) / (r.width / 2);
    let y = (e.clientY - r.top - r.height / 2) / (r.height / 2);
    const m = Math.hypot(x, y);
    if (m > 1) {
      x /= m;
      y /= m;
    }
    setKnob({ x, y });
    onMove(x, y);
  };
  const end = () => {
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };
  return (
    <div
      ref={base}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={(e) => e.buttons && move(e)}
      onPointerUp={end}
      onPointerCancel={end}
      className="pointer-events-auto touch-none absolute left-4 bottom-24 w-28 h-28 rounded-full border border-white/20 bg-black/30"
    >
      <div className="absolute w-11 h-11 rounded-full bg-white/30" style={{ left: 34 + knob.x * 34, top: 34 + knob.y * 34 }} />
    </div>
  );
};

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  onToggleMute,
  onTogglePause,
  onSelectWeapon,
  onTriggerPower,
  onSkipIntro,
  onSkill,
  onActivateRage,
  onVirtualStick,
  onMobileDodge,
}) => {
  const [isTouch] = useState(() => window.matchMedia('(pointer: coarse)').matches);

  if (hud.phase === 'intro') {
    return (
      <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between">
        <div className="h-12 bg-black" />
        <div className="flex flex-col items-center gap-3 pb-8 mt-auto">
          <p className="font-display text-xl font-bold tracking-widest text-white hud-text-shadow text-center px-4">{hud.introCaption}</p>
          <button type="button" onClick={onSkipIntro} className="pointer-events-auto px-4 py-1.5 text-xs rounded-lg border border-white/20 bg-black/70 cursor-pointer">
            Pular [Espaço]
          </button>
        </div>
        <div className="h-12 bg-black" />
      </div>
    );
  }

  const hpRatio = Math.max(0, Math.min(1, hud.hp / Math.max(1, hud.maxHp)));
  const shieldRatio = Math.max(0, Math.min(1, hud.shield / Math.max(1, hud.maxHp)));
  const xpRatio = Math.max(0, Math.min(1, hud.xp / Math.max(1, hud.xpToNext)));
  const blood = Math.max(0, Math.min(1, hud.damageBloodAlpha ?? 0));
  const bossRatio = hud.boss ? Math.max(0, Math.min(1, hud.boss.hp / Math.max(1, hud.boss.maxHp))) : 0;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none">
      {blood > 0.01 && (
        <div aria-hidden="true" className="absolute inset-0" style={{ opacity: blood, background: 'radial-gradient(ellipse at center, transparent 55%, rgba(150,8,18,0.75) 100%)' }} />
      )}

      {/* XP fluido rubro no topo da tela */}
      <div className="absolute top-0 inset-x-0">
        <CrimsonFluidBar value={xpRatio} variant="xp" height={7} fillSpeed={1.1} />
      </div>

      {/* Bloco vital gótico: Vida fluida + Nível + Fúria + Pacto */}
      <div className="absolute top-5 left-3 sm:left-4 w-52 sm:w-64 md:w-72 flex flex-col">
        <CrimsonFluidBar
          value={hpRatio}
          shieldValue={shieldRatio}
          variant="hp"
          height={28}
          splashes
          intense={hpRatio > 0 && hpRatio <= 0.28}
          fillSpeed={1.35}
        >
          <span className="font-mono-num text-[13px] sm:text-[14px] font-bold tracking-wider text-[#f8f3ef] crimson-hp-num">
            {hud.hp} / {hud.maxHp}
          </span>
        </CrimsonFluidBar>

        <div className="mt-2.5 flex items-center gap-2 pl-0.5">
          <span
            aria-hidden="true"
            className="w-[2.5px] h-4 rounded-full bg-gradient-to-b from-[#ff5938] via-[#e1151d] to-[#7c060c] shadow-[0_0_8px_rgba(255,36,28,0.9)]"
          />
          <p className="text-[15px] sm:text-base font-bold tracking-wide text-[#f2ece8] hud-text-shadow leading-none">
            Nível {hud.level}
          </p>
        </div>

        <div className="mt-2.5">
          <RageMeter pct={hud.ragePct} active={hud.rageActive} onActivate={onActivateRage} />
        </div>

        {hud.cursed && (
          <div className="mt-3 relative inline-flex items-center gap-2 py-1 pl-1 pr-5 rounded-sm crimson-pact-strip">
            <PactSigil />
            <p className="text-[12px] sm:text-[13px] italic font-semibold tracking-wide text-[#ff3b2f] crimson-text-glow">
              Pacto : sem regeneração
            </p>
          </div>
        )}
      </div>

      <div className="absolute top-[116px] sm:top-4 inset-x-0 flex flex-col items-center gap-1.5 px-2">
        <p className="font-mono-num text-sm font-bold text-white hud-text-shadow">
          Onda {hud.wave}/{hud.totalWaves} · {formatTimeMMSS(hud.elapsedSeconds)}
        </p>
        {!hud.boss && hud.graceRemainingSec <= 0 && hud.waveBossCountdownSec <= 15 && (
          <p className="text-xs font-bold text-red-400 hud-text-shadow">Chefe em {hud.waveBossCountdownSec}s</p>
        )}
        {hud.boss && (
          <div className="w-[min(420px,86vw)] mt-0.5">
            <p className="text-center text-xs font-display font-bold tracking-wider text-red-200 crimson-text-glow mb-1.5">
              {hud.boss.name} · NÍVEL {hud.boss.tier}{hud.boss.phase === 2 ? ' · ENFURECIDO' : ''}
            </p>
            <CrimsonFluidBar
              value={bossRatio}
              variant="boss"
              height={19}
              splashes
              intense={hud.boss.phase === 2}
              fillSpeed={1.65}
            >
              <span className="font-mono-num text-[10px] font-bold tracking-wider text-white/95 crimson-hp-num">
                {hud.boss.hp} / {hud.boss.maxHp}
              </span>
            </CrimsonFluidBar>
          </div>
        )}
        {hud.flyingWarningTimer > 0 && <p className="text-xs font-bold text-red-300 hud-text-shadow">Voadores chegando!</p>}
      </div>

      {hud.graceRemainingSec > 0 && (
        <div className="absolute inset-x-0 top-[18%] text-center" role="status">
          <p className="text-sm text-stone-300 hud-text-shadow">{hud.wave === 1 ? 'Prepare-se' : 'Respire'} · as criaturas chegam em</p>
          <p className="font-display text-5xl font-extrabold text-white hud-text-shadow">{hud.graceRemainingSec}</p>
        </div>
      )}
      {hud.chestProgress > 0 && (
        <p className="absolute inset-x-0 bottom-28 text-center text-sm font-bold text-amber-200 hud-text-shadow">
          Abrindo relicário {Math.round(hud.chestProgress * 100)}%
        </p>
      )}

      <div className="absolute top-4 right-3 sm:right-4 flex flex-col items-end gap-1.5">
        <div className="flex gap-1.5">
          <button type="button" tabIndex={-1} aria-label={muted ? 'Ativar som' : 'Silenciar'} onClick={(e) => { e.currentTarget.blur(); onToggleMute(); }} className={iconBtn}>
            {muted ? '🔇' : '🔊'}
          </button>
          <button type="button" tabIndex={-1} aria-label="Pausar" onClick={(e) => { e.currentTarget.blur(); onTogglePause(); }} className={iconBtn}>
            ⏸
          </button>
        </div>
        <p className="text-xs font-mono-num text-stone-300 hud-text-shadow">{hud.kills} abates</p>
      </div>

      {/* Armas */}
      <div className="absolute bottom-3 left-3 sm:left-4 flex gap-2">
        {hud.weapons.map((eq, i) => {
          const def = getWeaponById(eq.weaponId);
          const active = i === hud.activeWeaponIndex;
          return (
            <button
              key={eq.weaponId}
              type="button"
              tabIndex={-1}
              aria-label={`Arma ${def.name}, tecla ${i + 1}`}
              onClick={(e) => { e.currentTarget.blur(); onSelectWeapon(i); }}
              className={`pointer-events-auto relative rounded-xl border bg-black/65 cursor-pointer overflow-hidden ${active ? 'w-24 sm:w-32 h-16 border-amber-300' : 'w-16 sm:w-20 h-14 self-end border-white/10 opacity-75'}`}
            >
              <img src={weaponArt(def.id)} alt="" className="w-full h-full object-contain p-1.5 pb-3" />
              <span className="absolute top-0.5 left-1.5 text-[10px] text-stone-400">{i + 1}</span>
              <span className="absolute bottom-0.5 right-1.5 text-[10px] font-mono-num text-white">
                Nv{eq.level} · {eq.reloading ? '⟳' : eq.ammo}
              </span>
              {eq.reloading && <span className="absolute bottom-0 left-0 h-0.5 bg-amber-300" style={{ width: `${eq.reloadProgress * 100}%` }} />}
            </button>
          );
        })}
      </div>

      {/* Poderes e esquiva */}
      <div className="absolute bottom-3 right-3 sm:right-4 flex flex-col items-end gap-2">
        {hud.combo >= 10 && <p className="font-display text-2xl font-extrabold text-red-400 hud-text-shadow">{hud.combo}x</p>}
        {hud.skill && (
          <button type="button" tabIndex={-1} aria-label={`Habilidade ${hud.skill.name}, tecla V`}
            onClick={(e) => { e.currentTarget.blur(); onSkill(); }}
            className="pointer-events-auto relative overflow-hidden rounded-lg border-2 bg-black/75 px-3 py-2 text-xs font-bold text-white cursor-pointer"
            style={{ borderColor: hud.skill.remaining > 0 ? '#44363a' : hud.skill.color, boxShadow: hud.skill.remaining > 0 ? undefined : `0 0 14px ${hud.skill.color}` }}>
            <span className="absolute inset-y-0 left-0 opacity-35" style={{ width: `${100 - (hud.skill.remaining / Math.max(1, hud.skill.cooldown)) * 100}%`, background: hud.skill.color }} />
            <span className="relative">V · {hud.skill.name}{hud.skill.remaining > 0 ? ` · ${Math.ceil(hud.skill.remaining)}s` : ''}</span>
          </button>
        )}
        <div className="flex items-end gap-2">
          {hud.powers.map((p) => {
            const def = getPowerById(p.powerId);
            const cd = p.maxCooldown > 1.5 ? Math.max(0, Math.min(1, p.cooldownRemaining / p.maxCooldown)) : 0;
            return (
              <button
                key={p.powerId}
                type="button"
                tabIndex={-1}
                aria-label={`Poder ${def.name}, tecla ${p.activeSlotKey}`}
                title={def.name}
                onClick={(e) => { e.currentTarget.blur(); onTriggerPower(p.activeSlotKey); }}
                className="pointer-events-auto relative w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden border border-white/15 cursor-pointer"
              >
                <img src={powerArt(p.powerId)} alt="" className="w-full h-full object-cover" />
                <span className="absolute inset-x-0 top-0 bg-black/75" style={{ height: `${cd * 100}%` }} />
                <span className="absolute bottom-0 inset-x-0 flex justify-between px-1 text-[10px] font-bold bg-black/60">
                  <span>{p.activeSlotKey}</span>
                  <span>{p.level}</span>
                </span>
              </button>
            );
          })}
          <button
            type="button"
            tabIndex={-1}
            aria-label="Esquivar (Espaço)"
            onClick={(e) => { e.currentTarget.blur(); onMobileDodge(); }}
            className="pointer-events-auto w-12 h-12 rounded-full border border-white/20 text-[10px] font-bold cursor-pointer"
            style={{ background: `conic-gradient(rgba(125,211,252,0.45) ${hud.dodgeCooldownPct * 360}deg, rgba(0,0,0,0.65) 0deg)` }}
          >
            ESQ
          </button>
        </div>
      </div>

      {isTouch && <Stick onMove={onVirtualStick} />}
    </div>
  );
};
