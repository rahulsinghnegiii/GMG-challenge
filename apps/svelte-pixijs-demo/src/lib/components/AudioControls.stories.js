import AudioControls from './AudioControls.svelte';
import { AudioManager } from '../game/AudioManager';

// Create a mock AudioManager for Storybook
const createMockAudioManager = () => {
  const mockAudioManager = new AudioManager({
    masterVolume: 0.8,
    musicVolume: 0.6,
    sfxVolume: 0.7,
    muted: false
  });
  
  // Override methods to prevent actual audio loading in Storybook
  mockAudioManager.registerAsset = () => Promise.resolve();
  mockAudioManager.playSound = () => Promise.resolve();
  mockAudioManager.playMusic = () => Promise.resolve();
  
  return mockAudioManager;
};

export default {
  title: 'Game/AudioControls',
  component: AudioControls,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: `
# AudioControls Component

A user interface component for managing game audio settings.

## Features
- **Volume Controls**: Separate sliders for master, music, and SFX volumes
- **Mute Toggle**: Quick mute/unmute functionality
- **Persistent Settings**: Settings are saved to localStorage
- **Real-time Updates**: Changes are applied immediately
- **Responsive Design**: Adapts to different screen sizes
- **Accessibility**: Keyboard navigation and screen reader support

## Usage
The AudioControls component provides an intuitive interface for players to
adjust audio settings according to their preferences. It integrates with
the AudioManager to provide real-time volume control.

## Integration
This component is typically integrated into the game UI and can be toggled
via a button or menu. It automatically saves user preferences and restores
them on subsequent visits.
        `
      }
    }
  },
  argTypes: {
    audioManager: {
      description: 'AudioManager instance for controlling game audio'
    }
  }
};

// Default story
export const Default = {
  args: {
    audioManager: createMockAudioManager()
  }
};

// With different initial volumes
export const LowVolume = {
  args: {
    audioManager: (() => {
      const manager = createMockAudioManager();
      manager.setMasterVolume(0.3);
      manager.setMusicVolume(0.2);
      manager.setSfxVolume(0.4);
      return manager;
    })()
  }
};

export const HighVolume = {
  args: {
    audioManager: (() => {
      const manager = createMockAudioManager();
      manager.setMasterVolume(1.0);
      manager.setMusicVolume(0.9);
      manager.setSfxVolume(0.8);
      return manager;
    })()
  }
};

// Muted state
export const Muted = {
  args: {
    audioManager: (() => {
      const manager = createMockAudioManager();
      manager.setMuted(true);
      return manager;
    })()
  }
};

// Mobile view
export const Mobile = {
  args: {
    audioManager: createMockAudioManager()
  },
  parameters: {
    viewport: {
      defaultViewport: 'mobile'
    }
  }
};

// Dark background
export const DarkBackground = {
  args: {
    audioManager: createMockAudioManager()
  },
  parameters: {
    backgrounds: {
      default: 'dark'
    }
  }
};
