# Svelte-PixiJS Game Demo

A sophisticated 2D game demo built with **Svelte 5** and **PixiJS 8**, showcasing modern web game development patterns and best practices.

## 🎮 Features

### Core Gameplay
- **Smooth Player Movement**: Acceleration-based movement with dash mechanics
- **Dynamic Collectible System**: Multiple collectible types with power-ups and special effects
- **Progressive Difficulty**: Adaptive difficulty scaling with level progression
- **Multiple Win Conditions**: Complete objectives or reach target scores
- **Visual Effects**: Screen shake, particle systems, and dynamic lighting
- **Audio System**: Background music and sound effects with volume controls

### Technical Features
- **Modern Architecture**: Component-based design with separation of concerns
- **Performance Monitoring**: Real-time FPS tracking and performance benchmarks
- **Visual Effects System**: Comprehensive effects including animations and transitions
- **Asset Management**: Efficient loading and caching of game assets
- **Responsive Design**: Adapts to different screen sizes and devices
- **Cross-browser Compatibility**: Works across modern browsers with fallbacks

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- pnpm (recommended) or npm

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd GMG-Front-End-Coding-Challenge

# Install dependencies
pnpm install

# Start development server
pnpm --filter svelte-pixijs-demo dev
```

### Development Commands

```bash
# Development server
pnpm --filter svelte-pixijs-demo dev

# Build for production
pnpm --filter svelte-pixijs-demo build

# Preview production build
pnpm --filter svelte-pixijs-demo preview

# Run tests
pnpm --filter svelte-pixijs-demo test

# Run tests in watch mode
pnpm --filter svelte-pixijs-demo test:watch

# Type checking
pnpm --filter svelte-pixijs-demo check
```

## 🎯 How to Play

1. **Movement**: Use WASD or Arrow keys to move the player
2. **Dash**: Hold Shift while moving to dash (limited cooldown)
3. **Collect Items**: Gather different types of collectibles for points
4. **Power-ups**: Collect special items for temporary abilities:
   - 🟢 Speed Boost: Increased movement speed
   - 🟡 Score Multiplier: Double points for a limited time
   - 🔵 Magnet: Attracts nearby collectibles
   - 🟣 Shield: Temporary invulnerability
5. **Objectives**: Complete multiple objectives to win:
   - Collect a certain number of items
   - Reach specific levels
   - Survive for a set duration
   - Use dash mechanics
   - Collect power-ups

### Controls
- **F3**: Toggle performance panel
- **Audio Controls**: Click the music note icon (🎵) for volume settings

## 🏗️ Architecture

### Project Structure

```
src/
├── lib/
│   ├── components/          # Svelte components
│   │   ├── GameCanvas.svelte    # Main game container
│   │   ├── AudioControls.svelte # Audio settings UI
│   │   └── PerformancePanel.svelte # Performance monitoring
│   ├── game/               # Game engine and logic
│   │   ├── scenes/         # Game scenes
│   │   │   ├── TitleScene.ts    # Title screen
│   │   │   ├── MainGameScene.ts # Main gameplay
│   │   │   └── WinScene.ts      # Victory screen
│   │   ├── GameApplication.ts   # Core game application
│   │   ├── SceneManager.ts      # Scene management
│   │   ├── InputManager.ts      # Input handling
│   │   ├── AssetLoader.ts       # Asset loading system
│   │   ├── AudioManager.ts      # Audio management
│   │   ├── AnimationSystem.ts   # Animation and tweening
│   │   ├── ParticleSystem.ts    # Particle effects
│   │   ├── VisualEffects.ts     # Screen effects
│   │   └── PerformanceMonitor.ts # Performance tracking
│   ├── stores/             # Svelte stores
│   │   └── gameStore.ts        # Global game state
│   └── tests/              # Test files
│       └── visual-regression.test.ts
└── routes/                 # SvelteKit routes
    └── +page.svelte           # Main page
```

### Design Patterns

#### 1. **Scene Management Pattern**
- Modular scene system with lifecycle management
- Clean separation between different game states
- Easy scene transitions with visual effects

#### 2. **Component-Entity System**
- Game objects as composable entities
- Reusable components for common behaviors
- Efficient update and rendering loops

#### 3. **Observer Pattern**
- Reactive state management with Svelte stores
- Event-driven architecture for game events
- Decoupled communication between systems

#### 4. **Factory Pattern**
- Asset creation and management
- Collectible spawning with different types
- Particle effect generation

#### 5. **Strategy Pattern**
- Different collectible behaviors
- Multiple win condition strategies
- Configurable difficulty scaling

### Key Technologies

- **Svelte 5**: Modern reactive framework with runes
- **PixiJS 8**: High-performance 2D rendering engine
- **TypeScript**: Type safety and better development experience
- **Vite**: Fast build tool and development server
- **Vitest**: Unit testing framework
- **TurboRepo**: Monorepo management

## 🎨 Visual Effects System

### Animation System
- **Tweening Engine**: Smooth interpolation with easing functions
- **Screen Transitions**: Fade in/out effects between scenes
- **Object Animations**: Scale, rotation, and position animations
- **Particle Effects**: Configurable particle systems for visual feedback

### Effects Available
- Screen shake for impact feedback
- Flash effects for power-ups and level progression
- Chromatic aberration for special events
- Dynamic lighting system
- Vignette effects for atmosphere

## 🔊 Audio System

### Features
- **Background Music**: Different tracks for each scene
- **Sound Effects**: Contextual audio feedback
- **Volume Controls**: Separate controls for music and SFX
- **Audio Settings**: Persistent user preferences
- **Fallback System**: Programmatic sounds when audio files unavailable

### Audio Manager
- Efficient audio loading and caching
- Fade in/out transitions
- Cross-browser compatibility
- Memory management for audio resources

## 📊 Performance Monitoring

### Real-time Metrics
- **FPS Tracking**: Current, average, min, and max frame rates
- **Frame Time**: Milliseconds per frame
- **Memory Usage**: JavaScript heap size monitoring
- **Benchmark System**: Custom performance measurements

### Performance Panel (F3)
- Live performance metrics display
- Automated performance tests
- Export performance reports
- Visual indicators for performance status

## 🧪 Testing

### Test Types
- **Unit Tests**: Component and system testing
- **Visual Regression**: UI consistency verification
- **Performance Tests**: Frame rate and memory usage validation
- **Cross-browser**: Compatibility across different browsers

### Running Tests
```bash
# Run all tests
pnpm --filter svelte-pixijs-demo test

# Run tests in watch mode
pnpm --filter svelte-pixijs-demo test:watch

# Run specific test file
pnpm --filter svelte-pixijs-demo test visual-regression.test.ts
```

## 🔧 Configuration

### Game Configuration
The game can be configured through the `GameCanvas` component props:

```svelte
<GameCanvas
  width={800}
  height={600}
  backgroundColor={0x1099bb}
  antialias={true}
  resolution={window.devicePixelRatio || 1}
  autoResize={true}
/>
```

### Performance Settings
- Target FPS: 60
- Minimum acceptable FPS: 30
- Maximum frame time: 16.67ms
- Memory usage threshold: 200MB

## 🌐 Browser Support

### Supported Browsers
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

### Required Features
- WebGL 2.0 (with WebGL 1.0 fallback)
- ES2020 support
- Canvas API
- Web Audio API (optional, with fallbacks)

## 🚀 Deployment

### Production Build
```bash
# Build the application
pnpm --filter svelte-pixijs-demo build

# Preview the build
pnpm --filter svelte-pixijs-demo preview
```

### Deployment Considerations
- Enable gzip compression for better performance
- Configure proper MIME types for audio files
- Set appropriate cache headers for assets
- Consider CDN for static assets

## 🤝 Contributing

### Development Workflow
1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Make your changes following the coding standards
4. Add tests for new functionality
5. Run the test suite: `pnpm test`
6. Commit your changes: `git commit -m 'Add amazing feature'`
7. Push to the branch: `git push origin feature/amazing-feature`
8. Open a Pull Request

### Coding Standards
- Use TypeScript for all new code
- Follow the existing code style and patterns
- Add JSDoc comments for public APIs
- Write tests for new features
- Update documentation as needed

### Code Style
- Use Prettier for code formatting
- Follow ESLint rules
- Use meaningful variable and function names
- Keep functions small and focused
- Prefer composition over inheritance

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **PixiJS Team**: For the excellent 2D rendering engine
- **Svelte Team**: For the innovative reactive framework
- **Vite Team**: For the fast build tool
- **Community**: For inspiration and feedback

---

**Made with ❤️ using Svelte 5 and PixiJS 8**
