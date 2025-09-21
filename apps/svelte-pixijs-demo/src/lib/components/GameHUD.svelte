<script lang="ts">
  import { gameState, gameActions } from '$lib/stores/gameStore';
  import { onMount } from 'svelte';

  // Reactive values from game state
  $: score = $gameState.score;
  $: playerHealth = $gameState.playerData.health;
  $: level = $gameState.level;
  $: powerUps = $gameState.playerData.powerUps;
  $: controls = $gameState.gameSettings.controls;

  // Health bar percentage
  $: healthPercentage = Math.max(0, Math.min(100, playerHealth));
  $: healthBarColor = healthPercentage > 60 ? '#4ade80' : healthPercentage > 30 ? '#fbbf24' : '#ef4444';

  // Format score with leading zeros
  $: formattedScore = score.toString().padStart(6, '0');

  // Handle pause toggle
  function togglePause() {
    const currentScreen = $gameState.currentScreen;
    if (currentScreen === 'playing') {
      gameActions.setScreen('paused');
    } else if (currentScreen === 'paused') {
      gameActions.setScreen('playing');
    }
  }

  // Handle keyboard shortcuts
  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      togglePause();
    }
  }

  onMount(() => {
    window.addEventListener('keydown', handleKeydown);
    return () => {
      window.removeEventListener('keydown', handleKeydown);
    };
  });
</script>

<div class="game-hud" role="complementary" aria-label="Game HUD">
  <!-- Top Bar -->
  <div class="top-bar">
    <div class="score-section">
      <span class="label">Score</span>
      <span class="score-value">{formattedScore}</span>
    </div>
    
    <div class="level-section">
      <span class="label">Level</span>
      <span class="level-value">{level}</span>
    </div>
    
    <div class="controls-section">
      <button 
        class="pause-btn" 
        on:click={togglePause}
        aria-label="Pause game"
      >
        {$gameState.currentScreen === 'paused' ? '▶️' : '⏸️'}
      </button>
    </div>
  </div>

  <!-- Health Bar -->
  <div class="health-section">
    <span class="health-label">Health</span>
    <div class="health-bar-container">
      <div 
        class="health-bar" 
        style="width: {healthPercentage}%; background-color: {healthBarColor}"
        role="progressbar"
        aria-valuenow={playerHealth}
        aria-valuemin="0"
        aria-valuemax="100"
        aria-label="Player health"
      ></div>
    </div>
    <span class="health-value">{playerHealth}/100</span>
  </div>

  <!-- Power-ups -->
  {#if powerUps.length > 0}
    <div class="powerups-section">
      <span class="powerups-label">Power-ups</span>
      <div class="powerups-list">
        {#each powerUps as powerUp (powerUp.id)}
          <div class="powerup-item" title="{powerUp.type} - {powerUp.duration}s remaining">
            <span class="powerup-icon">⚡</span>
            <span class="powerup-duration">{Math.ceil(powerUp.duration)}</span>
          </div>
        {/each}
      </div>
    </div>
  {/if}

  <!-- Controls Help (Mobile/Touch) -->
  <div class="controls-help">
    <div class="control-hint">
      <span class="key">{controls.moveUp}</span>
      <span class="key">{controls.moveLeft}</span>
      <span class="key">{controls.moveDown}</span>
      <span class="key">{controls.moveRight}</span>
      <span class="hint-text">Move</span>
    </div>
    <div class="control-hint">
      <span class="key">{controls.action}</span>
      <span class="hint-text">Action</span>
    </div>
    <div class="control-hint">
      <span class="key">ESC</span>
      <span class="hint-text">Pause</span>
    </div>
    <!-- Debug controls for testing win condition -->
    <div class="debug-section">
      <div class="control-hint debug">
        <span class="key">F1</span>
        <span class="hint-text">Instant Win</span>
      </div>
      <div class="control-hint debug">
        <span class="key">F2</span>
        <span class="hint-text">Simulate Win (10 items)</span>
      </div>
    </div>
  </div>
</div>

<style>
  .game-hud {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    pointer-events: none;
    z-index: 100;
    font-family: 'Courier New', monospace;
    color: white;
    user-select: none;
  }

  /* Top Bar */
  .top-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 1rem;
    background: linear-gradient(180deg, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0.4) 70%, transparent 100%);
    pointer-events: auto;
  }

  .score-section, .level-section {
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .label {
    font-size: 0.8rem;
    opacity: 0.8;
    margin-bottom: 0.2rem;
    text-transform: uppercase;
    letter-spacing: 1px;
  }

  .score-value {
    font-size: 1.5rem;
    font-weight: bold;
    color: #fbbf24;
    text-shadow: 0 0 10px rgba(251, 191, 36, 0.5);
  }

  .level-value {
    font-size: 1.2rem;
    font-weight: bold;
    color: #60a5fa;
    text-shadow: 0 0 10px rgba(96, 165, 250, 0.5);
  }

  .controls-section {
    display: flex;
    gap: 0.5rem;
  }

  .pause-btn {
    background: rgba(255, 255, 255, 0.1);
    border: 1px solid rgba(255, 255, 255, 0.3);
    border-radius: 0.5rem;
    padding: 0.5rem;
    color: white;
    cursor: pointer;
    font-size: 1rem;
    transition: all 0.2s ease;
    backdrop-filter: blur(10px);
  }

  .pause-btn:hover {
    background: rgba(255, 255, 255, 0.2);
    border-color: rgba(255, 255, 255, 0.5);
    transform: scale(1.05);
  }

  /* Health Bar */
  .health-section {
    position: absolute;
    top: 5rem;
    left: 1rem;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    pointer-events: auto;
  }

  .health-label {
    font-size: 0.8rem;
    opacity: 0.8;
    text-transform: uppercase;
    letter-spacing: 1px;
  }

  .health-bar-container {
    width: 150px;
    height: 20px;
    background: rgba(0, 0, 0, 0.5);
    border: 1px solid rgba(255, 255, 255, 0.3);
    border-radius: 10px;
    overflow: hidden;
    position: relative;
  }

  .health-bar {
    height: 100%;
    transition: width 0.3s ease, background-color 0.3s ease;
    border-radius: 10px;
    box-shadow: inset 0 0 10px rgba(255, 255, 255, 0.2);
  }

  .health-value {
    font-size: 0.8rem;
    font-weight: bold;
    min-width: 50px;
  }

  /* Power-ups */
  .powerups-section {
    position: absolute;
    top: 8rem;
    left: 1rem;
    pointer-events: auto;
  }

  .powerups-label {
    font-size: 0.8rem;
    opacity: 0.8;
    text-transform: uppercase;
    letter-spacing: 1px;
    display: block;
    margin-bottom: 0.5rem;
  }

  .powerups-list {
    display: flex;
    gap: 0.5rem;
  }

  .powerup-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    background: rgba(138, 43, 226, 0.3);
    border: 1px solid rgba(138, 43, 226, 0.6);
    border-radius: 0.5rem;
    padding: 0.3rem;
    min-width: 40px;
    backdrop-filter: blur(5px);
  }

  .powerup-icon {
    font-size: 1.2rem;
  }

  .powerup-duration {
    font-size: 0.7rem;
    font-weight: bold;
    margin-top: 0.2rem;
  }

  /* Controls Help */
  .controls-help {
    position: absolute;
    bottom: 1rem;
    right: 1rem;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    opacity: 0.6;
    transition: opacity 0.3s ease;
  }

  .controls-help:hover {
    opacity: 1;
  }

  .control-hint {
    display: flex;
    align-items: center;
    gap: 0.3rem;
    font-size: 0.7rem;
  }

  .key {
    background: rgba(255, 255, 255, 0.1);
    border: 1px solid rgba(255, 255, 255, 0.3);
    border-radius: 0.2rem;
    padding: 0.1rem 0.3rem;
    font-size: 0.6rem;
    font-weight: bold;
    min-width: 20px;
    text-align: center;
  }

  .hint-text {
    opacity: 0.8;
  }

  /* Debug Section */
  .debug-section {
    margin-top: 0.5rem;
    padding-top: 0.5rem;
    border-top: 1px solid rgba(255, 255, 255, 0.2);
  }

  .control-hint.debug {
    opacity: 0.5;
    font-style: italic;
  }

  .control-hint.debug .key {
    background: rgba(255, 165, 0, 0.2);
    border-color: rgba(255, 165, 0, 0.4);
    color: #ffa500;
  }

  /* Responsive Design */
  @media (max-width: 768px) {
    .top-bar {
      padding: 0.5rem;
    }

    .score-value {
      font-size: 1.2rem;
    }

    .level-value {
      font-size: 1rem;
    }

    .health-section {
      top: 4rem;
      left: 0.5rem;
    }

    .health-bar-container {
      width: 100px;
      height: 16px;
    }

    .powerups-section {
      top: 6.5rem;
      left: 0.5rem;
    }

    .controls-help {
      bottom: 0.5rem;
      right: 0.5rem;
      font-size: 0.6rem;
    }

    .key {
      font-size: 0.5rem;
      padding: 0.05rem 0.2rem;
    }
  }

  @media (max-width: 480px) {
    .controls-help {
      display: none;
    }

    .health-bar-container {
      width: 80px;
      height: 14px;
    }

    .label {
      font-size: 0.7rem;
    }

    .score-value {
      font-size: 1rem;
    }

    .level-value {
      font-size: 0.9rem;
    }
  }
</style>