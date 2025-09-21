import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { GameApplication, type GameApplicationConfig } from '../GameApplication';
import * as PIXI from 'pixi.js';

// Mock PixiJS
vi.mock('pixi.js', () => ({
  Application: vi.fn().mockImplementation(() => ({
    init: vi.fn().mockResolvedValue(undefined),
    canvas: document.createElement('canvas'),
    renderer: {
      resize: vi.fn(),
    },
    stage: {
      addChild: vi.fn(),
      removeChild: vi.fn(),
    },
    ticker: {
      add: vi.fn(),
      stop: vi.fn(),
      start: vi.fn(),
      FPS: 60,
    },
    destroy: vi.fn(),
  })),
  Container: vi.fn().mockImplementation(() => ({
    addChild: vi.fn(),
    removeChild: vi.fn(),
    removeChildren: vi.fn(),
  })),
}));

describe('GameApplication', () => {
  let gameApp: GameApplication;
  let config: GameApplicationConfig;

  beforeEach(() => {
    config = {
      width: 800,
      height: 600,
      backgroundColor: 0x000000,
      antialias: true,
      resolution: 1,
    };
    gameApp = new GameApplication(config);
  });

  afterEach(() => {
    if (gameApp.isReady()) {
      gameApp.destroy();
    }
  });

  describe('constructor', () => {
    it('should create a GameApplication instance', () => {
      expect(gameApp).toBeInstanceOf(GameApplication);
      expect(gameApp.app).toBeDefined();
      expect(gameApp.sceneManager).toBeDefined();
    });

    it('should not be initialized initially', () => {
      expect(gameApp.isReady()).toBe(false);
    });
  });

  describe('initialize', () => {
    it('should initialize successfully', async () => {
      await gameApp.initialize();
      
      expect(gameApp.isReady()).toBe(true);
      expect(gameApp.app.init).toHaveBeenCalledWith({
        width: config.width,
        height: config.height,
        backgroundColor: config.backgroundColor,
        antialias: config.antialias,
        resolution: config.resolution,
        canvas: undefined,
      });
    });

    it('should initialize with custom canvas', async () => {
      const canvas = document.createElement('canvas');
      await gameApp.initialize(canvas);
      
      expect(gameApp.app.init).toHaveBeenCalledWith({
        width: config.width,
        height: config.height,
        backgroundColor: config.backgroundColor,
        antialias: config.antialias,
        resolution: config.resolution,
        canvas: canvas,
      });
    });

    it('should not initialize twice', async () => {
      await gameApp.initialize();
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      
      await gameApp.initialize();
      
      expect(consoleSpy).toHaveBeenCalledWith('GameApplication is already initialized');
      consoleSpy.mockRestore();
    });

    it('should handle initialization errors', async () => {
      const error = new Error('Initialization failed');
      gameApp.app.init = vi.fn().mockRejectedValue(error);
      
      await expect(gameApp.initialize()).rejects.toThrow('Initialization failed');
    });
  });

  describe('resize', () => {
    it('should resize when initialized', async () => {
      await gameApp.initialize();
      
      gameApp.resize(1024, 768);
      
      expect(gameApp.app.renderer.resize).toHaveBeenCalledWith(1024, 768);
    });

    it('should warn when not initialized', () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      
      gameApp.resize(1024, 768);
      
      expect(consoleSpy).toHaveBeenCalledWith('Cannot resize: GameApplication not initialized');
      consoleSpy.mockRestore();
    });

    it('should handle resize errors', async () => {
      await gameApp.initialize();
      const error = new Error('Resize failed');
      gameApp.app.renderer.resize = vi.fn().mockImplementation(() => {
        throw error;
      });
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      
      gameApp.resize(1024, 768);
      
      expect(consoleSpy).toHaveBeenCalledWith('Failed to resize GameApplication:', error);
      consoleSpy.mockRestore();
    });
  });

  describe('utility methods', () => {
    beforeEach(async () => {
      await gameApp.initialize();
    });

    it('should return canvas', () => {
      const canvas = gameApp.getCanvas();
      expect(canvas).toBe(gameApp.app.canvas);
    });

    it('should return renderer', () => {
      const renderer = gameApp.getRenderer();
      expect(renderer).toBe(gameApp.app.renderer);
    });

    it('should return stage', () => {
      const stage = gameApp.getStage();
      expect(stage).toBe(gameApp.app.stage);
    });

    it('should return FPS', () => {
      const fps = gameApp.getFPS();
      expect(fps).toBe(60);
    });

    it('should pause and resume', () => {
      gameApp.pause();
      expect(gameApp.app.ticker.stop).toHaveBeenCalled();
      
      gameApp.resume();
      expect(gameApp.app.ticker.start).toHaveBeenCalled();
    });
  });

  describe('destroy', () => {
    it('should destroy successfully when initialized', async () => {
      await gameApp.initialize();
      
      gameApp.destroy();
      
      expect(gameApp.app.ticker.stop).toHaveBeenCalled();
      expect(gameApp.app.destroy).toHaveBeenCalledWith(true, {
        children: true,
        texture: true,
        baseTexture: true,
      });
      expect(gameApp.isReady()).toBe(false);
    });

    it('should handle destroy when not initialized', () => {
      expect(() => gameApp.destroy()).not.toThrow();
    });

    it('should handle destroy errors', async () => {
      await gameApp.initialize();
      const error = new Error('Destroy failed');
      gameApp.app.destroy = vi.fn().mockImplementation(() => {
        throw error;
      });
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      
      gameApp.destroy();
      
      expect(consoleSpy).toHaveBeenCalledWith('Error during GameApplication destruction:', error);
      consoleSpy.mockRestore();
    });
  });
});