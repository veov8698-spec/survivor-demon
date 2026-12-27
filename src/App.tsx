import { useCallback, useEffect, useRef, useState } from 'react';
import { ArsenalModal } from './components/modals/ArsenalModal';
import { ForgeModal } from './components/ForgeModal';
import { ArenaModal } from './components/ArenaModal';
import { FlowStep, PreGameFlow } from './components/PreGameFlow';
import { HunterSelect } from './components/Hunters';
import { MerchantOverlay } from './components/MerchantOverlay';
import { RelicsModal } from './components/RelicsModal';
import { getHunter } from './game/data/hunters';
import { PROFANE_RELICS } from './game/data/profaneRelics';
import { artUrl } from './game/spriteAtlas';
import { BossWeaponModal } from './components/BossWeaponModal';
import { CollectionModal } from './components/CollectionModal';
import { PortsModal } from './components/PortsModal';
import { COL_COLORS, COLLECTION, relicIcon } from './game/data/collection';
import { setHunterSkin } from './game/spriteAtlas';
import { BestiaryModal } from './components/BestiaryModal';
import { ChestRewardModal } from './components/ChestRewardModal';
import { GameHud } from './components/GameHud';
import { BossCutsceneOverlay } from './components/hud/BossCutsceneOverlay';
import { LevelUpModal } from './components/LevelUpModal';
import { OutcomeModal, PauseModal } from './components/PauseAndOutcomeModals';
import { SuitsModal } from './components/SuitsModal';
import { MenuModalId, TitleScreen } from './components/TitleScreen';
import { ExitModal, SettingsModal, UpgradesModal } from './components/UpgradesAndSettingsModals';
import { soundEngine } from './game/audio';
import { RARITY_INFO, relicById } from './game/titans/relics';
import { META_UPGRADES } from './game/data/powers';
import { SUITS } from './game/data/suits';
import { HellfallEngine } from './game/engine';
import { canUnlockSuit, FORGE_MAX_RANK, getForgeCost, getMetaUpgradeCost, TOTAL_WAVES } from './game/rules';
import { loadSaveData, resetSaveData, saveSaveData } from './game/storage';
import {
  BiomeId,
  DifficultyId,
  GameSettings,
  HudSnapshot,
  MetaUpgradeDefinition,
  PowerId,
  RunSummary,
  SaveData,
} from './game/types';

function createInitialHud(save: SaveData): HudSnapshot {
  return {
    phase: 'title',
    ragePct: 0,
    rageActive: false,
    hp: 140,
    maxHp: 140,
    shield: 0,
    xp: 0,
    xpToNext: 55,
    level: 1,
    wave: 1,
    totalWaves: TOTAL_WAVES,
    elapsedSeconds: 0,
    waveBossCountdownSec: 80,
    graceRemainingSec: 0,
    chestProgress: 0,
    nextChestSec: 0,
    activeChestCount: 0,
    kills: 0,
    soulsCollected: 0,
    orbsOnGround: 0,
    combo: 0,
    score: 0,
    objectiveText: '',
    activeWeaponIndex: 0,
    weapons: [],
    powers: [],
    boss: null,
    bossCutscene: null,
    flyingWarningTimer: 0,
    dodgeCooldownPct: 1,
    introProgress: 0,
    introCaption: '',
    levelUpChoices: [],
    chestReward: null,
    relics: [],
    weaponOffer: null,
    runSummary: null,
    biomeName: '',
    difficultyName: '',
    suitId: save.selectedSuitId,
    cameraZoom: save.settings.cameraZoom ?? 1,
    damageBloodAlpha: 0,
    lowHpDesat: 0,
    rainIntensity: 0,
  };
}

export default function App() {
  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const [hud, setHud] = useState<HudSnapshot>(() => createInitialHud(loadSaveData()));
  const [activeModal, setActiveModal] = useState<MenuModalId>(null);
  const [startingWeaponId, setStartingWeaponId] = useState<string>(() => getHunter(loadSaveData().selectedSkinId).weaponId);
  const [startingPowerId, setStartingPowerId] = useState<PowerId>(() => getHunter(loadSaveData().selectedSkinId).powerId);

  const [flow, setFlow] = useState<FlowStep | null>(null);
  const [toast, setToast] = useState<{ id: number; key: number } | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);
  const [relicToast, setRelicToast] = useState<{ id: number; duplicate: boolean; key: number } | null>(null);
  useEffect(() => {
    if (!relicToast) return;
    const t = window.setTimeout(() => setRelicToast(null), 3800);
    return () => window.clearTimeout(t);
  }, [relicToast]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<HellfallEngine | null>(null);
  const saveRef = useRef<SaveData>(save);

  useEffect(() => {
    saveRef.current = save;
    saveSaveData(save);
    soundEngine.updateSettings(save.settings);
    setHunterSkin(getHunter(save.selectedSkinId).id);
    engineRef.current?.updateSave(save);
  }, [save]);

  // Mount Canvas & Simulation Engine ONCE (decoupled from React HUD re-renders!)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new HellfallEngine(canvas, saveRef.current, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onCreatureDiscovered: (creatureId) => {
        setSave((prev) => {
          if (prev.discoveredCreatureIds.includes(creatureId)) return prev;
          return {
            ...prev,
            discoveredCreatureIds: [...prev.discoveredCreatureIds, creatureId],
          };
        });
      },
      onRunFinished: (summary: RunSummary) => {
        setSave((prev) => ({
          ...prev,
          souls: prev.souls + summary.soulsEarned,
          bestScore: Math.max(prev.bestScore, summary.score),
          bestWave: Math.max(prev.bestWave, summary.waveReached),
          totalKills: prev.totalKills + summary.kills,
          totalRuns: prev.totalRuns + 1,
        }));
      },
      onBossWeapon: (weaponId: string) => {
        setSave((prev) =>
          prev.bossWeapons?.includes(weaponId) ? prev : { ...prev, bossWeapons: [...(prev.bossWeapons ?? []), weaponId] }
        );
      },
      onRelicCollected: (id: number) => {
        setToast({ id, key: performance.now() });
        setSave((prev) => (prev.collection?.includes(id) ? prev : { ...prev, collection: [...(prev.collection ?? []), id] }));
      },
      onProfaneRelic: (id: number, duplicate: boolean) => {
        setRelicToast({ id, duplicate, key: performance.now() });
        setSave((prev) => (prev.profaneFound?.includes(id) ? prev : { ...prev, profaneFound: [...(prev.profaneFound ?? []), id] }));
      },
      onZoomChanged: (zoom: number) => {
        setSave((prev) => {
          if (Math.abs((prev.settings.cameraZoom ?? 1) - zoom) < 0.001) return prev;
          return {
            ...prev,
            settings: { ...prev.settings, cameraZoom: zoom },
          };
        });
      },
    });

    engineRef.current = engine;
    // gancho de testes automatizados (?debug=1)
    if (new URLSearchParams(window.location.search).get('debug') === '1') (window as unknown as { __engine: HellfallEngine }).__engine = engine;
    engine.startLoop();

    // Support ?autostart=1, ?biome=<id>, and ?weapon=<id> for direct arena entry and testing
    const params = new URLSearchParams(window.location.search);
    const paramBiome = params.get('biome') as BiomeId | null;
    const paramWeapon = params.get('weapon') ?? undefined;
    if (paramBiome) {
      const nextSave = { ...saveRef.current, selectedBiomeId: paramBiome };
      saveRef.current = nextSave;
      engine.updateSave(nextSave);
      setSave(nextSave);
    }
    if (paramWeapon) {
      setStartingWeaponId(paramWeapon);
    }
    if (params.get('autostart') === '1') {
      engine.startRun(true, paramWeapon);
      const titan = params.get('titan');
      if (titan) engine.spawnTitanNow(titan, Math.max(1, Math.min(4, Number(params.get('tier') ?? 1))) as 1 | 2 | 3 | 4);
      if (params.get('merchant') === '1') engine.spawnMerchantNow(120);
      if (params.get('boss') === '1') {
        const bw = Number(params.get('bossWave') ?? '1');
        engine.spawnWaveBossNow(Number.isFinite(bw) ? bw : 1);
      }
    }

    // Mute shortcut [M]
    const onMuteKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyM' && (e.target as HTMLElement)?.tagName !== 'INPUT') {
        setSave((prev) => ({
          ...prev,
          settings: { ...prev.settings, muted: !prev.settings.muted },
        }));
      }
    };
    window.addEventListener('keydown', onMuteKey);

    return () => {
      window.removeEventListener('keydown', onMuteKey);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    soundEngine.setMusicDucked(
      hud.phase === 'paused' || hud.phase === 'levelup' || hud.phase === 'chest_reward' || hud.phase === 'boss_weapon' || hud.phase === 'merchant'
    );
  }, [hud.phase]);

  const handleSelectHunter = useCallback((id: string) => {
    const hunter = getHunter(id);
    setSave((prev) => ({ ...prev, selectedSkinId: hunter.id }));
    setStartingWeaponId(hunter.weaponId);
    setStartingPowerId(hunter.powerId);
  }, []);

  const handleStartGame = useCallback(
    (skipIntro = false) => {
      setActiveModal(null);
      setFlow(null);
      soundEngine.ensureMusicPlaying();
      engineRef.current?.startRun(skipIntro, startingWeaponId, startingPowerId);
      canvasRef.current?.focus();
    },
    [startingWeaponId, startingPowerId]
  );

  const handleSelectBiome = useCallback((biomeId: BiomeId) => {
    setSave((prev) => ({ ...prev, selectedBiomeId: biomeId }));
  }, []);

  const handleSelectDifficulty = useCallback((diffId: DifficultyId) => {
    setSave((prev) => ({ ...prev, selectedDifficultyId: diffId }));
  }, []);

  const handleEquipSuit = useCallback((suitId: string) => {
    setSave((prev) => ({ ...prev, selectedSuitId: suitId }));
  }, []);

  const handleUnlockSuit = useCallback((suitId: string) => {
    setSave((prev) => {
      if (!canUnlockSuit(prev, suitId)) return prev;
      const suit = SUITS.find((s) => s.id === suitId);
      if (!suit) return prev;
      return {
        ...prev,
        souls: prev.souls - suit.costSouls,
        unlockedSuitIds: [...prev.unlockedSuitIds, suitId],
        selectedSuitId: suitId,
      };
    });
  }, []);

  const handleBuyMetaUpgrade = useCallback((id: MetaUpgradeDefinition['id']) => {
    setSave((prev) => {
      const def = META_UPGRADES.find((u) => u.id === id);
      if (!def) return prev;
      const curRank = prev.metaRanks[id] ?? 0;
      if (curRank >= def.maxRank) return prev;
      const cost = getMetaUpgradeCost(def, curRank);
      if (prev.souls < cost) return prev;
      return {
        ...prev,
        souls: prev.souls - cost,
        metaRanks: {
          ...prev.metaRanks,
          [id]: curRank + 1,
        },
      };
    });
  }, []);

  const handleForgeWeapon = useCallback((weaponId: string) => {
    setSave((prev) => {
      const rank = prev.weaponForge[weaponId] ?? 0;
      const cost = getForgeCost(rank);
      if (rank >= FORGE_MAX_RANK || prev.souls < cost) return prev;
      return { ...prev, souls: prev.souls - cost, weaponForge: { ...prev.weaponForge, [weaponId]: rank + 1 } };
    });
    soundEngine.playShotgunPump();
  }, []);

  const handleUpdateSettings = useCallback((next: GameSettings) => {
    setSave((prev) => ({ ...prev, settings: next }));
  }, []);

  const handleToggleMute = useCallback(() => {
    setSave((prev) => ({
      ...prev,
      settings: { ...prev.settings, muted: !prev.settings.muted },
    }));
  }, []);

  const handleResetSave = useCallback(() => {
    setSave(resetSaveData());
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#09080a]">
      {/* Isolated Full-Viewport 2.5D Canvas (progressive grayscale drain as Hunter nears death!) */}
      <canvas
        ref={canvasRef}
        tabIndex={0}
        data-testid="hellfall-canvas"
        style={{
          filter:
            hud.phase === 'playing' && (hud.lowHpDesat ?? 0) > 0.01
              ? `grayscale(${hud.lowHpDesat.toFixed(2)}) contrast(${(1 + hud.lowHpDesat * 0.14).toFixed(2)})`
              : undefined,
          transition: 'filter 220ms linear',
        }}
        className="block w-full h-full pixel-canvas outline-none cursor-crosshair"
      />

      {hud.phase === 'merchant' && hud.merchantStock && (
        <MerchantOverlay stock={hud.merchantStock} weapons={hud.weapons} cursed={Boolean(hud.cursed)} onResolve={(deal) => engineRef.current?.resolveMerchant(deal)} />
      )}

      {relicToast && hud.phase !== 'title' && (
        <div key={relicToast.key} role="status" className="absolute left-1/2 -translate-x-1/2 bottom-28 z-30 flex items-center gap-3 rounded-lg bg-black/85 border px-4 py-2 pointer-events-none" style={{ borderColor: PROFANE_RELICS[relicToast.id].color }}>
          <img src={artUrl(`pr_${relicToast.id}`)} alt="" className="h-11 w-11" />
          <span className="text-xs text-white">
            <b className="block text-sm" style={{ color: PROFANE_RELICS[relicToast.id].color }}>{PROFANE_RELICS[relicToast.id].name}</b>
            {relicToast.duplicate ? 'Repetida: +25 almas' : PROFANE_RELICS[relicToast.id].desc}
          </span>
        </div>
      )}

      {(hud.profaneIds?.length ?? 0) > 0 && hud.phase === 'playing' && (
        <ul aria-label="Relíquias profanas" className="absolute right-3 top-24 z-10 flex flex-col flex-wrap-reverse gap-1 max-h-[45vh] pointer-events-none">
          {hud.profaneIds!.map((id) => (
            <li key={id} className="h-9 w-9 rounded-md bg-black/65 border p-0.5" style={{ borderColor: PROFANE_RELICS[id].color }}>
              <img src={artUrl(`pr_${id}`)} alt={PROFANE_RELICS[id].name} className="h-full w-full" />
            </li>
          ))}
        </ul>
      )}

      {hud.phase === 'boss_weapon' && hud.weaponOffer && (
        <BossWeaponModal offer={hud.weaponOffer} weapons={hud.weapons} onResolve={(slot) => engineRef.current?.resolveWeapon(slot)} />
      )}

      {toast && hud.phase !== 'title' && (
        <div key={toast.key} role="status" className="absolute right-3 top-1/3 z-10 flex items-center gap-2 rounded-xl bg-black/75 border px-3 py-2 pointer-events-none" style={{ borderColor: COL_COLORS[COLLECTION[toast.id].rarity] }}>
          <img src={relicIcon(toast.id)} alt="" className="h-9 w-9" />
          <span className="text-xs text-white">
            <b className="block" style={{ color: COL_COLORS[COLLECTION[toast.id].rarity] }}>Relíquia {COLLECTION[toast.id].rarity}</b>
            {COLLECTION[toast.id].name}
          </span>
        </div>
      )}

      {hud.relics.length > 0 && hud.phase !== 'title' && (
        <ul aria-label="Relíquias" className="absolute left-2 top-1/2 -translate-y-1/2 z-10 flex flex-col gap-1 pointer-events-none">
          {hud.relics.map((r) => (
            <li key={r.id} title={relicById(r.id).name} className="h-9 w-9 rounded-lg bg-black/60 border flex items-center justify-center text-lg"
              style={{ borderColor: r.awakened ? RARITY_INFO[r.rarity].color : '#444', filter: r.awakened ? undefined : 'grayscale(1) opacity(0.55)' }}>
              {relicById(r.id).icon}
            </li>
          ))}
        </ul>
      )}

      {hud.phase === 'title' && flow && (
        <PreGameFlow
          step={flow}
          biomeId={save.selectedBiomeId}
          skinId={getHunter(save.selectedSkinId).id}
          onSelectBiome={handleSelectBiome}
          onSelectSkin={handleSelectHunter}
          onStep={setFlow}
          onReady={() => handleStartGame(false)}
        />
      )}

      {/* Title Screen & Sub-Menus */}
      {hud.phase === 'title' && !flow && (
        <>
          <TitleScreen
            save={save}
            activeModal={activeModal}
            startingWeaponId={startingWeaponId}
            onStartGame={() => setFlow('skin')}
            onOpenModal={setActiveModal}
            onSelectDifficulty={handleSelectDifficulty}
            startingPowerId={startingPowerId}
          />

          {activeModal === 'collection' && (
            <CollectionModal owned={save.collection ?? []} weapons={save.bossWeapons ?? []} onClose={() => setActiveModal(null)} />
          )}

          {activeModal === 'relics' && <RelicsModal found={save.profaneFound ?? []} onClose={() => setActiveModal(null)} />}

          {activeModal === 'ports' && <PortsModal onClose={() => setActiveModal(null)} />}

          {activeModal === 'arena' && (
            <ArenaModal
              onClose={() => setActiveModal(null)}
              onFight={(bossId, tier) => {
                handleStartGame(true);
                engineRef.current?.spawnTitanNow(bossId, tier);
              }}
            />
          )}

          {activeModal === 'skins' && (
            <div role="dialog" aria-modal="true" aria-label="Visual do caçador" className="absolute inset-0 z-30 bg-black/90 overflow-y-auto flex p-4">
              <div className="m-auto w-full max-w-4xl rounded-2xl border border-white/10 bg-[#0d0a10] p-5 flex flex-col gap-4">
                <header className="flex justify-between items-center">
                  <h2 className="font-display text-2xl font-extrabold text-white">Visual do caçador</h2>
                  <button type="button" onClick={() => setActiveModal(null)} className="rounded-xl bg-red-700 hover:bg-red-600 px-5 py-2 text-sm font-bold cursor-pointer">Pronto</button>
                </header>
                <HunterSelect selected={getHunter(save.selectedSkinId).id} onSelect={handleSelectHunter} />
              </div>
            </div>
          )}

          {activeModal === 'suits' && (
            <SuitsModal
              save={save}
              onClose={() => setActiveModal(null)}
              onEquipSuit={handleEquipSuit}
              onUnlockSuit={handleUnlockSuit}
            />
          )}

          {(activeModal === 'arsenal' || activeModal === 'powers') && (
            <ArsenalModal
              initialTab={activeModal === 'powers' ? 'powers' : 'weapons'}
              startingWeaponId={startingWeaponId}
              startingPowerId={startingPowerId}
              onSelectStartingWeapon={setStartingWeaponId}
              onSelectStartingPower={setStartingPowerId}
              onClose={() => setActiveModal(null)}
            />
          )}

          {activeModal === 'forge' && (
            <ForgeModal save={save} onClose={() => setActiveModal(null)} onForge={handleForgeWeapon} />
          )}

          {activeModal === 'bestiary' && (
            <BestiaryModal save={save} onClose={() => setActiveModal(null)} />
          )}

          {activeModal === 'upgrades' && (
            <UpgradesModal
              save={save}
              onClose={() => setActiveModal(null)}
              onBuyUpgrade={handleBuyMetaUpgrade}
            />
          )}

          {activeModal === 'settings' && (
            <SettingsModal
              settings={save.settings}
              onUpdate={handleUpdateSettings}
              onResetSave={handleResetSave}
              onClose={() => setActiveModal(null)}
            />
          )}

          {activeModal === 'exit_confirm' && (
            <ExitModal onClose={() => setActiveModal(null)} />
          )}
        </>
      )}

      {/* Active Gameplay & Intro HUD */}
      {(hud.phase === 'playing' ||
        hud.phase === 'intro' ||
        hud.phase === 'levelup' ||
        hud.phase === 'chest_reward' ||
        hud.phase === 'paused') && (
        <GameHud
          hud={hud}
          muted={save.settings.muted}
          onToggleMute={handleToggleMute}
          onTogglePause={() => engineRef.current?.togglePause()}
          onSelectWeapon={(idx) => engineRef.current?.selectWeaponSlot(idx)}
          onSkill={() => engineRef.current?.activateSkill()}
          onActivateRage={() => engineRef.current?.activateRage()}
          onTriggerPower={(key) => engineRef.current?.triggerPowerSlot(key)}
          onSkipIntro={() => engineRef.current?.skipIntro()}
          onVirtualStick={(x, y) => engineRef.current?.setVirtualStick(x, y)}
          onMobileDodge={() => engineRef.current?.triggerMobileDodge()}
        />
      )}

      {/* Cinematic Wave Boss Entrance Cutscene Overlay */}
      {hud.phase === 'boss_cutscene' && hud.bossCutscene && (
        <BossCutsceneOverlay
          cutscene={hud.bossCutscene}
          onSkip={() => engineRef.current?.skipBossCutscene()}
        />
      )}

      {/* Level-Up Evolution Modal */}
      {hud.phase === 'levelup' && (
        <LevelUpModal
          level={hud.level}
          choices={hud.levelUpChoices}
          onSelect={(choiceId) => engineRef.current?.applyLevelUpChoice(choiceId)}
        />
      )}

      {/* Epic Treasure Chest Quick Reward Modal */}
      {hud.phase === 'chest_reward' && hud.chestReward && (
        <ChestRewardModal
          chest={hud.chestReward}
          onSelect={(choiceId) => engineRef.current?.applyChestReward(choiceId)}
        />
      )}

      {/* Pause Modal */}
      {hud.phase === 'paused' && (
        <PauseModal
          wave={hud.wave}
          kills={hud.kills}
          elapsedSeconds={hud.elapsedSeconds}
          onResume={() => engineRef.current?.togglePause()}
          onRestart={() => handleStartGame(true)}
          onTitle={() => engineRef.current?.returnToTitle()}
        />
      )}

      {/* Victory / Game Over Modal */}
      {(hud.phase === 'gameover' || hud.phase === 'victory') && hud.runSummary && (
        <OutcomeModal
          summary={hud.runSummary}
          onPlayAgain={() => handleStartGame(true)}
          onTitle={() => engineRef.current?.returnToTitle()}
        />
      )}
    </div>
  );
}
