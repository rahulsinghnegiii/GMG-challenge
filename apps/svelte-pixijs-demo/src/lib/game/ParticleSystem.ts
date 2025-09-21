import * as PIXI from 'pixi.js';

export interface ParticleConfig {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: number;
  alpha: number;
  gravity?: number;
  friction?: number;
  scale?: number;
  rotation?: number;
  rotationSpeed?: number;
}

export interface ParticleSystemConfig {
  maxParticles: number;
  emissionRate: number;
  particleLife: number;
  startSize: number;
  endSize: number;
  startColor: number;
  endColor: number;
  startAlpha: number;
  endAlpha: number;
  gravity: number;
  friction: number;
  spread: number;
  speed: number;
  speedVariation: number;
}

/**
 * Reusable particle system for visual effects
 */
export class ParticleSystem {
  private particles: ParticleConfig[] = [];
  private graphics: PIXI.Graphics[] = [];
  private container: PIXI.Container;
  private config: ParticleSystemConfig;
  private emissionTimer = 0;
  private isActive = false;
  private position = { x: 0, y: 0 };

  constructor(config: Partial<ParticleSystemConfig> = {}) {
    this.container = new PIXI.Container();
    
    // Default configuration
    this.config = {
      maxParticles: 50,
      emissionRate: 10, // particles per second
      particleLife: 2000, // milliseconds
      startSize: 5,
      endSize: 1,
      startColor: 0xffffff,
      endColor: 0x888888,
      startAlpha: 1.0,
      endAlpha: 0.0,
      gravity: 0.1,
      friction: 0.98,
      spread: Math.PI * 2, // full circle
      speed: 100,
      speedVariation: 0.5,
      ...config
    };

    // Pre-create graphics objects for performance
    for (let i = 0; i < this.config.maxParticles; i++) {
      const graphic = new PIXI.Graphics();
      graphic.visible = false;
      this.graphics.push(graphic);
      this.container.addChild(graphic);
    }
  }

  /**
   * Set the position of the particle emitter
   */
  setPosition(x: number, y: number): void {
    this.position.x = x;
    this.position.y = y;
  }

  /**
   * Start emitting particles
   */
  start(): void {
    this.isActive = true;
  }

  /**
   * Stop emitting particles (existing particles continue)
   */
  stop(): void {
    this.isActive = false;
  }

  /**
   * Stop emitting and clear all particles
   */
  clear(): void {
    this.isActive = false;
    this.particles = [];
    this.graphics.forEach(graphic => {
      graphic.visible = false;
    });
  }

  /**
   * Emit a burst of particles
   */
  burst(count: number, x?: number, y?: number): void {
    const emitX = x !== undefined ? x : this.position.x;
    const emitY = y !== undefined ? y : this.position.y;
    
    for (let i = 0; i < count; i++) {
      this.createParticle(emitX, emitY);
    }
  }

  /**
   * Create a single particle
   */
  private createParticle(x: number, y: number): void {
    if (this.particles.length >= this.config.maxParticles) {
      return;
    }

    const angle = Math.random() * this.config.spread - this.config.spread / 2;
    const speed = this.config.speed * (1 + (Math.random() - 0.5) * this.config.speedVariation);
    
    const particle: ParticleConfig = {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: this.config.particleLife,
      maxLife: this.config.particleLife,
      size: this.config.startSize,
      color: this.config.startColor,
      alpha: this.config.startAlpha,
      gravity: this.config.gravity,
      friction: this.config.friction,
      scale: 1.0,
      rotation: 0,
      rotationSpeed: (Math.random() - 0.5) * 0.1
    };

    this.particles.push(particle);
  }

  /**
   * Update the particle system
   */
  update(deltaTime: number): void {
    // Emit new particles if active
    if (this.isActive && this.config.emissionRate > 0) {
      this.emissionTimer += deltaTime;
      const emissionInterval = 1000 / this.config.emissionRate;
      
      while (this.emissionTimer >= emissionInterval) {
        this.createParticle(this.position.x, this.position.y);
        this.emissionTimer -= emissionInterval;
      }
    }

    // Update existing particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const particle = this.particles[i];
      
      // Update physics
      particle.vy += particle.gravity || 0;
      particle.vx *= particle.friction || 1;
      particle.vy *= particle.friction || 1;
      
      particle.x += particle.vx * (deltaTime / 1000);
      particle.y += particle.vy * (deltaTime / 1000);
      
      // Update rotation
      if (particle.rotationSpeed) {
        particle.rotation += particle.rotationSpeed * deltaTime;
      }
      
      // Update life
      particle.life -= deltaTime;
      
      // Remove dead particles
      if (particle.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      
      // Update visual properties based on life
      const lifeRatio = particle.life / particle.maxLife;
      const invLifeRatio = 1 - lifeRatio;
      
      // Interpolate size
      particle.size = this.config.startSize * lifeRatio + this.config.endSize * invLifeRatio;
      
      // Interpolate alpha
      particle.alpha = this.config.startAlpha * lifeRatio + this.config.endAlpha * invLifeRatio;
      
      // Interpolate color (simple linear interpolation)
      const startR = (this.config.startColor >> 16) & 0xFF;
      const startG = (this.config.startColor >> 8) & 0xFF;
      const startB = this.config.startColor & 0xFF;
      
      const endR = (this.config.endColor >> 16) & 0xFF;
      const endG = (this.config.endColor >> 8) & 0xFF;
      const endB = this.config.endColor & 0xFF;
      
      const r = Math.floor(startR * lifeRatio + endR * invLifeRatio);
      const g = Math.floor(startG * lifeRatio + endG * invLifeRatio);
      const b = Math.floor(startB * lifeRatio + endB * invLifeRatio);
      
      particle.color = (r << 16) | (g << 8) | b;
    }

    // Render particles
    this.renderParticles();
  }

  /**
   * Render all particles to graphics objects
   */
  private renderParticles(): void {
    // Hide all graphics first
    this.graphics.forEach(graphic => {
      graphic.visible = false;
      graphic.clear();
    });

    // Render active particles
    this.particles.forEach((particle, index) => {
      if (index >= this.graphics.length) return;
      
      const graphic = this.graphics[index];
      graphic.visible = true;
      graphic.clear();
      
      // Draw particle
      graphic.circle(0, 0, particle.size);
      graphic.fill({ color: particle.color, alpha: particle.alpha });
      
      // Position and transform
      graphic.x = particle.x;
      graphic.y = particle.y;
      graphic.rotation = particle.rotation || 0;
      graphic.scale.set(particle.scale || 1);
    });
  }

  /**
   * Get the container for adding to scene
   */
  getContainer(): PIXI.Container {
    return this.container;
  }

  /**
   * Get the number of active particles
   */
  getParticleCount(): number {
    return this.particles.length;
  }

  /**
   * Check if the system has any active particles
   */
  hasActiveParticles(): boolean {
    return this.particles.length > 0;
  }

  /**
   * Destroy the particle system and clean up resources
   */
  destroy(): void {
    this.clear();
    this.graphics.forEach(graphic => {
      graphic.destroy();
    });
    this.graphics = [];
    this.container.destroy();
  }
}

/**
 * Predefined particle system configurations
 */
export const ParticlePresets = {
  explosion: {
    maxParticles: 30,
    emissionRate: 0, // burst only
    particleLife: 1500,
    startSize: 8,
    endSize: 2,
    startColor: 0xff6b6b,
    endColor: 0xffd700,
    startAlpha: 1.0,
    endAlpha: 0.0,
    gravity: 0.2,
    friction: 0.95,
    spread: Math.PI * 2,
    speed: 150,
    speedVariation: 0.8
  },
  
  sparkle: {
    maxParticles: 20,
    emissionRate: 5,
    particleLife: 2000,
    startSize: 4,
    endSize: 1,
    startColor: 0xffd700,
    endColor: 0xffffff,
    startAlpha: 1.0,
    endAlpha: 0.0,
    gravity: -0.05,
    friction: 0.99,
    spread: Math.PI * 0.5,
    speed: 50,
    speedVariation: 0.6
  },
  
  trail: {
    maxParticles: 15,
    emissionRate: 20,
    particleLife: 800,
    startSize: 6,
    endSize: 1,
    startColor: 0x3498db,
    endColor: 0x87ceeb,
    startAlpha: 0.8,
    endAlpha: 0.0,
    gravity: 0,
    friction: 0.98,
    spread: Math.PI * 0.2,
    speed: 30,
    speedVariation: 0.3
  }
};
