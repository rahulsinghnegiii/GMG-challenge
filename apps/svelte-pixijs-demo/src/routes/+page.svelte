<script lang="ts">
  import { onMount } from 'svelte';
  import { gameState, gameActions } from '$lib/stores/gameStore';
  import TitleScreen from '$lib/components/TitleScreen.svelte';
  import LoadingScreen from '$lib/components/LoadingScreen.svelte';
  import GameHUD from '$lib/components/GameHUD.svelte';
  import WinScreen from '$lib/components/WinScreen.svelte';
  import GameCanvas from '$lib/components/GameCanvas.svelte';

  // Reactive values from game state
  $: currentScreen = $gameState.currentScreen;

  let gameCanvasRef: GameCanvas;
  let canvasWidth = 800;
  let canvasHeight = 600;

  onMount(() => {
    console.log('Main page mounted with sophisticated components');
    
    // Handle window resize for responsive canvas
    updateCanvasSize();
    window.addEventListener('resize', updateCanvasSize);
    window.addEventListener('keydown', handleKeydown);
    
    return () => {
      window.removeEventListener('resize', updateCanvasSize);
      window.removeEventListener('keydown', handleKeydown);
    };
  });

  function updateCanvasSize() {
    // Calculate optimal canvas size based on viewport
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    
    // Maintain 4:3 aspect ratio while fitting in viewport
    const aspectRatio = 4 / 3;
    
    if (viewportWidth / viewportHeight > aspectRatio) {
      // Viewport is wider than our aspect ratio
      canvasHeight = Math.min(viewportHeight * 0.9, 600);
      canvasWidth = canvasHeight * aspectRatio;
    } else {
      // Viewport is taller than our aspect ratio
      canvasWidth = Math.min(viewportWidth * 0.9, 800);
      canvasHeight = canvasWidth / aspectRatio;
    }
  }

  function handleGameCanvasInitialized(event: CustomEvent) {
    console.log('GameCanvas initialized:', event.detail);
  }

  function handleGameCanvasError(event: CustomEvent) {
    console.error('GameCanvas error:', event.detail.error);
    // Could show an error screen or fallback
  }

  function handleGameCanvasInput(event: CustomEvent) {
    // Handle input events from GameCanvas if needed
    // This allows for additional input processing at the app level
  }

  // Debug function for testing win screen
  function debugWin() {
    if (currentScreen === 'playing') {
      // Update score to show achievement
      gameActions.updateScore(10000);
      gameActions.setScreen('win');
    }
  }

  // Simulate collecting 10 items to trigger win condition
  function simulateWinCondition() {
    // Simulate collecting 10 items
    for (let i = 1; i <= 10; i++) {
      setTimeout(() => {
        gameActions.updateScore(i * 1000);
        if (i === 10) {
          // Trigger win condition after collecting 10 items
          setTimeout(() => {
            gameActions.setScreen('win');
          }, 500);
        }
      }, i * 200);
    }
  }

  // Handle keyboard shortcuts at app level
  function handleKeydown(event: KeyboardEvent) {
    // Global keyboard shortcuts
    if (event.key === 'F11') {
      event.preventDefault();
      // Toggle fullscreen if needed
    }
    
    // Debug shortcuts for testing win condition
    if (event.key === 'F1' && currentScreen === 'playing') {
      debugWin();
    }
    
    // Simulate win condition (collect 10 items)
    if (event.key === 'F2' && currentScreen === 'playing') {
      simulateWinCondition();
    }
  }
</script>

<svelte:head>
  <title>Svelte + PixiJS Game Demo</title>
  <meta name="description" content="A demo showcasing Svelte and PixiJS integration" />
</svelte:head>

<main>
  <!-- Loading Screen -->
  {#if currentScreen === 'loading'}
    <LoadingScreen />
  
  <!-- Title Screen -->
  {:else if currentScreen === 'title'}
    <TitleScreen />
  
  <!-- Playing Screen with GameCanvas and HUD -->
  {:else if currentScreen === 'playing'}
    <div class="game-container">
      <GameCanvas 
        bind:this={gameCanvasRef}
        width={canvasWidth}
        height={canvasHeight}
        backgroundColor={0x1a1a2e}
        antialias={true}
        autoResize={true}
        on:initialized={handleGameCanvasInitialized}
        on:error={handleGameCanvasError}
        on:input={handleGameCanvasInput}
      />
      <GameHUD />
    </div>
  
  <!-- Paused Screen -->
  {:else if currentScreen === 'paused'}
    <div class="game-container">
      <GameCanvas 
        bind:this={gameCanvasRef}
        width={canvasWidth}
        height={canvasHeight}
        backgroundColor={0x1a1a2e}
        antialias={true}
        autoResize={true}
        on:initialized={handleGameCanvasInitialized}
        on:error={handleGameCanvasError}
        on:input={handleGameCanvasInput}
      />
      <GameHUD />
      <div class="pause-overlay">
        <div class="pause-content">
          <h2>Game Paused</h2>
          <p>Press ESC to resume</p>
          <button on:click={() => gameActions.setScreen('playing')}>Resume</button>
          <button on:click={() => gameActions.setScreen('title')}>Main Menu</button>
        </div>
      </div>
    </div>
  
  <!-- Win Screen -->
  {:else if currentScreen === 'win'}
    <WinScreen />
  
  <!-- Lose Screen -->
  {:else if currentScreen === 'lose'}
    <div class="lose-screen">
      <div class="lose-content">
        <h1>Game Over</h1>
        <p>Better luck next time!</p>
        <button on:click={() => gameActions.setScreen('title')}>Try Again</button>
        <button on:click={() => gameActions.setScreen('title')}>Main Menu</button>
      </div>
    </div>
  {/if}
</main>

<style>
  :global(body) {
    margin: 0;
    padding: 0;
    font-family: 'Arial', sans-serif;
    background: #000;
    overflow: hidden;
  }

  main {
    width: 100vw;
    height: 100vh;
    position: relative;
    overflow: hidden;
  }

  .game-container {
    position: relative;
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(135deg, #1a1a2e, #16213e, #0f3460);
  }

  /* Pause Overlay */
  .pause-overlay {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.8);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 200;
    backdrop-filter: blur(5px);
  }

  .pause-content {
    text-align: center;
    color: white;
    background: rgba(255, 255, 255, 0.1);
    border: 1px solid rgba(255, 255, 255, 0.2);
    border-radius: 1rem;
    padding: 2rem;
    backdrop-filter: blur(10px);
  }

  .pause-content h2 {
    font-size: 2rem;
    margin-bottom: 1rem;
    background: linear-gradient(45deg, #ff6b6b, #4ecdc4);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  .pause-content p {
    font-size: 1.1rem;
    opacity: 0.8;
    margin-bottom: 2rem;
  }

  .pause-content button {
    display: block;
    width: 100%;
    margin: 0.5rem 0;
    padding: 1rem 2rem;
    font-size: 1.1rem;
    background: linear-gradient(45deg, #ff6b6b, #4ecdc4);
    color: white;
    border: none;
    border-radius: 0.5rem;
    cursor: pointer;
    transition: transform 0.2s ease, box-shadow 0.2s ease;
  }

  .pause-content button:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 15px rgba(255, 107, 107, 0.3);
  }

  /* Lose Screen */
  .lose-screen {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: linear-gradient(135deg, #1a1a2e, #16213e, #8b0000);
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
  }

  .lose-content {
    text-align: center;
    max-width: 500px;
    padding: 2rem;
  }

  .lose-content h1 {
    font-size: 3rem;
    margin-bottom: 1rem;
    background: linear-gradient(45deg, #ff6b6b, #dc2626);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  .lose-content p {
    font-size: 1.2rem;
    opacity: 0.8;
    margin-bottom: 2rem;
  }

  .lose-content button {
    display: inline-block;
    margin: 0.5rem;
    padding: 1rem 2rem;
    font-size: 1.1rem;
    background: linear-gradient(45deg, #ff6b6b, #4ecdc4);
    color: white;
    border: none;
    border-radius: 0.5rem;
    cursor: pointer;
    transition: transform 0.2s ease;
  }

  .lose-content button:hover {
    transform: translateY(-2px);
  }

  /* Responsive Design */
  @media (max-width: 768px) {
    .pause-content {
      padding: 1.5rem;
      margin: 1rem;
    }

    .pause-content h2 {
      font-size: 1.5rem;
    }

    .lose-content h1 {
      font-size: 2rem;
    }

    .lose-content button {
      display: block;
      width: 100%;
      margin: 0.5rem 0;
    }
  }
</style>