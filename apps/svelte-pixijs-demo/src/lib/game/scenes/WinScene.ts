import * as PIXI from 'pixi.js';
import { BaseGameScene } from '../GameScene.js';
import type { InputEvent } from '../InputManager.js';
import { DemoAssetManager } from '../demoAssetManager.js';
import { gameActions } from '../../stores/gameStore.js';

/**
 * Win scene that provides celebration effects and victory animations
 * Features particle systems, screen transitions, and visual effects
 */
export class WinScene extends BaseGameScene {
  private particles: PIXI.Sprite[] = [];
  private confetti: PIXI.Graphics[] = [];
  private background: PIXI.Graphics | null = null;
  private celebrationText: PIXI.Text | null = null;
  private assetManager: DemoAssetManager;
  private animationTime = 0;
  private screenWidth = 800;
  private screenHeight = 600;
  private particleSpawnTimer = 0;
  private confettiSpawnTimer = 0;
  private celebrationPhase = 0; // 0: initial, 1: particles, 2: confetti, 3: full celebration
  private phaseTimer = 0;

  // Celebration colors
  private celebrationColors = [0xffd700, 0xff6b6b, 0x4ecdc4, 0x45b7d1, 0x96ceb4, 0xfeca57, 0xff9ff3, 0x54a0ff];

  constructor(assetManager: DemoAssetManager) {
    super();
    this.assetManager = assetManager;
  }

  protected async onInitialize(): Promise<void> {
    console.log('Initializing WinScene...');

    // Create animated background with victory colors
    this.createVictoryBackground();

    // Create celebration text
    this.createCelebrationText();

    // Start celebration sequence
    this.startCelebrationSequence();

    // Play victory sound and music
    this.assetManager.playSound('win');
    this.assetManager.playMusic('win');

    console.log('WinScene initialized with celebration effects');
  }

  /**
   * Create animated victory background with gradient effects
   */
  private createVictoryBackground(): void {
    this.background = new PIXI.Graphics();
    
    // Create a dynamic gradient background
    this.updateBackgroundGradient();

    this.addToScene(this.background);
  }

  /**
   * Update background gradient with animated colors
   */
  private updateBackgroundGradient(): void {
    if (!this.background) return;

    this.background.clear();

    // Create animated gradient effect
    const time = this.animationTime * 0.001;
    const colors = [
      0x1a1a2e,
      0x16213e,
      0x0f3460
    ];

    const segmentHeight = this.screenHeight / colors.length;

    colors.forEach((color, index) => {
      const alpha = 0.7 + Math.sin(time + index) * 0.2;
      this.background!.rect(0, index * segmentHeight, this.screenWidth, segmentHeight);
      this.background!.fill({ color: color, alpha });
    });

    // Add celebration overlay
    if (this.celebrationPhase >= 2) {
      this.background.rect(0, 0, this.screenWidth, this.screenHeight);
      this.background.fill({ color: 0xffd700, alpha: 0.1 + Math.sin(time * 2) * 0.05 });
    }
  }

  /**
   * Create celebration text with animations
   */
  private createCelebrationText(): void {
    const style = new PIXI.TextStyle({
      fontFamily: 'Arial, sans-serif',
      fontSize: 72,
      fontWeight: 'bold',
      fill: 0xffd700, // Use single color instead of gradient for compatibility
      stroke: { color: 0xffffff, width: 4 }, // Updated stroke format for v8
      dropShadow: {
        color: 0x000000,
        blur: 10,
        angle: Math.PI / 6,
        distance: 6
      },
      align: 'center'
    });

    this.celebrationText = new PIXI.Text({ text: 'VICTORY!', style });
    this.celebrationText.anchor.set(0.5);
    this.celebrationText.x = this.screenWidth / 2;
    this.celebrationText.y = this.screenHeight / 3;
    
    // Start with scale animation
    this.celebrationText.scale.set(0);

    this.addToScene(this.celebrationText);
  }

  /**
   * Start the celebration sequence with different phases
   */
  private startCelebrationSequence(): void {
    this.celebrationPhase = 0;
    this.phaseTimer = 0;
  }

  /**
   * Create victory particles (stars, sparkles)
   */
  private createVictoryParticles(): void {
    const particleTexture = this.assetManager.getTexture('particle');
    
    // Create multiple particles per spawn
    for (let i = 0; i < 3; i++) {
      let particle: PIXI.Sprite;

      if (particleTexture) {
        particle = new PIXI.Sprite(particleTexture);
      } else {
        // Fallback: create star-shaped particle
        const graphics = new PIXI.Graphics();
        const color = this.celebrationColors[Math.floor(Math.random() * this.celebrationColors.length)];
        graphics.star(0, 0, 5, 8, 4);
        graphics.fill({ color, alpha: 0.8 });
        
        const texture = PIXI.RenderTexture.create({ width: 16, height: 16 });
        const renderer = PIXI.autoDetectRenderer();
        renderer.render(graphics, { renderTexture: texture });
        
        particle = new PIXI.Sprite(texture);
      }

      // Random spawn position (from edges)
      const side = Math.floor(Math.random() * 4);
      switch (side) {
        case 0: // Top
          particle.x = Math.random() * this.screenWidth;
          particle.y = -20;
          break;
        case 1: // Right
          particle.x = this.screenWidth + 20;
          particle.y = Math.random() * this.screenHeight;
          break;
        case 2: // Bottom
          particle.x = Math.random() * this.screenWidth;
          particle.y = this.screenHeight + 20;
          break;
        case 3: // Left
          particle.x = -20;
          particle.y = Math.random() * this.screenHeight;
          break;
      }

      // Random scale and alpha
      const scale = 0.5 + Math.random() * 1.0;
      particle.scale.set(scale);
      particle.alpha = 0.7 + Math.random() * 0.3;

      // Movement properties
      const centerX = this.screenWidth / 2;
      const centerY = this.screenHeight / 2;
      const angle = Math.atan2(centerY - particle.y, centerX - particle.x);
      const speed = 2 + Math.random() * 3;

      (particle as any).vx = Math.cos(angle) * speed;
      (particle as any).vy = Math.sin(angle) * speed;
      (particle as any).rotationSpeed = (Math.random() - 0.5) * 0.1;
      (particle as any).life = 1.0;
      (particle as any).decay = 0.005 + Math.random() * 0.01;

      this.particles.push(particle);
      this.addToScene(particle);
    }
  }

  /**
   * Create confetti particles
   */
  private createConfetti(): void {
    for (let i = 0; i < 5; i++) {
      const confetti = new PIXI.Graphics();
      const color = this.celebrationColors[Math.floor(Math.random() * this.celebrationColors.length)];
      
      // Random confetti shape
      const shape = Math.floor(Math.random() * 3);
      switch (shape) {
        case 0: // Rectangle
          confetti.rect(-3, -1, 6, 2);
          confetti.fill(color);
          break;
        case 1: // Circle
          confetti.circle(0, 0, 2);
          confetti.fill(color);
          break;
        case 2: // Triangle
          confetti.moveTo(0, -3);
          confetti.lineTo(-2, 2);
          confetti.lineTo(2, 2);
          confetti.closePath();
          confetti.fill(color);
          break;
      }

      // Spawn from top of screen
      confetti.x = Math.random() * this.screenWidth;
      confetti.y = -10;

      // Physics properties
      (confetti as any).vx = (Math.random() - 0.5) * 4;
      (confetti as any).vy = Math.random() * 2 + 1;
      (confetti as any).rotationSpeed = (Math.random() - 0.5) * 0.2;
      (confetti as any).gravity = 0.1;
      (confetti as any).life = 1.0;
      (confetti as any).decay = 0.003;

      this.confetti.push(confetti);
      this.addToScene(confetti);
    }
  }

  /**
   * Update celebration phases
   */
  private updateCelebrationPhases(deltaTime: number): void {
    this.phaseTimer += deltaTime;

    switch (this.celebrationPhase) {
      case 0: // Initial text animation
        if (this.celebrationText) {
          const progress = Math.min(this.phaseTimer / 1000, 1);
          const scale = this.easeOutBounce(progress);
          this.celebrationText.scale.set(scale);
          
          if (progress >= 1) {
            this.celebrationPhase = 1;
            this.phaseTimer = 0;
          }
        }
        break;

      case 1: // Start particles
        if (this.phaseTimer > 500) {
          this.celebrationPhase = 2;
          this.phaseTimer = 0;
        }
        break;

      case 2: // Add confetti
        if (this.phaseTimer > 1000) {
          this.celebrationPhase = 3;
          this.phaseTimer = 0;
        }
        break;

      case 3: // Full celebration mode
        // Continue with all effects
        break;
    }
  }

  /**
   * Easing function for bounce effect
   */
  private easeOutBounce(t: number): number {
    if (t < 1 / 2.75) {
      return 7.5625 * t * t;
    } else if (t < 2 / 2.75) {
      return 7.5625 * (t -= 1.5 / 2.75) * t + 0.75;
    } else if (t < 2.5 / 2.75) {
      return 7.5625 * (t -= 2.25 / 2.75) * t + 0.9375;
    } else {
      return 7.5625 * (t -= 2.625 / 2.75) * t + 0.984375;
    }
  }

  update(deltaTime: number): void {
    this.animationTime += deltaTime;

    // Update celebration phases
    this.updateCelebrationPhases(deltaTime);

    // Update background gradient
    this.updateBackgroundGradient();

    // Animate celebration text
    if (this.celebrationText && this.celebrationPhase >= 1) {
      this.celebrationText.rotation = Math.sin(this.animationTime * 0.002) * 0.1;
      
      // Color cycling effect
      const hue = (this.animationTime * 0.001) % 1;
      const color = this.hslToHex(hue, 1, 0.7);
      this.celebrationText.style.fill = color;
    }

    // Spawn particles
    if (this.celebrationPhase >= 1) {
      this.particleSpawnTimer += deltaTime;
      if (this.particleSpawnTimer > 200) {
        this.createVictoryParticles();
        this.particleSpawnTimer = 0;
      }
    }

    // Spawn confetti
    if (this.celebrationPhase >= 2) {
      this.confettiSpawnTimer += deltaTime;
      if (this.confettiSpawnTimer > 150) {
        this.createConfetti();
        this.confettiSpawnTimer = 0;
      }
    }

    // Update particles
    this.particles = this.particles.filter(particle => {
      const props = particle as any;
      
      // Move particle
      particle.x += props.vx;
      particle.y += props.vy;
      particle.rotation += props.rotationSpeed * deltaTime;
      
      // Fade out
      props.life -= props.decay * deltaTime;
      particle.alpha = props.life;
      
      // Remove if dead or off screen
      if (props.life <= 0 || 
          particle.x < -50 || particle.x > this.screenWidth + 50 ||
          particle.y < -50 || particle.y > this.screenHeight + 50) {
        this.removeFromScene(particle);
        return false;
      }
      
      return true;
    });

    // Update confetti
    this.confetti = this.confetti.filter(confetti => {
      const props = confetti as any;
      
      // Apply physics
      confetti.x += props.vx;
      confetti.y += props.vy;
      props.vy += props.gravity;
      confetti.rotation += props.rotationSpeed * deltaTime;
      
      // Fade out
      props.life -= props.decay * deltaTime;
      confetti.alpha = props.life;
      
      // Remove if dead or off screen
      if (props.life <= 0 || confetti.y > this.screenHeight + 50) {
        this.removeFromScene(confetti);
        return false;
      }
      
      return true;
    });
  }

  /**
   * Convert HSL to hex color
   */
  private hslToHex(h: number, s: number, l: number): number {
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs((h * 6) % 2 - 1));
    const m = l - c / 2;
    
    let r = 0, g = 0, b = 0;
    
    if (0 <= h && h < 1/6) {
      r = c; g = x; b = 0;
    } else if (1/6 <= h && h < 2/6) {
      r = x; g = c; b = 0;
    } else if (2/6 <= h && h < 3/6) {
      r = 0; g = c; b = x;
    } else if (3/6 <= h && h < 4/6) {
      r = 0; g = x; b = c;
    } else if (4/6 <= h && h < 5/6) {
      r = x; g = 0; b = c;
    } else if (5/6 <= h && h < 1) {
      r = c; g = 0; b = x;
    }
    
    r = Math.round((r + m) * 255);
    g = Math.round((g + m) * 255);
    b = Math.round((b + m) * 255);
    
    return (r << 16) | (g << 8) | b;
  }

  handleInput(input: InputEvent): void {
    // Handle input for scene transitions
    if (input.type === 'keydown') {
      if (input.key === 'Enter' || input.key === ' ') {
        this.restartGame();
      } else if (input.key === 'Escape') {
        this.goToTitle();
      }
    }
    
    if (input.type === 'click') {
      // Click to restart
      this.restartGame();
    }
  }

  /**
   * Restart the game
   */
  private restartGame(): void {
    console.log('Restarting game from WinScene');

    // Play button sound
    this.assetManager.playSound('collect');

    // Stop win music
    this.assetManager.stopMusic();

    gameActions.setScreen('title');
  }

  /**
   * Go to title screen
   */
  private goToTitle(): void {
    console.log('Going to title from WinScene');
    gameActions.setScreen('title');
  }

  resize(width: number, height: number): void {
    this.screenWidth = width;
    this.screenHeight = height;

    // Reposition celebration text
    if (this.celebrationText) {
      this.celebrationText.x = width / 2;
      this.celebrationText.y = height / 3;
    }

    // Update background
    this.updateBackgroundGradient();

    // Remove off-screen particles and confetti
    this.particles = this.particles.filter(particle => {
      if (particle.x < -100 || particle.x > width + 100 ||
          particle.y < -100 || particle.y > height + 100) {
        this.removeFromScene(particle);
        return false;
      }
      return true;
    });

    this.confetti = this.confetti.filter(confetti => {
      if (confetti.x < -100 || confetti.x > width + 100 ||
          confetti.y > height + 100) {
        this.removeFromScene(confetti);
        return false;
      }
      return true;
    });
  }

  protected onCleanup(): void {
    // Clean up particles
    this.particles.forEach(particle => {
      this.removeFromScene(particle);
    });
    this.particles = [];

    // Clean up confetti
    this.confetti.forEach(confetti => {
      this.removeFromScene(confetti);
    });
    this.confetti = [];

    // Clean up other objects
    this.background = null;
    this.celebrationText = null;
    
    // Reset timers and state
    this.animationTime = 0;
    this.particleSpawnTimer = 0;
    this.confettiSpawnTimer = 0;
    this.celebrationPhase = 0;
    this.phaseTimer = 0;
    
    console.log('WinScene cleaned up');
  }
}