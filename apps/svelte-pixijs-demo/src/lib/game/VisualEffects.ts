import * as PIXI from 'pixi.js';
import { AnimationManager, Easing } from './AnimationSystem.js';

export interface ScreenShakeConfig {
  intensity: number;
  duration: number;
  frequency?: number;
  dampening?: number;
}

export interface FlashConfig {
  color: number;
  alpha: number;
  duration: number;
  easing?: (t: number) => number;
}

export interface LightingConfig {
  color: number;
  intensity: number;
  radius: number;
  falloff: number;
  position: { x: number; y: number };
}

/**
 * Visual effects system for screen shake, flash effects, and dynamic lighting
 */
export class VisualEffectsSystem {
  private container: PIXI.Container;
  private animationManager: AnimationManager;
  private screenWidth: number;
  private screenHeight: number;
  
  // Screen shake
  private shakeContainer: PIXI.Container;
  private isShaking = false;
  private shakeOffset = { x: 0, y: 0 };
  
  // Flash effects
  private flashOverlay: PIXI.Graphics;
  
  // Dynamic lighting
  private lightingContainer: PIXI.Container;
  private lights: Map<string, PIXI.Graphics> = new Map();
  private ambientLight = 0.3; // Base ambient lighting level
  
  // Screen effects
  private vignetteOverlay: PIXI.Graphics;
  private chromaticAberration: PIXI.Container;
  
  constructor(container: PIXI.Container, width: number, height: number) {
    this.container = container;
    this.screenWidth = width;
    this.screenHeight = height;
    this.animationManager = new AnimationManager();
    
    this.initializeEffects();
  }

  private initializeEffects(): void {
    // Create shake container
    this.shakeContainer = new PIXI.Container();
    this.container.addChild(this.shakeContainer);
    
    // Create flash overlay
    this.flashOverlay = new PIXI.Graphics();
    this.flashOverlay.rect(0, 0, this.screenWidth, this.screenHeight);
    this.flashOverlay.fill({ color: 0xffffff, alpha: 0 });
    this.flashOverlay.visible = false;
    this.container.addChild(this.flashOverlay);
    
    // Create lighting container
    this.lightingContainer = new PIXI.Container();
    this.lightingContainer.blendMode = 'multiply';
    this.container.addChild(this.lightingContainer);
    
    // Create vignette overlay
    this.vignetteOverlay = new PIXI.Graphics();
    this.createVignette();
    this.vignetteOverlay.alpha = 0.3;
    this.container.addChild(this.vignetteOverlay);
    
    // Create chromatic aberration container
    this.chromaticAberration = new PIXI.Container();
    this.container.addChild(this.chromaticAberration);
  }

  /**
   * Create screen shake effect
   */
  shake(config: ScreenShakeConfig): void {
    if (this.isShaking) return;
    
    this.isShaking = true;
    const frequency = config.frequency || 60;
    const dampening = config.dampening || 0.95;
    let currentIntensity = config.intensity;
    
    const shakeInterval = setInterval(() => {
      if (currentIntensity <= 0.1) {
        clearInterval(shakeInterval);
        this.isShaking = false;
        this.shakeOffset = { x: 0, y: 0 };
        this.updateShakeTransform();
        return;
      }
      
      this.shakeOffset.x = (Math.random() - 0.5) * currentIntensity;
      this.shakeOffset.y = (Math.random() - 0.5) * currentIntensity;
      currentIntensity *= dampening;
      
      this.updateShakeTransform();
    }, 1000 / frequency);
    
    // Stop shake after duration
    setTimeout(() => {
      clearInterval(shakeInterval);
      this.isShaking = false;
      this.shakeOffset = { x: 0, y: 0 };
      this.updateShakeTransform();
    }, config.duration);
  }

  private updateShakeTransform(): void {
    this.shakeContainer.x = this.shakeOffset.x;
    this.shakeContainer.y = this.shakeOffset.y;
  }

  /**
   * Create flash effect
   */
  flash(config: FlashConfig): void {
    this.flashOverlay.clear();
    this.flashOverlay.rect(0, 0, this.screenWidth, this.screenHeight);
    this.flashOverlay.fill({ color: config.color, alpha: config.alpha });
    this.flashOverlay.visible = true;
    this.flashOverlay.alpha = config.alpha;
    
    this.animationManager.tween({
      target: this.flashOverlay,
      duration: config.duration,
      to: { alpha: 0 },
      easing: config.easing || Easing.easeOutQuad,
      onComplete: () => {
        this.flashOverlay.visible = false;
      }
    });
  }

  /**
   * Add dynamic light source
   */
  addLight(id: string, config: LightingConfig): void {
    const light = new PIXI.Graphics();
    this.updateLight(light, config);
    this.lights.set(id, light);
    this.lightingContainer.addChild(light);
  }

  /**
   * Update existing light source
   */
  updateLight(light: PIXI.Graphics, config: LightingConfig): void {
    light.clear();
    
    // Create radial gradient for light falloff
    const gradient = this.createRadialGradient(
      config.radius,
      config.color,
      config.intensity,
      config.falloff
    );
    
    light.circle(0, 0, config.radius);
    light.fill(gradient);
    light.x = config.position.x;
    light.y = config.position.y;
  }

  /**
   * Move light source
   */
  moveLight(id: string, x: number, y: number): void {
    const light = this.lights.get(id);
    if (light) {
      light.x = x;
      light.y = y;
    }
  }

  /**
   * Remove light source
   */
  removeLight(id: string): void {
    const light = this.lights.get(id);
    if (light) {
      this.lightingContainer.removeChild(light);
      light.destroy();
      this.lights.delete(id);
    }
  }

  /**
   * Create radial gradient for lighting
   */
  private createRadialGradient(radius: number, color: number, intensity: number, falloff: number): any {
    // For now, use a simple color with alpha falloff
    // In a more advanced implementation, you could use actual gradients
    const alpha = Math.max(0, Math.min(1, intensity * (1 - falloff)));
    return { color, alpha };
  }

  /**
   * Create vignette effect
   */
  private createVignette(): void {
    this.vignetteOverlay.clear();
    
    const centerX = this.screenWidth / 2;
    const centerY = this.screenHeight / 2;
    const maxRadius = Math.max(this.screenWidth, this.screenHeight) * 0.8;
    
    // Create vignette using multiple circles with decreasing alpha
    for (let i = 0; i < 10; i++) {
      const radius = maxRadius * (1 - i / 10);
      const alpha = i / 10 * 0.5;
      
      this.vignetteOverlay.circle(centerX, centerY, radius);
      this.vignetteOverlay.fill({ color: 0x000000, alpha });
    }
  }

  /**
   * Set vignette intensity
   */
  setVignetteIntensity(intensity: number): void {
    this.vignetteOverlay.alpha = Math.max(0, Math.min(1, intensity));
  }

  /**
   * Create chromatic aberration effect
   */
  chromaticAberrationEffect(intensity: number = 2): void {
    // This is a simplified version - in a real implementation you'd use shaders
    if (intensity <= 0) {
      this.chromaticAberration.visible = false;
      return;
    }
    
    this.chromaticAberration.visible = true;
    this.chromaticAberration.x = intensity;
    this.chromaticAberration.y = intensity;
    
    // Animate the aberration
    this.animationManager.tween({
      target: this.chromaticAberration,
      duration: 200,
      to: { x: 0, y: 0 },
      easing: Easing.easeOutQuad,
      onComplete: () => {
        this.chromaticAberration.visible = false;
      }
    });
  }

  /**
   * Create hit flash effect
   */
  hitFlash(color: number = 0xff0000): void {
    this.flash({
      color,
      alpha: 0.3,
      duration: 150,
      easing: Easing.easeOutQuad
    });
  }

  /**
   * Create power-up flash effect
   */
  powerUpFlash(color: number = 0x00ff00): void {
    this.flash({
      color,
      alpha: 0.4,
      duration: 300,
      easing: Easing.easeOutSine
    });
  }

  /**
   * Create level up flash effect
   */
  levelUpFlash(): void {
    this.flash({
      color: 0xffd700,
      alpha: 0.6,
      duration: 500,
      easing: Easing.easeOutQuad
    });
  }

  /**
   * Update the visual effects system
   */
  update(deltaTime: number): void {
    this.animationManager.update();
  }

  /**
   * Resize the effects system
   */
  resize(width: number, height: number): void {
    this.screenWidth = width;
    this.screenHeight = height;
    
    // Recreate flash overlay
    this.flashOverlay.clear();
    this.flashOverlay.rect(0, 0, width, height);
    this.flashOverlay.fill({ color: 0xffffff, alpha: 0 });
    
    // Recreate vignette
    this.createVignette();
  }

  /**
   * Get the shake container for adding game objects
   */
  getShakeContainer(): PIXI.Container {
    return this.shakeContainer;
  }

  /**
   * Destroy the visual effects system
   */
  destroy(): void {
    this.lights.forEach(light => light.destroy());
    this.lights.clear();
    
    this.flashOverlay.destroy();
    this.lightingContainer.destroy();
    this.vignetteOverlay.destroy();
    this.chromaticAberration.destroy();
    this.shakeContainer.destroy();
    
    this.animationManager.stopAll();
  }
}
