/**
 * Audio Manager for handling sound effects and background music
 *
 * This comprehensive audio system provides:
 * - Asset loading and caching with preload support
 * - Volume controls with separate channels (master, music, SFX)
 * - Fade in/out transitions for smooth audio experiences
 * - Persistent settings storage in localStorage
 * - Cross-browser compatibility with fallbacks
 * - Memory management and cleanup
 *
 * @example
 * ```typescript
 * const audioManager = new AudioManager({
 *   masterVolume: 0.8,
 *   musicVolume: 0.6,
 *   sfxVolume: 0.7
 * });
 *
 * // Register and play sounds
 * audioManager.registerAsset('collect', '/sounds/collect.mp3', { volume: 0.8 });
 * await audioManager.playSound('collect');
 *
 * // Background music with fade
 * await audioManager.playMusic('background', { fadeIn: 1000 });
 * ```
 */

/**
 * Configuration interface for individual audio assets
 */
export interface AudioConfig {
  /** Volume level (0.0 to 1.0) */
  volume: number;
  /** Whether the audio should loop */
  loop: boolean;
  /** Whether to preload the audio file */
  preload: boolean;
  /** Fade in duration in milliseconds */
  fadeIn?: number;
  /** Fade out duration in milliseconds */
  fadeOut?: number;
}

/**
 * Global audio settings interface
 */
export interface AudioSettings {
  /** Master volume affecting all audio (0.0 to 1.0) */
  masterVolume: number;
  /** Music volume multiplier (0.0 to 1.0) */
  musicVolume: number;
  /** Sound effects volume multiplier (0.0 to 1.0) */
  sfxVolume: number;
  /** Whether all audio is muted */
  muted: boolean;
}

/**
 * Internal interface for tracking audio assets
 */
export interface AudioAsset {
  /** Unique identifier for the asset */
  id: string;
  /** URL or path to the audio file */
  url: string;
  /** Configuration for this asset */
  config: AudioConfig;
  /** HTML audio element (when loaded) */
  audio?: HTMLAudioElement;
  /** Whether the asset has finished loading */
  loaded: boolean;
  /** Whether the asset is currently loading */
  loading: boolean;
}

/**
 * Comprehensive audio management system for games and interactive applications.
 *
 * Features:
 * - Multi-channel volume control (master, music, SFX)
 * - Asset preloading and caching
 * - Smooth fade transitions
 * - Persistent user settings
 * - Cross-browser compatibility
 * - Memory management
 * - Web Audio API integration (when available)
 */
export class AudioManager {
  /** Map of registered audio assets */
  private assets: Map<string, AudioAsset> = new Map();
  /** Current audio settings */
  private settings: AudioSettings;
  /** Currently playing background music track */
  private currentMusic: string | null = null;
  /** Interval ID for music fade effects */
  private musicFadeInterval: number | null = null;

  /** Web Audio API context for advanced features (optional) */
  private audioContext: AudioContext | null = null;
  /** Gain nodes for Web Audio API volume control */
  private gainNodes: Map<string, GainNode> = new Map();

  /**
   * Creates a new AudioManager instance.
   *
   * @param initialSettings - Optional initial audio settings
   */
  constructor(initialSettings?: Partial<AudioSettings>) {
    this.settings = {
      masterVolume: 1.0,
      musicVolume: 0.7,
      sfxVolume: 0.8,
      muted: false,
      ...initialSettings
    };

    // Initialize Web Audio API if available
    this.initializeAudioContext();
    
    // Load settings from localStorage
    this.loadSettings();
  }

  private initializeAudioContext(): void {
    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    } catch (error) {
      console.warn('Web Audio API not supported, falling back to HTML5 audio');
      this.audioContext = null;
    }
  }

  /**
   * Register an audio asset
   */
  registerAsset(id: string, url: string, config: Partial<AudioConfig> = {}): void {
    const fullConfig: AudioConfig = {
      volume: 1.0,
      loop: false,
      preload: true,
      ...config
    };

    const asset: AudioAsset = {
      id,
      url,
      config: fullConfig,
      loaded: false,
      loading: false
    };

    this.assets.set(id, asset);

    if (fullConfig.preload) {
      this.loadAsset(id);
    }
  }

  /**
   * Load an audio asset
   */
  private async loadAsset(id: string): Promise<void> {
    const asset = this.assets.get(id);
    if (!asset || asset.loaded || asset.loading) {
      return;
    }

    asset.loading = true;

    try {
      const audio = new Audio(asset.url);
      audio.preload = 'auto';
      audio.loop = asset.config.loop;
      
      // Set up event listeners
      await new Promise<void>((resolve, reject) => {
        audio.addEventListener('canplaythrough', () => {
          asset.audio = audio;
          asset.loaded = true;
          asset.loading = false;
          resolve();
        }, { once: true });

        audio.addEventListener('error', (error) => {
          asset.loading = false;
          reject(new Error(`Failed to load audio: ${asset.url}`));
        }, { once: true });

        // Start loading
        audio.load();
      });

      console.log(`Audio asset loaded: ${id}`);
    } catch (error) {
      console.error(`Failed to load audio asset ${id}:`, error);
      asset.loading = false;
    }
  }

  /**
   * Play a sound effect
   */
  async playSound(id: string, options: Partial<AudioConfig> = {}): Promise<void> {
    if (this.settings.muted) return;

    const asset = this.assets.get(id);
    if (!asset) {
      console.warn(`Audio asset not found: ${id}`);
      return;
    }

    // Load asset if not loaded
    if (!asset.loaded && !asset.loading) {
      await this.loadAsset(id);
    }

    if (!asset.audio || !asset.loaded) {
      console.warn(`Audio asset not ready: ${id}`);
      return;
    }

    try {
      // Clone audio for overlapping sounds
      const audio = asset.audio.cloneNode() as HTMLAudioElement;
      
      // Apply volume settings
      const volume = (options.volume ?? asset.config.volume) * 
                    this.settings.sfxVolume * 
                    this.settings.masterVolume;
      audio.volume = Math.max(0, Math.min(1, volume));
      
      // Apply loop setting
      audio.loop = options.loop ?? asset.config.loop;

      // Handle fade in
      if (options.fadeIn) {
        audio.volume = 0;
        this.fadeIn(audio, volume, options.fadeIn);
      }

      // Play the sound
      const playPromise = audio.play();
      if (playPromise) {
        await playPromise;
      }

      // Clean up after playback (for non-looping sounds)
      if (!audio.loop) {
        audio.addEventListener('ended', () => {
          audio.remove();
        });
      }
    } catch (error) {
      console.error(`Failed to play sound ${id}:`, error);
    }
  }

  /**
   * Play background music
   */
  async playMusic(id: string, options: Partial<AudioConfig> = {}): Promise<void> {
    if (this.settings.muted) return;

    // Stop current music if playing
    if (this.currentMusic && this.currentMusic !== id) {
      await this.stopMusic();
    }

    const asset = this.assets.get(id);
    if (!asset) {
      console.warn(`Music asset not found: ${id}`);
      return;
    }

    // Load asset if not loaded
    if (!asset.loaded && !asset.loading) {
      await this.loadAsset(id);
    }

    if (!asset.audio || !asset.loaded) {
      console.warn(`Music asset not ready: ${id}`);
      return;
    }

    try {
      const audio = asset.audio;
      
      // Apply volume settings
      const volume = (options.volume ?? asset.config.volume) * 
                    this.settings.musicVolume * 
                    this.settings.masterVolume;
      
      // Set loop to true for music
      audio.loop = true;
      audio.currentTime = 0;

      // Handle fade in
      if (options.fadeIn) {
        audio.volume = 0;
        this.fadeIn(audio, volume, options.fadeIn);
      } else {
        audio.volume = Math.max(0, Math.min(1, volume));
      }

      // Play the music
      const playPromise = audio.play();
      if (playPromise) {
        await playPromise;
      }

      this.currentMusic = id;
      console.log(`Playing music: ${id}`);
    } catch (error) {
      console.error(`Failed to play music ${id}:`, error);
    }
  }

  /**
   * Stop current music
   */
  async stopMusic(fadeOutDuration?: number): Promise<void> {
    if (!this.currentMusic) return;

    const asset = this.assets.get(this.currentMusic);
    if (!asset?.audio) return;

    if (fadeOutDuration) {
      await this.fadeOut(asset.audio, fadeOutDuration);
    } else {
      asset.audio.pause();
      asset.audio.currentTime = 0;
    }

    this.currentMusic = null;
  }

  /**
   * Pause current music
   */
  pauseMusic(): void {
    if (!this.currentMusic) return;

    const asset = this.assets.get(this.currentMusic);
    if (asset?.audio) {
      asset.audio.pause();
    }
  }

  /**
   * Resume current music
   */
  resumeMusic(): void {
    if (!this.currentMusic) return;

    const asset = this.assets.get(this.currentMusic);
    if (asset?.audio) {
      asset.audio.play().catch(error => {
        console.error('Failed to resume music:', error);
      });
    }
  }

  /**
   * Fade in audio
   */
  private fadeIn(audio: HTMLAudioElement, targetVolume: number, duration: number): void {
    const steps = 20;
    const stepDuration = duration / steps;
    const volumeStep = targetVolume / steps;
    let currentStep = 0;

    const fadeInterval = setInterval(() => {
      currentStep++;
      audio.volume = Math.min(targetVolume, volumeStep * currentStep);

      if (currentStep >= steps) {
        clearInterval(fadeInterval);
      }
    }, stepDuration);
  }

  /**
   * Fade out audio
   */
  private fadeOut(audio: HTMLAudioElement, duration: number): Promise<void> {
    return new Promise((resolve) => {
      const initialVolume = audio.volume;
      const steps = 20;
      const stepDuration = duration / steps;
      const volumeStep = initialVolume / steps;
      let currentStep = 0;

      const fadeInterval = setInterval(() => {
        currentStep++;
        audio.volume = Math.max(0, initialVolume - volumeStep * currentStep);

        if (currentStep >= steps) {
          clearInterval(fadeInterval);
          audio.pause();
          audio.currentTime = 0;
          resolve();
        }
      }, stepDuration);
    });
  }

  /**
   * Update audio settings
   */
  updateSettings(newSettings: Partial<AudioSettings>): void {
    this.settings = { ...this.settings, ...newSettings };
    this.saveSettings();
    
    // Update current music volume if playing
    if (this.currentMusic) {
      const asset = this.assets.get(this.currentMusic);
      if (asset?.audio) {
        const volume = asset.config.volume * 
                      this.settings.musicVolume * 
                      this.settings.masterVolume;
        asset.audio.volume = Math.max(0, Math.min(1, volume));
      }
    }
  }

  /**
   * Get current audio settings
   */
  getSettings(): AudioSettings {
    return { ...this.settings };
  }

  /**
   * Mute/unmute all audio
   */
  setMuted(muted: boolean): void {
    this.settings.muted = muted;
    this.saveSettings();
    
    if (muted) {
      this.pauseMusic();
    } else if (this.currentMusic) {
      this.resumeMusic();
    }
  }

  /**
   * Check if audio is muted
   */
  isMuted(): boolean {
    return this.settings.muted;
  }

  /**
   * Save settings to localStorage
   */
  private saveSettings(): void {
    try {
      localStorage.setItem('audioSettings', JSON.stringify(this.settings));
    } catch (error) {
      console.warn('Failed to save audio settings:', error);
    }
  }

  /**
   * Load settings from localStorage
   */
  private loadSettings(): void {
    try {
      const saved = localStorage.getItem('audioSettings');
      if (saved) {
        const settings = JSON.parse(saved);
        this.settings = { ...this.settings, ...settings };
      }
    } catch (error) {
      console.warn('Failed to load audio settings:', error);
    }
  }

  /**
   * Preload all registered assets
   */
  async preloadAll(): Promise<void> {
    const loadPromises = Array.from(this.assets.keys()).map(id => this.loadAsset(id));
    await Promise.allSettled(loadPromises);
  }

  /**
   * Get loading progress (0-1)
   */
  getLoadingProgress(): number {
    const totalAssets = this.assets.size;
    if (totalAssets === 0) return 1;

    const loadedAssets = Array.from(this.assets.values()).filter(asset => asset.loaded).length;
    return loadedAssets / totalAssets;
  }

  /**
   * Cleanup and destroy the audio manager
   */
  destroy(): void {
    // Stop all audio
    this.stopMusic();
    
    // Clear intervals
    if (this.musicFadeInterval) {
      clearInterval(this.musicFadeInterval);
    }

    // Cleanup audio elements
    this.assets.forEach(asset => {
      if (asset.audio) {
        asset.audio.pause();
        asset.audio.src = '';
        asset.audio.load();
      }
    });

    // Clear assets
    this.assets.clear();
    this.gainNodes.clear();

    // Close audio context
    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close();
    }
  }
}
