import * as PIXI from 'pixi.js';

/**
 * Demo assets created programmatically using PIXI Graphics
 * These provide basic game objects without requiring external image files
 */
export class DemoAssets {
  private static textures: Map<string, PIXI.Texture> = new Map();

  /**
   * Create all demo textures
   */
  static createDemoTextures(): void {
    // Create player sprite (blue circle)
    const playerGraphics = new PIXI.Graphics();
    playerGraphics.beginFill(0x3498db); // Blue
    playerGraphics.drawCircle(0, 0, 20);
    playerGraphics.endFill();
    
    // Add simple eyes to make it more character-like
    playerGraphics.beginFill(0xffffff); // White eyes
    playerGraphics.drawCircle(-8, -5, 4);
    playerGraphics.drawCircle(8, -5, 4);
    playerGraphics.endFill();
    
    playerGraphics.beginFill(0x000000); // Black pupils
    playerGraphics.drawCircle(-8, -5, 2);
    playerGraphics.drawCircle(8, -5, 2);
    playerGraphics.endFill();

    this.textures.set('player', PIXI.RenderTexture.create({
      width: 50,
      height: 50
    }));
    
    const renderer = PIXI.autoDetectRenderer({
      width: 50,
      height: 50,
      backgroundAlpha: 0
    });
    const playerTexture = this.textures.get('player')!;
    renderer.render(playerGraphics, { renderTexture: playerTexture });

    // Create collectible item (golden star)
    const collectibleGraphics = new PIXI.Graphics();
    collectibleGraphics.beginFill(0xf1c40f); // Gold
    collectibleGraphics.drawStar(0, 0, 5, 15, 8);
    collectibleGraphics.endFill();
    
    // Add sparkle effect
    collectibleGraphics.beginFill(0xffffff, 0.8);
    collectibleGraphics.drawCircle(-5, -5, 2);
    collectibleGraphics.drawCircle(5, 5, 1.5);
    collectibleGraphics.endFill();

    this.textures.set('collectible', PIXI.RenderTexture.create({
      width: 40,
      height: 40
    }));
    
    const collectibleTexture = this.textures.get('collectible')!;
    renderer.render(collectibleGraphics, { renderTexture: collectibleTexture });

    // Create background particle (small white circle)
    const particleGraphics = new PIXI.Graphics();
    particleGraphics.beginFill(0xffffff, 0.6);
    particleGraphics.drawCircle(0, 0, 3);
    particleGraphics.endFill();

    this.textures.set('particle', PIXI.RenderTexture.create({
      width: 10,
      height: 10
    }));

    const particleTexture = this.textures.get('particle')!;
    renderer.render(particleGraphics, { renderTexture: particleTexture });

    // Create celebration particle (colorful square)
    const celebrationGraphics = new PIXI.Graphics();
    celebrationGraphics.beginFill(0xe74c3c); // Red
    celebrationGraphics.drawRect(-4, -4, 8, 8);
    celebrationGraphics.endFill();

    this.textures.set('celebrationParticle', PIXI.RenderTexture.create({
      width: 12,
      height: 12
    }));

    const celebrationTexture = this.textures.get('celebrationParticle')!;
    renderer.render(celebrationGraphics, { renderTexture: celebrationTexture });

    // Create obstacle (red triangle)
    const obstacleGraphics = new PIXI.Graphics();
    obstacleGraphics.beginFill(0xe74c3c); // Red
    obstacleGraphics.moveTo(0, -15);
    obstacleGraphics.lineTo(-12, 10);
    obstacleGraphics.lineTo(12, 10);
    obstacleGraphics.closePath();
    obstacleGraphics.endFill();

    this.textures.set('obstacle', PIXI.RenderTexture.create({
      width: 30,
      height: 30
    }));
    
    const obstacleTexture = this.textures.get('obstacle')!;
    renderer.render(obstacleGraphics, { renderTexture: obstacleTexture });

    console.log('Demo textures created:', Array.from(this.textures.keys()));
  }

  /**
   * Get a demo texture by name
   */
  static getTexture(name: string): PIXI.Texture | undefined {
    return this.textures.get(name);
  }

  /**
   * Get all available demo texture names
   */
  static getTextureNames(): string[] {
    return Array.from(this.textures.keys());
  }

  /**
   * Clear all demo textures
   */
  static clear(): void {
    for (const texture of this.textures.values()) {
      texture.destroy();
    }
    this.textures.clear();
  }
}

/**
 * Simple sound effects using Web Audio API
 */
export class DemoSounds {
  private static audioContext: AudioContext | null = null;

  /**
   * Initialize audio context
   */
  static initAudio(): void {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  }

  /**
   * Play a collect sound effect
   */
  static playCollectSound(): void {
    if (!this.audioContext) return;

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    oscillator.frequency.setValueAtTime(800, this.audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(1200, this.audioContext.currentTime + 0.1);

    gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.2);

    oscillator.start(this.audioContext.currentTime);
    oscillator.stop(this.audioContext.currentTime + 0.2);
  }

  /**
   * Play a win sound effect
   */
  static playWinSound(): void {
    if (!this.audioContext) return;

    // Create a sequence of ascending notes
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    
    notes.forEach((frequency, index) => {
      const oscillator = this.audioContext!.createOscillator();
      const gainNode = this.audioContext!.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(this.audioContext!.destination);

      oscillator.frequency.setValueAtTime(frequency, this.audioContext!.currentTime);
      oscillator.type = 'square';

      const startTime = this.audioContext!.currentTime + (index * 0.15);
      gainNode.gain.setValueAtTime(0, startTime);
      gainNode.gain.linearRampToValueAtTime(0.2, startTime + 0.05);
      gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + 0.3);

      oscillator.start(startTime);
      oscillator.stop(startTime + 0.3);
    });
  }

  /**
   * Play a move sound effect
   */
  static playMoveSound(): void {
    if (!this.audioContext) return;

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    oscillator.frequency.setValueAtTime(200, this.audioContext.currentTime);
    oscillator.type = 'sine';

    gainNode.gain.setValueAtTime(0.1, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.1);

    oscillator.start(this.audioContext.currentTime);
    oscillator.stop(this.audioContext.currentTime + 0.1);
  }
}