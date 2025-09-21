import { writable, derived } from 'svelte/store';

export interface GameState {
  currentScreen: 'loading' | 'title' | 'playing' | 'paused' | 'win' | 'lose';
  score: number;
  level: number;
  playerData: PlayerState;
  gameSettings: GameSettings;
  assets: AssetState;
}

export interface PlayerState {
  position: { x: number; y: number };
  health: number;
  score: number;
  powerUps: PowerUp[];
  inputState: InputState;
}

export interface PowerUp {
  id: string;
  type: string;
  duration: number;
}

export interface InputState {
  keys: Record<string, boolean>;
  mouse: { x: number; y: number; pressed: boolean };
}

export interface GameSettings {
  volume: number;
  difficulty: 'easy' | 'medium' | 'hard';
  graphics: 'low' | 'medium' | 'high';
  controls: ControlMapping;
}

export interface ControlMapping {
  moveUp: string;
  moveDown: string;
  moveLeft: string;
  moveRight: string;
  action: string;
}

export interface AssetState {
  loaded: boolean;
  progress: number;
  textures: Record<string, any>;
  sounds: Record<string, any>;
  fonts: Record<string, any>;
}

// Initial state
const initialGameState: GameState = {
  currentScreen: 'loading',
  score: 0,
  level: 1,
  playerData: {
    position: { x: 400, y: 300 },
    health: 100,
    score: 0,
    powerUps: [],
    inputState: {
      keys: {},
      mouse: { x: 0, y: 0, pressed: false }
    }
  },
  gameSettings: {
    volume: 0.7,
    difficulty: 'medium',
    graphics: 'high',
    controls: {
      moveUp: 'ArrowUp',
      moveDown: 'ArrowDown',
      moveLeft: 'ArrowLeft',
      moveRight: 'ArrowRight',
      action: 'Space'
    }
  },
  assets: {
    loaded: false,
    progress: 0,
    textures: {},
    sounds: {},
    fonts: {}
  }
};

// Create the main game state store
export const gameState = writable<GameState>(initialGameState);

// Derived stores for specific parts of the state
export const currentScreen = derived(gameState, ($state) => $state.currentScreen);
export const playerData = derived(gameState, ($state) => $state.playerData);
export const gameSettings = derived(gameState, ($state) => $state.gameSettings);
export const assetState = derived(gameState, ($state) => $state.assets);

// Helper functions to update state
export const gameActions = {
  setScreen: (screen: GameState['currentScreen']) => {
    gameState.update(state => ({ ...state, currentScreen: screen }));
  },
  
  updateScore: (score: number) => {
    gameState.update(state => ({ ...state, score }));
  },
  
  updatePlayerPosition: (x: number, y: number) => {
    gameState.update(state => ({
      ...state,
      playerData: { ...state.playerData, position: { x, y } }
    }));
  },
  
  updateAssetProgress: (progress: number) => {
    gameState.update(state => ({
      ...state,
      assets: { ...state.assets, progress }
    }));
  },
  
  setAssetsLoaded: (loaded: boolean) => {
    gameState.update(state => ({
      ...state,
      assets: { ...state.assets, loaded }
    }));
  },
  
  updateInputState: (inputState: Partial<InputState>) => {
    gameState.update(state => ({
      ...state,
      playerData: {
        ...state.playerData,
        inputState: { ...state.playerData.inputState, ...inputState }
      }
    }));
  }
};