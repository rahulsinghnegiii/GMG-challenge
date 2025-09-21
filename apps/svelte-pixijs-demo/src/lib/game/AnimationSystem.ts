import * as PIXI from 'pixi.js';

export type EasingFunction = (t: number) => number;

/**
 * Common easing functions for animations
 */
export const Easing = {
  linear: (t: number): number => t,
  
  easeInQuad: (t: number): number => t * t,
  easeOutQuad: (t: number): number => t * (2 - t),
  easeInOutQuad: (t: number): number => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t,
  
  easeInCubic: (t: number): number => t * t * t,
  easeOutCubic: (t: number): number => (--t) * t * t + 1,
  easeInOutCubic: (t: number): number => t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1,
  
  easeInQuart: (t: number): number => t * t * t * t,
  easeOutQuart: (t: number): number => 1 - (--t) * t * t * t,
  easeInOutQuart: (t: number): number => t < 0.5 ? 8 * t * t * t * t : 1 - 8 * (--t) * t * t * t,
  
  easeInSine: (t: number): number => 1 - Math.cos(t * Math.PI / 2),
  easeOutSine: (t: number): number => Math.sin(t * Math.PI / 2),
  easeInOutSine: (t: number): number => -(Math.cos(Math.PI * t) - 1) / 2,
  
  easeInExpo: (t: number): number => t === 0 ? 0 : Math.pow(2, 10 * (t - 1)),
  easeOutExpo: (t: number): number => t === 1 ? 1 : 1 - Math.pow(2, -10 * t),
  easeInOutExpo: (t: number): number => {
    if (t === 0) return 0;
    if (t === 1) return 1;
    if (t < 0.5) return Math.pow(2, 20 * t - 10) / 2;
    return (2 - Math.pow(2, -20 * t + 10)) / 2;
  },
  
  easeInBack: (t: number): number => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return c3 * t * t * t - c1 * t * t;
  },
  easeOutBack: (t: number): number => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  easeInOutBack: (t: number): number => {
    const c1 = 1.70158;
    const c2 = c1 * 1.525;
    return t < 0.5
      ? (Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2)) / 2
      : (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2;
  },
  
  easeInBounce: (t: number): number => 1 - Easing.easeOutBounce(1 - t),
  easeOutBounce: (t: number): number => {
    const n1 = 7.5625;
    const d1 = 2.75;
    
    if (t < 1 / d1) {
      return n1 * t * t;
    } else if (t < 2 / d1) {
      return n1 * (t -= 1.5 / d1) * t + 0.75;
    } else if (t < 2.5 / d1) {
      return n1 * (t -= 2.25 / d1) * t + 0.9375;
    } else {
      return n1 * (t -= 2.625 / d1) * t + 0.984375;
    }
  },
  easeInOutBounce: (t: number): number => {
    return t < 0.5
      ? (1 - Easing.easeOutBounce(1 - 2 * t)) / 2
      : (1 + Easing.easeOutBounce(2 * t - 1)) / 2;
  }
};

export interface TweenConfig {
  target: any;
  duration: number;
  from?: Record<string, number>;
  to: Record<string, number>;
  easing?: EasingFunction;
  onUpdate?: (target: any, progress: number) => void;
  onComplete?: (target: any) => void;
  delay?: number;
  repeat?: number;
  yoyo?: boolean;
}

export class Tween {
  private target: any;
  private duration: number;
  private from: Record<string, number>;
  private to: Record<string, number>;
  private easing: EasingFunction;
  private onUpdate?: (target: any, progress: number) => void;
  private onComplete?: (target: any) => void;
  private delay: number;
  private repeat: number;
  private yoyo: boolean;
  
  private startTime = 0;
  private isActive = false;
  private isComplete = false;
  private currentRepeat = 0;
  private isReversed = false;
  private delayTimer = 0;

  constructor(config: TweenConfig) {
    this.target = config.target;
    this.duration = config.duration;
    this.to = config.to;
    this.easing = config.easing || Easing.linear;
    this.onUpdate = config.onUpdate;
    this.onComplete = config.onComplete;
    this.delay = config.delay || 0;
    this.repeat = config.repeat || 0;
    this.yoyo = config.yoyo || false;
    
    // Set initial values
    this.from = {};
    for (const key in this.to) {
      this.from[key] = config.from?.[key] ?? this.target[key] ?? 0;
    }
  }

  start(): void {
    this.isActive = true;
    this.isComplete = false;
    this.startTime = Date.now();
    this.delayTimer = 0;
    this.currentRepeat = 0;
    this.isReversed = false;
  }

  stop(): void {
    this.isActive = false;
  }

  update(): boolean {
    if (!this.isActive || this.isComplete) {
      return false;
    }

    const currentTime = Date.now();
    
    // Handle delay
    if (this.delay > 0 && this.delayTimer < this.delay) {
      this.delayTimer = currentTime - this.startTime;
      return true;
    }

    // Calculate progress
    const elapsed = currentTime - this.startTime - this.delay;
    let progress = Math.min(elapsed / this.duration, 1);
    
    // Apply easing
    const easedProgress = this.easing(progress);
    
    // Interpolate values
    for (const key in this.to) {
      const fromValue = this.isReversed ? this.to[key] : this.from[key];
      const toValue = this.isReversed ? this.from[key] : this.to[key];
      this.target[key] = fromValue + (toValue - fromValue) * easedProgress;
    }
    
    // Call update callback
    if (this.onUpdate) {
      this.onUpdate(this.target, progress);
    }
    
    // Check if tween is complete
    if (progress >= 1) {
      // Handle repeat and yoyo
      if (this.repeat > 0 && this.currentRepeat < this.repeat) {
        this.currentRepeat++;
        
        if (this.yoyo) {
          this.isReversed = !this.isReversed;
        }
        
        this.startTime = currentTime;
        return true;
      }
      
      // Tween is complete
      this.isComplete = true;
      this.isActive = false;
      
      if (this.onComplete) {
        this.onComplete(this.target);
      }
      
      return false;
    }
    
    return true;
  }

  isRunning(): boolean {
    return this.isActive && !this.isComplete;
  }
}

/**
 * Animation manager for handling multiple tweens
 */
export class AnimationManager {
  private tweens: Tween[] = [];
  private screenTransitions: Map<string, () => void> = new Map();

  /**
   * Create and start a new tween
   */
  tween(config: TweenConfig): Tween {
    const tween = new Tween(config);
    tween.start();
    this.tweens.push(tween);
    return tween;
  }

  /**
   * Create a fade in animation
   */
  fadeIn(target: PIXI.DisplayObject, duration: number = 500, easing: EasingFunction = Easing.easeOutQuad): Tween {
    return this.tween({
      target,
      duration,
      from: { alpha: 0 },
      to: { alpha: 1 },
      easing
    });
  }

  /**
   * Create a fade out animation
   */
  fadeOut(target: PIXI.DisplayObject, duration: number = 500, easing: EasingFunction = Easing.easeOutQuad): Tween {
    return this.tween({
      target,
      duration,
      to: { alpha: 0 },
      easing
    });
  }

  /**
   * Create a scale animation
   */
  scale(target: PIXI.DisplayObject, toScale: number, duration: number = 300, easing: EasingFunction = Easing.easeOutBack): Tween {
    return this.tween({
      target: target.scale,
      duration,
      to: { x: toScale, y: toScale },
      easing
    });
  }

  /**
   * Create a slide animation
   */
  slide(target: PIXI.DisplayObject, toX: number, toY: number, duration: number = 500, easing: EasingFunction = Easing.easeOutQuad): Tween {
    return this.tween({
      target,
      duration,
      to: { x: toX, y: toY },
      easing
    });
  }

  /**
   * Create a bounce animation
   */
  bounce(target: PIXI.DisplayObject, intensity: number = 1.2, duration: number = 600): Tween {
    return this.tween({
      target: target.scale,
      duration,
      to: { x: intensity, y: intensity },
      easing: Easing.easeOutBounce,
      repeat: 1,
      yoyo: true
    });
  }

  /**
   * Create a shake animation
   */
  shake(target: PIXI.DisplayObject, intensity: number = 10, duration: number = 300): Tween {
    const originalX = target.x;
    const originalY = target.y;
    
    return this.tween({
      target,
      duration,
      to: { x: originalX, y: originalY },
      easing: Easing.linear,
      onUpdate: (target, progress) => {
        const shake = intensity * (1 - progress);
        target.x = originalX + (Math.random() - 0.5) * shake;
        target.y = originalY + (Math.random() - 0.5) * shake;
      },
      onComplete: (target) => {
        target.x = originalX;
        target.y = originalY;
      }
    });
  }

  /**
   * Update all active tweens
   */
  update(): void {
    this.tweens = this.tweens.filter(tween => tween.update());
  }

  /**
   * Stop all tweens
   */
  stopAll(): void {
    this.tweens.forEach(tween => tween.stop());
    this.tweens = [];
  }

  /**
   * Get the number of active tweens
   */
  getActiveTweenCount(): number {
    return this.tweens.length;
  }

  /**
   * Register a screen transition
   */
  registerTransition(name: string, transition: () => void): void {
    this.screenTransitions.set(name, transition);
  }

  /**
   * Execute a screen transition
   */
  executeTransition(name: string): void {
    const transition = this.screenTransitions.get(name);
    if (transition) {
      transition();
    }
  }
}

/**
 * Global animation manager instance
 */
export const animationManager = new AnimationManager();
