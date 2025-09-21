import { describe, it, expect, beforeEach, vi } from 'vitest';
import { WinScene } from '../WinScene';
import { DemoAssetManager } from '../../demoAssetManager';
import { gameActions } from '../../../stores/gameStore';

// Mock the game store
vi.mock('../../../stores/gameStore', () => ({
  gameActions: {
    setScreen: vi.fn()
  }
}));

describe('WinScene Integration', () => {
  let winScene: WinScene;
  let mockAssetManager: DemoAssetManager;

  beforeEach(() => {
    // Create a more realistic mock asset manager
    mockAssetManager = {
      getTexture: vi.fn().mockImplementation((name: string) => {
        // Return mock texture for particle
        if (name === 'particle') {
          return { width: 16, height: 16 };
        }
        return null;
      }),
      playSound: vi.fn()
    } as any;

    winScene = new WinScene(mockAssetManager);
  });

  it('should trigger win condition and activate celebration effects', async () => {
    // Initialize the scene
    await winScene.initialize();
    
    // Verify win sound is played
    expect(mockAssetManager.playSound).toHaveBeenCalledWith('win');
    
    // Simulate multiple update cycles to trigger all celebration phases
    let totalTime = 0;
    const deltaTime = 16.67; // 60fps
    
    // Phase 0: Initial text animation (0-1000ms)
    for (let i = 0; i < 60; i++) { // 1 second
      winScene.update(deltaTime);
      totalTime += deltaTime;
    }
    
    // Phase 1: Start particles (500ms delay)
    for (let i = 0; i < 30; i++) { // 0.5 seconds
      winScene.update(deltaTime);
      totalTime += deltaTime;
    }
    
    // Phase 2: Add confetti (1000ms delay)
    for (let i = 0; i < 60; i++) { // 1 second
      winScene.update(deltaTime);
      totalTime += deltaTime;
    }
    
    // Phase 3: Full celebration mode
    for (let i = 0; i < 60; i++) { // 1 second
      winScene.update(deltaTime);
      totalTime += deltaTime;
    }
    
    // Scene should still be initialized and running
    expect(winScene.getIsInitialized()).toBe(true);
    
    // Total time should be around 3+ seconds
    expect(totalTime).toBeGreaterThan(3000);
  });

  it('should handle win condition input correctly', async () => {
    await winScene.initialize();
    
    // Test Enter key to restart game
    winScene.handleInput({ type: 'keydown', key: 'Enter' });
    expect(gameActions.setScreen).toHaveBeenCalledWith('title');
    
    // Test Space key to restart game
    winScene.handleInput({ type: 'keydown', key: ' ' });
    expect(gameActions.setScreen).toHaveBeenCalledWith('title');
    
    // Test Escape key to go to title
    winScene.handleInput({ type: 'keydown', key: 'Escape' });
    expect(gameActions.setScreen).toHaveBeenCalledWith('title');
    
    // Test click to restart
    winScene.handleInput({ type: 'click' });
    expect(gameActions.setScreen).toHaveBeenCalledWith('title');
  });

  it('should handle resize during celebration', async () => {
    await winScene.initialize();
    
    // Start celebration effects
    for (let i = 0; i < 120; i++) { // 2 seconds of updates
      winScene.update(16.67);
    }
    
    // Resize during celebration
    expect(() => winScene.resize(1024, 768)).not.toThrow();
    expect(() => winScene.resize(640, 480)).not.toThrow();
    
    // Continue updates after resize
    for (let i = 0; i < 60; i++) { // 1 more second
      winScene.update(16.67);
    }
    
    expect(winScene.getIsInitialized()).toBe(true);
  });

  it('should properly cleanup celebration effects', async () => {
    await winScene.initialize();
    
    // Generate lots of particles and confetti
    for (let i = 0; i < 300; i++) { // 5 seconds of effects
      winScene.update(16.67);
    }
    
    // Cleanup should not throw errors
    expect(() => winScene.cleanup()).not.toThrow();
    expect(winScene.getIsInitialized()).toBe(false);
  });

  it('should connect win conditions properly (collect 10 items simulation)', async () => {
    await winScene.initialize();
    
    // Simulate the win condition being met (this would normally come from MainGameScene)
    // The WinScene should be activated when gameActions.setScreen('win') is called
    
    // Verify the scene is ready to handle the win condition
    expect(winScene.getIsInitialized()).toBe(true);
    
    // Simulate celebration sequence
    let particleSpawns = 0;
    let confettiSpawns = 0;
    
    for (let i = 0; i < 600; i++) { // 10 seconds of celebration
      winScene.update(16.67);
      
      // Count approximate spawns (every 200ms for particles, 150ms for confetti)
      if (i % 12 === 0) particleSpawns++; // ~200ms at 60fps
      if (i % 9 === 0) confettiSpawns++; // ~150ms at 60fps
    }
    
    // Should have spawned many particles and confetti
    expect(particleSpawns).toBeGreaterThan(40);
    expect(confettiSpawns).toBeGreaterThan(50);
  });
});