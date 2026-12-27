import React, { useEffect, useState } from 'react';
import { BIOMES } from '../game/data/biomes';
import { MapRoulette } from './MapRoulette';
import { prewarmCraters } from '../game/fx/craterArt';
import { HunterCanvas, HunterSelect } from './Hunters';
import { onAtlasReady } from '../game/spriteAtlas';
import { BiomeId } from '../game/types';

export type FlowStep = 'skin' | 'roulette' | 'loading';

const TIPS = [
  'O desenho vermelho no chão é exatamente a área do golpe. Saia antes de ele se preencher.',
  'A esquiva (Espaço) atravessa ondas de choque e solta o caçador de agarrões… se for antes do toque.',
  'Mire na cabeça ou no ponto fraco dos chefes: dano dobrado. Carapaças resistem a mais da metade.',
  'Bata sem parar: chefes se desequilibram, atordoam e caem, recebendo 30% a mais de dano.',
  'Árvores, colunas, rochas, altares e barris quebram. Cada um reage de um jeito.',
  'Crateras fundas atrasam seus passos. Lute em terreno firme.',
  'Todo chefe derrubado deixa cair a própria arma. Pegue antes que a horda chegue!',
  'Colecione as 400 relíquias: cada 10 dão +1% de dano permanente.',
  'No Difícil pra cima, o Mercador das Sombras surge do nada. Ele cobra sua regeneração de vida.',
  'Cada caçador tem uma habilidade própria: tecla V ou botão direito do mouse.',
  'Relíquias profanas caem de inimigos, chefes, relicários e surgem no chão.',
  'Se o céu ficar rubro, o chefe que vem aí é da versão VERMELHA.',
  'Pressione F quando a Fúria Demoníaca estiver cheia.',
  'Explorar muito longe pode atrair um chefe errante — ele não avança a onda, mas deixa relíquia.',
];

interface Props {
  step: FlowStep;
  biomeId: BiomeId;
  skinId: string;
  onSelectBiome: (id: BiomeId) => void;
  onSelectSkin: (id: string) => void;
  onStep: (s: FlowStep | null) => void;
  onReady: () => void;
}

const Loading: React.FC<{ biomeName: string; skinId: string; onReady: () => void }> = ({ biomeName, skinId, onReady }) => {
  const [progress, setProgress] = useState(0);
  const [tip, setTip] = useState(() => Math.floor(Math.random() * TIPS.length));
  const ready = React.useRef(onReady);
  ready.current = onReady;

  useEffect(() => {
    let alive = true;
    let done = 0;
    let atlas = false;
    const started = performance.now();
    const off = onAtlasReady(() => (atlas = true));
    void prewarmCraters((d, total) => (done = d / total));
    const timer = window.setInterval(() => {
      if (!alive) return;
      const time = Math.min(1, (performance.now() - started) / 4200);
      const value = Math.min(time, done * 0.6 + (atlas ? 0.4 : 0));
      setProgress(value);
      if (value >= 1) {
        window.clearInterval(timer);
        ready.current();
      }
    }, 80);
    const tips = window.setInterval(() => setTip((t) => (t + 1) % TIPS.length), 2100);
    return () => {
      alive = false;
      off();
      window.clearInterval(timer);
      window.clearInterval(tips);
    };
  }, []);

  return (
    <div className="m-auto w-full max-w-xl flex flex-col items-center gap-5 text-center">
      <HunterCanvas id={skinId} run size={170} />
      <h2 className="font-display text-3xl font-extrabold text-white">Entrando em {biomeName}</h2>
      <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden" role="progressbar" aria-valuenow={Math.round(progress * 100)}>
        <div className="h-full bg-red-600 transition-[width] duration-100" style={{ width: `${progress * 100}%` }} />
      </div>
      <p className="text-xs font-bold tracking-[0.3em] text-amber-300">DICA DO CAÇADOR</p>
      <p className="text-stone-300 min-h-14">{TIPS[tip]}</p>
    </div>
  );
};

export const PreGameFlow: React.FC<Props> = ({ step, biomeId, skinId, onSelectBiome, onSelectSkin, onStep, onReady }) => {
  const biome = BIOMES.find((b) => b.id === biomeId) ?? BIOMES[0];
  if (step === 'roulette') {
    return <MapRoulette onDone={(id) => { onSelectBiome(id); onStep('loading'); }} />;
  }
  return (
    <div className="absolute inset-0 z-30 bg-[#08070b] overflow-y-auto flex flex-col px-4 sm:px-10 py-6">
      {step === 'loading' ? (
        <Loading biomeName={biome.name} skinId={skinId} onReady={onReady} />
      ) : (
        <div className="m-auto w-full max-w-6xl flex flex-col gap-4">
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white">Quem vai caçar?</h2>
          <HunterSelect selected={skinId} onSelect={onSelectSkin} />
          <div className="flex justify-between gap-3">
            <button type="button" onClick={() => onStep(null)} className="rounded-lg border border-white/15 px-5 py-3 cursor-pointer hover:border-white/40">Voltar</button>
            <button type="button" onClick={() => onStep('roulette')} className="rounded-lg bg-red-800 hover:bg-red-700 px-8 py-3 font-display font-extrabold text-white cursor-pointer">Girar a Roda do Abismo</button>
          </div>
        </div>
      )}
    </div>
  );
};
