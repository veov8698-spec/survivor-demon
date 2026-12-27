import { RECIPES, renderRecipe } from './sfx';
import { ChestTier, GameSettings, SoundProfile } from './types';

export interface MusicTrackInfo {
  id: string;
  title: string;
  src: string;
}

export const SOUNDTRACK_TRACKS: MusicTrackInfo[] = [
  { id: 'iron-hellscape', title: 'Iron Hellscape', src: 'audio/iron-hellscape.mp3' },
  { id: 'iron-veil', title: 'Iron Veil of the Abyss', src: 'audio/iron-veil-of-the-abyss.mp3' },
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterBus: GainNode | null = null;
  private settings: GameSettings = {
    masterVolume: 0.72,
    sfxVolume: 0.85,
    ambientVolume: 0.55,
    muted: false,
    screenShake: true,
    damageNumbers: true,
    qualityMode: 'high',
    cameraZoom: 1,
  };

  // Integrated Soundtrack Player (Google Drive OST: Iron Hellscape & Iron Veil of the Abyss)
  private bgmAudio: HTMLAudioElement | null = null;
  private currentTrackIdx = 0;
  private bgmEnabled = true;
  private bgmDucked = false;
  private bgmFade = 1;
  private fadeTimer: number | null = null;
  private bgmListeners = new Set<() => void>();
  private unlockBound = false;

  constructor() {
    this.bindUserGestureUnlock();
  }

  private bindUserGestureUnlock() {
    if (typeof window === 'undefined' || this.unlockBound) return;
    this.unlockBound = true;
    const onUnlock = () => {
      if (this.bgmEnabled && !this.settings.muted) {
        this.ensureMusicPlaying();
      }
    };
    window.addEventListener('pointerdown', onUnlock, { passive: true });
    window.addEventListener('keydown', onUnlock, { passive: true });
  }

  onMusicChange(cb: () => void): () => void {
    this.bgmListeners.add(cb);
    return () => this.bgmListeners.delete(cb);
  }

  private notifyMusicChange() {
    this.bgmListeners.forEach((cb) => cb());
  }

  getCurrentTrack(): MusicTrackInfo {
    return SOUNDTRACK_TRACKS[this.currentTrackIdx % SOUNDTRACK_TRACKS.length];
  }

  isMusicPlaying(): boolean {
    return Boolean(this.bgmAudio && !this.bgmAudio.paused && !this.settings.muted && this.bgmEnabled);
  }

  private computeBgmVolume(): number {
    if (this.settings.muted || !this.bgmEnabled) return 0;
    const duckMult = this.bgmDucked ? 0.42 : 1;
    return Math.max(0, Math.min(1, this.settings.masterVolume * this.settings.ambientVolume * 0.78 * duckMult * this.bgmFade));
  }

  private ensureBgmElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.bgmAudio) {
      const track = this.getCurrentTrack();
      const audio = new Audio(track.src);
      audio.preload = 'auto';
      audio.loop = false;
      audio.volume = this.computeBgmVolume();
      audio.addEventListener('ended', () => {
        this.currentTrackIdx = (this.currentTrackIdx + 1) % SOUNDTRACK_TRACKS.length;
        const next = this.getCurrentTrack();
        audio.src = next.src;
        audio.volume = this.computeBgmVolume();
        audio.play().catch(() => {});
        this.notifyMusicChange();
      });
      this.bgmAudio = audio;
    }
    return this.bgmAudio;
  }

  ensureMusicPlaying() {
    if (!this.bgmEnabled || this.settings.muted) return;
    const audio = this.ensureBgmElement();
    if (!audio) return;
    audio.volume = this.computeBgmVolume();
    if (audio.paused) {
      audio
        .play()
        .then(() => this.notifyMusicChange())
        .catch(() => {});
    }
  }

  nextTrack() {
    this.currentTrackIdx = (this.currentTrackIdx + 1) % SOUNDTRACK_TRACKS.length;
    const audio = this.ensureBgmElement();
    if (!audio) return;
    const next = this.getCurrentTrack();
    audio.src = next.src;
    audio.currentTime = 0;
    audio.volume = this.computeBgmVolume();
    if (this.bgmEnabled && !this.settings.muted) {
      audio.play().catch(() => {});
    }
    this.notifyMusicChange();
  }

  selectTrack(trackId: string) {
    const idx = SOUNDTRACK_TRACKS.findIndex((t) => t.id === trackId);
    if (idx < 0) return;
    this.currentTrackIdx = idx;
    const audio = this.ensureBgmElement();
    if (!audio) return;
    audio.src = SOUNDTRACK_TRACKS[idx].src;
    audio.currentTime = 0;
    audio.volume = this.computeBgmVolume();
    if (this.bgmEnabled && !this.settings.muted) {
      audio.play().catch(() => {});
    }
    this.notifyMusicChange();
  }

  /** Música de combate do chefe: troca de faixa e cresce aos poucos. */
  startBossMusic(seconds = 6) {
    if (this.fadeTimer !== null) window.clearInterval(this.fadeTimer);
    this.bgmFade = 0.06;
    this.nextTrack();
    this.fadeTimer = window.setInterval(() => {
      this.bgmFade = Math.min(1, this.bgmFade + 0.1 / seconds);
      if (this.bgmAudio) this.bgmAudio.volume = this.computeBgmVolume();
      if (this.bgmFade >= 1 && this.fadeTimer !== null) {
        window.clearInterval(this.fadeTimer);
        this.fadeTimer = null;
      }
    }, 100);
  }

  setMusicDucked(ducked: boolean) {
    this.bgmDucked = ducked;
    if (this.bgmAudio) {
      this.bgmAudio.volume = this.computeBgmVolume();
    }
  }

  updateSettings(settings: GameSettings) {
    this.settings = { ...settings };
    if (this.bgmAudio) {
      this.bgmAudio.volume = this.computeBgmVolume();
      if (this.settings.muted) {
        if (!this.bgmAudio.paused) this.bgmAudio.pause();
      } else if (this.bgmEnabled && this.bgmAudio.paused) {
        this.bgmAudio.play().catch(() => {});
      }
      this.notifyMusicChange();
    }
  }

  private ensureContext(): { ctx: AudioContext; out: AudioNode } | null {
    if (this.settings.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      // Master compressor bus prevents clipping when 5 weapons & explosions overlap
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-14, this.ctx.currentTime);
      comp.knee.setValueAtTime(12, this.ctx.currentTime);
      comp.ratio.setValueAtTime(6, this.ctx.currentTime);
      comp.attack.setValueAtTime(0.004, this.ctx.currentTime);
      comp.release.setValueAtTime(0.14, this.ctx.currentTime);

      const master = this.ctx.createGain();
      master.gain.setValueAtTime(1.05, this.ctx.currentTime);
      master.connect(comp);
      comp.connect(this.ctx.destination);
      this.masterBus = master;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return { ctx: this.ctx, out: this.masterBus ?? this.ctx.destination };
  }

  private sfxGain(scale = 1): number {
    return Math.max(0, Math.min(1, this.settings.masterVolume * this.settings.sfxVolume * scale));
  }

  private buffers = new Map<string, AudioBuffer>();
  private lastPlayed = new Map<string, number>();
  private voices = 0;

  /** Toca um efeito sintetizado, com intervalo mínimo e limite de vozes simultâneas. */
  private play(id: string, gap = 0.04, gain = 1, rate = 1, jitter = 0.06, priority = false) {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const recipe = RECIPES[id];
    if (!recipe) return;
    const now = ctx.currentTime;
    if (now - (this.lastPlayed.get(id) ?? -9) < gap) return;
    if (!priority && this.voices >= 18) return;
    const volume = this.sfxGain(recipe.vol * gain);
    if (volume <= 0.001) return;
    this.lastPlayed.set(id, now);

    let buffer = this.buffers.get(id);
    if (!buffer) {
      buffer = renderRecipe(ctx, recipe);
      this.buffers.set(id, buffer);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = rate * (1 + (Math.random() - 0.5) * jitter * 2);
    const g = ctx.createGain();
    g.gain.value = volume;
    src.connect(g).connect(out);
    this.voices++;
    src.onended = () => {
      this.voices--;
      g.disconnect();
    };
    src.start(now);
  }

  /** Efeitos dos chefes: variação de tom a cada toque para não repetir. */
  play3(id: string, gain = 1) {
    const big = id === 'colossal_roar' || id === 'death_roar' || id === 'rumble' || id === 'relic';
    this.play(id, big ? 0.6 : 0.09, gain, 0.88 + Math.random() * 0.24, 0.08, big);
  }

  playWeaponFire(profile: SoundProfile, gain = 1) {
    this.play(profile, profile.startsWith('laser') ? 0.09 : 0.045, gain);
  }
  playReload() { this.play('reload', 0.15); }
  playShotgunPump() { this.play('reload', 0.15); }
  playEnemyHit(isKill: boolean) { this.play(isKill ? 'kill' : 'hit', isKill ? 0.055 : 0.07, 1, 1, 0.18); }
  playXpPickup(isDouble = false) { this.play(isDouble ? 'xp_rare' : 'xp', 0.05, 1, 1, 0.04); }
  playDodgeSteam() { this.play('dodge', 0.1); }
  playPlayerHurt() { this.play('hurt', 0.2, 1, 1, 0.05, true); }
  playLevelUp() { this.play('levelup', 0.3, 1, 1, 0, true); }
  playExplosion() { this.play('explosion', 0.11, 1, 1, 0.12); }
  playFlyingVultoWhoosh() { this.play('vulto', 0.3); }
  playCinematicDropSlam() { this.play('slam', 0.3, 1, 1, 0, true); }
  playBossRoar() { this.play('roar', 0.6, 0.8, 1.1, 0.05, true); }
  playSawSlice() { this.play('slice', 0.09); }
  playChestBeacon() { this.play('beacon', 0.5, 1, 1, 0, true); }
  playChestOpen(tier: ChestTier) { this.play(`chest_${tier}`, 0.3, 1, 1, 0, true); }
  playChannelTick(progress: number) { this.play('channel', 0.2, 1, 0.8 + progress * 0.9, 0); }
  playWarning() { this.play('warning', 1, 1, 1, 0, true); }
  playBossEntranceRoar(isFlying = false) { this.play('roar', 0.6, 1, isFlying ? 1.2 : 0.85, 0.03, true); }
}

export const soundEngine = new SoundEngine();
