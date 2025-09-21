import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { InputManager } from '../InputManager';

describe('InputManager API', () => {
  let inputManager: InputManager;

  beforeEach(() => {
    inputManager = new InputManager();
  });

  afterEach(() => {
    inputManager.destroy();
  });

  it('should have all required methods', () => {
    // Event listener methods
    expect(typeof inputManager.addEventListener).toBe('function');
    expect(typeof inputManager.removeEventListener).toBe('function');
    
    // State change listener methods
    expect(typeof inputManager.addStateChangeListener).toBe('function');
    expect(typeof inputManager.removeStateChangeListener).toBe('function');
    
    // State query methods
    expect(typeof inputManager.getInputState).toBe('function');
    expect(typeof inputManager.isKeyPressed).toBe('function');
    expect(typeof inputManager.isMousePressed).toBe('function');
    expect(typeof inputManager.getMousePosition).toBe('function');
    expect(typeof inputManager.getTouches).toBe('function');
    
    // Control methods
    expect(typeof inputManager.enable).toBe('function');
    expect(typeof inputManager.disable).toBe('function');
    expect(typeof inputManager.setCanvas).toBe('function');
    expect(typeof inputManager.destroy).toBe('function');
  });

  it('should allow adding and removing state change listeners', () => {
    const handler = () => {};
    
    // Should not throw
    expect(() => inputManager.addStateChangeListener(handler)).not.toThrow();
    expect(() => inputManager.removeStateChangeListener(handler)).not.toThrow();
  });
});