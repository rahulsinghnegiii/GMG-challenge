import PerformancePanel from './PerformancePanel.svelte';
import { PerformanceMonitor } from '../game/PerformanceMonitor';

// Create a mock PerformanceMonitor for Storybook
const createMockPerformanceMonitor = (fps = 60, frameTime = 16.67) => {
  const monitor = new PerformanceMonitor();
  
  // Override methods to provide mock data
  monitor.getMetrics = () => ({
    fps: fps,
    frameTime: frameTime,
    averageFps: fps * 0.95,
    minFps: fps * 0.8,
    maxFps: fps * 1.1,
    memoryUsage: 45.2
  });
  
  monitor.getBenchmarks = () => new Map([
    ['render', {
      name: 'render',
      startTime: 0,
      endTime: 16,
      duration: 16,
      samples: [15.2, 16.1, 15.8, 16.3, 15.9],
      averageDuration: 15.86,
      minDuration: 15.2,
      maxDuration: 16.3
    }],
    ['update', {
      name: 'update',
      startTime: 0,
      endTime: 2,
      duration: 2,
      samples: [1.8, 2.1, 1.9, 2.0, 1.7],
      averageDuration: 1.9,
      minDuration: 1.7,
      maxDuration: 2.1
    }]
  ]);
  
  return monitor;
};

export default {
  title: 'Game/PerformancePanel',
  component: PerformancePanel,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: `
# PerformancePanel Component

A comprehensive performance monitoring interface for game development and optimization.

## Features
- **Real-time Metrics**: Live FPS, frame time, and memory usage display
- **Performance History**: Visual indicators for performance trends
- **Benchmark Results**: Custom timing measurements for specific operations
- **Performance Tests**: Automated testing capabilities
- **Export Functionality**: Save performance data for analysis
- **Visual Indicators**: Color-coded status indicators for quick assessment

## Usage
The PerformancePanel is typically toggled with F3 during development and testing.
It provides developers with essential performance metrics to optimize game performance
and identify bottlenecks.

## Integration
This component integrates with the PerformanceMonitor class to display real-time
performance data. It can be used during development, testing, and even in production
builds for advanced users.
        `
      }
    }
  },
  argTypes: {
    performanceMonitor: {
      description: 'PerformanceMonitor instance for tracking game performance'
    },
    visible: {
      control: { type: 'boolean' },
      description: 'Whether the performance panel is visible'
    }
  }
};

// Default story - good performance
export const Default = {
  args: {
    performanceMonitor: createMockPerformanceMonitor(60, 16.67),
    visible: true
  }
};

// Low performance scenario
export const LowPerformance = {
  args: {
    performanceMonitor: createMockPerformanceMonitor(25, 40),
    visible: true
  },
  parameters: {
    docs: {
      description: {
        story: 'Performance panel showing low FPS scenario (25 FPS, 40ms frame time).'
      }
    }
  }
};

// High performance scenario
export const HighPerformance = {
  args: {
    performanceMonitor: createMockPerformanceMonitor(120, 8.33),
    visible: true
  },
  parameters: {
    docs: {
      description: {
        story: 'Performance panel showing high FPS scenario (120 FPS, 8.33ms frame time).'
      }
    }
  }
};

// Hidden state
export const Hidden = {
  args: {
    performanceMonitor: createMockPerformanceMonitor(60, 16.67),
    visible: false
  }
};

// Mobile view
export const Mobile = {
  args: {
    performanceMonitor: createMockPerformanceMonitor(45, 22.2),
    visible: true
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
    performanceMonitor: createMockPerformanceMonitor(60, 16.67),
    visible: true
  },
  parameters: {
    backgrounds: {
      default: 'dark'
    }
  }
};
