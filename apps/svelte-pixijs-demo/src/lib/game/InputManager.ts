export interface InputEvent {
  type: 'keydown' | 'keyup' | 'mousedown' | 'mouseup' | 'mousemove' | 'touchstart' | 'touchend' | 'touchmove';
  key?: string;
  code?: string;
  x?: number;
  y?: number;
  button?: number;
  touches?: Array<{ x: number; y: number; id: number }>;
  preventDefault?: () => void;
  stopPropagation?: () => void;
  timestamp: number;
  target?: EventTarget | null;
}

export interface InputState {
  keys: Record<string, boolean>;
  mouse: {
    x: number;
    y: number;
    pressed: boolean;
    button: number;
  };
  touches: Array<{ x: number; y: number; id: number }>;
}

export type InputEventHandler = (event: InputEvent) => void;
export type InputStateChangeHandler = (state: InputState) => void;

export class InputManager {
  private canvas: HTMLCanvasElement | null = null;
  private inputState: InputState = {
    keys: {},
    mouse: { x: 0, y: 0, pressed: false, button: -1 },
    touches: []
  };
  private eventHandlers: Map<string, Set<InputEventHandler>> = new Map();
  private stateChangeHandlers: Set<InputStateChangeHandler> = new Set();
  private isEnabled = true;
  private boundEventHandlers: Map<string, EventListener> = new Map();

  constructor() {
    this.initializeEventHandlers();
  }

  private initializeEventHandlers(): void {
    // Initialize event handler sets
    const eventTypes = ['keydown', 'keyup', 'mousedown', 'mouseup', 'mousemove', 'touchstart', 'touchend', 'touchmove'];
    eventTypes.forEach(type => {
      this.eventHandlers.set(type, new Set());
    });
  }

  setCanvas(canvas: HTMLCanvasElement): void {
    if (this.canvas) {
      this.removeEventListeners();
    }
    
    this.canvas = canvas;
    this.addEventListeners();
  }

  private addEventListeners(): void {
    if (!this.canvas) return;

    // Create bound event handlers to ensure proper cleanup
    const keyDownHandler = this.handleKeyDown.bind(this);
    const keyUpHandler = this.handleKeyUp.bind(this);
    const mouseDownHandler = this.handleMouseDown.bind(this);
    const mouseUpHandler = this.handleMouseUp.bind(this);
    const mouseMoveHandler = this.handleMouseMove.bind(this);
    const contextMenuHandler = this.preventDefault.bind(this);
    const touchStartHandler = this.handleTouchStart.bind(this);
    const touchEndHandler = this.handleTouchEnd.bind(this);
    const touchMoveHandler = this.handleTouchMove.bind(this);
    const focusHandler = this.handleFocus.bind(this);
    const blurHandler = this.handleBlur.bind(this);

    // Store bound handlers for cleanup
    this.boundEventHandlers.set('keydown', keyDownHandler);
    this.boundEventHandlers.set('keyup', keyUpHandler);
    this.boundEventHandlers.set('mousedown', mouseDownHandler);
    this.boundEventHandlers.set('mouseup', mouseUpHandler);
    this.boundEventHandlers.set('mousemove', mouseMoveHandler);
    this.boundEventHandlers.set('contextmenu', contextMenuHandler);
    this.boundEventHandlers.set('touchstart', touchStartHandler);
    this.boundEventHandlers.set('touchend', touchEndHandler);
    this.boundEventHandlers.set('touchmove', touchMoveHandler);
    this.boundEventHandlers.set('focus', focusHandler);
    this.boundEventHandlers.set('blur', blurHandler);

    // Keyboard events (attached to window for global capture)
    window.addEventListener('keydown', keyDownHandler);
    window.addEventListener('keyup', keyUpHandler);

    // Mouse events (attached to canvas)
    this.canvas.addEventListener('mousedown', mouseDownHandler);
    this.canvas.addEventListener('mouseup', mouseUpHandler);
    this.canvas.addEventListener('mousemove', mouseMoveHandler);
    this.canvas.addEventListener('contextmenu', contextMenuHandler);

    // Touch events (attached to canvas)
    this.canvas.addEventListener('touchstart', touchStartHandler, { passive: false });
    this.canvas.addEventListener('touchend', touchEndHandler, { passive: false });
    this.canvas.addEventListener('touchmove', touchMoveHandler, { passive: false });

    // Focus management
    this.canvas.tabIndex = 0; // Make canvas focusable
    this.canvas.addEventListener('focus', focusHandler);
    this.canvas.addEventListener('blur', blurHandler);
  }

  private removeEventListeners(): void {
    if (!this.canvas) return;

    // Remove keyboard events using stored bound handlers
    const keyDownHandler = this.boundEventHandlers.get('keydown');
    const keyUpHandler = this.boundEventHandlers.get('keyup');
    if (keyDownHandler) window.removeEventListener('keydown', keyDownHandler);
    if (keyUpHandler) window.removeEventListener('keyup', keyUpHandler);

    // Remove mouse events
    const mouseDownHandler = this.boundEventHandlers.get('mousedown');
    const mouseUpHandler = this.boundEventHandlers.get('mouseup');
    const mouseMoveHandler = this.boundEventHandlers.get('mousemove');
    const contextMenuHandler = this.boundEventHandlers.get('contextmenu');
    if (mouseDownHandler) this.canvas.removeEventListener('mousedown', mouseDownHandler);
    if (mouseUpHandler) this.canvas.removeEventListener('mouseup', mouseUpHandler);
    if (mouseMoveHandler) this.canvas.removeEventListener('mousemove', mouseMoveHandler);
    if (contextMenuHandler) this.canvas.removeEventListener('contextmenu', contextMenuHandler);

    // Remove touch events
    const touchStartHandler = this.boundEventHandlers.get('touchstart');
    const touchEndHandler = this.boundEventHandlers.get('touchend');
    const touchMoveHandler = this.boundEventHandlers.get('touchmove');
    if (touchStartHandler) this.canvas.removeEventListener('touchstart', touchStartHandler);
    if (touchEndHandler) this.canvas.removeEventListener('touchend', touchEndHandler);
    if (touchMoveHandler) this.canvas.removeEventListener('touchmove', touchMoveHandler);

    // Remove focus events
    const focusHandler = this.boundEventHandlers.get('focus');
    const blurHandler = this.boundEventHandlers.get('blur');
    if (focusHandler) this.canvas.removeEventListener('focus', focusHandler);
    if (blurHandler) this.canvas.removeEventListener('blur', blurHandler);
  }

  private preventDefault(event: Event): void {
    event.preventDefault();
  }

  private handleKeyDown(event: KeyboardEvent): void {
    if (!this.isEnabled) return;

    this.inputState.keys[event.code] = true;
    
    const inputEvent: InputEvent = {
      type: 'keydown',
      key: event.key,
      code: event.code,
      preventDefault: () => event.preventDefault(),
      stopPropagation: () => event.stopPropagation(),
      timestamp: Date.now(),
      target: event.target
    };

    this.dispatchEvent('keydown', inputEvent);
  }

  private handleKeyUp(event: KeyboardEvent): void {
    if (!this.isEnabled) return;

    this.inputState.keys[event.code] = false;
    
    const inputEvent: InputEvent = {
      type: 'keyup',
      key: event.key,
      code: event.code,
      preventDefault: () => event.preventDefault(),
      stopPropagation: () => event.stopPropagation(),
      timestamp: Date.now(),
      target: event.target
    };

    this.dispatchEvent('keyup', inputEvent);
  }

  private handleMouseDown(event: MouseEvent): void {
    if (!this.isEnabled || !this.canvas) return;

    const rect = this.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    this.inputState.mouse.pressed = true;
    this.inputState.mouse.button = event.button;
    this.inputState.mouse.x = x;
    this.inputState.mouse.y = y;

    const inputEvent: InputEvent = {
      type: 'mousedown',
      x,
      y,
      button: event.button,
      preventDefault: () => event.preventDefault(),
      stopPropagation: () => event.stopPropagation(),
      timestamp: Date.now(),
      target: event.target
    };

    this.dispatchEvent('mousedown', inputEvent);
  }

  private handleMouseUp(event: MouseEvent): void {
    if (!this.isEnabled || !this.canvas) return;

    const rect = this.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    this.inputState.mouse.pressed = false;
    this.inputState.mouse.button = -1;
    this.inputState.mouse.x = x;
    this.inputState.mouse.y = y;

    const inputEvent: InputEvent = {
      type: 'mouseup',
      x,
      y,
      button: event.button,
      preventDefault: () => event.preventDefault(),
      stopPropagation: () => event.stopPropagation(),
      timestamp: Date.now(),
      target: event.target
    };

    this.dispatchEvent('mouseup', inputEvent);
  }

  private handleMouseMove(event: MouseEvent): void {
    if (!this.isEnabled || !this.canvas) return;

    const rect = this.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    this.inputState.mouse.x = x;
    this.inputState.mouse.y = y;

    const inputEvent: InputEvent = {
      type: 'mousemove',
      x,
      y,
      button: event.button,
      preventDefault: () => event.preventDefault(),
      stopPropagation: () => event.stopPropagation(),
      timestamp: Date.now(),
      target: event.target
    };

    this.dispatchEvent('mousemove', inputEvent);
  }

  private handleTouchStart(event: TouchEvent): void {
    if (!this.isEnabled || !this.canvas) return;

    event.preventDefault();
    
    const rect = this.canvas.getBoundingClientRect();
    const touches = Array.from(event.touches).map(touch => ({
      x: touch.clientX - rect.left,
      y: touch.clientY - rect.top,
      id: touch.identifier
    }));

    this.inputState.touches = touches;

    const inputEvent: InputEvent = {
      type: 'touchstart',
      touches,
      preventDefault: () => event.preventDefault(),
      stopPropagation: () => event.stopPropagation(),
      timestamp: Date.now(),
      target: event.target
    };

    this.dispatchEvent('touchstart', inputEvent);
  }

  private handleTouchEnd(event: TouchEvent): void {
    if (!this.isEnabled || !this.canvas) return;

    event.preventDefault();
    
    const rect = this.canvas.getBoundingClientRect();
    const touches = Array.from(event.touches).map(touch => ({
      x: touch.clientX - rect.left,
      y: touch.clientY - rect.top,
      id: touch.identifier
    }));

    this.inputState.touches = touches;

    const inputEvent: InputEvent = {
      type: 'touchend',
      touches,
      preventDefault: () => event.preventDefault(),
      stopPropagation: () => event.stopPropagation(),
      timestamp: Date.now(),
      target: event.target
    };

    this.dispatchEvent('touchend', inputEvent);
  }

  private handleTouchMove(event: TouchEvent): void {
    if (!this.isEnabled || !this.canvas) return;

    event.preventDefault();
    
    const rect = this.canvas.getBoundingClientRect();
    const touches = Array.from(event.touches).map(touch => ({
      x: touch.clientX - rect.left,
      y: touch.clientY - rect.top,
      id: touch.identifier
    }));

    this.inputState.touches = touches;

    const inputEvent: InputEvent = {
      type: 'touchmove',
      touches,
      preventDefault: () => event.preventDefault(),
      stopPropagation: () => event.stopPropagation(),
      timestamp: Date.now(),
      target: event.target
    };

    this.dispatchEvent('touchmove', inputEvent);
  }

  private handleFocus(): void {
    // Clear input state when gaining focus to prevent stuck keys
    this.inputState.keys = {};
  }

  private handleBlur(): void {
    // Clear input state when losing focus
    this.inputState.keys = {};
    this.inputState.mouse.pressed = false;
    this.inputState.touches = [];
  }

  private dispatchEvent(type: string, event: InputEvent): void {
    const handlers = this.eventHandlers.get(type);
    if (handlers) {
      handlers.forEach(handler => {
        try {
          handler(event);
        } catch (error) {
          console.error(`Error in input event handler for ${type}:`, error);
        }
      });
    }
    
    // Notify state change handlers
    this.notifyStateChange();
  }

  private notifyStateChange(): void {
    this.stateChangeHandlers.forEach(handler => {
      try {
        handler(this.getInputState());
      } catch (error) {
        console.error('Error in input state change handler:', error);
      }
    });
  }

  // Public API methods
  addEventListener(type: string, handler: InputEventHandler): void {
    const handlers = this.eventHandlers.get(type);
    if (handlers) {
      handlers.add(handler);
    }
  }

  removeEventListener(type: string, handler: InputEventHandler): void {
    const handlers = this.eventHandlers.get(type);
    if (handlers) {
      handlers.delete(handler);
    }
  }

  addStateChangeListener(handler: InputStateChangeHandler): void {
    this.stateChangeHandlers.add(handler);
  }

  removeStateChangeListener(handler: InputStateChangeHandler): void {
    this.stateChangeHandlers.delete(handler);
  }

  getInputState(): InputState {
    return { ...this.inputState };
  }

  isKeyPressed(keyCode: string): boolean {
    return !!this.inputState.keys[keyCode];
  }

  isMousePressed(): boolean {
    return this.inputState.mouse.pressed;
  }

  getMousePosition(): { x: number; y: number } {
    return { x: this.inputState.mouse.x, y: this.inputState.mouse.y };
  }

  getTouches(): Array<{ x: number; y: number; id: number }> {
    return [...this.inputState.touches];
  }

  enable(): void {
    this.isEnabled = true;
  }

  disable(): void {
    this.isEnabled = false;
    // Clear input state when disabled
    this.inputState.keys = {};
    this.inputState.mouse.pressed = false;
    this.inputState.touches = [];
  }

  destroy(): void {
    this.removeEventListeners();
    this.eventHandlers.clear();
    this.stateChangeHandlers.clear();
    this.boundEventHandlers.clear();
    this.canvas = null;
  }
}