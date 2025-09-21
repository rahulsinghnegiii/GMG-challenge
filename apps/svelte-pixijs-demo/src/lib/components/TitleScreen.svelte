<script lang="ts">
  import { gameActions } from '$lib/stores/gameStore';
  
  function startGame() {
    gameActions.setScreen('playing');
  }
</script>

<div class="title-screen">
  <div class="title-content">
    <h1 class="game-title">Svelte + PixiJS</h1>
    <h2 class="game-subtitle">Game Demo</h2>
    
    <div class="menu-buttons">
      <button class="start-button" on:click={startGame}>
        Start Game
      </button>
      <button class="settings-button">
        Settings
      </button>
      <button class="about-button">
        About
      </button>
    </div>
    
    <div class="demo-info">
      <p>A demonstration of advanced frontend development skills</p>
      <p>Built with Svelte 5 and PixiJS 8</p>
    </div>
  </div>
  
  <!-- Animated background particles will be added by PixiJS -->
  <div class="background-canvas" id="title-background"></div>
</div>

<style>
  .title-screen {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: linear-gradient(135deg, #1a1a2e, #16213e, #0f3460);
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    overflow: hidden;
  }
  
  .background-canvas {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    z-index: 1;
  }
  
  .title-content {
    text-align: center;
    z-index: 2;
    position: relative;
  }
  
  .game-title {
    font-size: 4rem;
    font-weight: bold;
    margin-bottom: 0.5rem;
    background: linear-gradient(45deg, #ff6b6b, #4ecdc4, #45b7d1);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    text-shadow: 0 0 30px rgba(255, 107, 107, 0.3);
  }
  
  .game-subtitle {
    font-size: 2rem;
    margin-bottom: 3rem;
    opacity: 0.9;
    font-weight: 300;
  }
  
  .menu-buttons {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    margin-bottom: 3rem;
  }
  
  .menu-buttons button {
    padding: 1rem 2rem;
    font-size: 1.2rem;
    border: 2px solid transparent;
    border-radius: 8px;
    background: linear-gradient(45deg, #ff6b6b, #4ecdc4);
    color: white;
    cursor: pointer;
    transition: all 0.3s ease;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 1px;
  }
  
  .menu-buttons button:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 25px rgba(255, 107, 107, 0.3);
    background: linear-gradient(45deg, #ff5252, #26c6da);
  }
  
  .start-button {
    background: linear-gradient(45deg, #ff6b6b, #ff8a80) !important;
  }
  
  .settings-button {
    background: linear-gradient(45deg, #4ecdc4, #80deea) !important;
  }
  
  .about-button {
    background: linear-gradient(45deg, #45b7d1, #81c784) !important;
  }
  
  .demo-info {
    opacity: 0.7;
    font-size: 1rem;
    line-height: 1.6;
  }
  
  .demo-info p {
    margin: 0.5rem 0;
  }
  
  @media (max-width: 768px) {
    .game-title {
      font-size: 2.5rem;
    }
    
    .game-subtitle {
      font-size: 1.5rem;
    }
    
    .menu-buttons button {
      font-size: 1rem;
      padding: 0.8rem 1.5rem;
    }
  }
</style>