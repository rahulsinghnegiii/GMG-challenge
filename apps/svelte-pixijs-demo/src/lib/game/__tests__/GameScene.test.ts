import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { BaseGameScene } from '../GameScene';
import * as PIXI from 'pixi.js';

// Mock PixiJS
vi.mock('pixi.js', () => ({
  Container: vi.fn().mockImplementation(() => ({
    addChild: vi.fn(),
    removeChild: vi.fn(),
    removeChildren: vi.fn(),
  })),
}));

// Concrete implementation of BaseGameScene for testing
class TestGameScene extends BaseGameScene {
  public onInitializeCalled = false;
  public updateCalled = false;
  public handleInputCalled = false;
  public onCleanupCalled = false;
  public resizeCalled = false;
  public lastDeltaTime: number | null = null;
  public lastInput: any = null;
  public lastResizeParams: { width: number; height: number } | null = null;

  protected async onInitialize(): Promise<void> {
    this.onInitializeCalled = true;
    // Simulate async initialization
    await new Promise(resolve => setTimeout(resolve, 1));
  }

  update(deltaTime: number): void {
    this.updateCalled = true;
    this.lastDeltaTime = deltaTime;
  }

  handleInput(input: any): void {
    this.handleInputCalled = true;
    this.lastInput = input;
  }

  protected onCleanup(): void {
    this.onCleanupCalled = true;
  }

  resize(width: number, height: number): void {
    this.resizeCalled = true;
    this.lastResizeParams = { width, height };
  }
}

// Test scene that throws error during initialization
class ErrorGameScene extends BaseGameScene {
  protected async onInitialize(): Promise<void> {
    throw new Error('Initialization failed');
  }

  update(deltaTime: number): void {}
  handleInput(input: any): void {}
}

describe('GameScene', () => {
  let testScene: TestGameScene;
  let errorScene: ErrorGameScene;

  beforeEach(() => {
    testScene = new TestGameScene();
    errorScene = new ErrorGameScene();
  });

  afterEach(() => {
    if (testScene.getIsInitialized()) {
      testScene.cleanup();
    }
    if (errorScene.getIsInitialized()) {
      errorScene.cleanup();
    }
  });

  describe('BaseGameScene constructor', () => {
    it('should create a scene with container', () => {
      expect(testScene).toBeInstanceOf(BaseGameScene);
      expect(testScene.container).toBeDefined();
      expect(testScene.getIsInitialized()).toBe(false);
    });

    it('should create a PIXI Container', () => {
      expect(PIXI.Container).toHaveBeenCalled();
    });
  });

  describe('initialize', () => {
    it('should initialize successfully', async () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      
      await testScene.initialize();
      
      expect(testScene.getIsInitialized()).toBe(true);
      expect(testScene.onInitializeCalled).toBe(true);
      expect(consoleSpy).toHaveBeenCalledWith('TestGameScene initialized');
      consoleSpy.mockRestore();
    });

    it('should not initialize twice', async () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      
      await testScene.initialize();
      await testScene.initialize();
      
      expect(consoleSpy).toHaveBeenCalledWith('Scene is already initialized');
      consoleSpy.mockRestore();
    });

    it('should handle initialization errors', async () => {
      await expect(errorScene.initialize()).rejects.toThrow('Initialization failed');
      expect(errorScene.getIsInitialized()).toBe(false);
    });
  });

  describe('update', () => {
    it('should call update with delta time', () => {
      const deltaTime = 16.67;
      
      testScene.update(deltaTime);
      
      expect(testScene.updateCalled).toBe(true);
      expect(testScene.lastDeltaTime).toBe(deltaTime);
    });
  });

  describe('handleInput', () => {
    it('should handle input events', () => {
      const inputEvent = { type: 'click', x: 100, y: 200 };
      
      testScene.handleInput(inputEvent);
      
      expect(testScene.handleInputCalled).toBe(true);
      expect(testScene.lastInput).toEqual(inputEvent);
    });
  });

  describe('resize', () => {
    it('should handle resize events', () => {
      testScene.resize(1024, 768);
      
      expect(testScene.resizeCalled).toBe(true);
      expect(testScene.lastResizeParams).toEqual({ width: 1024, height: 768 });
    });
  });

  describe('cleanup', () => {
    it('should cleanup when initialized', async () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      await testScene.initialize();
      
      testScene.cleanup();
      
      expect(testScene.onCleanupCalled).toBe(true);
      expect(testScene.container.removeChildren).toHaveBeenCalled();
      expect(testScene.getIsInitialized()).toBe(false);
      expect(consoleSpy).toHaveBeenCalledWith('TestGameScene cleaned up');
      consoleSpy.mockRestore();
    });

    it('should not cleanup when not initialized', () => {
      testScene.cleanup();
      
      expect(testScene.onCleanupCalled).toBe(false);
      expect(testScene.container.removeChildren).not.toHaveBeenCalled();
      expect(testScene.getIsInitialized()).toBe(false);
    });

    it('should handle multiple cleanup calls', async () => {
      await testScene.initialize();
      
      testScene.cleanup();
      testScene.cleanup(); // Second call should not crash
      
      expect(testScene.getIsInitialized()).toBe(false);
    });
  });

  describe('scene management methods', () => {
    beforeEach(async () => {
      await testScene.initialize();
    });

    it('should add display objects to scene', () => {
      const mockDisplayObject = { type: 'sprite' } as any;
      
      testScene.addToScene(mockDisplayObject);
      
      expect(testScene.container.addChild).toHaveBeenCalledWith(mockDisplayObject);
    });

    it('should remove display objects from scene', () => {
      const mockDisplayObject = { type: 'sprite' } as any;
      
      testScene.removeFromScene(mockDisplayObject);
      
      expect(testScene.container.removeChild).toHaveBeenCalledWith(mockDisplayObject);
    });
  });

  describe('lifecycle integration', () => {
    it('should follow proper initialization -> update -> cleanup lifecycle', async () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      
      // Initialize
      await testScene.initialize();
      expect(testScene.getIsInitialized()).toBe(true);
      expect(testScene.onInitializeCalled).toBe(true);
      
      // Update
      testScene.update(16.67);
      expect(testScene.updateCalled).toBe(true);
      
      // Handle input
      testScene.handleInput({ type: 'click' });
      expect(testScene.handleInputCalled).toBe(true);
      
      // Resize
      testScene.resize(800, 600);
      expect(testScene.resizeCalled).toBe(true);
      
      // Cleanup
      testScene.cleanup();
      expect(testScene.getIsInitialized()).toBe(false);
      expect(testScene.onCleanupCalled).toBe(true);
      
      consoleSpy.mockRestore();
    });
  });

  describe('error handling', () => {
    it('should handle errors gracefully during lifecycle', async () => {
      // Test that scene can be cleaned up even if initialization failed
      try {
        await errorScene.initialize();
      } catch (error) {
        // Expected to fail
      }
      
      // Should not crash when calling other methods on failed scene
      expect(() => errorScene.update(16.67)).not.toThrow();
      expect(() => errorScene.handleInput({})).not.toThrow();
      expect(() => errorScene.cleanup()).not.toThrow();
    });
  });
});