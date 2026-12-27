import React, { useState } from 'react';
import { strToU8, zipSync, Zippable } from 'fflate';
import core from '../../ports/core/HellfallCore.cs?raw';
import data from '../../ports/core/GameData.cs?raw';
import unity from '../../ports/unity/HellfallUnity.cs?raw';
import godot from '../../ports/godot/HellfallGodot.cs?raw';
import project from '../../ports/godot/project.godot?raw';
import scene from '../../ports/godot/Main.tscn?raw';
import csproj from '../../ports/godot/Hellfall.csproj?raw';
import readme from '../../ports/LEIA-ME.md?raw';

const ART = import.meta.glob(
  ['../assets/v3/*.webp', '../assets/art/hunter_0_*.webp', '../assets/art/ground_*.webp'],
  { eager: true, query: '?inline', import: 'default' }
) as Record<string, string>;

function toPng(url: string): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      c.getContext('2d')!.drawImage(img, 0, 0);
      c.toBlob((b) => (b ? b.arrayBuffer().then((a) => resolve(new Uint8Array(a))) : reject(new Error('png'))), 'image/png');
    };
    img.onerror = reject;
    img.src = url;
  });
}

async function download(engine: 'unity' | 'godot') {
  const files: Zippable = { 'LEIA-ME.md': strToU8(readme) };
  const code = engine === 'unity' ? 'Assets/Hellfall/' : '';
  const art = engine === 'unity' ? 'Assets/Resources/Hellfall/' : 'art/';
  files[`${code}HellfallCore.cs`] = strToU8(core);
  files[`${code}GameData.cs`] = strToU8(data);
  if (engine === 'unity') files[`${code}HellfallUnity.cs`] = strToU8(unity);
  else {
    files['HellfallGodot.cs'] = strToU8(godot);
    files['project.godot'] = strToU8(project);
    files['Main.tscn'] = strToU8(scene);
    files['Hellfall.csproj'] = strToU8(csproj);
  }
  for (const [path, url] of Object.entries(ART)) {
    const name = path.slice(path.lastIndexOf('/') + 1).replace('.webp', '.png');
    files[art + name] = [await toPng(url), { level: 0 }];
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([zipSync(files) as Uint8Array<ArrayBuffer>], { type: 'application/zip' }));
  link.download = `hellfall-${engine}.zip`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

export const PortsModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [busy, setBusy] = useState('');
  const run = async (engine: 'unity' | 'godot') => {
    setBusy('Gerando o pacote...');
    try {
      await download(engine);
      setBusy('Pronto! Confira seus downloads.');
    } catch {
      setBusy('Não foi possível gerar o pacote neste navegador.');
    }
  };
  return (
    <div role="dialog" aria-modal="true" aria-label="Unity e Godot" className="absolute inset-0 z-30 bg-black/90 flex p-4">
      <div className="m-auto w-full max-w-lg rounded-2xl border border-sky-500/40 bg-[#0d0a10] p-6 flex flex-col gap-3 text-stone-300">
        <h2 className="font-display text-2xl font-extrabold text-white">HELLFALL em C#</h2>
        <p className="text-sm">Port do núcleo do jogo: roleta, 20 chefes animados, armas de chefe e 400 relíquias. Poderes, níveis, forja, sons e cutscenes continuam só na versão web.</p>
        <div className="flex gap-3">
          <button type="button" onClick={() => run('unity')} className="flex-1 rounded-xl bg-white text-black font-bold py-3 cursor-pointer">Baixar Unity</button>
          <button type="button" onClick={() => run('godot')} className="flex-1 rounded-xl bg-sky-600 text-white font-bold py-3 cursor-pointer">Baixar Godot</button>
        </div>
        <p role="status" className="text-sm text-amber-300 min-h-5">{busy}</p>
        <button type="button" onClick={onClose} className="text-sm text-stone-400 hover:text-white cursor-pointer">Fechar</button>
      </div>
    </div>
  );
};
