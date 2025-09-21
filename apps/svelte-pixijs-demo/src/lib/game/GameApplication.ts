import * as PIXI from 'pixi.js';
import { SceneManager } from './SceneManager';
import { InputManager } from './InputManager';
import { PerformanceMonitor } from './PerformanceMonitor';

/**
 * Configuration interface for GameApplication initialization
 */
export interface GameApplicationConfig {
  /** Canvas width in pixels */
  width: number;
  /** Canvas height in pixels */
  height: number;
  /** Background color as hex number (e.g., 0x1099bb) */
  backgroundColor: number;
  /** Enable antialiasing for smoother graphics */
  antialias: boolean;
  /** Rendering resolution multiplier (typically devicePixelRatio) */
  resolution: number;
}

/**
 * Main game application class that orchestrates the entire game system.
 *
 * This class serves as the central hub for:
 * - PixiJS application management
 * - Scene management and transitions
 * - Input handling and routing
 * - Performance monitoring
 * - Game loop coordination
 *
 * @example
 * ```typescript
 * const config: GameApplicationConfig = {
 *   width: 800,
 *   height: 600,
 *   backgroundColor: 0x1099bb,
 *   antialias: true,
 *   resolution: window.devicePixelRatio || 1
 * };
 *
 * const gameApp = new GameApplication(config);
 * await gameApp.initialize();
 * ```
 */
export class GameApplication {
  /** PixiJS application instance for rendering */
  public app: PIXI.Application;
  /** Scene manager for handling game states and transitions */
  public sceneManager: SceneManager;
  /** Input manager for keyboard, mouse, and touch events */
  public inputManager: InputManager;
  /** Performance monitor for tracking FPS and benchmarks */
  public performanceMonitor: PerformanceMonitor;

  /** Canvas element reference */
  private canvas: HTMLCanvasElement | null = null;
  /** Initialization state flag */
  private isInitialized = false;

  /**
   * Creates a new GameApplication instance.
   *
   * @param config - Configuration object for the game application
   */
  constructor(private config: GameApplicationConfig) {
    // Initialize PixiJS Application
    this.app = new PIXI.Application();
    this.sceneManager = new SceneManager(this.app);
    this.inputManager = new InputManager();
    this.performanceMonitor = new PerformanceMonitor();
  }

  /**
   * Initializes the game application and all its subsystems.
   *
   * This method:
   * - Initializes the PixiJS application with the provided configuration
   * - Sets up the canvas and input handling
   * - Configures the scene manager
   * - Starts the game loop
   *
   * @param canvas - Optional canvas element to use (if not provided, PixiJS creates one)
   * @throws {Error} If initialization fails
   */
  async initialize(canvas?: HTMLCanvasElement): Promise<void> {
    if (this.isInitialized) {
      console.warn('GameApplication is already initialized');
      return;
    }

    try {
      // Initialize the PixiJS application
      await this.app.init({
        width: this.config.width,
        height: this.config.height,
        backgroundColor: this.config.backgroundColor,
        antialias: this.config.antialias,
        resolution: this.config.resolution,
        canvas: canvas,
      });

      this.canvas = this.app.canvas as HTMLCanvasElement;
      
      // Set up the input manager
      this.inputManager.setCanvas(this.canvas);
      
      // Set up input event routing to scene manager
      this.setupInputRouting();
      
      // Set up the scene manager
      await this.sceneManager.initialize();
      
      // Start the application ticker
      this.app.ticker.add(this.update.bind(this));
      
      this.isInitialized = true;
      console.log('GameApplication initialized successfully');
      
    } catch (error) {
      console.error('Failed to initialize GameApplication:', error);
      throw error;
    }
  }

  private update(deltaTime: number): void {
    // Start performance benchmark for frame
    this.performanceMonitor.startBenchmark('frame');

    // Update performance metrics
    this.performanceMonitor.update();

    // Update the current scene
    this.performanceMonitor.startBenchmark('scene-update');
    this.sceneManager.update(deltaTime);
    this.performanceMonitor.endBenchmark('scene-update');

    // End frame benchmark
    this.performanceMonitor.endBenchmark('frame');
  }

  private setupInputRouting(): void {
    // Route all input events to the scene manager
    const inputTypes = ['keydown', 'keyup', 'mousedown', 'mouseup', 'mousemove', 'touchstart', 'touchend', 'touchmove'];
    
    inputTypes.forEach(type => {
      this.inputManager.addEventListener(type, (inputEvent) => {
        this.sceneManager.handleInput(inputEvent);
      });
    });
  }

  resize(width: number, height: number): void {
    if (!this.isInitialized) {
      console.warn('Cannot resize: GameApplication not initialized');
      return;
    }

    try {
      this.app.renderer.resize(width, height);
      this.sceneManager.resize(width, height);
      console.log(`GameApplication resized to ${width}x${height}`);
    } catch (error) {
      console.error('Failed to resize GameApplication:', error);
    }
  }

  getCanvas(): HTMLCanvasElement | null {
    return this.canvas;
  }

  getRenderer(): PIXI.Renderer {
    return this.app.renderer;
  }

  getStage(): PIXI.Container {
    return this.app.stage;
  }

  destroy(): void {
    if (!this.isInitialized) {
      return;
    }

    try {
      // Stop the ticker
      this.app.ticker.stop();
      
      // Destroy input manager
      this.inputManager.destroy();
      
      // Destroy scene manager
      this.sceneManager.destroy();

      // Destroy performance monitor
      this.performanceMonitor.destroy();

      // Destroy the PixiJS application
      this.app.destroy(true, {
        children: true,
        texture: true,
        baseTexture: true,
      });
      
      this.canvas = null;
      this.isInitialized = false;
      
      console.log('GameApplication destroyed successfully');
    } catch (error) {
      console.error('Error during GameApplication destruction:', error);
    }
  }

  isReady(): boolean {
    return this.isInitialized;
  }

  // Utility methods for common operations
  addToStage(displayObject: PIXI.DisplayObject): void {
    this.app.stage.addChild(displayObject);
  }

  removeFromStage(displayObject: PIXI.DisplayObject): void {
    this.app.stage.removeChild(displayObject);
  }

  // Get current FPS
  getFPS(): number {
    return this.app.ticker.FPS;
  }

  // Pause/Resume the application
  pause(): void {
    this.app.ticker.stop();
  }

  resume(): void {
    this.app.ticker.start();
  }
}