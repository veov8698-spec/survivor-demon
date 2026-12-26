import React from 'react';

export const RageMeter: React.FC<{ pct: number; active: boolean; onActivate: () => void }> = ({ pct, active, onActivate }) => {
  const ready = pct >= 100;
  return (
    <button
      type="button"
      tabIndex={-1}
      onClick={(e) => {
        e.currentTarget.blur();
        onActivate();
      }}
      aria-label="Fúria Demoníaca (tecla F)"
      className={`fixed z-20 left-3 sm:left-4 top-[58px] w-40 sm:w-60 cursor-pointer text-left ${ready ? 'animate-pulse' : ''}`}
    >
      <span className="block h-1.5 rounded-full bg-black/70 overflow-hidden">
        <span className="block h-full bg-orange-500" style={{ width: `${Math.min(100, pct)}%` }} />
      </span>
      {(ready || active) && <span className="block text-[11px] font-bold text-orange-300 hud-text-shadow mt-0.5 ml-16">{active ? 'Fúria ativa' : 'F · Fúria pronta'}</span>}
    </button>
  );
};
