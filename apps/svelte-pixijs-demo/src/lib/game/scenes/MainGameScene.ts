import * as PIXI from 'pixi.js';
import { BaseGameScene } from '../GameScene.js';
import type { InputEvent } from '../InputManager.js';
import { DemoAssetManager } from '../demoAssetManager.js';
import { gameActions } from '../../stores/gameStore.js';
import { ParticleSystem, ParticlePresets } from '../ParticleSystem.js';
import { AnimationManager, Easing } from '../AnimationSystem.js';
import { VisualEffectsSystem } from '../VisualEffects.js';

/**
 * Interface for collectible game objects
 */
interface GameObject {
  /** Visual representation of the game object */
  sprite: PIXI.Sprite;
  /** X position in world coordinates */
  x: number;
  /** Y position in world coordinates */
  y: number;
  /** Horizontal velocity (optional) */
  vx?: number;
  /** Vertical velocity (optional) */
  vy?: number;
  /** Whether this object has been collected */
  collected?: boolean;
  /** Type identifier for the object */
  type?: string;
  /** Point value when collected */
  value?: number;
  /** Optional power-up type if this is a power-up */
  powerUpType?: string;
  /** Duration for temporary objects */
  duration?: number;
  /** Timestamp when the object was spawned */
  spawnTime?: number;
}

/**
 * Interface for active power-up effects
 */
interface ActivePowerUp {
  /** Type of power-up effect */
  type: string;
  /** Duration in milliseconds */
  duration: number;
  /** Timestamp when activated */
  startTime: number;
}

/**
 * Main gameplay scene that handles the core game mechanics.
 *
 * This scene manages:
 * - Player movement with acceleration/deceleration and dash mechanics
 * - Collectible spawning with multiple types and power-ups
 * - Progressive difficulty scaling and level progression
 * - Multiple win conditions and objectives system
 * - Comprehensive visual effects and particle systems
 * - Audio feedback and background music
 * - Performance monitoring and optimization
 *
 * Key Features:
 * - Smooth player movement with physics-based controls
 * - Dynamic collectible system with 7 different types
 * - Power-up system with temporary effects (speed, multiplier, magnet, shield)
 * - Adaptive difficulty that scales spawn rates and complexity
 * - Rich visual feedback with particles, animations, and screen effects
 * - Multiple objectives for varied gameplay goals
 *
 * @example
 * ```typescript
 * const scene = new MainGameScene(assetManager);
 * sceneManager.addScene('playing', scene);
 * sceneManager.switchTo('playing');
 * ```
 */
export class MainGameScene extends BaseGameScene {
  private assetManager: DemoAssetManager;
  
  // Game state
  private score = 0;
  private targetScore = 10; // Win condition: collect 10 items
  private level = 1;
  private difficulty = 1.0;

  // Game progression system
  private objectives = {
    collectItems: { current: 0, target: 10, completed: false },
    reachLevel: { current: 1, target: 3, completed: false },
    surviveTime: { current: 0, target: 60000, completed: false }, // 60 seconds
    useDash: { current: 0, target: 5, completed: false },
    collectPowerUps: { current: 0, target: 3, completed: false }
  };
  private gameStartTime = 0;
  private survivalTime = 0;
  
  // Game systems
  private screenWidth = 800;
  private screenHeight = 600;
  private playerSpeed = 200; // pixels per second
  private playerAcceleration = 1000; // pixels per second squared (increased for more responsive controls)
  private playerDeceleration = 800; // pixels per second squared (increased for better stopping)
  private maxPlayerSpeed = 350; // maximum speed (increased for more dynamic movement)
  
  // Input state
  private keys: Record<string, boolean> = {};
  
  // Game objects
  private player: PIXI.Sprite | null = null;
  private playerVelocity = { x: 0, y: 0 }; // Current velocity
  private playerTrail: PIXI.Graphics[] = []; // Trail effect
  private trailMaxLength = 12; // Increased trail length for better visual feedback
  private collectibles: GameObject[] = [];
  private background: PIXI.Graphics | null = null;

  // Visual feedback systems
  private speedLines: PIXI.Graphics[] = []; // Speed lines for fast movement
  private playerGlow: PIXI.Graphics | null = null; // Glow effect around player
  private dashParticles: PIXI.Graphics[] = []; // Particles for dash effect

  // Particle systems
  private collectParticles: ParticleSystem;
  private powerUpParticles: ParticleSystem;
  private dashParticleSystem: ParticleSystem;
  private levelUpParticles: ParticleSystem;

  // Animation system
  private animationManager: AnimationManager;

  // Visual effects system
  private visualEffects: VisualEffectsSystem;
  
  // Collectible spawning with difficulty scaling
  private collectibleSpawnTimer = 0;
  private collectibleSpawnInterval = 2000; // 2 seconds base
  private baseSpawnInterval = 2000;
  private minSpawnInterval = 800; // Minimum spawn interval
  private maxCollectiblesOnScreen = 8;

  // Difficulty scaling parameters
  private difficultyScaling = {
    spawnRateIncrease: 0.15, // 15% faster spawning per level
    maxCollectiblesIncrease: 1, // +1 max collectible per level
    powerUpChanceIncrease: 0.05, // +5% power-up chance per level
    scoreMultiplierIncrease: 0.1 // +10% score requirement per level
  };
  
  // Screen wrapping
  private screenWrapEnabled = true;
  private wrapMargin = 50;

  // Enhanced movement mechanics
  private dashCooldown = 0;
  private dashCooldownMax = 1000; // 1 second cooldown
  private dashSpeed = 600; // Dash speed multiplier
  private dashDuration = 200; // Dash duration in ms
  private isDashing = false;
  private dashTimer = 0;

  // Power-up system
  private activePowerUps: ActivePowerUp[] = [];
  private powerUpEffects = {
    speedBoost: 1.0,
    scoreMultiplier: 1.0,
    magnetRange: 0,
    invulnerable: false
  };

  constructor(assetManager: DemoAssetManager) {
    super();
    this.assetManager = assetManager;

    // Initialize particle systems
    this.collectParticles = new ParticleSystem(ParticlePresets.sparkle);
    this.powerUpParticles = new ParticleSystem({
      ...ParticlePresets.explosion,
      startColor: 0x00ff00,
      endColor: 0xffffff,
      maxParticles: 25
    });
    this.dashParticleSystem = new ParticleSystem({
      ...ParticlePresets.trail,
      startColor: 0xffd700,
      endColor: 0xff6b6b,
      emissionRate: 30
    });
    this.levelUpParticles = new ParticleSystem({
      maxParticles: 50,
      emissionRate: 0, // burst only
      particleLife: 3000,
      startSize: 12,
      endSize: 3,
      startColor: 0xffd700,
      endColor: 0xff6b6b,
      startAlpha: 1.0,
      endAlpha: 0.0,
      gravity: -0.1,
      friction: 0.98,
      spread: Math.PI * 2,
      speed: 200,
      speedVariation: 0.7
    });

    // Initialize animation manager
    this.animationManager = new AnimationManager();
  }

  protected async onInitialize(): Promise<void> {
    console.log('Initializing MainGameScene...');

    // Reset game state
    this.score = 0;
    this.level = 1;
    this.difficulty = 1.0;
    this.keys = {};
    this.playerVelocity = { x: 0, y: 0 };
    this.playerTrail = [];
    this.gameStartTime = Date.now();
    this.survivalTime = 0;

    // Reset objectives
    this.objectives = {
      collectItems: { current: 0, target: 10, completed: false },
      reachLevel: { current: 1, target: 3, completed: false },
      surviveTime: { current: 0, target: 60000, completed: false },
      useDash: { current: 0, target: 5, completed: false },
      collectPowerUps: { current: 0, target: 3, completed: false }
    };

    // Create background
    this.createBackground();

    // Create player
    this.createPlayer();

    // Spawn initial collectibles
    this.spawnInitialCollectibles();

    // Initialize visual effects system
    this.visualEffects = new VisualEffectsSystem(this.container, this.screenWidth, this.screenHeight);

    // Add particle systems to the shake container for screen shake effects
    const shakeContainer = this.visualEffects.getShakeContainer();
    shakeContainer.addChild(this.collectParticles.getContainer());
    shakeContainer.addChild(this.powerUpParticles.getContainer());
    shakeContainer.addChild(this.dashParticleSystem.getContainer());
    shakeContainer.addChild(this.levelUpParticles.getContainer());

    // Start game music
    this.assetManager.playMusic('game');

    console.log('MainGameScene initialized');
  }

  private createBackground(): void {
    this.background = new PIXI.Graphics();
    
    // Create a simple gradient background using PixiJS v8 API
    // Sky blue
    this.background.rect(0, 0, this.screenWidth, this.screenHeight);
    this.background.fill({ color: 0x87CEEB, alpha: 0.3 });
    
    // Add some ground
    this.background.rect(0, this.screenHeight - 100, this.screenWidth, 100);
    this.background.fill({ color: 0x228B22, alpha: 0.5 });

    // Add to shake container if available, otherwise to scene
    if (this.visualEffects) {
      this.visualEffects.getShakeContainer().addChild(this.background);
    } else {
      this.addToScene(this.background);
    }
  }

  private createPlayer(): void {
    const playerTexture = this.assetManager.getTexture('player');
    
    if (playerTexture) {
      this.player = new PIXI.Sprite(playerTexture);
    } else {
      console.warn('Player texture not found, creating fallback');
      // Fallback: create a simple colored circle using PixiJS v8 API
      const graphics = new PIXI.Graphics();
      graphics.circle(0, 0, 20);
      graphics.fill(0x3498db);
      
      // Convert graphics to sprite using PixiJS v8 API
      const bounds = graphics.getBounds();
      const texture = PIXI.RenderTexture.create({ 
        width: bounds.width + 10, 
        height: bounds.height + 10 
      });
      
      // Position graphics in center of texture
      graphics.x = (bounds.width + 10) / 2;
      graphics.y = (bounds.height + 10) / 2;
      
      // Create a temporary container and render to texture
      const tempContainer = new PIXI.Container();
      tempContainer.addChild(graphics);
      
      // Use PIXI.Application's renderer if available, otherwise create a basic texture
      try {
        // This will work when running in the actual game context
        const app = new PIXI.Application();
        app.renderer.render({ container: tempContainer, target: texture });
        this.player = new PIXI.Sprite(texture);
      } catch (error) {
        // Fallback for testing environment - just use the graphics directly
        this.player = graphics as any; // Cast to sprite for testing
      }
    }

    // Position player in center-bottom of screen
    if (this.player.anchor) {
      this.player.anchor.set(0.5);
    }
    this.player.x = this.screenWidth / 2;
    this.player.y = this.screenHeight - 150;

    // Add to shake container if available, otherwise to scene
    if (this.visualEffects) {
      this.visualEffects.getShakeContainer().addChild(this.player);
    } else {
      this.addToScene(this.player);
    }
    this.initializePlayerTrail();
    this.initializePlayerEffects();

    // Animate player entrance
    this.player.scale.set(0);
    this.player.alpha = 0;

    this.animationManager.tween({
      target: this.player.scale,
      duration: 600,
      to: { x: 1, y: 1 },
      easing: Easing.easeOutBack,
      delay: 200
    });

    this.animationManager.tween({
      target: this.player,
      duration: 400,
      to: { alpha: 1 },
      easing: Easing.easeOutQuad,
      delay: 200
    });
  }

  private initializePlayerTrail(): void {
    // Create trail segments with enhanced visuals
    for (let i = 0; i < this.trailMaxLength; i++) {
      const trailSegment = new PIXI.Graphics();
      const alpha = (this.trailMaxLength - i) / this.trailMaxLength * 0.8;
      const size = 18 - (i * 1.2);

      // Create gradient-like effect with multiple circles
      trailSegment.circle(0, 0, size);
      trailSegment.fill({ color: 0x3498db, alpha });

      // Add inner glow
      trailSegment.circle(0, 0, size * 0.6);
      trailSegment.fill({ color: 0x87ceeb, alpha: alpha * 0.5 });

      trailSegment.visible = false;

      this.playerTrail.push(trailSegment);
      this.addToScene(trailSegment);
    }
  }

  private initializePlayerEffects(): void {
    if (!this.player) return;

    // Create player glow effect
    this.playerGlow = new PIXI.Graphics();
    this.playerGlow.circle(0, 0, 35);
    this.playerGlow.fill({ color: 0x3498db, alpha: 0.2 });
    this.playerGlow.x = this.player.x;
    this.playerGlow.y = this.player.y;
    if (this.visualEffects) {
      this.visualEffects.getShakeContainer().addChild(this.playerGlow);
    } else {
      this.addToScene(this.playerGlow);
    }

    // Create speed lines for fast movement
    for (let i = 0; i < 8; i++) {
      const speedLine = new PIXI.Graphics();
      speedLine.rect(-2, -20, 4, 40);
      speedLine.fill({ color: 0xffffff, alpha: 0.6 });
      speedLine.visible = false;
      this.speedLines.push(speedLine);
      if (this.visualEffects) {
        this.visualEffects.getShakeContainer().addChild(speedLine);
      } else {
        this.addToScene(speedLine);
      }
    }

    // Create dash particles
    for (let i = 0; i < 15; i++) {
      const particle = new PIXI.Graphics();
      particle.circle(0, 0, 3);
      particle.fill({ color: 0xffd700, alpha: 0.8 });
      particle.visible = false;
      this.dashParticles.push(particle);
      if (this.visualEffects) {
        this.visualEffects.getShakeContainer().addChild(particle);
      } else {
        this.addToScene(particle);
      }
    }
  }

  private updatePlayerTrail(): void {
    if (!this.player) return;

    // Calculate movement intensity
    const speed = Math.sqrt(this.playerVelocity.x ** 2 + this.playerVelocity.y ** 2);
    const isMoving = speed > 10;
    const isFastMoving = speed > 200;

    if (isMoving) {
      // Shift trail positions
      for (let i = this.playerTrail.length - 1; i > 0; i--) {
        const current = this.playerTrail[i];
        const previous = this.playerTrail[i - 1];
        current.x = previous.x;
        current.y = previous.y;
        current.visible = previous.visible;
      }

      // Update first trail segment to player position
      if (this.playerTrail.length > 0) {
        this.playerTrail[0].x = this.player.x;
        this.playerTrail[0].y = this.player.y;
        this.playerTrail[0].visible = true;

        // Enhance trail based on speed
        const intensity = Math.min(speed / this.maxPlayerSpeed, 1);
        this.playerTrail[0].alpha = 0.8 * intensity;
      }
    } else {
      // Fade out trail when not moving
      this.playerTrail.forEach(segment => {
        segment.visible = false;
      });
    }

    // Update player glow
    if (this.playerGlow) {
      this.playerGlow.x = this.player.x;
      this.playerGlow.y = this.player.y;
      const glowIntensity = Math.min(speed / this.maxPlayerSpeed, 1);
      this.playerGlow.alpha = 0.2 + (glowIntensity * 0.3);

      // Pulsing effect when dashing
      if (this.isDashing) {
        const pulse = Math.sin(Date.now() * 0.02) * 0.2 + 0.8;
        this.playerGlow.scale.set(pulse);
      } else {
        this.playerGlow.scale.set(1);
      }
    }

    // Update speed lines for fast movement
    if (isFastMoving && !this.isDashing) {
      this.updateSpeedLines();
    } else {
      this.speedLines.forEach(line => line.visible = false);
    }
  }

  private spawnInitialCollectibles(): void {
    for (let i = 0; i < 3; i++) {
      this.spawnCollectible();
    }
  }

  private spawnCollectible(type: string = 'normal'): void {
    const collectibleTexture = this.assetManager.getTexture('collectible');
    let sprite: PIXI.Sprite;
    let value = 1;
    let color = 0xffd700; // Gold for normal collectibles
    let powerUpType = '';

    // Different collectible types with varying values and effects
    switch (type) {
      case 'bonus':
        value = 3;
        color = 0xff6b6b; // Red for bonus items
        break;
      case 'power':
        value = 5;
        color = 0x4ecdc4; // Teal for power items
        break;
      case 'speed':
        value = 2;
        color = 0x00ff00; // Green for speed boost
        powerUpType = 'speedBoost';
        break;
      case 'multiplier':
        value = 2;
        color = 0xff00ff; // Magenta for score multiplier
        powerUpType = 'scoreMultiplier';
        break;
      case 'magnet':
        value = 1;
        color = 0x0080ff; // Blue for magnet
        powerUpType = 'magnet';
        break;
      case 'shield':
        value = 1;
        color = 0xffffff; // White for shield
        powerUpType = 'invulnerable';
        break;
      default:
        value = 1;
        color = 0xffd700; // Gold for normal items
    }
    
    if (collectibleTexture) {
      sprite = new PIXI.Sprite(collectibleTexture);
      // Tint the sprite based on type
      sprite.tint = color;
    } else {
      // Fallback: create a simple star shape using PixiJS v8 API
      const graphics = new PIXI.Graphics();
      graphics.star(0, 0, 5, 15, 8);
      graphics.fill(color);
      
      // Convert graphics to sprite using PixiJS v8 API
      const bounds = graphics.getBounds();
      const texture = PIXI.RenderTexture.create({ 
        width: bounds.width + 10, 
        height: bounds.height + 10 
      });
      
      // Position graphics in center of texture
      graphics.x = (bounds.width + 10) / 2;
      graphics.y = (bounds.height + 10) / 2;
      
      // Create a temporary container and render to texture
      const tempContainer = new PIXI.Container();
      tempContainer.addChild(graphics);
      
      try {
        // This will work when running in the actual game context
        const app = new PIXI.Application();
        app.renderer.render({ container: tempContainer, target: texture });
        sprite = new PIXI.Sprite(texture);
      } catch (error) {
        // Fallback for testing environment - just use the graphics directly
        sprite = graphics as any; // Cast to sprite for testing
      }
    }

    // Random position (avoid edges and ground area)
    const x = 50 + Math.random() * (this.screenWidth - 100);
    const y = 50 + Math.random() * (this.screenHeight - 200);
    
    if (sprite.anchor) {
      sprite.anchor.set(0.5);
    }
    sprite.x = x;
    sprite.y = y;

    const collectible: GameObject = {
      sprite,
      x,
      y,
      collected: false,
      type,
      value,
      powerUpType,
      spawnTime: Date.now()
    };

    this.collectibles.push(collectible);
    if (this.visualEffects) {
      this.visualEffects.getShakeContainer().addChild(sprite);
    } else {
      this.addToScene(sprite);
    }

    // Animate collectible spawn with scale and fade in
    sprite.scale.set(0);
    sprite.alpha = 0;

    this.animationManager.tween({
      target: sprite.scale,
      duration: 400,
      to: { x: 1, y: 1 },
      easing: Easing.easeOutBack
    });

    this.animationManager.tween({
      target: sprite,
      duration: 300,
      to: { alpha: 1 },
      easing: Easing.easeOutQuad
    });
  } 
 private updateCollectibles(deltaTime: number): void {
    const time = Date.now() * 0.001;
    
    // Simple floating animation with type-based variations
    this.collectibles.forEach((collectible, index) => {
      if (collectible.collected) return;
      
      const baseFloat = Math.sin(time + index * 0.5) * 5;
      let floatMultiplier = 1;
      
      // Different animation patterns for different types
      switch (collectible.type) {
        case 'bonus':
          floatMultiplier = 1.5;
          collectible.sprite.rotation += 0.02 * deltaTime / 16.67;
          break;
        case 'power':
          floatMultiplier = 0.8;
          collectible.sprite.rotation += 0.015 * deltaTime / 16.67;
          // Pulsing effect
          const pulse = 0.9 + Math.sin(time * 3 + index) * 0.1;
          collectible.sprite.scale.set(pulse);
          break;
        default:
          collectible.sprite.rotation += 0.01 * deltaTime / 16.67;
      }
      
      collectible.sprite.y = collectible.y + baseFloat * floatMultiplier;
    });
  }

  private checkCollisions(): void {
    if (!this.player) return;

    this.collectibles.forEach((collectible, index) => {
      if (collectible.collected) return;

      const dx = this.player!.x - collectible.sprite.x;
      const dy = this.player!.y - collectible.sprite.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      // Magnet effect - pull collectibles towards player
      if (this.powerUpEffects.magnetRange > 0 && distance < this.powerUpEffects.magnetRange) {
        const pullStrength = 0.1;
        const normalizedDx = dx / distance;
        const normalizedDy = dy / distance;

        collectible.sprite.x += normalizedDx * pullStrength * distance;
        collectible.sprite.y += normalizedDy * pullStrength * distance;

        // Update collectible position
        collectible.x = collectible.sprite.x;
        collectible.y = collectible.sprite.y;
      }

      // Collection collision (~30 pixels)
      if (distance < 30) {
        this.collectItem(index);
      }
    });
  }

  /**
   * Handles the collection of a collectible item.
   *
   * This method processes the collection event by:
   * 1. Marking the collectible as collected
   * 2. Calculating score with active multipliers
   * 3. Updating progression objectives
   * 4. Triggering power-up effects if applicable
   * 5. Playing visual and audio feedback
   * 6. Checking win conditions
   *
   * @param index - Index of the collectible in the collectibles array
   */
  private collectItem(index: number): void {
    const collectible = this.collectibles[index];
    if (collectible.collected) return; // Prevent double collection

    collectible.collected = true;

    // Calculate score with active multipliers (power-ups can boost score)
    const baseValue = collectible.value || 1;
    const scoreValue = Math.floor(baseValue * this.powerUpEffects.scoreMultiplier);
    this.score += scoreValue;

    // Update progression objectives for win condition tracking
    this.objectives.collectItems.current++;
    if (collectible.powerUpType) {
      this.objectives.collectPowerUps.current++;
    }

    // Handle power-up effects and particle effects
    if (collectible.powerUpType) {
      this.activatePowerUp(collectible.powerUpType);
      this.assetManager.playSound('powerup');

      // Power-up particle burst
      this.powerUpParticles.burst(15, collectible.sprite.x, collectible.sprite.y);

      // Power-up visual effects
      this.visualEffects.powerUpFlash();
      this.visualEffects.chromaticAberrationEffect(3);

      console.log(`Power-up activated: ${collectible.powerUpType}`);
    } else {
      this.assetManager.playSound('collect');

      // Regular collect particle effect
      this.collectParticles.burst(8, collectible.sprite.x, collectible.sprite.y);
    }

    // Update score
    gameActions.updateScore(this.score);

    // Animate collectible collection with scale up and fade out
    this.animationManager.tween({
      target: collectible.sprite.scale,
      duration: 200,
      to: { x: 1.5, y: 1.5 },
      easing: Easing.easeOutQuad
    });

    this.animationManager.tween({
      target: collectible.sprite,
      duration: 200,
      to: { alpha: 0 },
      easing: Easing.easeOutQuad,
      onComplete: () => {
        this.removeFromScene(collectible.sprite);
      }
    });

    console.log(`Item collected! Score: ${this.score}/${this.targetScore} (Value: ${scoreValue}, Type: ${collectible.type})`);

    // Check win condition and level progression
    this.checkWinCondition();
    this.checkLevelProgression();
  }

  private checkWinCondition(): void {
    // Check individual objectives
    this.objectives.collectItems.completed = this.objectives.collectItems.current >= this.objectives.collectItems.target;
    this.objectives.reachLevel.completed = this.objectives.reachLevel.current >= this.objectives.reachLevel.target;
    this.objectives.surviveTime.completed = this.objectives.surviveTime.current >= this.objectives.surviveTime.target;
    this.objectives.useDash.completed = this.objectives.useDash.current >= this.objectives.useDash.target;
    this.objectives.collectPowerUps.completed = this.objectives.collectPowerUps.current >= this.objectives.collectPowerUps.target;

    // Count completed objectives
    const completedObjectives = Object.values(this.objectives).filter(obj => obj.completed).length;
    const totalObjectives = Object.keys(this.objectives).length;

    // Win condition: complete at least 3 out of 5 objectives OR reach score target
    const objectiveWin = completedObjectives >= 3;
    const scoreWin = this.score >= this.targetScore;

    if (objectiveWin || scoreWin) {
      console.log(`Win condition met! Completed ${completedObjectives}/${totalObjectives} objectives, Score: ${this.score}/${this.targetScore}`);
      this.assetManager.playSound('win');
      gameActions.setScreen('win');
    }
  }

  /**
   * Checks and handles level progression based on score.
   *
   * This method implements adaptive difficulty scaling by:
   * 1. Calculating dynamic score requirements that increase with each level
   * 2. Updating the current level when thresholds are met
   * 3. Scaling game difficulty parameters (spawn rates, max objects, etc.)
   * 4. Triggering level-up visual and audio effects
   *
   * The difficulty scaling ensures the game remains challenging as players progress
   * while maintaining a smooth difficulty curve.
   */
  private checkLevelProgression(): void {
    // Calculate dynamic score requirements - each level needs progressively more points
    const baseScorePerLevel = 5;
    const scoreRequirement = Math.floor(
      baseScorePerLevel * (1 + (this.level - 1) * this.difficultyScaling.scoreMultiplierIncrease)
    );
    const newLevel = Math.floor(this.score / scoreRequirement) + 1;

    if (newLevel > this.level) {
      this.level = newLevel;
      this.objectives.reachLevel.current = this.level;

      // Apply overall difficulty multiplier (affects various game systems)
      this.difficulty = 1 + (this.level - 1) * 0.2;

      // Scale spawn rate - collectibles appear faster at higher levels
      const spawnReduction = (this.level - 1) * this.difficultyScaling.spawnRateIncrease;
      this.collectibleSpawnInterval = Math.max(
        this.minSpawnInterval, // Never go below minimum interval
        this.baseSpawnInterval * (1 - spawnReduction)
      );

      // Increase maximum collectibles on screen for more complexity
      this.maxCollectiblesOnScreen = 8 + Math.floor((this.level - 1) * this.difficultyScaling.maxCollectiblesIncrease);

      // Level up particle effect and visual effects
      if (this.player) {
        this.levelUpParticles.burst(30, this.player.x, this.player.y);

        // Visual effects for level up
        this.visualEffects.levelUpFlash();
        this.visualEffects.shake({ intensity: 12, duration: 600, dampening: 0.9 });
        this.visualEffects.chromaticAberrationEffect(5);

        // Player bounce effect
        this.animationManager.bounce(this.player, 1.3, 500);

        // Glow pulse effect
        if (this.playerGlow) {
          this.animationManager.tween({
            target: this.playerGlow,
            duration: 800,
            to: { alpha: 0.8 },
            easing: Easing.easeInOutSine,
            repeat: 2,
            yoyo: true
          });
        }
      }

      console.log(`Level up! Now level ${this.level}, difficulty: ${this.difficulty.toFixed(1)}, spawn interval: ${this.collectibleSpawnInterval}ms`);
    }
  }

  private activatePowerUp(type: string): void {
    const duration = 5000; // 5 seconds for most power-ups
    const currentTime = Date.now();

    // Remove existing power-up of same type
    this.activePowerUps = this.activePowerUps.filter(p => p.type !== type);

    // Add new power-up
    this.activePowerUps.push({
      type,
      duration,
      startTime: currentTime
    });

    // Apply immediate effects
    this.updatePowerUpEffects();
  }

  private updatePowerUpEffects(): void {
    // Reset effects to base values
    this.powerUpEffects = {
      speedBoost: 1.0,
      scoreMultiplier: 1.0,
      magnetRange: 0,
      invulnerable: false
    };

    // Apply active power-ups
    this.activePowerUps.forEach(powerUp => {
      switch (powerUp.type) {
        case 'speedBoost':
          this.powerUpEffects.speedBoost = 1.5;
          break;
        case 'scoreMultiplier':
          this.powerUpEffects.scoreMultiplier = 2.0;
          break;
        case 'magnet':
          this.powerUpEffects.magnetRange = 100;
          break;
        case 'invulnerable':
          this.powerUpEffects.invulnerable = true;
          break;
      }
    });
  }

  private updatePowerUps(deltaTime: number): void {
    const currentTime = Date.now();

    // Remove expired power-ups
    this.activePowerUps = this.activePowerUps.filter(powerUp => {
      return (currentTime - powerUp.startTime) < powerUp.duration;
    });

    // Update effects
    this.updatePowerUpEffects();
  }

  private updateCollectibleSpawning(deltaTime: number): void {
    this.collectibleSpawnTimer += deltaTime;
    
    if (this.collectibleSpawnTimer >= this.collectibleSpawnInterval) {
      // Only spawn if we have fewer than max collectibles on screen
      const activeCollectibles = this.collectibles.filter(c => !c.collected);
      if (activeCollectibles.length < this.maxCollectiblesOnScreen) {
        // Spawn different types based on level and random chance with difficulty scaling
        let type = 'normal';
        const rand = Math.random();

        // Calculate power-up chance based on level
        const basePowerUpChance = 0.2;
        const powerUpChance = Math.min(0.5, basePowerUpChance + (this.level - 1) * this.difficultyScaling.powerUpChanceIncrease);

        if (this.level >= 2 && rand < 0.15) {
          type = 'bonus';
        } else if (this.level >= 3 && rand < 0.08) {
          type = 'power';
        } else if (this.level >= 2 && rand < powerUpChance) {
          // Power-up types with level-based availability
          const powerUpRand = Math.random();
          if (powerUpRand < 0.3) {
            type = 'speed';
          } else if (powerUpRand < 0.6) {
            type = 'multiplier';
          } else if (powerUpRand < 0.85 && this.level >= 3) {
            type = 'magnet';
          } else if (this.level >= 4) {
            type = 'shield';
          } else {
            type = 'speed'; // Fallback for lower levels
          }
        }
        
        this.spawnCollectible(type);
      }
      this.collectibleSpawnTimer = 0;
    }
  }

  private updateSpeedLines(): void {
    if (!this.player) return;

    const time = Date.now() * 0.01;
    const velocityAngle = Math.atan2(this.playerVelocity.y, this.playerVelocity.x);

    this.speedLines.forEach((line, index) => {
      line.visible = true;

      // Position lines behind the player
      const offset = 60 + (index * 15);
      const angle = velocityAngle + Math.PI + (Math.sin(time + index) * 0.3);

      line.x = this.player!.x - Math.cos(angle) * offset;
      line.y = this.player!.y - Math.sin(angle) * offset;
      line.rotation = angle;

      // Animate alpha for dynamic effect
      line.alpha = 0.6 + Math.sin(time * 2 + index) * 0.3;
    });
  }

  private updateDashParticles(deltaTime: number): void {
    if (!this.isDashing || !this.player) return;

    const time = Date.now() * 0.01;

    this.dashParticles.forEach((particle, index) => {
      particle.visible = true;

      // Spread particles around player
      const angle = (index / this.dashParticles.length) * Math.PI * 2 + time;
      const radius = 30 + Math.sin(time + index) * 10;

      particle.x = this.player!.x + Math.cos(angle) * radius;
      particle.y = this.player!.y + Math.sin(angle) * radius;

      // Animate scale and alpha
      const scale = 0.5 + Math.sin(time * 3 + index) * 0.3;
      particle.scale.set(scale);
      particle.alpha = 0.8 + Math.sin(time * 2 + index) * 0.2;
    });
  }

  private updateDashCooldown(deltaTime: number): void {
    if (this.dashCooldown > 0) {
      this.dashCooldown -= deltaTime;
    }

    if (this.isDashing) {
      this.dashTimer -= deltaTime;
      if (this.dashTimer <= 0) {
        this.isDashing = false;
        this.dashParticles.forEach(particle => particle.visible = false);
        this.dashParticleSystem.stop();
      } else if (this.player) {
        // Update dash particle position while dashing
        this.dashParticleSystem.setPosition(this.player.x, this.player.y);
      }
    }
  }

  private updatePlayerMovement(deltaTime: number): void {
    if (!this.player) return;

    // Calculate input direction
    let inputX = 0;
    let inputY = 0;
    
    if (this.keys['ArrowLeft'] || this.keys['KeyA']) {
      inputX -= 1;
    }
    if (this.keys['ArrowRight'] || this.keys['KeyD']) {
      inputX += 1;
    }
    if (this.keys['ArrowUp'] || this.keys['KeyW']) {
      inputY -= 1;
    }
    if (this.keys['ArrowDown'] || this.keys['KeyS']) {
      inputY += 1;
    }

    // Normalize diagonal input
    if (inputX !== 0 && inputY !== 0) {
      inputX *= 0.707; // 1/sqrt(2)
      inputY *= 0.707;
    }

    const deltaSeconds = deltaTime / 1000;

    // Determine current max speed (higher when dashing, affected by speed boost)
    const baseMaxSpeed = this.maxPlayerSpeed * this.powerUpEffects.speedBoost;
    const currentMaxSpeed = this.isDashing ? this.dashSpeed : baseMaxSpeed;
    const currentAcceleration = this.isDashing ? this.playerAcceleration * 2 : this.playerAcceleration;

    // Apply acceleration or deceleration
    if (inputX !== 0) {
      this.playerVelocity.x += inputX * currentAcceleration * deltaSeconds;
    } else {
      // Apply deceleration (faster when not dashing)
      const decel = this.isDashing ? this.playerDeceleration * 0.5 : this.playerDeceleration;
      const decelAmount = decel * deltaSeconds;
      if (Math.abs(this.playerVelocity.x) <= decelAmount) {
        this.playerVelocity.x = 0;
      } else {
        this.playerVelocity.x -= Math.sign(this.playerVelocity.x) * decelAmount;
      }
    }

    if (inputY !== 0) {
      this.playerVelocity.y += inputY * currentAcceleration * deltaSeconds;
    } else {
      // Apply deceleration
      const decel = this.isDashing ? this.playerDeceleration * 0.5 : this.playerDeceleration;
      const decelAmount = decel * deltaSeconds;
      if (Math.abs(this.playerVelocity.y) <= decelAmount) {
        this.playerVelocity.y = 0;
      } else {
        this.playerVelocity.y -= Math.sign(this.playerVelocity.y) * decelAmount;
      }
    }

    // Clamp velocity to current max speed
    const speed = Math.sqrt(this.playerVelocity.x ** 2 + this.playerVelocity.y ** 2);
    if (speed > currentMaxSpeed) {
      this.playerVelocity.x = (this.playerVelocity.x / speed) * currentMaxSpeed;
      this.playerVelocity.y = (this.playerVelocity.y / speed) * currentMaxSpeed;
    }

    // Apply movement
    this.player.x += this.playerVelocity.x * deltaSeconds;
    this.player.y += this.playerVelocity.y * deltaSeconds;

    // Handle screen boundaries with wrapping or clamping
    if (this.screenWrapEnabled) {
      // Screen wrapping
      if (this.player.x < -this.wrapMargin) {
        this.player.x = this.screenWidth + this.wrapMargin;
      } else if (this.player.x > this.screenWidth + this.wrapMargin) {
        this.player.x = -this.wrapMargin;
      }

      if (this.player.y < -this.wrapMargin) {
        this.player.y = this.screenHeight + this.wrapMargin;
      } else if (this.player.y > this.screenHeight + this.wrapMargin) {
        this.player.y = -this.wrapMargin;
      }
    } else {
      // Boundary clamping
      const margin = 25;
      this.player.x = Math.max(margin, Math.min(this.screenWidth - margin, this.player.x));
      this.player.y = Math.max(margin, Math.min(this.screenHeight - margin, this.player.y));
    }

    // Update game store with player position
    gameActions.updatePlayerPosition(this.player.x, this.player.y);
  }

  protected onUpdate(deltaTime: number): void {
    if (!this.player) return;

    // Update survival time
    this.survivalTime = Date.now() - this.gameStartTime;
    this.objectives.surviveTime.current = this.survivalTime;

    // Update power-ups
    this.updatePowerUps(deltaTime);

    // Update dash cooldown and timer
    this.updateDashCooldown(deltaTime);

    // Update player movement based on input
    this.updatePlayerMovement(deltaTime);

    // Update player trail effect
    this.updatePlayerTrail();

    // Update dash particles if dashing
    this.updateDashParticles(deltaTime);

    // Update collectibles (floating animation)
    this.updateCollectibles(deltaTime);

    // Check for collisions
    this.checkCollisions();

    // Spawn new collectibles periodically
    this.updateCollectibleSpawning(deltaTime);

    // Update particle systems
    this.collectParticles.update(deltaTime);
    this.powerUpParticles.update(deltaTime);
    this.dashParticleSystem.update(deltaTime);
    this.levelUpParticles.update(deltaTime);

    // Update animation system
    this.animationManager.update();

    // Update visual effects system
    this.visualEffects.update(deltaTime);
  }

  handleInput(input: InputEvent): void {
    if (input.type === 'keydown') {
      const key = input.code || input.key || '';
      this.keys[key] = true;

      // Play first sound on key press
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS'].includes(key)) {
        // Play move sound
        this.assetManager.playSound('move');
      }

      // Dash with Shift key
      if (key === 'ShiftLeft' || key === 'ShiftRight') {
        this.performDash();
      }

      // Toggle screen wrapping with Space key
      if (key === 'Space') {
        this.screenWrapEnabled = !this.screenWrapEnabled;
        console.log(`Screen wrapping ${this.screenWrapEnabled ? 'enabled' : 'disabled'}`);
      }

      // Pause game on Escape
      if (key === 'Escape') {
        gameActions.setScreen('paused');
      }
    }

    if (input.type === 'keyup') {
      const key = input.code || input.key || '';
      this.keys[key] = false;
    }
  }

  private performDash(): void {
    // Check if dash is available
    if (this.dashCooldown > 0 || this.isDashing) {
      console.log(`Dash on cooldown: ${(this.dashCooldown / 1000).toFixed(1)}s remaining`);
      return;
    }

    // Only dash if player is moving
    const speed = Math.sqrt(this.playerVelocity.x ** 2 + this.playerVelocity.y ** 2);
    if (speed < 50) {
      console.log('Must be moving to dash');
      return;
    }

    // Activate dash
    this.isDashing = true;
    this.dashTimer = this.dashDuration;
    this.dashCooldown = this.dashCooldownMax;

    // Boost velocity in current direction
    const normalizedVx = this.playerVelocity.x / speed;
    const normalizedVy = this.playerVelocity.y / speed;

    this.playerVelocity.x = normalizedVx * this.dashSpeed;
    this.playerVelocity.y = normalizedVy * this.dashSpeed;

    // Start dash particle trail
    if (this.player) {
      this.dashParticleSystem.setPosition(this.player.x, this.player.y);
      this.dashParticleSystem.start();
    }

    // Dash visual effects
    this.visualEffects.chromaticAberrationEffect(4);
    this.visualEffects.flash({
      color: 0x00ffff,
      alpha: 0.2,
      duration: 150
    });

    // Update dash objective
    this.objectives.useDash.current++;

    // Play dash sound
    this.assetManager.playSound('dash');

    console.log('Dash activated!');
  }

  resize(width: number, height: number): void {
    this.screenWidth = width;
    this.screenHeight = height;

    // Resize background if it exists
    if (this.background) {
      this.background.clear();

      // Sky blue
      this.background.rect(0, 0, this.screenWidth, this.screenHeight);
      this.background.fill({ color: 0x87CEEB, alpha: 0.3 });

      // Add some ground
      this.background.rect(0, this.screenHeight - 100, this.screenWidth, 100);
      this.background.fill({ color: 0x228B22, alpha: 0.5 });
    }

    // Resize visual effects system
    if (this.visualEffects) {
      this.visualEffects.resize(width, height);
    }
  }
}