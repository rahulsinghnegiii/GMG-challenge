import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { InputManager, type InputEvent } from '../../game/InputManager';

// Mock PixiJS
vi.mock('pixi.js', () => ({
  Application: vi.fn(() => ({
    init: vi.fn().mockResolvedValue(undefined),
    canvas: document.createElement('canvas'),
    renderer: {
      width: 800,
      height: 600,
      resize: vi.fn()
    },
    stage: {
      addChild: vi.fn(),
      removeChild: vi.fn()
    },
    ticker: {
      add: vi.fn(),
      stop: vi.fn(),
      start: vi.fn(),
      FPS: 60
    },
    destroy: vi.fn()
  }))
}));

// Mock ResizeObserver
global.ResizeObserver = vi.fn(() => ({
  observe: vi.fn(),
  disconnect: vi.fn(),
  unobserve: vi.fn()
}));

describe('Input Integration Tests', () => {
  let inputManager: InputManager;
  let mockCanvas: HTMLCanvasElement;

  beforeEach(() => {
    inputManager = new InputManager();
    mockCanvas = document.createElement('canvas');
    mockCanvas.getBoundingClientRect = vi.fn(() => ({
      left: 0,
      top: 0,
      width: 800,
      height: 600,
      right: 800,
      bottom: 600,
      x: 0,
      y: 0,
      toJSON: () => ({})
    }));
    
    // Add canvas to DOM for event testing
    document.body.appendChild(mockCanvas);
    inputManager.setCanvas(mockCanvas);
  });

  afterEach(() => {
    inputManager.destroy();
    if (mockCanvas.parentNode) {
      mockCanvas.parentNode.removeChild(mockCanvas);
    }
  });

  describe('Keyboard Input Integration', () => {
    it('should handle keyboard events and update state', () => {
      const keydownHandler = vi.fn();
      const keyupHandler = vi.fn();
      
      inputManager.addEventListener('keydown', keydownHandler);
      inputManager.addEventListener('keyup', keyupHandler);

      // Simulate keydown event
      const keydownEvent = new KeyboardEvent('keydown', {
        key: 'a',
        code: 'KeyA',
        bubbles: true
      });
      
      window.dispatchEvent(keydownEvent);
      
      // Check that the handler was called
      expect(keydownHandler).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'keydown',
          key: 'a',
          code: 'KeyA'
        })
      );

      // Check input state
      expect(inputManager.isKeyPressed('KeyA')).toBe(true);

      // Simulate keyup event
      const keyupEvent = new KeyboardEvent('keyup', {
        key: 'a',
        code: 'KeyA',
        bubbles: true
      });
      
      window.dispatchEvent(keyupEvent);
      
      expect(keyupHandler).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'keyup',
          key: 'a',
          code: 'KeyA'
        })
      );

      expect(inputManager.isKeyPressed('KeyA')).toBe(false);
    });

    it('should handle multiple simultaneous key presses', () => {
      const handler = vi.fn();
      inputManager.addEventListener('keydown', handler);

      // Press multiple keys
      const keys = ['KeyA', 'KeyB', 'KeyC'];
      keys.forEach(code => {
        const event = new KeyboardEvent('keydown', { code, bubbles: true });
        window.dispatchEvent(event);
      });

      // All keys should be pressed
      keys.forEach(code => {
        expect(inputManager.isKeyPressed(code)).toBe(true);
      });

      expect(handler).toHaveBeenCalledTimes(3);
    });
  });

  describe('Mouse Input Integration', () => {
    it('should handle mouse events and track position', () => {
      const mousedownHandler = vi.fn();
      const mousemoveHandler = vi.fn();
      const mouseupHandler = vi.fn();
      
      inputManager.addEventListener('mousedown', mousedownHandler);
      inputManager.addEventListener('mousemove', mousemoveHandler);
      inputManager.addEventListener('mouseup', mouseupHandler);

      // Simulate mouse events
      const mousedownEvent = new MouseEvent('mousedown', {
        clientX: 100,
        clientY: 50,
        button: 0,
        bubbles: true
      });
      
      mockCanvas.dispatchEvent(mousedownEvent);
      
      expect(mousedownHandler).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'mousedown',
          x: 100,
          y: 50,
          button: 0
        })
      );

      expect(inputManager.isMousePressed()).toBe(true);
      
      const mousePos = inputManager.getMousePosition();
      expect(mousePos.x).toBe(100);
      expect(mousePos.y).toBe(50);

      // Mouse move
      const mousemoveEvent = new MouseEvent('mousemove', {
        clientX: 150,
        clientY: 75,
        bubbles: true
      });
      
      mockCanvas.dispatchEvent(mousemoveEvent);
      
      expect(mousemoveHandler).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'mousemove',
          x: 150,
          y: 75
        })
      );

      // Mouse up
      const mouseupEvent = new MouseEvent('mouseup', {
        clientX: 150,
        clientY: 75,
        button: 0,
        bubbles: true
      });
      
      mockCanvas.dispatchEvent(mouseupEvent);
      
      expect(mouseupHandler).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'mouseup',
          x: 150,
          y: 75,
          button: 0
        })
      );

      expect(inputManager.isMousePressed()).toBe(false);
    });

    it('should handle coordinate conversion with canvas offset', () => {
      // Mock canvas with offset
      mockCanvas.getBoundingClientRect = vi.fn(() => ({
        left: 100,
        top: 50,
        width: 800,
        height: 600,
        right: 900,
        bottom: 650,
        x: 100,
        y: 50,
        toJSON: () => ({})
      }));

      const handler = vi.fn();
      inputManager.addEventListener('mousedown', handler);

      const mouseEvent = new MouseEvent('mousedown', {
        clientX: 200, // 200 - 100 (canvas left) = 100
        clientY: 150, // 150 - 50 (canvas top) = 100
        button: 0,
        bubbles: true
      });
      
      mockCanvas.dispatchEvent(mouseEvent);
      
      expect(handler).toHaveBeenCalledWith(
        expect.objectContaining({
          x: 100,
          y: 100
        })
      );
    });
  });

  describe('Touch Input Integration', () => {
    it('should handle touch events', () => {
      const touchstartHandler = vi.fn();
      const touchmoveHandler = vi.fn();
      const touchendHandler = vi.fn();
      
      inputManager.addEventListener('touchstart', touchstartHandler);
      inputManager.addEventListener('touchmove', touchmoveHandler);
      inputManager.addEventListener('touchend', touchendHandler);

      // Create mock touch
      const mockTouch = {
        identifier: 1,
        clientX: 100,
        clientY: 50,
        target: mockCanvas
      };

      // Touch start
      const touchstartEvent = new TouchEvent('touchstart', {
        touches: [mockTouch] as any,
        bubbles: true,
        cancelable: true
      });
      
      mockCanvas.dispatchEvent(touchstartEvent);
      
      expect(touchstartHandler).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'touchstart',
          touches: [{ x: 100, y: 50, id: 1 }]
        })
      );

      const touches = inputManager.getTouches();
      expect(touches).toEqual([{ x: 100, y: 50, id: 1 }]);

      // Touch end
      const touchendEvent = new TouchEvent('touchend', {
        touches: [] as any,
        bubbles: true,
        cancelable: true
      });
      
      mockCanvas.dispatchEvent(touchendEvent);
      
      expect(touchendHandler).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'touchend',
          touches: []
        })
      );

      expect(inputManager.getTouches()).toEqual([]);
    });

    it('should handle multi-touch', () => {
      const handler = vi.fn();
      inputManager.addEventListener('touchstart', handler);

      const mockTouches = [
        { identifier: 1, clientX: 100, clientY: 50, target: mockCanvas },
        { identifier: 2, clientX: 200, clientY: 150, target: mockCanvas }
      ];

      const touchEvent = new TouchEvent('touchstart', {
        touches: mockTouches as any,
        bubbles: true,
        cancelable: true
      });
      
      mockCanvas.dispatchEvent(touchEvent);
      
      expect(handler).toHaveBeenCalledWith(
        expect.objectContaining({
          touches: [
            { x: 100, y: 50, id: 1 },
            { x: 200, y: 150, id: 2 }
          ]
        })
      );

      const touches = inputManager.getTouches();
      expect(touches).toHaveLength(2);
    });
  });

  describe('State Change Notifications', () => {
    it('should notify state change listeners', () => {
      const stateChangeHandler = vi.fn();
      inputManager.addStateChangeListener(stateChangeHandler);

      // Trigger a key event
      const keyEvent = new KeyboardEvent('keydown', {
        key: 'a',
        code: 'KeyA',
        bubbles: true
      });
      
      window.dispatchEvent(keyEvent);
      
      expect(stateChangeHandler).toHaveBeenCalledWith(
        expect.objectContaining({
          keys: expect.objectContaining({ KeyA: true }),
          mouse: expect.any(Object),
          touches: expect.any(Array)
        })
      );
    });

    it('should remove state change listeners', () => {
      const handler = vi.fn();
      inputManager.addStateChangeListener(handler);
      inputManager.removeStateChangeListener(handler);

      // Trigger an event
      const keyEvent = new KeyboardEvent('keydown', {
        key: 'a',
        code: 'KeyA',
        bubbles: true
      });
      
      window.dispatchEvent(keyEvent);
      
      expect(handler).not.toHaveBeenCalled();
    });
  });

  describe('Enable/Disable Functionality', () => {
    it('should ignore events when disabled', () => {
      const handler = vi.fn();
      inputManager.addEventListener('keydown', handler);
      
      inputManager.disable();
      
      const keyEvent = new KeyboardEvent('keydown', {
        key: 'a',
        code: 'KeyA',
        bubbles: true
      });
      
      window.dispatchEvent(keyEvent);
      
      expect(handler).not.toHaveBeenCalled();
      expect(inputManager.isKeyPressed('KeyA')).toBe(false);
    });

    it('should clear state when disabled', () => {
      // First press a key
      inputManager.enable();
      const keyEvent = new KeyboardEvent('keydown', {
        key: 'a',
        code: 'KeyA',
        bubbles: true
      });
      window.dispatchEvent(keyEvent);
      
      expect(inputManager.isKeyPressed('KeyA')).toBe(true);
      
      // Disable should clear state
      inputManager.disable();
      
      const state = inputManager.getInputState();
      expect(state.keys).toEqual({});
      expect(state.mouse.pressed).toBe(false);
      expect(state.touches).toEqual([]);
    });
  });

  describe('Error Handling', () => {
    it('should handle errors in event handlers gracefully', () => {
      const faultyHandler = vi.fn(() => {
        throw new Error('Handler error');
      });
      const goodHandler = vi.fn();
      
      inputManager.addEventListener('keydown', faultyHandler);
      inputManager.addEventListener('keydown', goodHandler);
      
      // Mock console.error to verify error logging
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      
      const keyEvent = new KeyboardEvent('keydown', {
        key: 'a',
        code: 'KeyA',
        bubbles: true
      });
      
      window.dispatchEvent(keyEvent);
      
      // Both handlers should be called, error should be logged
      expect(faultyHandler).toHaveBeenCalled();
      expect(goodHandler).toHaveBeenCalled();
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Error in input event handler'),
        expect.any(Error)
      );
      
      consoleSpy.mockRestore();
    });
  });

  describe('Focus Management', () => {
    it('should clear input state on focus loss', () => {
      // Press a key
      const keyEvent = new KeyboardEvent('keydown', {
        key: 'a',
        code: 'KeyA',
        bubbles: true
      });
      window.dispatchEvent(keyEvent);
      
      expect(inputManager.isKeyPressed('KeyA')).toBe(true);
      
      // Simulate focus loss
      const blurEvent = new FocusEvent('blur', { bubbles: true });
      mockCanvas.dispatchEvent(blurEvent);
      
      // State should be cleared
      const state = inputManager.getInputState();
      expect(state.keys).toEqual({});
      expect(state.mouse.pressed).toBe(false);
      expect(state.touches).toEqual([]);
    });

    it('should clear input state on focus gain', () => {
      // Set some state manually (simulating stuck keys)
      const keyEvent = new KeyboardEvent('keydown', {
        key: 'a',
        code: 'KeyA',
        bubbles: true
      });
      window.dispatchEvent(keyEvent);
      
      expect(inputManager.isKeyPressed('KeyA')).toBe(true);
      
      // Simulate focus gain
      const focusEvent = new FocusEvent('focus', { bubbles: true });
      mockCanvas.dispatchEvent(focusEvent);
      
      // Keys should be cleared
      const state = inputManager.getInputState();
      expect(state.keys).toEqual({});
    });
  });
});