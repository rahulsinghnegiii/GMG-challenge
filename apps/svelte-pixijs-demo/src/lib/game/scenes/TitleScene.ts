import * as PIXI from 'pixi.js';
import { BaseGameScene } from '../GameScene.js';
import type { InputEvent } from '../InputManager.js';
import { DemoAssetManager } from '../demoAssetManager.js';
import { gameActions } from '../../stores/gameStore.js';
import { AnimationManager, Easing } from '../AnimationSystem.js';

/**
 * Title scene that provides animated background for the title screen
 * Features floating particles and subtle animations
 */
export class TitleScene extends BaseGameScene {
  private particles: PIXI.Sprite[] = [];
  private background: PIXI.Graphics | null = null;
  private assetManager: DemoAssetManager;
  private animationTime = 0;
  private screenWidth = 800;
  private screenHeight = 600;
  private animationManager: AnimationManager;

  constructor(assetManager: DemoAssetManager) {
    super();
    this.assetManager = assetManager;
    this.animationManager = new AnimationManager();
  }

  protected async onInitialize(): Promise<void> {
    console.log('Initializing TitleScene...');

    // Create gradient background
    this.createBackground();

    // Create floating particles
    this.createParticles();

    // Add some decorative elements
    this.createDecorativeElements();

    // Start title screen music
    this.assetManager.playMusic('title');

    console.log('TitleScene initialized with', this.particles.length, 'particles');
  }

  /**
   * Create animated gradient background
   */
  private createBackground(): void {
    this.background = new PIXI.Graphics();
    
    // Create a gradient-like effect with multiple rectangles
    const colors = [0x1a1a2e, 0x16213e, 0x0f3460];
    const height = this.screenHeight / colors.length;

    colors.forEach((color, index) => {
      this.background!.beginFill(color, 0.8);
      this.background!.drawRect(0, index * height, this.screenWidth, height);
      this.background!.endFill();
    });

    this.addToScene(this.background);
  }

  /**
   * Create floating particle system
   */
  private createParticles(): void {
    const particleTexture = this.assetManager.getTexture('particle');
    
    if (!particleTexture) {
      console.warn('Particle texture not found, creating fallback particles');
      this.createFallbackParticles();
      return;
    }

    // Create 20 floating particles
    for (let i = 0; i < 20; i++) {
      const particle = new PIXI.Sprite(particleTexture);
      
      // Random position
      particle.x = Math.random() * this.screenWidth;
      particle.y = Math.random() * this.screenHeight;
      
      // Random scale
      const scale = 0.5 + Math.random() * 0.5;
      particle.scale.set(scale);
      
      // Random alpha
      particle.alpha = 0.3 + Math.random() * 0.4;
      
      // Store original position for animation
      (particle as any).originalY = particle.y;
      (particle as any).speed = 0.5 + Math.random() * 1.5;
      (particle as any).amplitude = 20 + Math.random() * 30;
      (particle as any).phase = Math.random() * Math.PI * 2;

      this.particles.push(particle);
      this.addToScene(particle);
    }
  }

  /**
   * Create fallback particles using graphics if texture is not available
   */
  private createFallbackParticles(): void {
    for (let i = 0; i < 15; i++) {
      const particle = new PIXI.Graphics();
      particle.beginFill(0xffffff, 0.6);
      particle.drawCircle(0, 0, 2 + Math.random() * 3);
      particle.endFill();
      
      // Random position
      particle.x = Math.random() * this.screenWidth;
      particle.y = Math.random() * this.screenHeight;
      
      // Store animation properties
      (particle as any).originalY = particle.y;
      (particle as any).speed = 0.5 + Math.random() * 1.5;
      (particle as any).amplitude = 20 + Math.random() * 30;
      (particle as any).phase = Math.random() * Math.PI * 2;

      this.particles.push(particle as any);
      this.addToScene(particle);
    }
  }

  /**
   * Create decorative elements (stars, etc.)
   */
  private createDecorativeElements(): void {
    // Create some larger decorative stars
    for (let i = 0; i < 5; i++) {
      const star = new PIXI.Graphics();
      star.beginFill(0xffd700, 0.4);
      star.drawStar(0, 0, 5, 8, 4);
      star.endFill();
      
      star.x = Math.random() * this.screenWidth;
      star.y = Math.random() * this.screenHeight;
      
      // Store animation properties
      (star as any).rotationSpeed = (Math.random() - 0.5) * 0.02;
      (star as any).pulseSpeed = 0.01 + Math.random() * 0.02;
      (star as any).originalAlpha = star.alpha;

      this.particles.push(star as any);
      this.addToScene(star);
    }
  }

  update(deltaTime: number): void {
    this.animationTime += deltaTime;

    // Animate particles
    this.particles.forEach((particle, index) => {
      const props = particle as any;
      
      // Floating motion
      if (props.originalY !== undefined) {
        particle.y = props.originalY + Math.sin(this.animationTime * props.speed + props.phase) * props.amplitude;
      }
      
      // Rotation for stars
      if (props.rotationSpeed !== undefined) {
        particle.rotation += props.rotationSpeed * deltaTime;
      }
      
      // Pulsing effect for stars
      if (props.pulseSpeed !== undefined && props.originalAlpha !== undefined) {
        particle.alpha = props.originalAlpha + Math.sin(this.animationTime * props.pulseSpeed) * 0.2;
      }
      
      // Wrap particles that go off screen
      if (particle.y > this.screenHeight + 50) {
        particle.y = -50;
        props.originalY = particle.y;
      }
    });

    // Subtle background color animation
    if (this.background) {
      const colorShift = Math.sin(this.animationTime * 0.001) * 0.1;
      this.background.alpha = 0.8 + colorShift;
    }

    // Update animation system
    this.animationManager.update();
  }

  handleInput(input: InputEvent): void {
    // Handle input for scene transitions
    if (input.type === 'keydown' && input.key === 'Enter') {
      this.startGame();
    }
    
    if (input.type === 'click') {
      this.startGame();
    }
  }

  /**
   * Transition to game scene with smooth fade out
   */
  private startGame(): void {
    console.log('Starting game from TitleScene');

    // Play transition sound
    this.assetManager.playSound('collect'); // Use collect sound for button press

    // Stop title music
    this.assetManager.stopMusic();

    // Fade out all particles and background
    this.particles.forEach(particle => {
      this.animationManager.fadeOut(particle, 300);
    });

    if (this.background) {
      this.animationManager.fadeOut(this.background, 300);
    }

    // Fade out the entire scene
    this.animationManager.fadeOut(this.container, 400, Easing.easeInQuad);

    // Transition to playing screen after fade
    setTimeout(() => {
      gameActions.setScreen('playing');
    }, 400);
  }

  resize(width: number, height: number): void {
    this.screenWidth = width;
    this.screenHeight = height;

    // Resize background
    if (this.background) {
      this.background.clear();
      
      const colors = [0x1a1a2e, 0x16213e, 0x0f3460];
      const segmentHeight = height / colors.length;

      colors.forEach((color, index) => {
        this.background!.beginFill(color, 0.8);
        this.background!.drawRect(0, index * segmentHeight, width, segmentHeight);
        this.background!.endFill();
      });
    }

    // Reposition particles within new bounds
    this.particles.forEach(particle => {
      if (particle.x > width) {
        particle.x = Math.random() * width;
      }
      if (particle.y > height) {
        particle.y = Math.random() * height;
        (particle as any).originalY = particle.y;
      }
    });
  }

  protected onCleanup(): void {
    this.particles = [];
    this.background = null;
    this.animationTime = 0;
    console.log('TitleScene cleaned up');
  }
}