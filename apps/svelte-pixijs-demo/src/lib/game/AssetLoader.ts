import { Assets, Texture } from 'pixi.js';
import { gameActions } from '../stores/gameStore.js';
import { AssetCache } from './AssetCache.js';
import { AssetManifest, type AssetManifestConfig } from './AssetManifest.js';

export interface SimpleAssetManifest {
  textures: Record<string, string>;
  sounds: Record<string, string>;
  fonts: Record<string, string>;
}

export interface LoadingProgress {
  loaded: number;
  total: number;
  progress: number;
  currentAsset?: string;
}

export interface AssetLoadError {
  asset: string;
  url: string;
  error: Error;
}

export class AssetLoader {
  private manifest: AssetManifest | SimpleAssetManifest;
  private cache?: AssetCache;
  private loadedTextures = new Map<string, Texture>();
  private loadedSounds = new Map<string, AudioBuffer>();
  private loadedFonts = new Map<string, FontFace>();
  private loadingProgress: LoadingProgress = { loaded: 0, total: 0, progress: 0 };
  private errors: AssetLoadError[] = [];
  private useAdvancedManifest: boolean;

  constructor(manifest: AssetManifest | SimpleAssetManifest, cache?: AssetCache) {
    this.manifest = manifest;
    this.cache = cache;
    this.useAdvancedManifest = manifest instanceof AssetManifest;
  }

  /**
   * Load all assets defined in the manifest
   */
  async loadAssets(): Promise<void> {
    try {
      this.resetProgress();
      
      if (this.useAdvancedManifest) {
        await this.loadAssetsByPriority();
      } else {
        await this.loadAllAssetsSimple();
      }
      
      // Ensure progress is set to 100% even for empty manifests
      this.updateProgress(this.loadingProgress.total);
      
      // Mark assets as loaded in game state
      gameActions.setAssetsLoaded(true);
      gameActions.updateAssetProgress(100);
    } catch (error) {
      console.error('Asset loading failed:', error);
      throw error;
    }
  }

  /**
   * Load assets by priority (high -> medium -> low)
   */
  private async loadAssetsByPriority(): Promise<void> {
    const manifest = this.manifest as AssetManifest;
    const prioritizedAssets = manifest.getAssetsByPriority();
    
    // Load high priority assets first
    await this.loadAssetGroup(prioritizedAssets.high, 'high priority');
    
    // Load medium priority assets
    await this.loadAssetGroup(prioritizedAssets.medium, 'medium priority');
    
    // Load low priority assets
    await this.loadAssetGroup(prioritizedAssets.low, 'low priority');
  }

  /**
   * Load a group of assets with the same priority
   */
  private async loadAssetGroup(assetGroup: AssetManifestConfig, priority: string): Promise<void> {
    const simpleManifest = {
      textures: assetGroup.textures,
      sounds: assetGroup.sounds,
      fonts: assetGroup.fonts
    };
    
    // Only load if there are assets in the group
    const hasAssets = Object.keys(assetGroup.textures).length > 0 ||
                     Object.keys(assetGroup.sounds).length > 0 ||
                     Object.keys(assetGroup.fonts).length > 0;
    
    if (hasAssets) {
      await this.loadTexturesFromManifest(simpleManifest, `Loading ${priority} textures...`);
      await this.loadSoundsFromManifest(simpleManifest, `Loading ${priority} sounds...`);
      await this.loadFontsFromManifest(simpleManifest, `Loading ${priority} fonts...`);
    }
  }

  /**
   * Load all assets using simple manifest (legacy behavior)
   */
  private async loadAllAssetsSimple(): Promise<void> {
    const simpleManifest = this.manifest as SimpleAssetManifest;
    await this.loadTexturesFromManifest(simpleManifest);
    await this.loadSoundsFromManifest(simpleManifest);
    await this.loadFontsFromManifest(simpleManifest);
  }

  /**
   * Preload only assets marked for preloading
   */
  async preloadAssets(): Promise<void> {
    if (!this.useAdvancedManifest) {
      throw new Error('Preloading requires AssetManifest with preload configuration');
    }

    try {
      this.resetProgress();
      const manifest = this.manifest as AssetManifest;
      const preloadAssets = manifest.getPreloadAssets();
      
      await this.loadAssetGroup(preloadAssets, 'preload');
      
      this.updateProgress(this.loadingProgress.total);
      gameActions.updateAssetProgress(100);
    } catch (error) {
      console.error('Asset preloading failed:', error);
      throw error;
    }
  }

  /**
   * Load texture assets from a manifest
   */
  private async loadTexturesFromManifest(manifest: SimpleAssetManifest, progressMessage = 'Loading textures...'): Promise<void> {
    const textureEntries = Object.entries(manifest.textures);
    if (textureEntries.length === 0) return;

    // Check cache first if available
    if (this.cache) {
      for (const [key] of textureEntries) {
        const cachedTexture = this.cache.getTexture(key);
        if (cachedTexture) {
          this.loadedTextures.set(key, cachedTexture);
          this.updateProgress(++this.loadingProgress.loaded, `Using cached texture: ${key}`);
          continue;
        }
      }
    }

    // Load uncached textures
    const uncachedTextures = textureEntries.filter(([key]) => !this.loadedTextures.has(key));
    if (uncachedTextures.length === 0) return;

    const textureManifest = Object.fromEntries(uncachedTextures);
    const textureBundle = `textures_${Date.now()}`;
    Assets.addBundle(textureBundle, textureManifest);

    try {
      // Load with progress tracking
      const textures = await Assets.loadBundle(textureBundle, (progress) => {
        this.updateProgress(this.loadingProgress.loaded + (progress * uncachedTextures.length), progressMessage);
      });

      // Store loaded textures and cache them
      for (const [key, texture] of Object.entries(textures)) {
        if (texture instanceof Texture) {
          this.loadedTextures.set(key, texture);
          
          // Cache the texture if cache is available
          if (this.cache) {
            const estimatedSize = this.estimateTextureSize(texture);
            this.cache.setTexture(key, texture, estimatedSize);
          }
        }
      }

      this.loadingProgress.loaded += uncachedTextures.length;
    } catch (error) {
      // Handle individual texture loading errors
      for (const [key, url] of uncachedTextures) {
        try {
          const texture = await Assets.load(url);
          this.loadedTextures.set(key, texture);
          
          if (this.cache) {
            const estimatedSize = this.estimateTextureSize(texture);
            this.cache.setTexture(key, texture, estimatedSize);
          }
        } catch (assetError) {
          this.errors.push({
            asset: key,
            url,
            error: assetError as Error
          });
        }
      }
      this.loadingProgress.loaded += uncachedTextures.length;
    }
  }

  /**
   * Load sound assets from a manifest
   */
  private async loadSoundsFromManifest(manifest: SimpleAssetManifest, progressMessage = 'Loading sounds...'): Promise<void> {
    const soundEntries = Object.entries(manifest.sounds);
    if (soundEntries.length === 0) return;

    for (const [key, url] of soundEntries) {
      // Check cache first if available
      if (this.cache) {
        const cachedSound = this.cache.getSound(key);
        if (cachedSound) {
          this.loadedSounds.set(key, cachedSound);
          this.updateProgress(++this.loadingProgress.loaded, `Using cached sound: ${key}`);
          continue;
        }
      }

      try {
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(`Failed to fetch sound: ${response.statusText}`);
        }
        
        const arrayBuffer = await response.arrayBuffer();
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
        
        this.loadedSounds.set(key, audioBuffer);
        
        // Cache the sound if cache is available
        if (this.cache) {
          const estimatedSize = arrayBuffer.byteLength;
          this.cache.setSound(key, audioBuffer, estimatedSize);
        }
        
        this.updateProgress(++this.loadingProgress.loaded, `${progressMessage} ${key}`);
      } catch (error) {
        this.errors.push({
          asset: key,
          url,
          error: error as Error
        });
        this.loadingProgress.loaded++;
      }
    }
  }

  /**
   * Load font assets from a manifest
   */
  private async loadFontsFromManifest(manifest: SimpleAssetManifest, progressMessage = 'Loading fonts...'): Promise<void> {
    const fontEntries = Object.entries(manifest.fonts);
    if (fontEntries.length === 0) return;

    for (const [key, url] of fontEntries) {
      // Check cache first if available
      if (this.cache) {
        const cachedFont = this.cache.getFont(key);
        if (cachedFont) {
          this.loadedFonts.set(key, cachedFont);
          this.updateProgress(++this.loadingProgress.loaded, `Using cached font: ${key}`);
          continue;
        }
      }

      try {
        const fontFace = new FontFace(key, `url(${url})`);
        await fontFace.load();
        document.fonts.add(fontFace);
        
        this.loadedFonts.set(key, fontFace);
        
        // Cache the font if cache is available
        if (this.cache) {
          // Estimate font size (rough approximation)
          const estimatedSize = 50000; // 50KB default estimate
          this.cache.setFont(key, fontFace, estimatedSize);
        }
        
        this.updateProgress(++this.loadingProgress.loaded, `${progressMessage} ${key}`);
      } catch (error) {
        this.errors.push({
          asset: key,
          url,
          error: error as Error
        });
        this.loadingProgress.loaded++;
      }
    }
  }

  /**
   * Reset loading progress
   */
  private resetProgress(): void {
    let totalAssets = 0;
    
    if (this.useAdvancedManifest) {
      const manifest = this.manifest as AssetManifest;
      const allAssets = manifest.getAllAssets();
      totalAssets = 
        Object.keys(allAssets.textures).length +
        Object.keys(allAssets.sounds).length +
        Object.keys(allAssets.fonts).length;
    } else {
      const manifest = this.manifest as SimpleAssetManifest;
      totalAssets = 
        Object.keys(manifest.textures).length +
        Object.keys(manifest.sounds).length +
        Object.keys(manifest.fonts).length;
    }

    this.loadingProgress = {
      loaded: 0,
      total: totalAssets,
      progress: 0
    };
    this.errors = [];
  }

  /**
   * Update loading progress and notify game state
   */
  private updateProgress(loaded: number, currentAsset?: string): void {
    this.loadingProgress.loaded = loaded;
    this.loadingProgress.progress = this.loadingProgress.total > 0 
      ? (loaded / this.loadingProgress.total) * 100 
      : 100; // If no assets to load, consider it 100% complete
    this.loadingProgress.currentAsset = currentAsset;

    // Update game state
    gameActions.updateAssetProgress(this.loadingProgress.progress);
  }

  /**
   * Get a loaded texture by key
   */
  getTexture(key: string): Texture | undefined {
    // Check loaded assets first
    let texture = this.loadedTextures.get(key);
    
    // Check cache if not found and cache is available
    if (!texture && this.cache) {
      texture = this.cache.getTexture(key);
      if (texture) {
        this.loadedTextures.set(key, texture);
      }
    }
    
    return texture;
  }

  /**
   * Get a loaded sound by key
   */
  getSound(key: string): AudioBuffer | undefined {
    // Check loaded assets first
    let sound = this.loadedSounds.get(key);
    
    // Check cache if not found and cache is available
    if (!sound && this.cache) {
      sound = this.cache.getSound(key);
      if (sound) {
        this.loadedSounds.set(key, sound);
      }
    }
    
    return sound;
  }

  /**
   * Get a loaded font by key
   */
  getFont(key: string): FontFace | undefined {
    // Check loaded assets first
    let font = this.loadedFonts.get(key);
    
    // Check cache if not found and cache is available
    if (!font && this.cache) {
      font = this.cache.getFont(key);
      if (font) {
        this.loadedFonts.set(key, font);
      }
    }
    
    return font;
  }

  /**
   * Get current loading progress
   */
  getProgress(): LoadingProgress {
    return { ...this.loadingProgress };
  }

  /**
   * Get loading errors
   */
  getErrors(): AssetLoadError[] {
    return [...this.errors];
  }

  /**
   * Check if all assets are loaded successfully
   */
  isLoaded(): boolean {
    return this.loadingProgress.progress === 100;
  }

  /**
   * Check if there were any loading errors
   */
  hasErrors(): boolean {
    return this.errors.length > 0;
  }

  /**
   * Get all loaded assets
   */
  getAllAssets() {
    return {
      textures: new Map(this.loadedTextures),
      sounds: new Map(this.loadedSounds),
      fonts: new Map(this.loadedFonts)
    };
  }

  /**
   * Get cache statistics if cache is available
   */
  getCacheStats() {
    return this.cache?.getStats() || null;
  }

  /**
   * Check if cache is near memory limit
   */
  isCacheNearLimit(): boolean {
    return this.cache?.isNearMemoryLimit() || false;
  }

  /**
   * Clear cache if available
   */
  clearCache(): void {
    this.cache?.clear();
  }

  /**
   * Estimate texture size in bytes
   */
  private estimateTextureSize(texture: Texture): number {
    // Rough estimation based on texture dimensions
    // Assumes RGBA format (4 bytes per pixel)
    const width = texture.width || 256;
    const height = texture.height || 256;
    return width * height * 4;
  }

  /**
   * Clear all loaded assets and reset state
   */
  clear(): void {
    this.loadedTextures.clear();
    this.loadedSounds.clear();
    this.loadedFonts.clear();
    this.resetProgress();
  }
}