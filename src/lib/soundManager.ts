type SoundEvent =
  | 'move'
  | 'capture'
  | 'check'
  | 'checkmate'
  | 'promote'
  | 'gameStart'
  | 'gameEnd'
  | 'select'
  | 'blast'
  | 'modal';

const BASE = import.meta.env.BASE_URL || '/';
const SOUNDS_PATH = `${BASE}sounds/`;
const PREFS_KEY = 'gochess-sound-settings';

class SoundManager {
  private sounds: Map<string, HTMLAudioElement[]> = new Map();
  private enabled: boolean = true;
  private volume: number = 1;
  private unlocked: boolean = false;

  constructor() {
    this.loadPreferences();
    // Аудио не создаём здесь: все варианты грузились на старте (в том числе
    // на лобби, где звуки вообще не нужны). Элементы создаются лениво при
    // первом play() конкретного события — см. getVariants.
    this.unlockOnInteraction();
  }

  private loadPreferences() {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (!raw) return;
      const state = JSON.parse(raw)?.state;
      if (!state) return;
      if (typeof state.enabled === 'boolean') this.enabled = state.enabled;
      if (typeof state.volume === 'number') {
        this.volume = Math.min(1, Math.max(0, state.volume / 100));
      }
    } catch {}
  }

  private unlockOnInteraction() {
    const unlock = () => {
      if (this.unlocked) return;
      // Play a silent sound to unlock iOS AudioContext
      const silent = new Audio('data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=');
      silent.play().then(() => { this.unlocked = true; }).catch(() => {});
      document.removeEventListener('touchstart', unlock);
      document.removeEventListener('click', unlock);
    };
    document.addEventListener('touchstart', unlock, { once: true });
    document.addEventListener('click', unlock, { once: true });
  }

  private static readonly SOUND_FILES: Record<SoundEvent, string[]> = {
    select: ['select.mp3'],
    modal: ['modal.mp3'],
    move: ['move-1.mp3', 'move-2.mp3', 'move-3.mp3', 'move-4.mp3'],
    capture: ['capture-default-1.mp3', 'capture-default-2.mp3'],
    check: ['check-1.mp3', 'check-2.mp3', 'check-3.mp3'],
    checkmate: ['checkmate-1.mp3'],
    promote: ['promotion-1.mp3', 'promotion-2.mp3'],
    // Раньше был WAV 70 КБ (8-бит, 22050 Гц); теперь MP3 40 кбит/с ≈ 16 КБ.
    blast: ['hegrenade-1.mp3'],
    gameStart: [],
    gameEnd: [],
  };

  /** Варианты события: создаются (и начинают грузиться) только при первом play(). */
  private getVariants(event: SoundEvent): HTMLAudioElement[] {
    const cached = this.sounds.get(event);
    if (cached) return cached;
    const audioElements = SoundManager.SOUND_FILES[event].map(file => {
      const audio = new Audio(`${SOUNDS_PATH}${file}`);
      audio.preload = 'auto';
      audio.volume = this.volume;
      return audio;
    });
    this.sounds.set(event, audioElements);
    return audioElements;
  }

  public play(event: SoundEvent) {
    if (!this.enabled || this.volume <= 0) return;

    const variants = this.getVariants(event);
    if (variants.length === 0) return;

    const sound = variants[Math.floor(Math.random() * variants.length)];
    sound.currentTime = 0;
    sound.play().catch(e => console.warn(`[SoundManager] Could not play sound ${event}:`, e));
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) this.stopAll();
  }

  public setVolume(volume: number) {
    this.volume = Math.min(1, Math.max(0, volume));
    this.sounds.forEach(variants => {
      variants.forEach(audio => { audio.volume = this.volume; });
    });
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public getVolume(): number {
    return this.volume;
  }

  private stopAll() {
    this.sounds.forEach(variants => {
      variants.forEach(audio => {
        if (audio.paused) return;
        try {
          audio.pause();
          audio.currentTime = 0;
        } catch {}
      });
    });
  }
}

export const soundManager = new SoundManager();
