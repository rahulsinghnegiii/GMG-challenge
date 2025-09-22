import * as PIXI from 'pixi.js';
import type { GameScene } from './GameScene';
import type { InputEvent } from './InputManager';

export class SceneManager {
  private app: PIXI.Application;
  private scenes: Map<string, GameScene> = new Map();
  private currentScene: GameScene | null = null;
  private currentSceneName: string | null = null;

  constructor(app: PIXI.Application) {
    this.app = app;
    this.scenes = new Map();
    this.currentScene = null;
  }

  async initialize(): Promise<void> {
    console.log('SceneManager initialized');
  }

  addScene(name: string, scene: GameScene): void {
    if (this.scenes.has(name)) {
      console.warn(`Scene '${name}' already exists, replacing it`);
    }
    
    this.scenes.set(name, scene);
    console.log(`Scene '${name}' added to SceneManager`);
  }

  async switchScene(sceneName: string): Promise<void> {
    console.log('SceneManager: switchScene called, this.app:', this.app); // Debug log
    if (!this.scenes.has(sceneName)) {
      throw new Error(`Scene '${sceneName}' not found`);
    }

    const newScene = this.scenes.get(sceneName)!;

    try {
      // Cleanup current scene
      if (this.currentScene) {
        this.currentScene.cleanup();
        this.app.stage.removeChild(this.currentScene.container);
      }

      // Initialize and activate new scene
      await newScene.initialize();
      this.app.stage.addChild(newScene.container);
      
      this.currentScene = newScene;
      this.currentSceneName = sceneName;
      
      console.log(`Switched to scene: ${sceneName}`);
    } catch (error) {
      console.error(`Failed to switch to scene '${sceneName}':`, error);
      throw error;
    }
  }

  getCurrentScene(): GameScene | null {
    return this.currentScene;
  }

  getCurrentSceneName(): string | null {
    return this.currentSceneName;
  }

  update(deltaTime: number): void {
    if (this.currentScene) {
      this.currentScene.update(deltaTime);
    }
  }

  resize(width: number, height: number): void {
    if (this.currentScene) {
      this.currentScene.resize?.(width, height);
    }
  }

  handleInput(input: InputEvent): void {
    if (this.currentScene) {
      this.currentScene.handleInput(input);
    }
  }

  removeScene(name: string): boolean {
    if (this.currentSceneName === name) {
      console.warn(`Cannot remove active scene '${name}'`);
      return false;
    }

    const removed = this.scenes.delete(name);
    if (removed) {
      console.log(`Scene '${name}' removed from SceneManager`);
    }
    return removed;
  }

  destroy(): void {
    // Cleanup current scene
    if (this.currentScene) {
      this.currentScene.cleanup();
      this.app.stage.removeChild(this.currentScene.container);
    }

    // Cleanup all scenes
    for (const [name, scene] of this.scenes) {
      scene.cleanup();
      console.log(`Cleaned up scene: ${name}`);
    }

    this.scenes.clear();
    this.currentScene = null;
    this.currentSceneName = null;
    
    console.log('SceneManager destroyed');
  }

  // Utility methods
  hasScene(name: string): boolean {
    return this.scenes.has(name);
  }

  getSceneNames(): string[] {
    return Array.from(this.scenes.keys());
  }

  getSceneCount(): number {
    return this.scenes.size;
  }
}