import * as PIXI from 'pixi.js';
import type { InputEvent } from './InputManager';

export interface GameScene {
  container: PIXI.Container;
  initialize(): Promise<void>;
  update(deltaTime: number): void;
  handleInput(input: InputEvent): void;
  cleanup(): void;
  resize?(width: number, height: number): void;
}

export abstract class BaseGameScene implements GameScene {
  public container: PIXI.Container;
  protected isInitialized = false;

  constructor() {
    this.container = new PIXI.Container();
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) {
      console.warn('Scene is already initialized');
      return;
    }

    await this.onInitialize();
    this.isInitialized = true;
    console.log(`${this.constructor.name} initialized`);
  }

  protected abstract onInitialize(): Promise<void>;

  abstract update(deltaTime: number): void;

  abstract handleInput(input: InputEvent): void;

  cleanup(): void {
    if (!this.isInitialized) {
      return;
    }

    this.onCleanup();
    
    // Remove all children from container
    this.container.removeChildren();
    
    this.isInitialized = false;
    console.log(`${this.constructor.name} cleaned up`);
  }

  protected onCleanup(): void {
    // Override in subclasses for custom cleanup
  }

  resize?(width: number, height: number): void {
    // Override in subclasses if resize handling is needed
  }

  protected addToScene(displayObject: PIXI.DisplayObject): void {
    this.container.addChild(displayObject);
  }

  protected removeFromScene(displayObject: PIXI.DisplayObject): void {
    this.container.removeChild(displayObject);
  }

  getIsInitialized(): boolean {
    return this.isInitialized;
  }
}