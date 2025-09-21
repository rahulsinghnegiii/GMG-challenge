import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { MainGameScene } from '../MainGameScene';
import { DemoAssetManager } from '../../DemoAssetManager';
import * as PIXI from 'pixi.js';

// Mock the game store
vi.mock('../../../stores/gameStore', () => ({
  gameActions: {
    updateScore: vi.fn(),
    setScreen: vi.fn(),
    updatePlayerPosition: vi.fn()
  }
}));

describe('MainGameScene', () => {
  let scene: MainGameScene;
  let mockAssetManager: DemoAssetManager;

  beforeEach(async () => {
    // Create mock asset manager
    mockAssetManager = new DemoAssetManager();
    
    // Mock the asset manager methods
    vi.spyOn(mockAssetManager, 'getTexture').mockReturnValue(undefined);
    vi.spyOn(mockAssetManager, 'playSound').mockImplementation(() => {});
    
    // Create scene
    scene = new MainGameScene(mockAssetManager);
  });

  afterEach(() => {
    if (scene) {
      scene.cleanup();
    }
    vi.clearAllMocks();
  });

  describe('initialization', () => {
    it('should initialize without errors', async () => {
      await expect(scene.initialize()).resolves.not.toThrow();
      expect(scene.getIsInitialized()).toBe(true);
    });

    it('should create player and background', async () => {
      await scene.initialize();
      
      // Check that container has children (background, player, collectibles)
      expect(scene.container.children.length).toBeGreaterThan(0);
    });

    it('should spawn initial collectibles', async () => {
      await scene.initialize();
      
      // Should have background + player + 3 initial collectibles = at least 5 children
      expect(scene.container.children.length).toBeGreaterThanOrEqual(5);
    });
  });

  describe('player movement', () => {
    beforeEach(async () => {
      await scene.initialize();
    });

    it('should handle keyboard input for movement', () => {
      const keydownEvent = {
        type: 'keydown',
        key: 'ArrowRight',
        code: 'ArrowRight'
      };

      expect(() => scene.handleInput(keydownEvent)).not.toThrow();
    });

    it('should handle keyup events', () => {
      const keyupEvent = {
        type: 'keyup',
        key: 'ArrowRight',
        code: 'ArrowRight'
      };

      expect(() => scene.handleInput(keyupEvent)).not.toThrow();
    });

    it('should update player position during update', () => {
      // Simulate key press
      scene.handleInput({
        type: 'keydown',
        key: 'ArrowRight',
        code: 'ArrowRight'
      });

      // Update scene
      scene.update(16.67); // ~60fps

      // Player should have moved (we can't easily test exact position due to private members)
      expect(mockAssetManager.playSound).toHaveBeenCalledWith('move');
    });
  });

  describe('collectibles', () => {
    beforeEach(async () => {
      await scene.initialize();
    });

    it('should update collectibles during update loop', () => {
      expect(() => scene.update(16.67)).not.toThrow();
    });

    it('should handle collision detection', () => {
      // This tests that collision detection doesn't crash
      expect(() => scene.update(16.67)).not.toThrow();
    });
  });

  describe('game mechanics', () => {
    beforeEach(async () => {
      await scene.initialize();
    });

    it('should handle pause input', async () => {
      const escapeEvent = {
        type: 'keydown',
        key: 'Escape',
        code: 'Escape'
      };

      scene.handleInput(escapeEvent);
      
      // Should call gameActions.setScreen with 'paused'
      const { gameActions } = await import('../../../stores/gameStore');
      expect(gameActions.setScreen).toHaveBeenCalledWith('paused');
    });

    it('should handle resize', () => {
      expect(() => scene.resize(1024, 768)).not.toThrow();
    });
  });

  describe('cleanup', () => {
    it('should cleanup properly', async () => {
      await scene.initialize();
      expect(() => scene.cleanup()).not.toThrow();
      expect(scene.getIsInitialized()).toBe(false);
    });
  });
});