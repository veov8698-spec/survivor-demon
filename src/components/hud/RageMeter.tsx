import React from 'react';
import { CrimsonFluidBar } from './CrimsonFluidBar';

export const RageMeter: React.FC<{ pct: number; active: boolean; onActivate: () => void }> = ({ pct, active, onActivate }) => {
  const ready = pct >= 100;
  const ratio = active ? 1 : Math.max(0, Math.min(1, pct / 100));

  return (
    <button
      type="button"
      tabIndex={-1}
      onClick={(e) => {
        e.currentTarget.blur();
        onActivate();
      }}
      aria-label="Fúria Demoníaca (tecla F)"
      className={`pointer-events-auto relative block w-full pr-4 cursor-pointer text-left focus:outline-none ${ready || active ? 'crimson-rage-pulse' : ''}`}
    >
      <CrimsonFluidBar
        value={ratio}
        variant="rage"
        height={13}
        arrowhead
        intense={ready || active}
        fillSpeed={1.35}
      />
      {(ready || active) && (
        <span className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-red-300 crimson-text-glow">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-400 shadow-[0_0_8px_#ff3322]" />
          {active ? 'Fúria ativa' : 'F · Fúria pronta'}
        </span>
      )}
    </button>
  );
};
