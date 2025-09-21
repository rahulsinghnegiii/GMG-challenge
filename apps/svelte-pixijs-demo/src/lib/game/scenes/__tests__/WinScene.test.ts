import { describe, it, expect, beforeEach, vi } from 'vitest';
import { WinScene } from '../WinScene';
import { DemoAssetManager } from '../../demoAssetManager';
import * as PIXI from 'pixi.js';

// Mock PIXI
vi.mock('pixi.js', () => ({
  Container: vi.fn(() => ({
    addChild: vi.fn(),
    removeChild: vi.fn(),
    removeChildren: vi.fn()
  })),
  Graphics: vi.fn(() => ({
    clear: vi.fn(),
    beginFill: vi.fn(),
    endFill: vi.fn(),
    drawRect: vi.fn(),
    drawCircle: vi.fn(),
    drawStar: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    closePath: vi.fn(),
    // PixiJS v8 methods
    rect: vi.fn().mockReturnThis(),
    circle: vi.fn().mockReturnThis(),
    star: vi.fn().mockReturnThis(),
    fill: vi.fn().mockReturnThis()
  })),
  Sprite: vi.fn(() => ({
    anchor: { set: vi.fn() },
    scale: { set: vi.fn() },
    x: 0,
    y: 0,
    alpha: 1,
    rotation: 0
  })),
  Text: vi.fn(() => ({
    anchor: { set: vi.fn() },
    scale: { set: vi.fn() },
    x: 0,
    y: 0,
    style: {}
  })),
  TextStyle: vi.fn(),
  RenderTexture: {
    create: vi.fn(() => ({}))
  },
  autoDetectRenderer: vi.fn(() => ({
    render: vi.fn()
  }))
}));

// Mock game store
vi.mock('../../../stores/gameStore', () => ({
  gameActions: {
    setScreen: vi.fn()
  }
}));

describe('WinScene', () => {
  let winScene: WinScene;
  let mockAssetManager: DemoAssetManager;

  beforeEach(() => {
    // Create mock asset manager
    mockAssetManager = {
      getTexture: vi.fn().mockReturnValue(null),
      playSound: vi.fn()
    } as any;

    winScene = new WinScene(mockAssetManager);
  });

  it('should create a WinScene instance', () => {
    expect(winScene).toBeInstanceOf(WinScene);
    expect(winScene.container).toBeDefined();
  });

  it('should initialize without errors', async () => {
    await expect(winScene.initialize()).resolves.not.toThrow();
    expect(winScene.getIsInitialized()).toBe(true);
  });

  it('should play win sound on initialization', async () => {
    await winScene.initialize();
    expect(mockAssetManager.playSound).toHaveBeenCalledWith('win');
  });

  it('should handle input events', () => {
    const mockInput = {
      type: 'keydown',
      key: 'Enter'
    };

    expect(() => winScene.handleInput(mockInput)).not.toThrow();
  });

  it('should update without errors', () => {
    const deltaTime = 16.67; // ~60fps
    expect(() => winScene.update(deltaTime)).not.toThrow();
  });

  it('should handle resize events', () => {
    expect(() => winScene.resize(1024, 768)).not.toThrow();
  });

  it('should cleanup properly', () => {
    winScene.cleanup();
    expect(winScene.getIsInitialized()).toBe(false);
  });

  it('should create celebration effects during update', async () => {
    await winScene.initialize();
    
    // Simulate several update cycles to trigger particle creation
    for (let i = 0; i < 20; i++) {
      winScene.update(16.67);
    }

    // The scene should handle updates without errors
    expect(winScene.getIsInitialized()).toBe(true);
  });

  it('should handle different input types', () => {
    const inputs = [
      { type: 'keydown', key: 'Enter' },
      { type: 'keydown', key: 'Escape' },
      { type: 'click' }
    ];

    inputs.forEach(input => {
      expect(() => winScene.handleInput(input)).not.toThrow();
    });
  });
});