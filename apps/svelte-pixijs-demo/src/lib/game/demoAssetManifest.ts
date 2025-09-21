import { AssetManifest, type AssetManifestConfig } from './AssetManifest.js';

/**
 * Demo asset manifest for the Svelte + PixiJS game demo
 * Contains a basic set of assets for demonstration purposes
 * 
 * Asset Types:
 * 1. Existing sprite assets (coins, symbols, UI elements)
 * 2. Programmatic assets created via DemoAssets class (player, collectibles, particles)
 * 3. Web Audio API generated sounds via DemoSounds class (collect, win, move effects)
 * 4. Bitmap fonts for UI text rendering
 */
export function createDemoAssetManifest(): AssetManifest {
  const manifestConfig: AssetManifestConfig = {
    textures: {
      // High priority - essential for initial gameplay (existing assets)
      'symbolsStatic': {
        url: '/assets/sprites/symbolsStatic/symbolsStatic.png',
        priority: 'high',
        preload: true,
        size: 200000 // ~200KB estimated for sprite sheet
      },
      'symbolsStaticData': {
        url: '/assets/sprites/symbolsStatic/symbolsStatic.json',
        priority: 'high',
        preload: true,
        size: 10000 // ~10KB estimated for JSON data
      },
      
      // High priority - demo game sprites (existing coin asset)
      'coin': {
        url: '/assets/sprites/coin/SD2_Coin.png',
        priority: 'high',
        preload: true,
        size: 50000 // ~50KB estimated
      },
      'coinData': {
        url: '/assets/sprites/coin/SD2_Coin.json',
        priority: 'high',
        preload: true,
        size: 5000 // ~5KB estimated for JSON data
      },
      
      // Medium priority - UI elements
      'turboButton': {
        url: '/assets/sprites/uiSlotsAssetsBespoke/turbo_active.png',
        priority: 'medium',
        preload: false,
        size: 25000 // ~25KB estimated
      },
      'autospinButton': {
        url: '/assets/sprites/uiSlotsAssetsBespoke/autospin_active.png',
        priority: 'medium',
        preload: false,
        size: 25000 // ~25KB estimated
      },
      
      // Low priority - additional effects
      'winSmall': {
        url: '/assets/sprites/winSmall/MM_Localisation_winsmall.png',
        priority: 'low',
        preload: false,
        size: 30000 // ~30KB estimated
      },
      'winSmallData': {
        url: '/assets/sprites/winSmall/MM_Localisation_winsmall.json',
        priority: 'low',
        preload: false,
        size: 5000 // ~5KB estimated for JSON data
      }
    },
    
    sounds: {
      // High priority - essential audio (using existing sound files)
      'gameAudio': {
        url: '/assets/audio/sounds.mp3',
        priority: 'high',
        preload: true,
        size: 500000 // ~500KB estimated
      },
      
      // Medium priority - alternative audio formats for compatibility
      'gameAudioOgg': {
        url: '/assets/audio/sounds.ogg',
        priority: 'medium',
        preload: false,
        size: 400000 // ~400KB estimated
      },
      'gameAudioM4a': {
        url: '/assets/audio/sounds.m4a',
        priority: 'medium',
        preload: false,
        size: 450000 // ~450KB estimated
      },
      
      // Note: Demo will also use programmatic Web Audio API sounds for gameplay effects
      // These don't need to be loaded as assets since they're generated in real-time
    },
    
    fonts: {
      // Note: For now, we'll skip bitmap fonts to avoid browser font sanitizer issues
      // The game will use default web fonts instead
      // TODO: Implement proper PixiJS bitmap font loading in a future update
    }
  };

  // Create manifest with cache configuration optimized for demo
  return new AssetManifest(manifestConfig, {
    maxMemoryMB: 50,      // 50MB cache limit for demo
    maxTextures: 20,      // Max 20 textures in cache
    maxSounds: 10,        // Max 10 sounds in cache
    maxFonts: 5,          // Max 5 fonts in cache
    enableLRU: true       // Enable LRU eviction
  });
}

/**
 * Create a simple fallback manifest with minimal assets
 * Used when the full manifest fails to load
 */
export function createFallbackAssetManifest(): AssetManifest {
  const fallbackConfig: AssetManifestConfig = {
    textures: {
      // Minimal essential textures for basic functionality
      'coin': {
        url: '/assets/sprites/coin/SD2_Coin.png',
        priority: 'high',
        preload: true,
        size: 50000
      },
      'coinData': {
        url: '/assets/sprites/coin/SD2_Coin.json',
        priority: 'high',
        preload: true,
        size: 5000
      }
    },
    sounds: {
      // Single audio file for fallback
      'gameAudio': {
        url: '/assets/audio/sounds.mp3',
        priority: 'high',
        preload: true,
        size: 500000
      }
    },
    fonts: {
      // No fonts in fallback to avoid loading issues
    }
  };

  return new AssetManifest(fallbackConfig, {
    maxMemoryMB: 10,
    maxTextures: 5,
    maxSounds: 2,
    maxFonts: 2,
    enableLRU: true
  });
}