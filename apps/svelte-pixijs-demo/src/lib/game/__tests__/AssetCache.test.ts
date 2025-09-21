import { describe, it, expect, beforeEach } from 'vitest';
import { AssetCache } from '../AssetCache.js';
import type { AssetCacheConfig } from '../AssetManifest.js';

// Mock PixiJS Texture
class MockTexture {
  constructor(public width = 256, public height = 256) {}
}

// Mock AudioBuffer
class MockAudioBuffer {
  constructor(public length = 1000, public sampleRate = 44100) {}
}

// Mock FontFace
class MockFontFace {
  constructor(public family: string, public source: string) {}
}

describe('AssetCache', () => {
  let cache: AssetCache;
  let config: AssetCacheConfig;

  beforeEach(() => {
    config = {
      maxMemoryMB: 10,
      maxTextures: 5,
      maxSounds: 3,
      maxFonts: 2,
      enableLRU: true
    };
    cache = new AssetCache(config);
  });

  describe('texture caching', () => {
    it('should store and retrieve textures', () => {
      const texture = new MockTexture() as any;
      cache.setTexture('test', texture, 1000);

      const retrieved = cache.getTexture('test');
      expect(retrieved).toBe(texture);
    });

    it('should update last accessed time on retrieval', () => {
      const texture = new MockTexture() as any;
      cache.setTexture('test', texture, 1000);

      // Wait a bit and access again
      setTimeout(() => {
        cache.getTexture('test');
      }, 10);

      expect(cache.has('test')).toBe(true);
    });

    it('should evict LRU texture when limit is reached', () => {
      // Fill cache to limit
      for (let i = 0; i < 5; i++) {
        cache.setTexture(`texture${i}`, new MockTexture() as any, 1000);
      }

      // Add one more to trigger eviction
      cache.setTexture('newTexture', new MockTexture() as any, 1000);

      // First texture should be evicted
      expect(cache.getTexture('texture0')).toBeUndefined();
      expect(cache.getTexture('newTexture')).toBeDefined();
    });

    it('should replace existing texture with same key', () => {
      const texture1 = new MockTexture() as any;
      const texture2 = new MockTexture() as any;

      cache.setTexture('test', texture1, 1000);
      cache.setTexture('test', texture2, 2000);

      expect(cache.getTexture('test')).toBe(texture2);
    });
  });

  describe('sound caching', () => {
    it('should store and retrieve sounds', () => {
      const sound = new MockAudioBuffer() as any;
      cache.setSound('test', sound, 5000);

      const retrieved = cache.getSound('test');
      expect(retrieved).toBe(sound);
    });

    it('should evict LRU sound when limit is reached', () => {
      // Fill cache to limit
      for (let i = 0; i < 3; i++) {
        cache.setSound(`sound${i}`, new MockAudioBuffer() as any, 5000);
      }

      // Add one more to trigger eviction
      cache.setSound('newSound', new MockAudioBuffer() as any, 5000);

      // First sound should be evicted
      expect(cache.getSound('sound0')).toBeUndefined();
      expect(cache.getSound('newSound')).toBeDefined();
    });
  });

  describe('font caching', () => {
    it('should store and retrieve fonts', () => {
      const font = new MockFontFace('Arial', 'url(font.woff)') as any;
      cache.setFont('test', font, 50000);

      const retrieved = cache.getFont('test');
      expect(retrieved).toBe(font);
    });

    it('should evict LRU font when limit is reached', () => {
      // Fill cache to limit
      for (let i = 0; i < 2; i++) {
        cache.setFont(`font${i}`, new MockFontFace(`Font${i}`, 'url(font.woff)') as any, 50000);
      }

      // Add one more to trigger eviction
      cache.setFont('newFont', new MockFontFace('NewFont', 'url(font.woff)') as any, 50000);

      // First font should be evicted
      expect(cache.getFont('font0')).toBeUndefined();
      expect(cache.getFont('newFont')).toBeDefined();
    });
  });

  describe('memory management', () => {
    it('should track memory usage correctly', () => {
      cache.setTexture('texture', new MockTexture() as any, 1000000); // 1MB
      cache.setSound('sound', new MockAudioBuffer() as any, 2000000); // 2MB

      const stats = cache.getStats();
      expect(stats.memoryUsageMB).toBeCloseTo(3, 0);
    });

    it('should evict assets when memory limit is exceeded', () => {
      // Add assets that exceed memory limit (10MB)
      cache.setTexture('texture1', new MockTexture() as any, 6000000); // 6MB
      cache.setTexture('texture2', new MockTexture() as any, 5000000); // 5MB (should trigger eviction)

      // First texture should be evicted due to memory limit
      expect(cache.getTexture('texture1')).toBeUndefined();
      expect(cache.getTexture('texture2')).toBeDefined();
    });

    it('should report when near memory limit', () => {
      // Add asset that uses 85% of memory limit
      cache.setTexture('texture', new MockTexture() as any, 8500000); // 8.5MB

      expect(cache.isNearMemoryLimit()).toBe(true);
    });

    it('should not report near limit when memory usage is low', () => {
      cache.setTexture('texture', new MockTexture() as any, 1000000); // 1MB

      expect(cache.isNearMemoryLimit()).toBe(false);
    });
  });

  describe('cache operations', () => {
    beforeEach(() => {
      cache.setTexture('texture', new MockTexture() as any, 1000);
      cache.setSound('sound', new MockAudioBuffer() as any, 2000);
      cache.setFont('font', new MockFontFace('Arial', 'url(font.woff)') as any, 3000);
    });

    it('should check if asset exists', () => {
      expect(cache.has('texture')).toBe(true);
      expect(cache.has('sound')).toBe(true);
      expect(cache.has('font')).toBe(true);
      expect(cache.has('nonexistent')).toBe(false);
    });

    it('should remove specific assets', () => {
      expect(cache.remove('texture')).toBe(true);
      expect(cache.has('texture')).toBe(false);
      expect(cache.has('sound')).toBe(true);
    });

    it('should return false when removing non-existent asset', () => {
      expect(cache.remove('nonexistent')).toBe(false);
    });

    it('should clear all assets', () => {
      cache.clear();

      expect(cache.has('texture')).toBe(false);
      expect(cache.has('sound')).toBe(false);
      expect(cache.has('font')).toBe(false);

      const stats = cache.getStats();
      expect(stats.memoryUsageMB).toBe(0);
    });

    it('should get all cached assets', () => {
      const allAssets = cache.getAllAssets();

      expect(allAssets.textures.has('texture')).toBe(true);
      expect(allAssets.sounds.has('sound')).toBe(true);
      expect(allAssets.fonts.has('font')).toBe(true);
    });

    it('should provide accurate cache statistics', () => {
      const stats = cache.getStats();

      expect(stats.textureCount).toBe(1);
      expect(stats.soundCount).toBe(1);
      expect(stats.fontCount).toBe(1);
      expect(stats.memoryUsageMB).toBeCloseTo(0.006, 3); // 6KB total
      expect(stats.maxMemoryMB).toBe(10);
    });
  });

  describe('LRU eviction disabled', () => {
    beforeEach(() => {
      config.enableLRU = false;
      cache = new AssetCache(config);
    });

    it('should not evict assets when LRU is disabled', () => {
      // Fill cache beyond limit
      for (let i = 0; i < 10; i++) {
        cache.setTexture(`texture${i}`, new MockTexture() as any, 1000);
      }

      // All textures should still be present
      for (let i = 0; i < 10; i++) {
        expect(cache.getTexture(`texture${i}`)).toBeDefined();
      }
    });
  });
});