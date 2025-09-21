import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { SceneManager } from '../SceneManager';
import { GameScene, BaseGameScene } from '../GameScene';
import * as PIXI from 'pixi.js';

// Mock PixiJS
vi.mock('pixi.js', () => ({
  Application: vi.fn().mockImplementation(() => ({
    stage: {
      addChild: vi.fn(),
      removeChild: vi.fn(),
    },
  })),
  Container: vi.fn().mockImplementation(() => ({
    addChild: vi.fn(),
    removeChild: vi.fn(),
    removeChildren: vi.fn(),
  })),
}));

// Mock GameScene implementation for testing
class MockGameScene extends BaseGameScene {
  public initializeCalled = false;
  public updateCalled = false;
  public handleInputCalled = false;
  public cleanupCalled = false;
  public resizeCalled = false;

  protected async onInitialize(): Promise<void> {
    this.initializeCalled = true;
  }

  update(deltaTime: number): void {
    this.updateCalled = true;
  }

  handleInput(input: any): void {
    this.handleInputCalled = true;
  }

  protected onCleanup(): void {
    this.cleanupCalled = true;
  }

  resize(width: number, height: number): void {
    this.resizeCalled = true;
  }
}

describe('SceneManager', () => {
  let sceneManager: SceneManager;
  let mockApp: PIXI.Application;
  let mockScene1: MockGameScene;
  let mockScene2: MockGameScene;

  beforeEach(() => {
    mockApp = new PIXI.Application();
    sceneManager = new SceneManager(mockApp);
    mockScene1 = new MockGameScene();
    mockScene2 = new MockGameScene();
  });

  afterEach(() => {
    sceneManager.destroy();
  });

  describe('constructor', () => {
    it('should create a SceneManager instance', () => {
      expect(sceneManager).toBeInstanceOf(SceneManager);
      expect(sceneManager.getCurrentScene()).toBeNull();
      expect(sceneManager.getCurrentSceneName()).toBeNull();
    });
  });

  describe('initialize', () => {
    it('should initialize successfully', async () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      
      await sceneManager.initialize();
      
      expect(consoleSpy).toHaveBeenCalledWith('SceneManager initialized');
      consoleSpy.mockRestore();
    });
  });

  describe('addScene', () => {
    it('should add a scene successfully', () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      
      sceneManager.addScene('test-scene', mockScene1);
      
      expect(sceneManager.hasScene('test-scene')).toBe(true);
      expect(sceneManager.getSceneCount()).toBe(1);
      expect(consoleSpy).toHaveBeenCalledWith("Scene 'test-scene' added to SceneManager");
      consoleSpy.mockRestore();
    });

    it('should warn when replacing existing scene', () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      
      sceneManager.addScene('test-scene', mockScene1);
      sceneManager.addScene('test-scene', mockScene2);
      
      expect(consoleSpy).toHaveBeenCalledWith("Scene 'test-scene' already exists, replacing it");
      expect(sceneManager.getSceneCount()).toBe(1);
      consoleSpy.mockRestore();
    });
  });

  describe('switchScene', () => {
    beforeEach(() => {
      sceneManager.addScene('scene1', mockScene1);
      sceneManager.addScene('scene2', mockScene2);
    });

    it('should switch to a scene successfully', async () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      
      await sceneManager.switchScene('scene1');
      
      expect(sceneManager.getCurrentScene()).toBe(mockScene1);
      expect(sceneManager.getCurrentSceneName()).toBe('scene1');
      expect(mockScene1.initializeCalled).toBe(true);
      expect(mockApp.stage.addChild).toHaveBeenCalledWith(mockScene1.container);
      expect(consoleSpy).toHaveBeenCalledWith('Switched to scene: scene1');
      consoleSpy.mockRestore();
    });

    it('should cleanup previous scene when switching', async () => {
      await sceneManager.switchScene('scene1');
      await sceneManager.switchScene('scene2');
      
      expect(mockScene1.cleanupCalled).toBe(true);
      expect(mockApp.stage.removeChild).toHaveBeenCalledWith(mockScene1.container);
      expect(sceneManager.getCurrentScene()).toBe(mockScene2);
      expect(sceneManager.getCurrentSceneName()).toBe('scene2');
    });

    it('should throw error for non-existent scene', async () => {
      await expect(sceneManager.switchScene('non-existent')).rejects.toThrow(
        "Scene 'non-existent' not found"
      );
    });

    it('should handle scene initialization errors', async () => {
      const errorScene = new MockGameScene();
      errorScene.initialize = vi.fn().mockRejectedValue(new Error('Init failed'));
      sceneManager.addScene('error-scene', errorScene);
      
      await expect(sceneManager.switchScene('error-scene')).rejects.toThrow(
        'Init failed'
      );
    });
  });

  describe('update', () => {
    it('should update current scene', async () => {
      sceneManager.addScene('test-scene', mockScene1);
      await sceneManager.switchScene('test-scene');
      
      sceneManager.update(16.67);
      
      expect(mockScene1.updateCalled).toBe(true);
    });

    it('should not crash when no current scene', () => {
      expect(() => sceneManager.update(16.67)).not.toThrow();
    });
  });

  describe('resize', () => {
    it('should resize current scene', async () => {
      sceneManager.addScene('test-scene', mockScene1);
      await sceneManager.switchScene('test-scene');
      
      sceneManager.resize(1024, 768);
      
      expect(mockScene1.resizeCalled).toBe(true);
    });

    it('should not crash when no current scene', () => {
      expect(() => sceneManager.resize(1024, 768)).not.toThrow();
    });
  });

  describe('handleInput', () => {
    it('should handle input for current scene', async () => {
      sceneManager.addScene('test-scene', mockScene1);
      await sceneManager.switchScene('test-scene');
      
      const inputEvent = { type: 'click', x: 100, y: 200 };
      sceneManager.handleInput(inputEvent);
      
      expect(mockScene1.handleInputCalled).toBe(true);
    });

    it('should not crash when no current scene', () => {
      const inputEvent = { type: 'click', x: 100, y: 200 };
      expect(() => sceneManager.handleInput(inputEvent)).not.toThrow();
    });
  });

  describe('removeScene', () => {
    beforeEach(() => {
      sceneManager.addScene('scene1', mockScene1);
      sceneManager.addScene('scene2', mockScene2);
    });

    it('should remove inactive scene successfully', () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      
      const removed = sceneManager.removeScene('scene2');
      
      expect(removed).toBe(true);
      expect(sceneManager.hasScene('scene2')).toBe(false);
      expect(sceneManager.getSceneCount()).toBe(1);
      expect(consoleSpy).toHaveBeenCalledWith("Scene 'scene2' removed from SceneManager");
      consoleSpy.mockRestore();
    });

    it('should not remove active scene', async () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await sceneManager.switchScene('scene1');
      
      const removed = sceneManager.removeScene('scene1');
      
      expect(removed).toBe(false);
      expect(sceneManager.hasScene('scene1')).toBe(true);
      expect(consoleSpy).toHaveBeenCalledWith("Cannot remove active scene 'scene1'");
      consoleSpy.mockRestore();
    });

    it('should return false for non-existent scene', () => {
      const removed = sceneManager.removeScene('non-existent');
      expect(removed).toBe(false);
    });
  });

  describe('utility methods', () => {
    beforeEach(() => {
      sceneManager.addScene('scene1', mockScene1);
      sceneManager.addScene('scene2', mockScene2);
    });

    it('should return correct scene names', () => {
      const names = sceneManager.getSceneNames();
      expect(names).toContain('scene1');
      expect(names).toContain('scene2');
      expect(names).toHaveLength(2);
    });

    it('should return correct scene count', () => {
      expect(sceneManager.getSceneCount()).toBe(2);
    });

    it('should check scene existence correctly', () => {
      expect(sceneManager.hasScene('scene1')).toBe(true);
      expect(sceneManager.hasScene('non-existent')).toBe(false);
    });
  });

  describe('destroy', () => {
    it('should destroy all scenes and cleanup', async () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      sceneManager.addScene('scene1', mockScene1);
      sceneManager.addScene('scene2', mockScene2);
      await sceneManager.switchScene('scene1');
      
      sceneManager.destroy();
      
      // Only the initialized scene (scene1) should have onCleanup called
      expect(mockScene1.cleanupCalled).toBe(true);
      // scene2 was never initialized, so its onCleanup won't be called
      expect(mockScene2.cleanupCalled).toBe(false);
      expect(mockApp.stage.removeChild).toHaveBeenCalledWith(mockScene1.container);
      expect(sceneManager.getCurrentScene()).toBeNull();
      expect(sceneManager.getCurrentSceneName()).toBeNull();
      expect(sceneManager.getSceneCount()).toBe(0);
      expect(consoleSpy).toHaveBeenCalledWith('SceneManager destroyed');
      consoleSpy.mockRestore();
    });

    it('should handle destroy when no scenes exist', () => {
      expect(() => sceneManager.destroy()).not.toThrow();
    });
  });
});