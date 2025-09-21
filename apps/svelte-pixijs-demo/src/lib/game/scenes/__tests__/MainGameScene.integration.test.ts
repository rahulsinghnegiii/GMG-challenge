import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { MainGameScene } from '../MainGameScene';
import { DemoAssetManager } from '../../DemoAssetManager';
import { gameActions } from '../../../stores/gameStore';

// Mock the game store
vi.mock('../../../stores/gameStore', () => ({
  gameActions: {
    updateScore: vi.fn(),
    setScreen: vi.fn(),
    updatePlayerPosition: vi.fn()
  }
}));

describe('MainGameScene Integration', () => {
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
    await scene.initialize();
  });

  afterEach(() => {
    if (scene) {
      scene.cleanup();
    }
    vi.clearAllMocks();
  });

  describe('game mechanics integration', () => {
    it('should handle complete player movement cycle', () => {
      // Simulate player movement sequence
      const movements = [
        { key: 'ArrowRight', code: 'ArrowRight' },
        { key: 'ArrowDown', code: 'ArrowDown' },
        { key: 'ArrowLeft', code: 'ArrowLeft' },
        { key: 'ArrowUp', code: 'ArrowUp' }
      ];

      movements.forEach(movement => {
        // Key down
        scene.handleInput({
          type: 'keydown',
          key: movement.key,
          code: movement.code
        });

        // Update scene
        scene.update(16.67);

        // Key up
        scene.handleInput({
          type: 'keyup',
          key: movement.key,
          code: movement.code
        });
      });

      // Verify sound was played for movement
      expect(mockAssetManager.playSound).toHaveBeenCalledWith('move');
      
      // Verify player position was updated
      expect(gameActions.updatePlayerPosition).toHaveBeenCalled();
    });

    it('should handle game state transitions correctly', () => {
      // Test pause functionality
      scene.handleInput({
        type: 'keydown',
        key: 'Escape',
        code: 'Escape'
      });

      expect(gameActions.setScreen).toHaveBeenCalledWith('paused');
    });

    it('should handle continuous updates without errors', () => {
      // Run multiple update cycles
      for (let i = 0; i < 100; i++) {
        expect(() => scene.update(16.67)).not.toThrow();
      }
    });

    it('should handle resize during gameplay', () => {
      // Start with some movement
      scene.handleInput({
        type: 'keydown',
        key: 'ArrowRight',
        code: 'ArrowRight'
      });

      scene.update(16.67);

      // Resize during gameplay
      expect(() => scene.resize(1024, 768)).not.toThrow();

      // Continue gameplay after resize
      scene.update(16.67);

      scene.handleInput({
        type: 'keyup',
        key: 'ArrowRight',
        code: 'ArrowRight'
      });

      expect(() => scene.update(16.67)).not.toThrow();
    });

    it('should handle multiple input types simultaneously', () => {
      // Simulate multiple keys pressed at once
      const keys = ['ArrowRight', 'ArrowUp', 'KeyA', 'KeyW'];
      
      // Press all keys
      keys.forEach(key => {
        scene.handleInput({
          type: 'keydown',
          key,
          code: key
        });
      });

      // Update scene
      expect(() => scene.update(16.67)).not.toThrow();

      // Release all keys
      keys.forEach(key => {
        scene.handleInput({
          type: 'keyup',
          key,
          code: key
        });
      });

      expect(() => scene.update(16.67)).not.toThrow();
    });
  });

  describe('performance and stability', () => {
    it('should maintain stable performance over time', () => {
      const startTime = performance.now();
      
      // Simulate 5 seconds of gameplay at 60fps
      for (let i = 0; i < 300; i++) {
        scene.update(16.67);
      }
      
      const endTime = performance.now();
      const duration = endTime - startTime;
      
      // Should complete in reasonable time (less than 1 second for 5 seconds of simulation)
      expect(duration).toBeLessThan(1000);
    });

    it('should handle rapid input changes', () => {
      // Rapidly toggle keys
      for (let i = 0; i < 50; i++) {
        scene.handleInput({
          type: 'keydown',
          key: 'ArrowRight',
          code: 'ArrowRight'
        });
        
        scene.handleInput({
          type: 'keyup',
          key: 'ArrowRight',
          code: 'ArrowRight'
        });
        
        scene.update(16.67);
      }

      expect(mockAssetManager.playSound).toHaveBeenCalled();
    });
  });

  describe('error handling', () => {
    it('should handle invalid input gracefully', () => {
      const invalidInputs = [
        { type: 'keydown', key: '', code: '' },
        { type: 'keydown', key: null, code: null },
        { type: 'unknown', key: 'test', code: 'test' },
        { type: 'keydown' } // missing key/code
      ];

      invalidInputs.forEach(input => {
        expect(() => scene.handleInput(input as any)).not.toThrow();
      });
    });

    it('should handle extreme resize values', () => {
      const extremeSizes = [
        [0, 0],
        [1, 1],
        [10000, 10000],
        [-100, -100]
      ];

      extremeSizes.forEach(([width, height]) => {
        expect(() => scene.resize(width, height)).not.toThrow();
      });
    });
  });
});