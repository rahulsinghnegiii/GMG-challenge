<script lang="ts">
  import { gameState, gameActions } from '$lib/stores/gameStore';
  import { onMount } from 'svelte';

  // Reactive values from game state
  $: score = $gameState.score;
  $: level = $gameState.level;
  $: playerScore = $gameState.playerData.score;

  // Calculate final score and stats
  $: finalScore = Math.max(score, playerScore);
  $: formattedScore = finalScore.toString().padStart(6, '0');

  // Animation state
  let showCelebration = false;
  let showStats = false;
  let showButtons = false;

  // Celebration particles
  let particles: Array<{ id: number; x: number; y: number; vx: number; vy: number; color: string; size: number }> = [];
  let particleId = 0;

  function createParticle() {
    const colors = ['#fbbf24', '#4ade80', '#60a5fa', '#f472b6', '#a78bfa'];
    return {
      id: particleId++,
      x: Math.random() * window.innerWidth,
      y: window.innerHeight + 10,
      vx: (Math.random() - 0.5) * 4,
      vy: -Math.random() * 8 - 5,
      color: colors[Math.floor(Math.random() * colors.length)],
      size: Math.random() * 8 + 4
    };
  }

  function updateParticles() {
    particles = particles
      .map(p => ({
        ...p,
        x: p.x + p.vx,
        y: p.y + p.vy,
        vy: p.vy + 0.3 // gravity
      }))
      .filter(p => p.y < window.innerHeight + 50 && p.x > -50 && p.x < window.innerWidth + 50);

    // Add new particles
    if (showCelebration && particles.length < 50) {
      for (let i = 0; i < 3; i++) {
        particles.push(createParticle());
      }
    }
  }

  let animationFrame: number;
  function startAnimation() {
    function animate() {
      updateParticles();
      animationFrame = requestAnimationFrame(animate);
    }
    animate();
  }

  function stopAnimation() {
    if (animationFrame) {
      cancelAnimationFrame(animationFrame);
    }
  }

  // Handle actions
  function playAgain() {
    // Reset game state
    gameActions.setScreen('title');
    // Reset score and player data
    gameState.update(state => ({
      ...state,
      score: 0,
      level: 1,
      playerData: {
        ...state.playerData,
        health: 100,
        score: 0,
        powerUps: [],
        position: { x: 400, y: 300 }
      }
    }));
  }

  function goToTitle() {
    gameActions.setScreen('title');
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter' || event.key === ' ') {
      playAgain();
    } else if (event.key === 'Escape') {
      goToTitle();
    }
  }

  onMount(() => {
    // Staggered animation sequence
    setTimeout(() => {
      showCelebration = true;
      startAnimation();
    }, 300);

    setTimeout(() => {
      showStats = true;
    }, 800);

    setTimeout(() => {
      showButtons = true;
    }, 1500);

    // Add keyboard listeners
    window.addEventListener('keydown', handleKeydown);

    return () => {
      stopAnimation();
      window.removeEventListener('keydown', handleKeydown);
    };
  });
</script>

<div class="win-screen" role="main" aria-label="Victory screen">
  <!-- Celebration Particles -->
  {#if showCelebration}
    <div class="particles-container">
      {#each particles as particle (particle.id)}
        <div 
          class="particle"
          style="
            left: {particle.x}px; 
            top: {particle.y}px; 
            background-color: {particle.color};
            width: {particle.size}px;
            height: {particle.size}px;
          "
        ></div>
      {/each}
    </div>
  {/if}

  <!-- Main Content -->
  <div class="content">
    <!-- Victory Title -->
    <div class="victory-section" class:show={showCelebration}>
      <h1 class="victory-title">🎉 VICTORY! 🎉</h1>
      <p class="victory-subtitle">Congratulations! You've completed the game!</p>
    </div>

    <!-- Stats Section -->
    {#if showStats}
      <div class="stats-section" class:show={showStats}>
        <h2 class="stats-title">Final Stats</h2>
        
        <div class="stats-grid">
          <div class="stat-item">
            <span class="stat-label">Final Score</span>
            <span class="stat-value score">{formattedScore}</span>
          </div>
          
          <div class="stat-item">
            <span class="stat-label">Level Reached</span>
            <span class="stat-value level">{level}</span>
          </div>
          
          <div class="stat-item">
            <span class="stat-label">Performance</span>
            <span class="stat-value performance">
              {#if finalScore > 10000}
                Excellent! 🌟
              {:else if finalScore > 5000}
                Great! ⭐
              {:else if finalScore > 1000}
                Good! 👍
              {:else}
                Keep Trying! 💪
              {/if}
            </span>
          </div>
        </div>
      </div>
    {/if}

    <!-- Action Buttons -->
    {#if showButtons}
      <div class="actions-section" class:show={showButtons}>
        <button 
          class="action-btn primary"
          on:click={playAgain}
          aria-label="Play again"
        >
          🎮 Play Again
        </button>
        
        <button 
          class="action-btn secondary"
          on:click={goToTitle}
          aria-label="Return to main menu"
        >
          🏠 Main Menu
        </button>
      </div>

      <!-- Keyboard Hints -->
      <div class="keyboard-hints">
        <div class="hint">
          <span class="key">Enter</span>
          <span class="hint-text">Play Again</span>
        </div>
        <div class="hint">
          <span class="key">Esc</span>
          <span class="hint-text">Main Menu</span>
        </div>
      </div>
    {/if}
  </div>

  <!-- Background Effects -->
  <div class="background-effects">
    <div class="glow-orb orb-1"></div>
    <div class="glow-orb orb-2"></div>
    <div class="glow-orb orb-3"></div>
  </div>
</div>

<style>
  .win-screen {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
    display: flex;
    justify-content: center;
    align-items: center;
    font-family: 'Arial', sans-serif;
    color: white;
    overflow: hidden;
    z-index: 1000;
  }

  /* Particles */
  .particles-container {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 1;
  }

  .particle {
    position: absolute;
    border-radius: 50%;
    pointer-events: none;
    box-shadow: 0 0 10px currentColor;
  }

  /* Main Content */
  .content {
    text-align: center;
    z-index: 2;
    position: relative;
    max-width: 600px;
    padding: 2rem;
  }

  /* Victory Section */
  .victory-section {
    margin-bottom: 3rem;
    opacity: 0;
    transform: translateY(30px) scale(0.8);
    transition: all 0.8s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  }

  .victory-section.show {
    opacity: 1;
    transform: translateY(0) scale(1);
  }

  .victory-title {
    font-size: 3.5rem;
    font-weight: bold;
    margin: 0 0 1rem 0;
    background: linear-gradient(45deg, #fbbf24, #f472b6, #60a5fa, #4ade80);
    background-size: 300% 300%;
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    animation: gradient-shift 3s ease-in-out infinite;
    text-shadow: 0 0 30px rgba(251, 191, 36, 0.5);
  }

  .victory-subtitle {
    font-size: 1.3rem;
    opacity: 0.9;
    margin: 0;
    color: #e2e8f0;
  }

  /* Stats Section */
  .stats-section {
    margin-bottom: 3rem;
    opacity: 0;
    transform: translateY(20px);
    transition: all 0.6s ease-out 0.3s;
  }

  .stats-section.show {
    opacity: 1;
    transform: translateY(0);
  }

  .stats-title {
    font-size: 1.8rem;
    margin-bottom: 1.5rem;
    color: #60a5fa;
    text-shadow: 0 0 20px rgba(96, 165, 250, 0.5);
  }

  .stats-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 1.5rem;
    margin-bottom: 2rem;
  }

  .stat-item {
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 1rem;
    padding: 1.5rem;
    backdrop-filter: blur(10px);
    transition: transform 0.3s ease, box-shadow 0.3s ease;
  }

  .stat-item:hover {
    transform: translateY(-5px);
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
  }

  .stat-label {
    display: block;
    font-size: 0.9rem;
    opacity: 0.7;
    margin-bottom: 0.5rem;
    text-transform: uppercase;
    letter-spacing: 1px;
  }

  .stat-value {
    display: block;
    font-size: 1.8rem;
    font-weight: bold;
  }

  .stat-value.score {
    color: #fbbf24;
    text-shadow: 0 0 15px rgba(251, 191, 36, 0.5);
  }

  .stat-value.level {
    color: #60a5fa;
    text-shadow: 0 0 15px rgba(96, 165, 250, 0.5);
  }

  .stat-value.performance {
    color: #4ade80;
    text-shadow: 0 0 15px rgba(74, 222, 128, 0.5);
    font-size: 1.4rem;
  }

  /* Actions Section */
  .actions-section {
    display: flex;
    gap: 1rem;
    justify-content: center;
    margin-bottom: 2rem;
    opacity: 0;
    transform: translateY(20px);
    transition: all 0.6s ease-out 0.6s;
  }

  .actions-section.show {
    opacity: 1;
    transform: translateY(0);
  }

  .action-btn {
    padding: 1rem 2rem;
    font-size: 1.1rem;
    font-weight: bold;
    border: none;
    border-radius: 0.8rem;
    cursor: pointer;
    transition: all 0.3s ease;
    text-transform: uppercase;
    letter-spacing: 1px;
    min-width: 150px;
  }

  .action-btn.primary {
    background: linear-gradient(45deg, #4ade80, #22c55e);
    color: white;
    box-shadow: 0 4px 20px rgba(74, 222, 128, 0.4);
  }

  .action-btn.primary:hover {
    transform: translateY(-3px);
    box-shadow: 0 8px 30px rgba(74, 222, 128, 0.6);
  }

  .action-btn.secondary {
    background: rgba(255, 255, 255, 0.1);
    color: white;
    border: 1px solid rgba(255, 255, 255, 0.3);
    backdrop-filter: blur(10px);
  }

  .action-btn.secondary:hover {
    background: rgba(255, 255, 255, 0.2);
    transform: translateY(-3px);
    box-shadow: 0 8px 30px rgba(255, 255, 255, 0.2);
  }

  /* Keyboard Hints */
  .keyboard-hints {
    display: flex;
    justify-content: center;
    gap: 2rem;
    opacity: 0.6;
    font-size: 0.9rem;
  }

  .hint {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .key {
    background: rgba(255, 255, 255, 0.1);
    border: 1px solid rgba(255, 255, 255, 0.3);
    border-radius: 0.3rem;
    padding: 0.3rem 0.6rem;
    font-size: 0.8rem;
    font-weight: bold;
    font-family: 'Courier New', monospace;
  }

  .hint-text {
    opacity: 0.8;
  }

  /* Background Effects */
  .background-effects {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 0;
  }

  .glow-orb {
    position: absolute;
    border-radius: 50%;
    filter: blur(60px);
    opacity: 0.3;
    animation: float 6s ease-in-out infinite;
  }

  .orb-1 {
    width: 200px;
    height: 200px;
    background: #fbbf24;
    top: 20%;
    left: 10%;
    animation-delay: 0s;
  }

  .orb-2 {
    width: 150px;
    height: 150px;
    background: #60a5fa;
    top: 60%;
    right: 15%;
    animation-delay: 2s;
  }

  .orb-3 {
    width: 100px;
    height: 100px;
    background: #4ade80;
    bottom: 20%;
    left: 20%;
    animation-delay: 4s;
  }

  /* Animations */
  @keyframes gradient-shift {
    0%, 100% { background-position: 0% 50%; }
    50% { background-position: 100% 50%; }
  }

  @keyframes float {
    0%, 100% { transform: translateY(0px) rotate(0deg); }
    33% { transform: translateY(-20px) rotate(120deg); }
    66% { transform: translateY(10px) rotate(240deg); }
  }

  /* Responsive Design */
  @media (max-width: 768px) {
    .content {
      padding: 1rem;
    }

    .victory-title {
      font-size: 2.5rem;
    }

    .victory-subtitle {
      font-size: 1.1rem;
    }

    .stats-grid {
      grid-template-columns: 1fr;
      gap: 1rem;
    }

    .actions-section {
      flex-direction: column;
      align-items: center;
    }

    .action-btn {
      width: 100%;
      max-width: 250px;
    }

    .keyboard-hints {
      flex-direction: column;
      gap: 1rem;
    }
  }

  @media (max-width: 480px) {
    .victory-title {
      font-size: 2rem;
    }

    .stat-item {
      padding: 1rem;
    }

    .stat-value {
      font-size: 1.4rem;
    }

    .keyboard-hints {
      display: none;
    }
  }
</style>