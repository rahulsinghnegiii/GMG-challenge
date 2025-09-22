<script lang="ts">
  import { onMount, onDestroy, createEventDispatcher } from 'svelte';
  import { GameApplication, type GameApplicationConfig } from '../game/GameApplication';
  import { BaseGameScene } from '../game/GameScene';
  import { gameState, gameActions } from '../stores/gameStore';
  import AudioControls from './AudioControls.svelte';
  import PerformancePanel from './PerformancePanel.svelte';
  import type { AudioManager } from '../game/AudioManager.js';
  import type { PerformanceMonitor } from '../game/PerformanceMonitor.js';
  import * as PIXI from 'pixi.js';

  // Props
  export let width: number = 800;
  export let height: number = 600;
  export let backgroundColor: number = 0x1099bb;
  export let antialias: boolean = true;
  export let resolution: number = window.devicePixelRatio || 1;
  export let autoResize: boolean = true;

  // Event dispatcher for component communication
  const dispatch = createEventDispatcher<{
    initialized: { gameApp: GameApplication };
    error: { error: Error };
    resize: { width: number; height: number };
    input: { type: string; event: any };
  }>();

  // Component state
  let canvasContainer: HTMLDivElement;
  let gameApp: GameApplication | null = null;
  let isInitialized = false;
  let resizeObserver: ResizeObserver | null = null;
  let currentGameScene: string | null = null;
  let audioManager: AudioManager | null = null;
  let performanceMonitor: PerformanceMonitor | null = null;
  let showPerformancePanel = false;

  // Debounce utility function
  function debounce<T extends (...args: any[]) => any>(func: T, delay: number): (...args: Parameters<T>) => void {
    let timeout: ReturnType<typeof setTimeout> | undefined;
    return function(this: ThisParameterType<T>, ...args: Parameters<T>): void {
      const context = this;
      clearTimeout(timeout);
      timeout = setTimeout(() => func.apply(context, args), delay);
    };
  }

  // Debounced version of handleResize
  const debouncedHandleResize = debounce((newWidth: number, newHeight: number) => {
    if (!gameApp || !isInitialized) return;

    // Update component props
    width = newWidth;
    height = newHeight;

    // Resize the game application
    gameApp.resize(newWidth, newHeight);
    
    dispatch('resize', { width: newWidth, height: newHeight });
  }, 100); // Debounce by 100ms

  // Reactive statements
  $: config = {
    width,
    height,
    backgroundColor,
    antialias,
    resolution
  } as GameApplicationConfig;

  onMount(async () => {
    try {
      console.log('GameCanvas mounting...');

      // Check for SES lockdown extension conflicts and add defensive measures
      if (typeof window !== 'undefined') {
        // Detect SES lockdown extension
        const scripts = document.querySelectorAll('script[src*="lockdown"]');
        if (scripts.length > 0) {
          console.warn('SES lockdown extension detected. Adding compatibility measures.');

          // Add defensive error handling
          window.addEventListener('error', (event) => {
            if (event.message && event.message.includes('SES_UNCAUGHT_EXCEPTION')) {
              console.warn('SES lockdown error intercepted:', event.message);
              event.preventDefault();
              return false;
            }
          });
        }
      }

      await initializeGame();
      setupResizeHandling();
      setupScenes();
      setupKeyboardShortcuts();
      console.log('GameCanvas mounted successfully');
    } catch (error) {
      console.error('Failed to initialize GameCanvas:', error);
      dispatch('error', { error: error as Error });
    }
  });

  // React to game state changes for scene switching
  $: if (gameApp && isInitialized) {
    handleGameStateChange($gameState.currentScreen);
  }

  onDestroy(() => {
    cleanup();
  });

  async function initializeGame(): Promise<void> {
    if (!canvasContainer) {
      throw new Error('Canvas container not found');
    }

    console.log('initializeGame: Creating GameApplication instance...'); // Debug log
    // Create GameApplication instance
    gameApp = new GameApplication(config);

    console.log('initializeGame: GameApplication instance created:', gameApp); // Debug log
    // Initialize the game application
    await gameApp.initialize();

    // Get the canvas and append it to our container
    const canvas = gameApp.getCanvas();
    if (canvas) {
      canvasContainer.appendChild(canvas);
      
      // Apply CSS styles for responsive behavior
      canvas.style.display = 'block';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.objectFit = 'contain';
    }

    isInitialized = true;
    
    // Set up input event forwarding to parent component
    setupInputEventForwarding();
    
    dispatch('initialized', { gameApp });
  }

  function setupResizeHandling(): void {
    if (!autoResize || !canvasContainer) return;

    // Use ResizeObserver for efficient resize handling
    resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: newWidth, height: newHeight } = entry.contentRect;
        handleResize(newWidth, newHeight);
      }
    });

    resizeObserver.observe(canvasContainer);

    // Also listen to window resize as fallback
    window.addEventListener('resize', handleWindowResize);
  }

  function handleWindowResize(): void {
    if (canvasContainer) {
      const rect = canvasContainer.getBoundingClientRect();
      debouncedHandleResize(rect.width, rect.height);
    }
  }

  function handleResize(newWidth: number, newHeight: number): void {
    debouncedHandleResize(newWidth, newHeight);
  }

  function setupKeyboardShortcuts(): void {
    function handleKeyDown(event: KeyboardEvent) {
      // Toggle performance panel with F3
      if (event.key === 'F3') {
        event.preventDefault();
        showPerformancePanel = !showPerformancePanel;
      }
    }

    window.addEventListener('keydown', handleKeyDown);
  }

  function cleanup(): void {
    // Remove resize listeners
    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver = null;
    }
    window.removeEventListener('resize', handleWindowResize);

    // Destroy game application
    if (gameApp) {
      gameApp.destroy();
      gameApp = null;
    }

    isInitialized = false;
  }

  // Public methods that can be called from parent components
  export function getGameApplication(): GameApplication | null {
    return gameApp;
  }

  export function pause(): void {
    if (gameApp && isInitialized) {
      gameApp.pause();
    }
  }

  export function resume(): void {
    if (gameApp && isInitialized) {
      gameApp.resume();
    }
  }

  export function getFPS(): number {
    return gameApp?.getFPS() || 0;
  }

  function setupInputEventForwarding(): void {
    if (!gameApp) return;

    // Forward input events to parent component for additional handling
    const inputTypes = ['keydown', 'keyup', 'mousedown', 'mouseup', 'mousemove', 'touchstart', 'touchend', 'touchmove'];
    
    inputTypes.forEach(type => {
      gameApp.inputManager.addEventListener(type, (inputEvent) => {
        // Update game state with input information
        updateInputState(type, inputEvent);
        
        // Forward to parent component
        dispatch('input', { type, event: inputEvent });
      });
    });
  }

  function updateInputState(type: string, inputEvent: any): void {
    const currentInputState = $gameState.playerData.inputState;
    
    if (type === 'keydown' || type === 'keyup') {
      const isPressed = type === 'keydown';
      const key = inputEvent.code || inputEvent.key;
      
      gameActions.updateInputState({
        keys: {
          ...currentInputState.keys,
          [key]: isPressed
        }
      });
    } else if (type.startsWith('mouse')) {
      const isPressed = type === 'mousedown';
      
      gameActions.updateInputState({
        mouse: {
          x: inputEvent.clientX || inputEvent.x || 0,
          y: inputEvent.clientY || inputEvent.y || 0,
          pressed: type === 'mousedown' ? true : type === 'mouseup' ? false : currentInputState.mouse.pressed
        }
      });
    }
  }

  async function setupScenes(): Promise<void> {
    if (!gameApp) return;

    try {
      console.log('setupScenes: Setting up game scenes...'); // Debug log
      
      // Import scene classes
      const { TitleScene } = await import('../game/scenes/TitleScene');
      const { MainGameScene } = await import('../game/scenes/MainGameScene');
      const { WinScene } = await import('../game/scenes/WinScene');
      const { DemoAssetManager } = await import('../game/demoAssetManager');
      
      // Create asset manager
      const assetManager = new DemoAssetManager();
      await assetManager.initialize();

      // Get audio manager for controls
      audioManager = assetManager.getAudioManager();

      // Get performance monitor
      performanceMonitor = gameApp.performanceMonitor;

      console.log('setupScenes: gameApp instance:', gameApp); // Debug log
      console.log('setupScenes: gameApp.sceneManager instance:', gameApp.sceneManager); // Debug log
      
      // Create and register scenes
      const titleScene = new TitleScene(assetManager);
      const mainGameScene = new MainGameScene(assetManager);
      const winScene = new WinScene(assetManager);
      
      gameApp.sceneManager.addScene('title', titleScene);
      gameApp.sceneManager.addScene('playing', mainGameScene);
      gameApp.sceneManager.addScene('win', winScene);
      
      console.log('Game scenes setup completed');
    } catch (error) {
      console.error('Failed to setup scenes:', error);
      throw error;
    }
  }

  async function handleGameStateChange(newScreen: string): Promise<void> {
    if (!gameApp || !isInitialized) return;

    try {
      console.log(`Game state changed to: ${newScreen}`);
      
      // Handle scene switching
      if (newScreen === 'title' && gameApp.sceneManager.hasScene('title')) {
        await gameApp.sceneManager.switchScene('title');
        currentGameScene = 'title';
      } else if (newScreen === 'playing' && gameApp.sceneManager.hasScene('playing')) {
        await gameApp.sceneManager.switchScene('playing');
        currentGameScene = 'playing';
        gameApp.resume(); // Ensure game is running
      } else if (newScreen === 'win' && gameApp.sceneManager.hasScene('win')) {
        await gameApp.sceneManager.switchScene('win');
        currentGameScene = 'win';
      }
      
      // Handle pause/resume
      if (newScreen === 'paused') {
        gameApp.pause();
      } else if (newScreen === 'playing' && gameApp.app.ticker.started === false) {
        gameApp.resume();
      }

    } catch (error) {
      console.error('Failed to handle game state change:', error);
    }
  }

  export function getInputManager() {
    return gameApp?.inputManager || null;
  }

  export function getSceneManager() {
    return gameApp?.sceneManager || null;
  }

  export function getCurrentScene() {
    return gameApp?.sceneManager.getCurrentScene() || null;
  }

  // Reactive updates when props change
  $: if (gameApp && isInitialized) {
    // Handle config changes
    if (width !== gameApp.app.renderer.width || height !== gameApp.app.renderer.height) {
      gameApp.resize(width, height);
    }
  }
</script>

<div
  bind:this={canvasContainer}
  class="game-canvas-container"
  class:initialized={isInitialized}
  style="width: {width}px; height: {height}px;"
>
  {#if !isInitialized}
    <div class="loading-placeholder">
      <slot name="loading">
        <p>Initializing game...</p>
      </slot>
    </div>
  {/if}
</div>

<!-- Audio Controls -->
{#if isInitialized && audioManager}
  <AudioControls {audioManager} />
{/if}

<!-- Performance Panel -->
{#if isInitialized && performanceMonitor}
  <PerformancePanel {performanceMonitor} bind:visible={showPerformancePanel} />
{/if}

<style>
  .game-canvas-container {
    position: relative;
    overflow: hidden;
    background-color: #000;
    border-radius: 4px;
  }

  .game-canvas-container.initialized {
    background-color: transparent;
  }

  .loading-placeholder {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: #1a1a1a;
    color: white;
    font-family: Arial, sans-serif;
  }

  .loading-placeholder p {
    margin: 0;
    font-size: 16px;
  }

  /* Ensure the canvas is responsive */
  :global(.game-canvas-container canvas) {
    max-width: 100%;
    max-height: 100%;
    image-rendering: pixelated; /* For pixel art games */
    image-rendering: -moz-crisp-edges;
    image-rendering: crisp-edges;
  }
</style>