import { AssetLoader } from '../AssetLoader.js';
import { AssetManifest, type AssetManifestConfig } from '../AssetManifest.js';
import { AssetCache } from '../AssetCache.js';

/**
 * Example demonstrating advanced asset management with caching and prioritization
 */
export class AssetManagementExample {
  private assetLoader: AssetLoader;
  private cache: AssetCache;

  constructor() {
    // Create asset manifest with priorities and preload flags
    const manifestConfig: AssetManifestConfig = {
      textures: {
        // High priority - critical for initial gameplay
        'player': { 
          url: '/assets/textures/player.png', 
          priority: 'high', 
          preload: true, 
          size: 150000 
        },
        'ui-background': { 
          url: '/assets/textures/ui-bg.png', 
          priority: 'high', 
          preload: true, 
          size: 200000 
        },
        
        // Medium priority - important but not critical
        'enemy': { 
          url: '/assets/textures/enemy.png', 
          priority: 'medium', 
          preload: false, 
          size: 120000 
        },
        'powerup': { 
          url: '/assets/textures/powerup.png', 
          priority: 'medium', 
          preload: false, 
          size: 80000 
        },
        
        // Low priority - nice to have
        'background-detail': { 
          url: '/assets/textures/bg-detail.jpg', 
          priority: 'low', 
          preload: false, 
          size: 500000 
        }
      },
      sounds: {
        // High priority - essential audio
        'ui-click': { 
          url: '/assets/sounds/click.wav', 
          priority: 'high', 
          preload: true, 
          size: 25000 
        },
        
        // Medium priority - gameplay audio
        'background-music': { 
          url: '/assets/sounds/bgm.mp3', 
          priority: 'medium', 
          preload: true, 
          size: 3000000 
        },
        'jump-sound': { 
          url: '/assets/sounds/jump.wav', 
          priority: 'medium', 
          preload: false, 
          size: 30000 
        },
        
        // Low priority - ambient sounds
        'ambient': { 
          url: '/assets/sounds/ambient.mp3', 
          priority: 'low', 
          preload: false, 
          size: 2000000 
        }
      },
      fonts: {
        // High priority - UI fonts
        'ui-font': { 
          url: '/assets/fonts/ui-font.woff2', 
          priority: 'high', 
          preload: true, 
          size: 75000 
        },
        
        // Medium priority - game fonts
        'score-font': { 
          url: '/assets/fonts/score-font.woff2', 
          priority: 'medium', 
          preload: false, 
          size: 60000 
        }
      }
    };

    // Create asset manifest
    const manifest = new AssetManifest(manifestConfig, {
      maxMemoryMB: 50,      // 50MB cache limit
      maxTextures: 20,      // Max 20 textures in cache
      maxSounds: 10,        // Max 10 sounds in cache
      maxFonts: 5,          // Max 5 fonts in cache
      enableLRU: true       // Enable LRU eviction
    });

    // Create cache
    this.cache = new AssetCache(manifest.getCacheConfig());

    // Create asset loader with manifest and cache
    this.assetLoader = new AssetLoader(manifest, this.cache);
  }

  /**
   * Preload only critical assets for fast startup
   */
  async preloadCriticalAssets(): Promise<void> {
    console.log('Preloading critical assets...');
    
    try {
      await this.assetLoader.preloadAssets();
      console.log('Critical assets preloaded successfully');
      
      // Log cache statistics
      const stats = this.assetLoader.getCacheStats();
      console.log('Cache stats after preload:', stats);
    } catch (error) {
      console.error('Failed to preload critical assets:', error);
      throw error;
    }
  }

  /**
   * Load all assets with priority-based loading
   */
  async loadAllAssets(): Promise<void> {
    console.log('Loading all assets by priority...');
    
    try {
      await this.assetLoader.loadAssets();
      console.log('All assets loaded successfully');
      
      // Check for any loading errors
      if (this.assetLoader.hasErrors()) {
        const errors = this.assetLoader.getErrors();
        console.warn('Some assets failed to load:', errors);
      }
      
      // Log final cache statistics
      const stats = this.assetLoader.getCacheStats();
      console.log('Final cache stats:', stats);
      
      // Check if cache is near memory limit
      if (this.assetLoader.isCacheNearLimit()) {
        console.warn('Cache is near memory limit - consider optimizing asset sizes');
      }
    } catch (error) {
      console.error('Failed to load assets:', error);
      throw error;
    }
  }

  /**
   * Get a texture with automatic cache lookup
   */
  getTexture(key: string) {
    return this.assetLoader.getTexture(key);
  }

  /**
   * Get a sound with automatic cache lookup
   */
  getSound(key: string) {
    return this.assetLoader.getSound(key);
  }

  /**
   * Get a font with automatic cache lookup
   */
  getFont(key: string) {
    return this.assetLoader.getFont(key);
  }

  /**
   * Clear cache to free memory
   */
  clearCache(): void {
    console.log('Clearing asset cache...');
    this.assetLoader.clearCache();
    console.log('Cache cleared');
  }

  /**
   * Get current cache statistics
   */
  getCacheStats() {
    return this.assetLoader.getCacheStats();
  }
}

// Usage example:
/*
const assetManager = new AssetManagementExample();

// Fast startup - preload only critical assets
await assetManager.preloadCriticalAssets();

// Show loading screen and load remaining assets
await assetManager.loadAllAssets();

// Use assets in game
const playerTexture = assetManager.getTexture('player');
const clickSound = assetManager.getSound('ui-click');
const uiFont = assetManager.getFont('ui-font');

// Monitor cache usage
const stats = assetManager.getCacheStats();
console.log(`Cache usage: ${stats.memoryUsageMB}MB / ${stats.maxMemoryMB}MB`);

// Clear cache when needed (e.g., level transitions)
assetManager.clearCache();
*/