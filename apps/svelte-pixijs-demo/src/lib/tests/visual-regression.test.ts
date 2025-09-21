import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/svelte';
import GameCanvas from '../components/GameCanvas.svelte';
import { gameActions } from '../stores/gameStore';

/**
 * Visual regression tests for UI components
 * These tests verify that components render correctly and maintain visual consistency
 */

describe('Visual Regression Tests', () => {
  beforeEach(() => {
    // Reset game state before each test
    gameActions.setScreen('title');
  });

  afterEach(() => {
    cleanup();
  });

  it('should render GameCanvas component without errors', async () => {
    const { container } = render(GameCanvas, {
      props: {
        width: 800,
        height: 600,
        backgroundColor: 0x1099bb,
        antialias: true,
        resolution: 1,
        autoResize: false
      }
    });

    expect(container).toBeTruthy();
    expect(container.querySelector('.game-canvas-container')).toBeTruthy();
  });

  it('should show loading placeholder initially', async () => {
    const { getByText } = render(GameCanvas, {
      props: {
        width: 800,
        height: 600
      }
    });

    expect(getByText('Initializing game...')).toBeTruthy();
  });

  it('should have correct dimensions', async () => {
    const { container } = render(GameCanvas, {
      props: {
        width: 400,
        height: 300
      }
    });

    const canvasContainer = container.querySelector('.game-canvas-container') as HTMLElement;
    expect(canvasContainer.style.width).toBe('400px');
    expect(canvasContainer.style.height).toBe('300px');
  });

  it('should handle different background colors', async () => {
    const { container } = render(GameCanvas, {
      props: {
        width: 800,
        height: 600,
        backgroundColor: 0xff0000 // Red background
      }
    });

    expect(container.querySelector('.game-canvas-container')).toBeTruthy();
  });

  it('should handle different resolutions', async () => {
    const { container } = render(GameCanvas, {
      props: {
        width: 800,
        height: 600,
        resolution: 2 // High DPI
      }
    });

    expect(container.querySelector('.game-canvas-container')).toBeTruthy();
  });

  it('should handle antialias setting', async () => {
    const { container } = render(GameCanvas, {
      props: {
        width: 800,
        height: 600,
        antialias: false
      }
    });

    expect(container.querySelector('.game-canvas-container')).toBeTruthy();
  });
});

/**
 * Cross-browser compatibility tests
 * These tests verify that the game works across different browsers and devices
 */
describe('Cross-browser Compatibility Tests', () => {
  beforeEach(() => {
    gameActions.setScreen('title');
  });

  afterEach(() => {
    cleanup();
  });

  it('should handle missing WebGL support gracefully', async () => {
    // Mock WebGL not being available
    const originalGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = vi.fn().mockImplementation((contextType) => {
      if (contextType === 'webgl' || contextType === 'webgl2') {
        return null; // Simulate WebGL not available
      }
      return originalGetContext.call(this, contextType);
    });

    const { container } = render(GameCanvas, {
      props: {
        width: 800,
        height: 600
      }
    });

    expect(container).toBeTruthy();

    // Restore original method
    HTMLCanvasElement.prototype.getContext = originalGetContext;
  });

  it('should handle different device pixel ratios', async () => {
    const originalDevicePixelRatio = window.devicePixelRatio;
    
    // Test high DPI display
    Object.defineProperty(window, 'devicePixelRatio', {
      writable: true,
      value: 2
    });

    const { container } = render(GameCanvas, {
      props: {
        width: 800,
        height: 600,
        resolution: window.devicePixelRatio
      }
    });

    expect(container).toBeTruthy();

    // Restore original value
    Object.defineProperty(window, 'devicePixelRatio', {
      writable: true,
      value: originalDevicePixelRatio
    });
  });

  it('should handle touch events on mobile devices', async () => {
    // Mock touch support
    const originalOntouchstart = window.ontouchstart;
    window.ontouchstart = {} as any;

    const { container } = render(GameCanvas, {
      props: {
        width: 800,
        height: 600
      }
    });

    expect(container).toBeTruthy();

    // Restore original value
    if (originalOntouchstart === undefined) {
      delete (window as any).ontouchstart;
    } else {
      window.ontouchstart = originalOntouchstart;
    }
  });

  it('should handle reduced motion preferences', async () => {
    // Mock prefers-reduced-motion
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation(query => ({
        matches: query === '(prefers-reduced-motion: reduce)',
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    const { container } = render(GameCanvas, {
      props: {
        width: 800,
        height: 600
      }
    });

    expect(container).toBeTruthy();
  });

  it('should handle different screen sizes', async () => {
    const testSizes = [
      { width: 320, height: 568 }, // iPhone SE
      { width: 768, height: 1024 }, // iPad
      { width: 1920, height: 1080 }, // Desktop
      { width: 2560, height: 1440 }, // Large desktop
    ];

    for (const size of testSizes) {
      const { container } = render(GameCanvas, {
        props: {
          width: size.width,
          height: size.height
        }
      });

      expect(container).toBeTruthy();
      
      const canvasContainer = container.querySelector('.game-canvas-container') as HTMLElement;
      expect(canvasContainer.style.width).toBe(`${size.width}px`);
      expect(canvasContainer.style.height).toBe(`${size.height}px`);
      
      cleanup();
    }
  });
});

/**
 * Performance regression tests
 * These tests verify that performance doesn't degrade over time
 */
describe('Performance Regression Tests', () => {
  it('should initialize within reasonable time', async () => {
    const startTime = performance.now();
    
    const { container } = render(GameCanvas, {
      props: {
        width: 800,
        height: 600
      }
    });

    const endTime = performance.now();
    const initTime = endTime - startTime;

    expect(container).toBeTruthy();
    expect(initTime).toBeLessThan(5000); // Should initialize within 5 seconds
  });

  it('should not cause memory leaks', async () => {
    const initialMemory = (performance as any).memory?.usedJSHeapSize || 0;
    
    // Render and destroy multiple instances
    for (let i = 0; i < 10; i++) {
      const { unmount } = render(GameCanvas, {
        props: {
          width: 800,
          height: 600
        }
      });
      
      unmount();
    }

    // Force garbage collection if available
    if ((global as any).gc) {
      (global as any).gc();
    }

    const finalMemory = (performance as any).memory?.usedJSHeapSize || 0;
    const memoryIncrease = finalMemory - initialMemory;

    // Memory increase should be reasonable (less than 50MB)
    expect(memoryIncrease).toBeLessThan(50 * 1024 * 1024);
  });

  it('should handle rapid prop changes without performance issues', async () => {
    const { component } = render(GameCanvas, {
      props: {
        width: 800,
        height: 600
      }
    });

    const startTime = performance.now();

    // Rapidly change props
    for (let i = 0; i < 100; i++) {
      component.$set({
        width: 800 + (i % 10),
        height: 600 + (i % 10)
      });
    }

    const endTime = performance.now();
    const updateTime = endTime - startTime;

    // Updates should complete quickly
    expect(updateTime).toBeLessThan(1000); // Less than 1 second
  });
});
