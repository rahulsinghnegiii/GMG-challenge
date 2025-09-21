import { AssetLoader } from './AssetLoader.js';
import { AssetCache } from './AssetCache.js';
import { createDemoAssetManifest, createFallbackAssetManifest } from './demoAssetManifest.js';
import { DemoAssets, DemoSounds } from './demoAssets.js';
import { AudioManager } from './AudioManager.js';
import * as PIXI from 'pixi.js';

/**
 * Manages both loaded assets and programmatically created demo assets
 */
export class DemoAssetManager {
  private assetLoader: AssetLoader;
  private cache: AssetCache;
  private audioManager: AudioManager;
  private isInitialized = false;

  constructor() {
    // Create asset cache
    this.cache = new AssetCache({
      maxMemoryMB: 50,
      maxTextures: 20,
      maxSounds: 10,
      maxFonts: 5,
      enableLRU: true
    });

    // Create asset loader with demo manifest
    const manifest = createDemoAssetManifest();
    this.assetLoader = new AssetLoader(manifest, this.cache);

    // Initialize audio manager
    this.audioManager = new AudioManager({
      masterVolume: 0.8,
      musicVolume: 0.6,
      sfxVolume: 0.7,
      muted: false
    });

    // Register demo sound effects (using programmatic sounds as fallback)
    this.registerDemoSounds();
  }

  /**
   * Register demo sound effects with the audio manager
   */
  private registerDemoSounds(): void {
    // Note: These would typically be actual audio files
    // For demo purposes, we'll use data URLs or fallback to programmatic sounds

    // Register placeholder sound effects
    // In a real implementation, these would be actual audio file URLs
    this.audioManager.registerAsset('collect', 'data:audio/wav;base64,', {
      volume: 0.8,
      loop: false,
      preload: true
    });

    this.audioManager.registerAsset('win', 'data:audio/wav;base64,', {
      volume: 1.0,
      loop: false,
      preload: true
    });

    this.audioManager.registerAsset('move', 'data:audio/wav;base64,', {
      volume: 0.3,
      loop: false,
      preload: true
    });

    this.audioManager.registerAsset('powerup', 'data:audio/wav;base64,', {
      volume: 0.9,
      loop: false,
      preload: true
    });

    this.audioManager.registerAsset('dash', 'data:audio/wav;base64,', {
      volume: 0.7,
      loop: false,
      preload: true
    });

    // Background music
    this.audioManager.registerAsset('background', 'data:audio/wav;base64,', {
      volume: 0.5,
      loop: true,
      preload: false
    });
  }

  /**
   * Initialize all demo assets (both loaded and programmatic)
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      console.warn('DemoAssetManager already initialized');
      return;
    }

    try {
      console.log('Initializing demo assets...');

      // Initialize audio context for programmatic sounds
      DemoSounds.initAudio();

      // Create programmatic textures
      DemoAssets.createDemoTextures();

      // Load external assets
      await this.assetLoader.loadAssets();

      this.isInitialized = true;
      console.log('Demo assets initialized successfully');
    } catch (error) {
      console.error('Failed to initialize demo assets:', error);
      
      // Try fallback manifest
      try {
        console.log('Attempting fallback asset loading...');
        const fallbackManifest = createFallbackAssetManifest();
        this.assetLoader = new AssetLoader(fallbackManifest, this.cache);
        await this.assetLoader.loadAssets();
        
        this.isInitialized = true;
        console.log('Fallback assets loaded successfully');
      } catch (fallbackError) {
        console.error('Fallback asset loading also failed:', fallbackError);
        throw new Error('Failed to load both primary and fallback assets');
      }
    }
  }

  /**
   * Get a texture by name (checks both loaded and programmatic assets)
   */
  getTexture(name: string): PIXI.Texture | undefined {
    // First check programmatic assets
    const demoTexture = DemoAssets.getTexture(name);
    if (demoTexture) {
      return demoTexture;
    }

    // Then check loaded assets
    return this.assetLoader.getTexture(name);
  }

  /**
   * Get a sound by name (only loaded assets, programmatic sounds are played directly)
   */
  getSound(name: string): AudioBuffer | undefined {
    return this.assetLoader.getSound(name);
  }

  /**
   * Get a font by name
   */
  getFont(name: string): FontFace | undefined {
    return this.assetLoader.getFont(name);
  }

  /**
   * Play a sound effect (tries AudioManager first, falls back to programmatic sounds)
   */
  playSound(soundName: 'collect' | 'win' | 'move' | 'powerup' | 'dash'): void {
    // Try to play through AudioManager first
    this.audioManager.playSound(soundName).catch(() => {
      // Fallback to programmatic sounds for basic effects
      switch (soundName) {
        case 'collect':
          DemoSounds.playCollectSound();
          break;
        case 'win':
          DemoSounds.playWinSound();
          break;
        case 'move':
          DemoSounds.playMoveSound();
          break;
        case 'powerup':
          DemoSounds.playCollectSound(); // Use collect sound as fallback
          break;
        case 'dash':
          DemoSounds.playMoveSound(); // Use move sound as fallback
          break;
        default:
          console.warn(`Unknown sound: ${soundName}`);
      }
    });
  }

  /**
   * Play background music
   */
  playMusic(musicName: 'background' | 'title' | 'game' | 'win'): void {
    // Map music names to registered assets
    const musicMap: Record<string, string> = {
      'background': 'background',
      'title': 'background',
      'game': 'background',
      'win': 'background'
    };

    const assetId = musicMap[musicName] || 'background';
    this.audioManager.playMusic(assetId, { fadeIn: 1000 }).catch(error => {
      console.warn(`Failed to play music ${musicName}:`, error);
    });
  }

  /**
   * Stop background music
   */
  stopMusic(): void {
    this.audioManager.stopMusic(1000); // 1 second fade out
  }

  /**
   * Pause background music
   */
  pauseMusic(): void {
    this.audioManager.pauseMusic();
  }

  /**
   * Resume background music
   */
  resumeMusic(): void {
    this.audioManager.resumeMusic();
  }

  /**
   * Get the audio manager instance
   */
  getAudioManager(): AudioManager {
    return this.audioManager;
  }

  /**
   * Get loading progress (combines asset loader and audio manager)
   */
  getLoadingProgress() {
    const assetProgress = this.assetLoader.getProgress();
    const audioProgress = this.audioManager.getLoadingProgress();
    return (assetProgress + audioProgress) / 2;
  }

  /**
   * Check if assets are loaded
   */
  isLoaded(): boolean {
    return this.isInitialized && this.assetLoader.isLoaded();
  }

  /**
   * Get loading errors
   */
  getErrors() {
    return this.assetLoader.getErrors();
  }

  /**
   * Get all available texture names (both loaded and programmatic)
   */
  getAvailableTextures(): string[] {
    const demoTextures = DemoAssets.getTextureNames();
    const loadedTextures = Object.keys(this.assetLoader.getAllAssets().textures);
    return [...demoTextures, ...loadedTextures];
  }

  /**
   * Get cache statistics
   */
  getCacheStats() {
    return this.assetLoader.getCacheStats();
  }

  /**
   * Clear all assets and reset
   */
  destroy(): void {
    this.assetLoader.clear();
    this.cache.clear();
    this.audioManager.destroy();
    DemoAssets.clear();
    this.isInitialized = false;
    console.log('DemoAssetManager destroyed');
  }
}