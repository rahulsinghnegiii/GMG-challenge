import { describe, it, expect } from 'vitest';
import { createDemoAssetManifest, createFallbackAssetManifest } from '../demoAssetManifest';

describe('demoAssetManifest', () => {
  describe('createDemoAssetManifest', () => {
    it('should create a demo asset manifest with correct structure', () => {
      const manifest = createDemoAssetManifest();
      
      expect(manifest).toBeDefined();
      expect(typeof manifest.getCacheConfig).toBe('function');
      expect(typeof manifest.getAllAssets).toBe('function');
      expect(typeof manifest.getAssetsByPriority).toBe('function');
    });

    it('should have correct cache configuration', () => {
      const manifest = createDemoAssetManifest();
      const cacheConfig = manifest.getCacheConfig();
      
      expect(cacheConfig.maxMemoryMB).toBe(50);
      expect(cacheConfig.maxTextures).toBe(20);
      expect(cacheConfig.maxSounds).toBe(10);
      expect(cacheConfig.maxFonts).toBe(5);
      expect(cacheConfig.enableLRU).toBe(true);
    });

    it('should contain expected assets', () => {
      const manifest = createDemoAssetManifest();
      const allAssets = manifest.getAllAssets();
      
      // Check textures
      expect(allAssets.textures).toHaveProperty('symbolsStatic');
      expect(allAssets.textures).toHaveProperty('symbolsStaticData');
      expect(allAssets.textures).toHaveProperty('coin');
      expect(allAssets.textures).toHaveProperty('turboButton');
      
      // Check sounds
      expect(allAssets.sounds).toHaveProperty('backgroundMusic');
      expect(allAssets.sounds).toHaveProperty('collectSound');
      
      // Check fonts
      expect(allAssets.fonts).toHaveProperty('gameFont');
      expect(allAssets.fonts).toHaveProperty('titleFont');
    });

    it('should have correct asset priorities', () => {
      const manifest = createDemoAssetManifest();
      const prioritizedAssets = manifest.getAssetsByPriority();
      
      // High priority assets
      expect(prioritizedAssets.high.textures).toHaveProperty('symbolsStatic');
      expect(prioritizedAssets.high.fonts).toHaveProperty('gameFont');
      
      // Medium priority assets
      expect(prioritizedAssets.medium.textures).toHaveProperty('coin');
      expect(prioritizedAssets.medium.sounds).toHaveProperty('collectSound');
      
      // Low priority assets
      expect(prioritizedAssets.low.textures).toHaveProperty('turboButton');
      expect(prioritizedAssets.low.fonts).toHaveProperty('titleFont');
    });

    it('should have correct preload configuration', () => {
      const manifest = createDemoAssetManifest();
      const preloadAssets = manifest.getPreloadAssets();
      
      // Should include high priority preload assets
      expect(preloadAssets.textures).toHaveProperty('symbolsStatic');
      expect(preloadAssets.textures).toHaveProperty('symbolsStaticData');
      expect(preloadAssets.sounds).toHaveProperty('backgroundMusic');
      expect(preloadAssets.fonts).toHaveProperty('gameFont');
      
      // Should not include non-preload assets
      expect(preloadAssets.textures).not.toHaveProperty('coin');
      expect(preloadAssets.sounds).not.toHaveProperty('collectSound');
    });
  });

  describe('createFallbackAssetManifest', () => {
    it('should create a fallback manifest with minimal assets', () => {
      const manifest = createFallbackAssetManifest();
      
      expect(manifest).toBeDefined();
      expect(typeof manifest.getCacheConfig).toBe('function');
      expect(typeof manifest.getAllAssets).toBe('function');
    });

    it('should have reduced cache configuration', () => {
      const manifest = createFallbackAssetManifest();
      const cacheConfig = manifest.getCacheConfig();
      
      expect(cacheConfig.maxMemoryMB).toBe(10);
      expect(cacheConfig.maxTextures).toBe(5);
      expect(cacheConfig.maxSounds).toBe(2);
      expect(cacheConfig.maxFonts).toBe(2);
      expect(cacheConfig.enableLRU).toBe(true);
    });

    it('should contain only essential assets', () => {
      const manifest = createFallbackAssetManifest();
      const allAssets = manifest.getAllAssets();
      
      // Should have minimal essential assets
      expect(allAssets.textures).toHaveProperty('symbolsStatic');
      expect(allAssets.fonts).toHaveProperty('gameFont');
      
      // Should not have optional assets
      expect(allAssets.textures).not.toHaveProperty('coin');
      expect(allAssets.sounds).toEqual({});
    });

    it('should have all assets marked as high priority and preload', () => {
      const manifest = createFallbackAssetManifest();
      const prioritizedAssets = manifest.getAssetsByPriority();
      const preloadAssets = manifest.getPreloadAssets();
      
      // All assets should be high priority
      expect(Object.keys(prioritizedAssets.high.textures)).toContain('symbolsStatic');
      expect(Object.keys(prioritizedAssets.high.fonts)).toContain('gameFont');
      
      // All assets should be preload
      expect(Object.keys(preloadAssets.textures)).toContain('symbolsStatic');
      expect(Object.keys(preloadAssets.fonts)).toContain('gameFont');
    });
  });

  describe('asset URLs', () => {
    it('should have valid asset URLs', () => {
      const manifest = createDemoAssetManifest();
      const allAssets = manifest.getAllAssets();
      
      // Check that all URLs start with /assets/
      Object.values(allAssets.textures).forEach(asset => {
        expect(asset.url).toMatch(/^\/assets\//);
      });
      
      Object.values(allAssets.sounds).forEach(asset => {
        expect(asset.url).toMatch(/^\/assets\//);
      });
      
      Object.values(allAssets.fonts).forEach(asset => {
        expect(asset.url).toMatch(/^\/assets\//);
      });
    });

    it('should have reasonable size estimates', () => {
      const manifest = createDemoAssetManifest();
      const allAssets = manifest.getAllAssets();
      
      // Check that all assets have size estimates
      Object.values(allAssets.textures).forEach(asset => {
        expect(asset.size).toBeGreaterThan(0);
        expect(asset.size).toBeLessThan(1000000); // Less than 1MB
      });
      
      Object.values(allAssets.sounds).forEach(asset => {
        expect(asset.size).toBeGreaterThan(0);
        expect(asset.size).toBeLessThan(1000000); // Less than 1MB
      });
      
      Object.values(allAssets.fonts).forEach(asset => {
        expect(asset.size).toBeGreaterThan(0);
        expect(asset.size).toBeLessThan(200000); // Less than 200KB
      });
    });
  });
});