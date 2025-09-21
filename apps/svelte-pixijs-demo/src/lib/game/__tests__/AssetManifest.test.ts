import { describe, it, expect } from 'vitest';
import { AssetManifest, type AssetManifestConfig, type AssetCacheConfig } from '../AssetManifest.js';

describe('AssetManifest', () => {
  let manifestConfig: AssetManifestConfig;
  let cacheConfig: Partial<AssetCacheConfig>;

  beforeEach(() => {
    manifestConfig = {
      textures: {
        'player': { url: '/assets/player.png', priority: 'high', preload: true, size: 100000 },
        'enemy': { url: '/assets/enemy.png', priority: 'medium', preload: false, size: 80000 },
        'background': { url: '/assets/bg.jpg', priority: 'low', preload: false, size: 500000 }
      },
      sounds: {
        'bgm': { url: '/assets/bgm.mp3', priority: 'medium', preload: true, size: 2000000 },
        'sfx': { url: '/assets/sfx.wav', priority: 'high', preload: false, size: 50000 }
      },
      fonts: {
        'gameFont': { url: '/assets/font.woff2', priority: 'high', preload: true, size: 75000 }
      }
    };

    cacheConfig = {
      maxMemoryMB: 50,
      maxTextures: 20
    };
  });

  describe('constructor', () => {
    it('should initialize with manifest config', () => {
      const manifest = new AssetManifest(manifestConfig);
      expect(manifest).toBeDefined();
    });

    it('should use default cache config when not provided', () => {
      const manifest = new AssetManifest(manifestConfig);
      const config = manifest.getCacheConfig();
      
      expect(config.maxMemoryMB).toBe(100);
      expect(config.maxTextures).toBe(50);
      expect(config.maxSounds).toBe(20);
      expect(config.maxFonts).toBe(10);
      expect(config.enableLRU).toBe(true);
    });

    it('should merge provided cache config with defaults', () => {
      const manifest = new AssetManifest(manifestConfig, cacheConfig);
      const config = manifest.getCacheConfig();
      
      expect(config.maxMemoryMB).toBe(50); // overridden
      expect(config.maxTextures).toBe(20); // overridden
      expect(config.maxSounds).toBe(20); // default
      expect(config.enableLRU).toBe(true); // default
    });
  });

  describe('getAssetsByPriority', () => {
    it('should group assets by priority correctly', () => {
      const manifest = new AssetManifest(manifestConfig);
      const prioritized = manifest.getAssetsByPriority();

      // High priority
      expect(prioritized.high.textures).toEqual({ 'player': '/assets/player.png' });
      expect(prioritized.high.sounds).toEqual({ 'sfx': '/assets/sfx.wav' });
      expect(prioritized.high.fonts).toEqual({ 'gameFont': '/assets/font.woff2' });

      // Medium priority
      expect(prioritized.medium.textures).toEqual({ 'enemy': '/assets/enemy.png' });
      expect(prioritized.medium.sounds).toEqual({ 'bgm': '/assets/bgm.mp3' });
      expect(prioritized.medium.fonts).toEqual({});

      // Low priority
      expect(prioritized.low.textures).toEqual({ 'background': '/assets/bg.jpg' });
      expect(prioritized.low.sounds).toEqual({});
      expect(prioritized.low.fonts).toEqual({});
    });

    it('should handle empty categories', () => {
      const emptyManifest = new AssetManifest({
        textures: {},
        sounds: {},
        fonts: {}
      });
      
      const prioritized = emptyManifest.getAssetsByPriority();

      expect(prioritized.high.textures).toEqual({});
      expect(prioritized.medium.sounds).toEqual({});
      expect(prioritized.low.fonts).toEqual({});
    });
  });

  describe('getPreloadAssets', () => {
    it('should return only assets marked for preloading', () => {
      const manifest = new AssetManifest(manifestConfig);
      const preloadAssets = manifest.getPreloadAssets();

      expect(preloadAssets.textures).toEqual({ 'player': '/assets/player.png' });
      expect(preloadAssets.sounds).toEqual({ 'bgm': '/assets/bgm.mp3' });
      expect(preloadAssets.fonts).toEqual({ 'gameFont': '/assets/font.woff2' });
    });

    it('should return empty objects when no assets are marked for preload', () => {
      const noPreloadConfig: AssetManifestConfig = {
        textures: {
          'texture1': { url: '/texture1.png', priority: 'high', preload: false }
        },
        sounds: {},
        fonts: {}
      };

      const manifest = new AssetManifest(noPreloadConfig);
      const preloadAssets = manifest.getPreloadAssets();

      expect(preloadAssets.textures).toEqual({});
      expect(preloadAssets.sounds).toEqual({});
      expect(preloadAssets.fonts).toEqual({});
    });
  });

  describe('getEstimatedSize', () => {
    it('should calculate total estimated size correctly', () => {
      const manifest = new AssetManifest(manifestConfig);
      const totalSize = manifest.getEstimatedSize();

      // 100000 + 80000 + 500000 + 2000000 + 50000 + 75000 = 2805000
      expect(totalSize).toBe(2805000);
    });

    it('should handle assets without size information', () => {
      const configWithoutSizes: AssetManifestConfig = {
        textures: {
          'texture1': { url: '/texture1.png', priority: 'high', preload: true }
        },
        sounds: {},
        fonts: {}
      };

      const manifest = new AssetManifest(configWithoutSizes);
      const totalSize = manifest.getEstimatedSize();

      expect(totalSize).toBe(0);
    });
  });

  describe('getAllAssets', () => {
    it('should return all asset definitions', () => {
      const manifest = new AssetManifest(manifestConfig);
      const allAssets = manifest.getAllAssets();

      expect(allAssets.textures).toEqual(manifestConfig.textures);
      expect(allAssets.sounds).toEqual(manifestConfig.sounds);
      expect(allAssets.fonts).toEqual(manifestConfig.fonts);
    });

    it('should return a copy, not the original config', () => {
      const manifest = new AssetManifest(manifestConfig);
      const allAssets = manifest.getAllAssets();

      // Modify the returned object
      allAssets.textures['newTexture'] = { url: '/new.png', priority: 'high', preload: false };

      // Original config should be unchanged
      expect(manifestConfig.textures['newTexture']).toBeUndefined();
    });
  });

  describe('toSimpleManifest', () => {
    it('should convert to simple URL-only format', () => {
      const manifest = new AssetManifest(manifestConfig);
      const simpleManifest = manifest.toSimpleManifest();

      expect(simpleManifest.textures).toEqual({
        'player': '/assets/player.png',
        'enemy': '/assets/enemy.png',
        'background': '/assets/bg.jpg'
      });

      expect(simpleManifest.sounds).toEqual({
        'bgm': '/assets/bgm.mp3',
        'sfx': '/assets/sfx.wav'
      });

      expect(simpleManifest.fonts).toEqual({
        'gameFont': '/assets/font.woff2'
      });
    });

    it('should handle empty manifest', () => {
      const emptyManifest = new AssetManifest({
        textures: {},
        sounds: {},
        fonts: {}
      });

      const simpleManifest = emptyManifest.toSimpleManifest();

      expect(simpleManifest.textures).toEqual({});
      expect(simpleManifest.sounds).toEqual({});
      expect(simpleManifest.fonts).toEqual({});
    });
  });

  describe('getCacheConfig', () => {
    it('should return cache configuration', () => {
      const manifest = new AssetManifest(manifestConfig, cacheConfig);
      const config = manifest.getCacheConfig();

      expect(config.maxMemoryMB).toBe(50);
      expect(config.maxTextures).toBe(20);
    });

    it('should return a copy of the config', () => {
      const manifest = new AssetManifest(manifestConfig, cacheConfig);
      const config = manifest.getCacheConfig();

      // Modify the returned config
      config.maxMemoryMB = 999;

      // Getting config again should return original value
      const config2 = manifest.getCacheConfig();
      expect(config2.maxMemoryMB).toBe(50);
    });
  });
});