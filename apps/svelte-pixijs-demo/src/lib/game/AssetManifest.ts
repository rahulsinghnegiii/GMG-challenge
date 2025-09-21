export interface AssetDefinition {
  url: string;
  priority: 'high' | 'medium' | 'low';
  preload: boolean;
  size?: number; // Estimated size in bytes for memory management
}

export interface AssetManifestConfig {
  textures: Record<string, AssetDefinition>;
  sounds: Record<string, AssetDefinition>;
  fonts: Record<string, AssetDefinition>;
}

export interface AssetCacheConfig {
  maxMemoryMB: number;
  maxTextures: number;
  maxSounds: number;
  maxFonts: number;
  enableLRU: boolean;
}

export class AssetManifest {
  private config: AssetManifestConfig;
  private cacheConfig: AssetCacheConfig;

  constructor(config: AssetManifestConfig, cacheConfig?: Partial<AssetCacheConfig>) {
    this.config = config;
    this.cacheConfig = {
      maxMemoryMB: 100,
      maxTextures: 50,
      maxSounds: 20,
      maxFonts: 10,
      enableLRU: true,
      ...cacheConfig
    };
  }

  /**
   * Get assets sorted by priority for loading
   */
  getAssetsByPriority(): {
    high: AssetManifestConfig;
    medium: AssetManifestConfig;
    low: AssetManifestConfig;
  } {
    const result = {
      high: { textures: {}, sounds: {}, fonts: {} },
      medium: { textures: {}, sounds: {}, fonts: {} },
      low: { textures: {}, sounds: {}, fonts: {} }
    };

    // Sort textures by priority
    for (const [key, asset] of Object.entries(this.config.textures)) {
      result[asset.priority].textures[key] = asset.url;
    }

    // Sort sounds by priority
    for (const [key, asset] of Object.entries(this.config.sounds)) {
      result[asset.priority].sounds[key] = asset.url;
    }

    // Sort fonts by priority
    for (const [key, asset] of Object.entries(this.config.fonts)) {
      result[asset.priority].fonts[key] = asset.url;
    }

    return result;
  }

  /**
   * Get assets marked for preloading
   */
  getPreloadAssets(): AssetManifestConfig {
    const result = { textures: {}, sounds: {}, fonts: {} };

    // Filter textures for preloading
    for (const [key, asset] of Object.entries(this.config.textures)) {
      if (asset.preload) {
        result.textures[key] = asset.url;
      }
    }

    // Filter sounds for preloading
    for (const [key, asset] of Object.entries(this.config.sounds)) {
      if (asset.preload) {
        result.sounds[key] = asset.url;
      }
    }

    // Filter fonts for preloading
    for (const [key, asset] of Object.entries(this.config.fonts)) {
      if (asset.preload) {
        result.fonts[key] = asset.url;
      }
    }

    return result;
  }

  /**
   * Get estimated total size of assets
   */
  getEstimatedSize(): number {
    let totalSize = 0;

    for (const asset of Object.values(this.config.textures)) {
      totalSize += asset.size || 0;
    }

    for (const asset of Object.values(this.config.sounds)) {
      totalSize += asset.size || 0;
    }

    for (const asset of Object.values(this.config.fonts)) {
      totalSize += asset.size || 0;
    }

    return totalSize;
  }

  /**
   * Get cache configuration
   */
  getCacheConfig(): AssetCacheConfig {
    return { ...this.cacheConfig };
  }

  /**
   * Get all asset definitions
   */
  getAllAssets(): AssetManifestConfig {
    return {
      textures: { ...this.config.textures },
      sounds: { ...this.config.sounds },
      fonts: { ...this.config.fonts }
    };
  }

  /**
   * Convert to simple manifest format for AssetLoader
   */
  toSimpleManifest(): {
    textures: Record<string, string>;
    sounds: Record<string, string>;
    fonts: Record<string, string>;
  } {
    const result = { textures: {}, sounds: {}, fonts: {} };

    for (const [key, asset] of Object.entries(this.config.textures)) {
      result.textures[key] = asset.url;
    }

    for (const [key, asset] of Object.entries(this.config.sounds)) {
      result.sounds[key] = asset.url;
    }

    for (const [key, asset] of Object.entries(this.config.fonts)) {
      result.fonts[key] = asset.url;
    }

    return result;
  }
}