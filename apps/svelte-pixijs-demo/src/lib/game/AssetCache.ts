import { Texture } from 'pixi.js';
import type { AssetCacheConfig } from './AssetManifest.js';

interface CacheEntry<T> {
  asset: T;
  lastAccessed: number;
  size: number;
  key: string;
}

export class AssetCache {
  private textureCache = new Map<string, CacheEntry<Texture>>();
  private soundCache = new Map<string, CacheEntry<AudioBuffer>>();
  private fontCache = new Map<string, CacheEntry<FontFace>>();
  private config: AssetCacheConfig;
  private currentMemoryUsage = 0;

  constructor(config: AssetCacheConfig) {
    this.config = config;
  }

  /**
   * Store a texture in cache
   */
  setTexture(key: string, texture: Texture, size = 0): void {
    const entry: CacheEntry<Texture> = {
      asset: texture,
      lastAccessed: Date.now(),
      size,
      key
    };

    // Remove existing entry if it exists
    if (this.textureCache.has(key)) {
      const existing = this.textureCache.get(key)!;
      this.currentMemoryUsage -= existing.size;
    }

    this.textureCache.set(key, entry);
    this.currentMemoryUsage += size;
    
    // Evict after adding to check new limits
    this.evictIfNeeded('texture');
  }

  /**
   * Get a texture from cache
   */
  getTexture(key: string): Texture | undefined {
    const entry = this.textureCache.get(key);
    if (entry) {
      entry.lastAccessed = Date.now();
      return entry.asset;
    }
    return undefined;
  }

  /**
   * Store a sound in cache
   */
  setSound(key: string, sound: AudioBuffer, size = 0): void {
    const entry: CacheEntry<AudioBuffer> = {
      asset: sound,
      lastAccessed: Date.now(),
      size,
      key
    };

    // Remove existing entry if it exists
    if (this.soundCache.has(key)) {
      const existing = this.soundCache.get(key)!;
      this.currentMemoryUsage -= existing.size;
    }

    this.soundCache.set(key, entry);
    this.currentMemoryUsage += size;
    
    // Evict after adding to check new limits
    this.evictIfNeeded('sound');
  }

  /**
   * Get a sound from cache
   */
  getSound(key: string): AudioBuffer | undefined {
    const entry = this.soundCache.get(key);
    if (entry) {
      entry.lastAccessed = Date.now();
      return entry.asset;
    }
    return undefined;
  }

  /**
   * Store a font in cache
   */
  setFont(key: string, font: FontFace, size = 0): void {
    const entry: CacheEntry<FontFace> = {
      asset: font,
      lastAccessed: Date.now(),
      size,
      key
    };

    // Remove existing entry if it exists
    if (this.fontCache.has(key)) {
      const existing = this.fontCache.get(key)!;
      this.currentMemoryUsage -= existing.size;
    }

    this.fontCache.set(key, entry);
    this.currentMemoryUsage += size;
    
    // Evict after adding to check new limits
    this.evictIfNeeded('font');
  }

  /**
   * Get a font from cache
   */
  getFont(key: string): FontFace | undefined {
    const entry = this.fontCache.get(key);
    if (entry) {
      entry.lastAccessed = Date.now();
      return entry.asset;
    }
    return undefined;
  }

  /**
   * Check if an asset exists in cache
   */
  has(key: string): boolean {
    return this.textureCache.has(key) || 
           this.soundCache.has(key) || 
           this.fontCache.has(key);
  }

  /**
   * Remove an asset from cache
   */
  remove(key: string): boolean {
    let removed = false;

    if (this.textureCache.has(key)) {
      const entry = this.textureCache.get(key)!;
      this.currentMemoryUsage -= entry.size;
      this.textureCache.delete(key);
      removed = true;
    }

    if (this.soundCache.has(key)) {
      const entry = this.soundCache.get(key)!;
      this.currentMemoryUsage -= entry.size;
      this.soundCache.delete(key);
      removed = true;
    }

    if (this.fontCache.has(key)) {
      const entry = this.fontCache.get(key)!;
      this.currentMemoryUsage -= entry.size;
      this.fontCache.delete(key);
      removed = true;
    }

    return removed;
  }

  /**
   * Clear all cached assets
   */
  clear(): void {
    this.textureCache.clear();
    this.soundCache.clear();
    this.fontCache.clear();
    this.currentMemoryUsage = 0;
  }

  /**
   * Get cache statistics
   */
  getStats() {
    return {
      textureCount: this.textureCache.size,
      soundCount: this.soundCache.size,
      fontCount: this.fontCache.size,
      memoryUsageMB: this.currentMemoryUsage / (1024 * 1024),
      maxMemoryMB: this.config.maxMemoryMB
    };
  }

  /**
   * Check if cache is near memory limit
   */
  isNearMemoryLimit(): boolean {
    const memoryUsageMB = this.currentMemoryUsage / (1024 * 1024);
    return memoryUsageMB > (this.config.maxMemoryMB * 0.8);
  }

  /**
   * Evict assets if needed based on cache limits
   */
  private evictIfNeeded(assetType: 'texture' | 'sound' | 'font'): void {
    if (!this.config.enableLRU) return;

    // Check memory limit first
    while (this.currentMemoryUsage / (1024 * 1024) > this.config.maxMemoryMB) {
      this.evictLRU();
    }

    // Check asset type limits
    switch (assetType) {
      case 'texture':
        while (this.textureCache.size > this.config.maxTextures) {
          this.evictLRUTexture();
        }
        break;
      case 'sound':
        while (this.soundCache.size > this.config.maxSounds) {
          this.evictLRUSound();
        }
        break;
      case 'font':
        while (this.fontCache.size > this.config.maxFonts) {
          this.evictLRUFont();
        }
        break;
    }
  }

  /**
   * Evict least recently used asset across all types
   */
  private evictLRU(): void {
    let oldestEntry: { key: string; lastAccessed: number; type: string } | null = null;

    // Find oldest texture
    for (const [key, entry] of this.textureCache) {
      if (!oldestEntry || entry.lastAccessed < oldestEntry.lastAccessed) {
        oldestEntry = { key, lastAccessed: entry.lastAccessed, type: 'texture' };
      }
    }

    // Find oldest sound
    for (const [key, entry] of this.soundCache) {
      if (!oldestEntry || entry.lastAccessed < oldestEntry.lastAccessed) {
        oldestEntry = { key, lastAccessed: entry.lastAccessed, type: 'sound' };
      }
    }

    // Find oldest font
    for (const [key, entry] of this.fontCache) {
      if (!oldestEntry || entry.lastAccessed < oldestEntry.lastAccessed) {
        oldestEntry = { key, lastAccessed: entry.lastAccessed, type: 'font' };
      }
    }

    if (oldestEntry) {
      this.remove(oldestEntry.key);
    }
  }

  /**
   * Evict least recently used texture
   */
  private evictLRUTexture(): void {
    let oldestKey: string | null = null;
    let oldestTime = Date.now();

    for (const [key, entry] of this.textureCache) {
      if (entry.lastAccessed < oldestTime) {
        oldestTime = entry.lastAccessed;
        oldestKey = key;
      }
    }

    if (oldestKey) {
      const entry = this.textureCache.get(oldestKey)!;
      this.currentMemoryUsage -= entry.size;
      this.textureCache.delete(oldestKey);
    }
  }

  /**
   * Evict least recently used sound
   */
  private evictLRUSound(): void {
    let oldestKey: string | null = null;
    let oldestTime = Date.now();

    for (const [key, entry] of this.soundCache) {
      if (entry.lastAccessed < oldestTime) {
        oldestTime = entry.lastAccessed;
        oldestKey = key;
      }
    }

    if (oldestKey) {
      const entry = this.soundCache.get(oldestKey)!;
      this.currentMemoryUsage -= entry.size;
      this.soundCache.delete(oldestKey);
    }
  }

  /**
   * Evict least recently used font
   */
  private evictLRUFont(): void {
    let oldestKey: string | null = null;
    let oldestTime = Date.now();

    for (const [key, entry] of this.fontCache) {
      if (entry.lastAccessed < oldestTime) {
        oldestTime = entry.lastAccessed;
        oldestKey = key;
      }
    }

    if (oldestKey) {
      const entry = this.fontCache.get(oldestKey)!;
      this.currentMemoryUsage -= entry.size;
      this.fontCache.delete(oldestKey);
    }
  }

  /**
   * Get all cached assets
   */
  getAllAssets() {
    return {
      textures: new Map(Array.from(this.textureCache.entries()).map(([k, v]) => [k, v.asset])),
      sounds: new Map(Array.from(this.soundCache.entries()).map(([k, v]) => [k, v.asset])),
      fonts: new Map(Array.from(this.fontCache.entries()).map(([k, v]) => [k, v.asset]))
    };
  }
}