import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AssetLoader, type SimpleAssetManifest } from '../AssetLoader.js';
import { AssetManifest, type AssetManifestConfig } from '../AssetManifest.js';
import { AssetCache } from '../AssetCache.js';

// Mock PixiJS Assets
vi.mock('pixi.js', () => ({
  Assets: {
    addBundle: vi.fn(),
    loadBundle: vi.fn(),
    load: vi.fn()
  },
  Texture: class MockTexture {
    constructor(public source: any) {}
  }
}));

// Mock game store actions
vi.mock('../../stores/gameStore.js', () => ({
  gameActions: {
    setAssetsLoaded: vi.fn(),
    updateAssetProgress: vi.fn()
  }
}));

// Import mocked modules
import { Assets, Texture } from 'pixi.js';
import { gameActions } from '../../stores/gameStore.js';

// Mock global APIs
const mockAudioContext = {
  decodeAudioData: vi.fn()
};

const mockFontFace = vi.fn().mockImplementation((name, source) => ({
  load: vi.fn().mockResolvedValue(undefined),
  family: name,
  source
}));

Object.defineProperty(window, 'AudioContext', {
  writable: true,
  value: vi.fn().mockImplementation(() => mockAudioContext)
});

Object.defineProperty(window, 'FontFace', {
  writable: true,
  value: mockFontFace
});

Object.defineProperty(document, 'fonts', {
  writable: true,
  value: {
    add: vi.fn()
  }
});

// Mock fetch
global.fetch = vi.fn();

describe('AssetLoader', () => {
  let assetLoader: AssetLoader;
  let mockSimpleManifest: SimpleAssetManifest;
  let mockAdvancedManifest: AssetManifest;
  let mockCache: AssetCache;

  beforeEach(() => {
    mockSimpleManifest = {
      textures: {
        'player': '/assets/player.png',
        'enemy': '/assets/enemy.png'
      },
      sounds: {
        'bgm': '/assets/bgm.mp3',
        'sfx': '/assets/sfx.wav'
      },
      fonts: {
        'gameFont': '/assets/font.woff2'
      }
    };

    const advancedManifestConfig: AssetManifestConfig = {
      textures: {
        'player': { url: '/assets/player.png', priority: 'high', preload: true, size: 100000 },
        'enemy': { url: '/assets/enemy.png', priority: 'medium', preload: false, size: 80000 }
      },
      sounds: {
        'bgm': { url: '/assets/bgm.mp3', priority: 'medium', preload: true, size: 2000000 }
      },
      fonts: {
        'gameFont': { url: '/assets/font.woff2', priority: 'high', preload: true, size: 75000 }
      }
    };

    mockAdvancedManifest = new AssetManifest(advancedManifestConfig);
    mockCache = new AssetCache({
      maxMemoryMB: 10,
      maxTextures: 5,
      maxSounds: 3,
      maxFonts: 2,
      enableLRU: true
    });

    assetLoader = new AssetLoader(mockSimpleManifest);

    // Reset mocks
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('constructor', () => {
    it('should initialize with manifest', () => {
      expect(assetLoader).toBeDefined();
      expect(assetLoader.getProgress().total).toBe(0);
      expect(assetLoader.isLoaded()).toBe(false);
    });
  });

  describe('loadAssets', () => {
    it('should load all assets successfully', async () => {
      // Mock successful texture loading
      const mockTextures = {
        'player': new Texture({}),
        'enemy': new Texture({})
      };
      (Assets.loadBundle as any).mockResolvedValue(mockTextures);

      // Mock successful sound loading
      const mockArrayBuffer = new ArrayBuffer(8);
      const mockAudioBuffer = {} as AudioBuffer;
      (fetch as any).mockResolvedValue({
        ok: true,
        arrayBuffer: () => Promise.resolve(mockArrayBuffer)
      });
      mockAudioContext.decodeAudioData.mockResolvedValue(mockAudioBuffer);

      // Mock successful font loading
      mockFontFace.mockImplementation((name, source) => ({
        load: vi.fn().mockResolvedValue(undefined),
        family: name,
        source
      }));

      await assetLoader.loadAssets();

      expect(Assets.addBundle).toHaveBeenCalledWith(expect.stringMatching(/^textures_/), mockSimpleManifest.textures);
      expect(Assets.loadBundle).toHaveBeenCalledWith(expect.stringMatching(/^textures_/), expect.any(Function));
      expect(fetch).toHaveBeenCalledTimes(2); // 2 sounds
      expect(mockFontFace).toHaveBeenCalledTimes(1); // 1 font
      expect(gameActions.setAssetsLoaded).toHaveBeenCalledWith(true);
      expect(gameActions.updateAssetProgress).toHaveBeenCalledWith(100);
    });

    it('should handle texture loading errors gracefully', async () => {
      // Mock bundle loading failure, but individual loading success
      (Assets.loadBundle as any).mockRejectedValue(new Error('Bundle load failed'));
      (Assets.load as any).mockResolvedValue(new Texture({}));

      // Mock successful sound and font loading
      (fetch as any).mockResolvedValue({
        ok: true,
        arrayBuffer: () => Promise.resolve(new ArrayBuffer(8))
      });
      mockAudioContext.decodeAudioData.mockResolvedValue({} as AudioBuffer);

      await assetLoader.loadAssets();

      expect(Assets.load).toHaveBeenCalledTimes(2); // Fallback for 2 textures
      expect(assetLoader.hasErrors()).toBe(false);
      expect(gameActions.setAssetsLoaded).toHaveBeenCalledWith(true);
    });

    it('should track individual asset loading errors', async () => {
      // Mock texture loading failure
      (Assets.loadBundle as any).mockRejectedValue(new Error('Bundle failed'));
      (Assets.load as any).mockRejectedValue(new Error('Asset load failed'));

      // Mock sound loading failure
      (fetch as any).mockRejectedValue(new Error('Fetch failed'));

      // Mock font loading failure
      mockFontFace.mockImplementation(() => ({
        load: vi.fn().mockRejectedValue(new Error('Font load failed'))
      }));

      await assetLoader.loadAssets();

      expect(assetLoader.hasErrors()).toBe(true);
      const errors = assetLoader.getErrors();
      expect(errors).toHaveLength(5); // 2 textures + 2 sounds + 1 font
      expect(gameActions.setAssetsLoaded).toHaveBeenCalledWith(true); // Still marks as loaded
    });
  });

  describe('progress tracking', () => {
    it('should track loading progress correctly', async () => {
      const progressUpdates: number[] = [];
      
      // Mock Assets.loadBundle to call progress callback
      (Assets.loadBundle as any).mockImplementation((bundle, progressCallback) => {
        progressCallback(0.5); // 50% progress
        progressCallback(1.0); // 100% progress
        return Promise.resolve({
          'player': new Texture({}),
          'enemy': new Texture({})
        });
      });

      // Mock other asset loading
      (fetch as any).mockResolvedValue({
        ok: true,
        arrayBuffer: () => Promise.resolve(new ArrayBuffer(8))
      });
      mockAudioContext.decodeAudioData.mockResolvedValue({} as AudioBuffer);

      // Spy on progress updates without circular reference
      (gameActions.updateAssetProgress as any).mockImplementation((progress) => {
        progressUpdates.push(progress);
      });

      await assetLoader.loadAssets();

      expect(progressUpdates.length).toBeGreaterThan(0);
      expect(progressUpdates[progressUpdates.length - 1]).toBe(100);
    });

    it('should provide current progress information', () => {
      const progress = assetLoader.getProgress();
      expect(progress).toHaveProperty('loaded');
      expect(progress).toHaveProperty('total');
      expect(progress).toHaveProperty('progress');
    });
  });

  describe('asset retrieval', () => {
    beforeEach(async () => {
      // Setup successful loading
      (Assets.loadBundle as any).mockResolvedValue({
        'player': new Texture({})
      });
      (fetch as any).mockResolvedValue({
        ok: true,
        arrayBuffer: () => Promise.resolve(new ArrayBuffer(8))
      });
      mockAudioContext.decodeAudioData.mockResolvedValue({} as AudioBuffer);
      
      // Reset font mock to ensure it works
      mockFontFace.mockImplementation((name, source) => ({
        load: vi.fn().mockResolvedValue(undefined),
        family: name,
        source
      }));

      await assetLoader.loadAssets();
    });

    it('should retrieve loaded textures', () => {
      const texture = assetLoader.getTexture('player');
      expect(texture).toBeInstanceOf(Texture);
    });

    it('should return undefined for non-existent textures', () => {
      const texture = assetLoader.getTexture('nonexistent');
      expect(texture).toBeUndefined();
    });

    it('should retrieve loaded sounds', () => {
      const sound = assetLoader.getSound('bgm');
      expect(sound).toBeDefined();
    });

    it('should retrieve loaded fonts', () => {
      const font = assetLoader.getFont('gameFont');
      expect(font).toBeDefined();
    });

    it('should get all loaded assets', () => {
      const allAssets = assetLoader.getAllAssets();
      expect(allAssets.textures).toBeInstanceOf(Map);
      expect(allAssets.sounds).toBeInstanceOf(Map);
      expect(allAssets.fonts).toBeInstanceOf(Map);
    });
  });

  describe('state management', () => {
    it('should report loading status correctly', () => {
      expect(assetLoader.isLoaded()).toBe(false);
      
      // Simulate completion
      assetLoader['loadingProgress'].progress = 100;
      expect(assetLoader.isLoaded()).toBe(true);
    });

    it('should report error status correctly', () => {
      expect(assetLoader.hasErrors()).toBe(false);
      
      // Simulate error
      assetLoader['errors'].push({
        asset: 'test',
        url: '/test.png',
        error: new Error('Test error')
      });
      expect(assetLoader.hasErrors()).toBe(true);
    });

    it('should clear all assets and reset state', () => {
      // Add some mock data
      assetLoader['loadedTextures'].set('test', new Texture({}));
      assetLoader['loadingProgress'].progress = 50;

      assetLoader.clear();

      expect(assetLoader['loadedTextures'].size).toBe(0);
      expect(assetLoader.getProgress().progress).toBe(0);
    });
  });

  describe('error handling', () => {
    it('should handle network errors for sounds', async () => {
      (Assets.loadBundle as any).mockResolvedValue({});
      (fetch as any).mockRejectedValue(new Error('Network error'));

      await assetLoader.loadAssets();

      const errors = assetLoader.getErrors();
      const soundErrors = errors.filter(e => e.asset === 'bgm' || e.asset === 'sfx');
      expect(soundErrors).toHaveLength(2);
    });

    it('should handle HTTP errors for sounds', async () => {
      (Assets.loadBundle as any).mockResolvedValue({});
      (fetch as any).mockResolvedValue({
        ok: false,
        statusText: 'Not Found'
      });

      await assetLoader.loadAssets();

      const errors = assetLoader.getErrors();
      expect(errors.some(e => e.error.message.includes('Not Found'))).toBe(true);
    });

    it('should handle audio decoding errors', async () => {
      (Assets.loadBundle as any).mockResolvedValue({});
      (fetch as any).mockResolvedValue({
        ok: true,
        arrayBuffer: () => Promise.resolve(new ArrayBuffer(8))
      });
      mockAudioContext.decodeAudioData.mockRejectedValue(new Error('Decode failed'));

      await assetLoader.loadAssets();

      const errors = assetLoader.getErrors();
      expect(errors.some(e => e.error.message.includes('Decode failed'))).toBe(true);
    });
  });

  describe('empty manifest handling', () => {
    it('should handle empty manifest gracefully', async () => {
      const emptyLoader = new AssetLoader({
        textures: {},
        sounds: {},
        fonts: {}
      });

      await emptyLoader.loadAssets();

      expect(emptyLoader.isLoaded()).toBe(true);
      expect(emptyLoader.hasErrors()).toBe(false);
      expect(gameActions.setAssetsLoaded).toHaveBeenCalledWith(true);
    });
  });

  describe('advanced manifest with caching', () => {
    beforeEach(() => {
      assetLoader = new AssetLoader(mockAdvancedManifest, mockCache);
    });

    it('should load assets by priority order', async () => {
      // Mock successful loading for high priority
      (Assets.loadBundle as any).mockResolvedValueOnce({
        'player': new Texture({})
      });
      // Mock successful loading for medium priority  
      (Assets.loadBundle as any).mockResolvedValueOnce({
        'enemy': new Texture({})
      });
      (fetch as any).mockResolvedValue({
        ok: true,
        arrayBuffer: () => Promise.resolve(new ArrayBuffer(8))
      });
      mockAudioContext.decodeAudioData.mockResolvedValue({} as AudioBuffer);

      await assetLoader.loadAssets();

      // Should have called loadBundle for texture loading (only textures create bundles in this test)
      expect(Assets.addBundle).toHaveBeenCalledTimes(2); // high priority textures + medium priority textures
      expect(gameActions.setAssetsLoaded).toHaveBeenCalledWith(true);
    });

    it('should cache loaded assets', async () => {
      const mockTexture = new Texture({});
      (Assets.loadBundle as any).mockResolvedValue({
        'player': mockTexture
      });
      (fetch as any).mockResolvedValue({
        ok: true,
        arrayBuffer: () => Promise.resolve(new ArrayBuffer(8))
      });
      mockAudioContext.decodeAudioData.mockResolvedValue({} as AudioBuffer);

      await assetLoader.loadAssets();

      // Verify texture was cached
      expect(mockCache.getTexture('player')).toBe(mockTexture);
    });

    it('should retrieve assets from cache', () => {
      const cachedTexture = new Texture({});
      mockCache.setTexture('player', cachedTexture, 1000);

      const retrieved = assetLoader.getTexture('player');
      expect(retrieved).toBe(cachedTexture);
    });

    it('should provide cache statistics', () => {
      const stats = assetLoader.getCacheStats();
      expect(stats).toBeDefined();
      expect(stats).toHaveProperty('memoryUsageMB');
      expect(stats).toHaveProperty('textureCount');
    });

    it('should check cache memory limit status', () => {
      const isNearLimit = assetLoader.isCacheNearLimit();
      expect(typeof isNearLimit).toBe('boolean');
    });

    it('should clear cache when requested', () => {
      mockCache.setTexture('test', new Texture({}), 1000);
      assetLoader.clearCache();
      expect(mockCache.getTexture('test')).toBeUndefined();
    });
  });

  describe('preloading functionality', () => {
    beforeEach(() => {
      assetLoader = new AssetLoader(mockAdvancedManifest, mockCache);
    });

    it('should preload only marked assets', async () => {
      // Mock successful loading
      (Assets.loadBundle as any).mockResolvedValue({
        'player': new Texture({})
      });
      (fetch as any).mockResolvedValue({
        ok: true,
        arrayBuffer: () => Promise.resolve(new ArrayBuffer(8))
      });
      mockAudioContext.decodeAudioData.mockResolvedValue({} as AudioBuffer);

      await assetLoader.preloadAssets();

      // Should only load preload assets (player texture, bgm sound, gameFont)
      expect(Assets.addBundle).toHaveBeenCalledTimes(1); // Only preload group
      expect(gameActions.updateAssetProgress).toHaveBeenCalledWith(100);
    });

    it('should throw error when preloading with simple manifest', async () => {
      const simpleLoader = new AssetLoader(mockSimpleManifest);
      
      await expect(simpleLoader.preloadAssets()).rejects.toThrow(
        'Preloading requires AssetManifest with preload configuration'
      );
    });
  });

  describe('cache integration', () => {
    beforeEach(() => {
      assetLoader = new AssetLoader(mockSimpleManifest, mockCache);
    });

    it('should use cached assets during loading', async () => {
      // Pre-cache a texture
      const cachedTexture = new Texture({});
      mockCache.setTexture('player', cachedTexture, 1000);

      // Mock loading for non-cached assets
      (Assets.loadBundle as any).mockResolvedValue({
        'enemy': new Texture({})
      });
      (fetch as any).mockResolvedValue({
        ok: true,
        arrayBuffer: () => Promise.resolve(new ArrayBuffer(8))
      });
      mockAudioContext.decodeAudioData.mockResolvedValue({} as AudioBuffer);

      await assetLoader.loadAssets();

      // Should have used cached texture
      expect(assetLoader.getTexture('player')).toBe(cachedTexture);
      
      // Should only load uncached texture
      expect(Assets.addBundle).toHaveBeenCalledWith(
        expect.stringMatching(/^textures_/),
        { 'enemy': '/assets/enemy.png' } // Only enemy, not player
      );
    });

    it('should handle cache miss gracefully', () => {
      const texture = assetLoader.getTexture('nonexistent');
      expect(texture).toBeUndefined();
    });
  });

  describe('error handling with cache', () => {
    beforeEach(() => {
      assetLoader = new AssetLoader(mockSimpleManifest, mockCache);
    });

    it('should not cache assets that failed to load', async () => {
      (Assets.loadBundle as any).mockRejectedValue(new Error('Load failed'));
      (Assets.load as any).mockRejectedValue(new Error('Individual load failed'));
      (fetch as any).mockRejectedValue(new Error('Fetch failed'));

      await assetLoader.loadAssets();

      // No assets should be cached due to failures
      expect(mockCache.getTexture('player')).toBeUndefined();
      expect(mockCache.getSound('bgm')).toBeUndefined();
    });
  });
});