import GameCanvas from './GameCanvas.svelte';

export default {
  title: 'Game/GameCanvas',
  component: GameCanvas,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: `
# GameCanvas Component

The main game canvas component that renders the PixiJS game application.

## Features
- **PixiJS Integration**: Hardware-accelerated 2D rendering
- **Scene Management**: Handles different game states (title, playing, win)
- **Input Handling**: Keyboard, mouse, and touch input support
- **Audio Controls**: Integrated audio management with volume controls
- **Performance Monitoring**: Real-time FPS and performance tracking
- **Responsive Design**: Adapts to different screen sizes

## Usage
The GameCanvas component serves as the main container for the game. It initializes
the PixiJS application, manages game scenes, and provides the interface between
Svelte and the game engine.

## Controls
- **WASD/Arrow Keys**: Player movement
- **Shift**: Dash (while moving)
- **F3**: Toggle performance panel
- **Audio Button**: Open volume controls
        `
      }
    }
  },
  argTypes: {
    width: {
      control: { type: 'range', min: 400, max: 1200, step: 50 },
      description: 'Canvas width in pixels'
    },
    height: {
      control: { type: 'range', min: 300, max: 800, step: 50 },
      description: 'Canvas height in pixels'
    },
    backgroundColor: {
      control: { type: 'color' },
      description: 'Background color (hex format)'
    },
    antialias: {
      control: { type: 'boolean' },
      description: 'Enable antialiasing for smoother graphics'
    },
    resolution: {
      control: { type: 'range', min: 0.5, max: 3, step: 0.1 },
      description: 'Rendering resolution multiplier'
    },
    autoResize: {
      control: { type: 'boolean' },
      description: 'Automatically resize canvas with container'
    }
  }
};

// Default story
export const Default = {
  args: {
    width: 800,
    height: 600,
    backgroundColor: '#1099bb',
    antialias: true,
    resolution: 1,
    autoResize: false
  }
};

// Mobile size
export const Mobile = {
  args: {
    width: 375,
    height: 667,
    backgroundColor: '#1099bb',
    antialias: true,
    resolution: window.devicePixelRatio || 1,
    autoResize: false
  },
  parameters: {
    viewport: {
      defaultViewport: 'mobile'
    }
  }
};

// Tablet size
export const Tablet = {
  args: {
    width: 768,
    height: 1024,
    backgroundColor: '#1099bb',
    antialias: true,
    resolution: 1,
    autoResize: false
  },
  parameters: {
    viewport: {
      defaultViewport: 'tablet'
    }
  }
};

// High DPI display
export const HighDPI = {
  args: {
    width: 800,
    height: 600,
    backgroundColor: '#1099bb',
    antialias: true,
    resolution: 2,
    autoResize: false
  }
};

// Different background colors
export const DarkTheme = {
  args: {
    width: 800,
    height: 600,
    backgroundColor: '#2c3e50',
    antialias: true,
    resolution: 1,
    autoResize: false
  }
};

export const LightTheme = {
  args: {
    width: 800,
    height: 600,
    backgroundColor: '#ecf0f1',
    antialias: true,
    resolution: 1,
    autoResize: false
  }
};

// Performance testing
export const LowResolution = {
  args: {
    width: 800,
    height: 600,
    backgroundColor: '#1099bb',
    antialias: false,
    resolution: 0.5,
    autoResize: false
  },
  parameters: {
    docs: {
      description: {
        story: 'Low resolution version for performance testing on slower devices.'
      }
    }
  }
};
