<script lang="ts">
  import { onMount } from 'svelte';
  import { gameActions, assetState } from '$lib/stores/gameStore';
  import { AssetLoader } from '$lib/game/AssetLoader';
  import { AssetCache } from '$lib/game/AssetCache';
  import { createDemoAssetManifest, createFallbackAssetManifest } from '$lib/game/demoAssetManifest';
  
  let progress = 0;
  let currentAsset = '';
  let errorMessage = '';
  let isRetrying = false;
  let retryCount = 0;
  const maxRetries = 2;
  
  // Subscribe to asset state for reactive updates
  $: progress = $assetState.progress;
  
  onMount(() => {
    console.log('LoadingScreen mounted');
    loadAssets();
  });
  
  const loadAssets = async () => {
    try {
      console.log('Starting asset loading...');
      errorMessage = '';
      isRetrying = false;
      
      // Create asset manifest and cache
      const manifest = createDemoAssetManifest();
      const cache = new AssetCache(manifest.getCacheConfig());
      const assetLoader = new AssetLoader(manifest, cache);
      
      // Start loading assets
      await assetLoader.loadAssets();
      
      // Check for any loading errors
      const errors = assetLoader.getErrors();
      if (errors.length > 0) {
        console.warn('Some assets failed to load:', errors);
        
        // If critical assets failed, show error
        const criticalErrors = errors.filter(error => 
          error.asset === 'symbolsStatic' || error.asset === 'gameFont'
        );
        
        if (criticalErrors.length > 0) {
          throw new Error(`Critical assets failed to load: ${criticalErrors.map(e => e.asset).join(', ')}`);
        }
      }
      
      console.log('Asset loading complete, switching to title screen');
      gameActions.setAssetsLoaded(true);
      gameActions.setScreen('title');
      
    } catch (error) {
      console.error('Error during asset loading:', error);
      handleLoadingError(error as Error);
    }
  };
  
  const handleLoadingError = async (error: Error) => {
    retryCount++;
    errorMessage = `Loading failed: ${error.message}`;
    
    if (retryCount <= maxRetries) {
      console.log(`Retrying asset loading (attempt ${retryCount}/${maxRetries})...`);
      isRetrying = true;
      
      // Wait a bit before retrying
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      if (retryCount === maxRetries) {
        // Last retry - use fallback manifest
        console.log('Using fallback asset manifest for final retry...');
        try {
          const fallbackManifest = createFallbackAssetManifest();
          const cache = new AssetCache(fallbackManifest.getCacheConfig());
          const assetLoader = new AssetLoader(fallbackManifest, cache);
          
          await assetLoader.loadAssets();
          
          console.log('Fallback asset loading complete');
          gameActions.setAssetsLoaded(true);
          gameActions.setScreen('title');
          return;
        } catch (fallbackError) {
          console.error('Fallback loading also failed:', fallbackError);
          errorMessage = 'Unable to load game assets. Please refresh the page.';
          return;
        }
      }
      
      // Regular retry
      await loadAssets();
    } else {
      errorMessage = 'Failed to load assets after multiple attempts. Please refresh the page.';
    }
  };
  
  const handleRetry = () => {
    retryCount = 0;
    loadAssets();
  };
</script>

<div class="loading-screen">
  <div class="loading-content">
    <h1>Svelte + PixiJS Demo</h1>
    
    {#if errorMessage}
      <div class="error-message">
        <p class="error-text">{errorMessage}</p>
        {#if retryCount < maxRetries}
          <button class="retry-button" on:click={handleRetry}>
            Retry Loading
          </button>
        {/if}
      </div>
    {:else}
      <div class="loading-bar">
        <div class="loading-progress" style="width: {progress}%"></div>
      </div>
      
      <p class="loading-text">
        {#if isRetrying}
          Retrying... {Math.round(progress)}%
        {:else if currentAsset}
          Loading {currentAsset}... {Math.round(progress)}%
        {:else}
          Loading... {Math.round(progress)}%
        {/if}
      </p>
      
      {#if isRetrying}
        <p class="retry-info">Attempting to reload assets...</p>
      {/if}
    {/if}
  </div>
</div>

<style>
  .loading-screen {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: linear-gradient(135deg, #1a1a2e, #16213e);
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
  }
  
  .loading-content {
    text-align: center;
    max-width: 400px;
    padding: 2rem;
  }
  
  h1 {
    font-size: 2.5rem;
    margin-bottom: 2rem;
    background: linear-gradient(45deg, #ff6b6b, #4ecdc4);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }
  
  .loading-bar {
    width: 100%;
    height: 8px;
    background: rgba(255, 255, 255, 0.2);
    border-radius: 4px;
    overflow: hidden;
    margin: 1rem 0;
  }
  
  .loading-progress {
    height: 100%;
    background: linear-gradient(90deg, #ff6b6b, #4ecdc4);
    border-radius: 4px;
    transition: width 0.3s ease;
  }
  
  .loading-text {
    font-size: 1.2rem;
    opacity: 0.8;
    margin-bottom: 0.5rem;
  }
  
  .retry-info {
    font-size: 1rem;
    opacity: 0.6;
    font-style: italic;
  }
  
  .error-message {
    background: rgba(255, 107, 107, 0.1);
    border: 1px solid rgba(255, 107, 107, 0.3);
    border-radius: 8px;
    padding: 1.5rem;
    margin: 1rem 0;
  }
  
  .error-text {
    color: #ff6b6b;
    font-size: 1.1rem;
    margin-bottom: 1rem;
  }
  
  .retry-button {
    background: linear-gradient(45deg, #ff6b6b, #4ecdc4);
    color: white;
    border: none;
    padding: 0.75rem 1.5rem;
    border-radius: 6px;
    font-size: 1rem;
    cursor: pointer;
    transition: transform 0.2s ease, box-shadow 0.2s ease;
  }
  
  .retry-button:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(255, 107, 107, 0.3);
  }
  
  .retry-button:active {
    transform: translateY(0);
  }
</style>