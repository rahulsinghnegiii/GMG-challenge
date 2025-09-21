import { describe, it, expect } from 'vitest';
import { createDemoAssetManifest, createFallbackAssetManifest } from '../demoAssetManifest';

describe('AssetLoader Integration with Demo Manifest', () => {
  it('should create compatible manifests for AssetLoader', () => {
    const demoManifest = createDemoAssetManifest();
    const fallbackManifest = createFallbackAssetManifest();
    
    // Both should be AssetManifest instances
    expect(demoManifest).toBeDefined();
    expect(fallbackManifest).toBeDefined();
    
    // Should have required methods for AssetLoader
    expect(typeof demoManifest.getCacheConfig).toBe('function');
    expect(typeof demoManifest.getAllAssets).toBe('function');
    expect(typeof demoManifest.getAssetsByPriority).toBe('function');
    expect(typeof demoManifest.getPreloadAssets).toBe('function');
    
    expect(typeof fallbackManifest.getCacheConfig).toBe('function');
    expect(typeof fallbackManifest.getAllAssets).toBe('function');
    expect(typeof fallbackManifest.getAssetsByPriority).toBe('function');
    expect(typeof fallbackManifest.getPreloadAssets).toBe('function');
  });

  it('should provide valid asset configurations', () => {
    const demoManifest = createDemoAssetManifest();
    const allAssets = demoManifest.getAllAssets();
    
    // Verify asset structure matches AssetLoader expectations
    expect(allAssets).toHaveProperty('textures');
    expect(allAssets).toHaveProperty('sounds');
    expect(allAssets).toHaveProperty('fonts');
    
    // Each asset should have required properties
    Object.values(allAssets.textures).forEach(asset => {
      expect(asset).toHaveProperty('url');
      expect(asset).toHaveProperty('priority');
      expect(asset).toHaveProperty('preload');
      expect(asset).toHaveProperty('size');
      expect(typeof asset.url).toBe('string');
      expect(['high', 'medium', 'low']).toContain(asset.priority);
      expect(typeof asset.preload).toBe('boolean');
      expect(typeof asset.size).toBe('number');
    });
  });

  it('should have reasonable asset counts for loading', () => {
    const demoManifest = createDemoAssetManifest();
    const fallbackManifest = createFallbackAssetManifest();
    
    const demoAssets = demoManifest.getAllAssets();
    const fallbackAssets = fallbackManifest.getAllAssets();
    
    // Demo should have more assets than fallback
    const demoCount = Object.keys(demoAssets.textures).length + 
                     Object.keys(demoAssets.sounds).length + 
                     Object.keys(demoAssets.fonts).length;
    
    const fallbackCount = Object.keys(fallbackAssets.textures).length + 
                         Object.keys(fallbackAssets.sounds).length + 
                         Object.keys(fallbackAssets.fonts).length;
    
    expect(demoCount).toBeGreaterThan(fallbackCount);
    expect(fallbackCount).toBeGreaterThan(0); // Should have at least some assets
  });

  it('should have valid cache configurations', () => {
    const demoManifest = createDemoAssetManifest();
    const fallbackManifest = createFallbackAssetManifest();
    
    const demoCacheConfig = demoManifest.getCacheConfig();
    const fallbackCacheConfig = fallbackManifest.getCacheConfig();
    
    // Both should have valid cache configs
    expect(demoCacheConfig.maxMemoryMB).toBeGreaterThan(0);
    expect(demoCacheConfig.maxTextures).toBeGreaterThan(0);
    expect(demoCacheConfig.maxSounds).toBeGreaterThan(0);
    expect(demoCacheConfig.maxFonts).toBeGreaterThan(0);
    expect(typeof demoCacheConfig.enableLRU).toBe('boolean');
    
    expect(fallbackCacheConfig.maxMemoryMB).toBeGreaterThan(0);
    expect(fallbackCacheConfig.maxTextures).toBeGreaterThan(0);
    expect(fallbackCacheConfig.maxSounds).toBeGreaterThan(0);
    expect(fallbackCacheConfig.maxFonts).toBeGreaterThan(0);
    expect(typeof fallbackCacheConfig.enableLRU).toBe('boolean');
    
    // Fallback should have smaller limits
    expect(fallbackCacheConfig.maxMemoryMB).toBeLessThanOrEqual(demoCacheConfig.maxMemoryMB);
    expect(fallbackCacheConfig.maxTextures).toBeLessThanOrEqual(demoCacheConfig.maxTextures);
  });

  it('should prioritize critical assets correctly', () => {
    const demoManifest = createDemoAssetManifest();
    const prioritizedAssets = demoManifest.getAssetsByPriority();
    const preloadAssets = demoManifest.getPreloadAssets();
    
    // High priority assets should include critical game assets
    expect(prioritizedAssets.high.textures).toHaveProperty('symbolsStatic');
    expect(prioritizedAssets.high.fonts).toHaveProperty('gameFont');
    
    // Preload assets should include essential assets
    expect(preloadAssets.textures).toHaveProperty('symbolsStatic');
    expect(preloadAssets.fonts).toHaveProperty('gameFont');
    
    // Critical assets should be both high priority and preload
    expect(prioritizedAssets.high.textures.symbolsStatic).toBeDefined();
    expect(preloadAssets.textures.symbolsStatic).toBeDefined();
  });

  it('should have fallback manifest with only essential assets', () => {
    const fallbackManifest = createFallbackAssetManifest();
    const allAssets = fallbackManifest.getAllAssets();
    const prioritizedAssets = fallbackManifest.getAssetsByPriority();
    
    // Should have minimal essential assets
    expect(Object.keys(allAssets.textures).length).toBeGreaterThan(0);
    expect(Object.keys(allAssets.fonts).length).toBeGreaterThan(0);
    
    // All assets should be high priority in fallback
    const highPriorityCount = Object.keys(prioritizedAssets.high.textures).length + 
                             Object.keys(prioritizedAssets.high.sounds).length + 
                             Object.keys(prioritizedAssets.high.fonts).length;
    
    const totalCount = Object.keys(allAssets.textures).length + 
                      Object.keys(allAssets.sounds).length + 
                      Object.keys(allAssets.fonts).length;
    
    expect(highPriorityCount).toBe(totalCount);
  });
});