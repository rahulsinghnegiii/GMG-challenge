/**
 * Performance monitoring system for game loops and rendering
 *
 * This system provides comprehensive performance tracking including:
 * - Real-time FPS monitoring with history
 * - Frame time analysis
 * - Memory usage tracking (when available)
 * - Custom benchmark timing
 * - Performance warnings and thresholds
 * - Automated performance testing
 * - Data export for analysis
 *
 * @example
 * ```typescript
 * const monitor = new PerformanceMonitor();
 * monitor.start();
 *
 * // In your game loop
 * const metrics = monitor.update();
 * console.log(`FPS: ${metrics.fps}, Frame Time: ${metrics.frameTime}ms`);
 *
 * // Custom benchmarks
 * monitor.startBenchmark('render');
 * // ... rendering code ...
 * monitor.endBenchmark('render');
 * ```
 */

/**
 * Interface for real-time performance metrics
 */
export interface PerformanceMetrics {
  /** Current frames per second */
  fps: number;
  /** Current frame time in milliseconds */
  frameTime: number;
  /** Average FPS over the monitoring period */
  averageFps: number;
  /** Minimum FPS recorded */
  minFps: number;
  /** Maximum FPS recorded */
  maxFps: number;
  /** Memory usage in MB (if available) */
  memoryUsage?: number;
  /** Number of draw calls (if available) */
  drawCalls?: number;
  /** Number of triangles rendered (if available) */
  triangles?: number;
  /** Number of textures in use (if available) */
  textures?: number;
}

/**
 * Interface for custom performance benchmarks
 */
export interface PerformanceBenchmark {
  /** Name of the benchmark */
  name: string;
  /** Start timestamp */
  startTime: number;
  /** End timestamp (when completed) */
  endTime?: number;
  /** Duration of the last measurement */
  duration?: number;
  /** Array of all duration samples */
  samples: number[];
  /** Average duration across all samples */
  averageDuration: number;
  /** Minimum duration recorded */
  minDuration: number;
  /** Maximum duration recorded */
  maxDuration: number;
}

/**
 * Performance monitoring system that tracks FPS, frame times, and custom benchmarks.
 *
 * This class provides real-time performance monitoring capabilities for games and
 * interactive applications. It tracks frame rates, identifies performance bottlenecks,
 * and provides automated testing capabilities.
 *
 * Key features:
 * - Real-time FPS and frame time tracking
 * - Historical data with configurable history size
 * - Custom benchmark timing system
 * - Performance threshold monitoring
 * - Automated performance testing
 * - Memory usage tracking (when available)
 * - Data export for analysis
 */
export class PerformanceMonitor {
  /** Current frame count */
  private frameCount = 0;
  /** Timestamp of the last frame */
  private lastTime = 0;
  /** History of frame times for analysis */
  private frameTimeHistory: number[] = [];
  /** History of FPS values for analysis */
  private fpsHistory: number[] = [];
  /** Maximum number of frames to keep in history */
  private maxHistorySize = 60; // Keep 60 frames of history

  /** Map of completed benchmarks */
  private benchmarks: Map<string, PerformanceBenchmark> = new Map();
  /** Map of currently active benchmarks */
  private activeBenchmarks: Map<string, number> = new Map();

  /** Whether monitoring is currently active */
  private isMonitoring = false;
  /** Interval ID for periodic monitoring tasks */
  private monitoringInterval: number | null = null;

  // Performance thresholds for quality assessment
  /** Target FPS for optimal performance */
  private readonly TARGET_FPS = 60;
  /** Minimum acceptable FPS threshold */
  private readonly MIN_ACCEPTABLE_FPS = 30;
  /** Maximum acceptable frame time in milliseconds */
  private readonly MAX_FRAME_TIME = 16.67; // 60 FPS target

  /**
   * Creates a new PerformanceMonitor instance.
   * Initializes timing and prepares for monitoring.
   */
  constructor() {
    this.lastTime = performance.now();
  }

  /**
   * Start performance monitoring
   */
  start(): void {
    if (this.isMonitoring) return;
    
    this.isMonitoring = true;
    this.frameCount = 0;
    this.lastTime = performance.now();
    this.frameTimeHistory = [];
    this.fpsHistory = [];
    
    console.log('Performance monitoring started');
  }

  /**
   * Stop performance monitoring
   */
  stop(): void {
    if (!this.isMonitoring) return;
    
    this.isMonitoring = false;
    
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
    
    console.log('Performance monitoring stopped');
  }

  /**
   * Update performance metrics (call this every frame)
   */
  update(): PerformanceMetrics {
    if (!this.isMonitoring) {
      return this.getDefaultMetrics();
    }

    const currentTime = performance.now();
    const frameTime = currentTime - this.lastTime;
    const fps = 1000 / frameTime;

    // Update history
    this.frameTimeHistory.push(frameTime);
    this.fpsHistory.push(fps);

    // Keep history size manageable
    if (this.frameTimeHistory.length > this.maxHistorySize) {
      this.frameTimeHistory.shift();
      this.fpsHistory.shift();
    }

    this.frameCount++;
    this.lastTime = currentTime;

    return this.getCurrentMetrics();
  }

  /**
   * Get current performance metrics
   */
  getCurrentMetrics(): PerformanceMetrics {
    if (this.fpsHistory.length === 0) {
      return this.getDefaultMetrics();
    }

    const currentFps = this.fpsHistory[this.fpsHistory.length - 1] || 0;
    const currentFrameTime = this.frameTimeHistory[this.frameTimeHistory.length - 1] || 0;
    const averageFps = this.fpsHistory.reduce((sum, fps) => sum + fps, 0) / this.fpsHistory.length;
    const minFps = Math.min(...this.fpsHistory);
    const maxFps = Math.max(...this.fpsHistory);

    return {
      fps: Math.round(currentFps * 100) / 100,
      frameTime: Math.round(currentFrameTime * 100) / 100,
      averageFps: Math.round(averageFps * 100) / 100,
      minFps: Math.round(minFps * 100) / 100,
      maxFps: Math.round(maxFps * 100) / 100,
      memoryUsage: this.getMemoryUsage(),
    };
  }

  /**
   * Start a performance benchmark
   */
  startBenchmark(name: string): void {
    this.activeBenchmarks.set(name, performance.now());
  }

  /**
   * End a performance benchmark
   */
  endBenchmark(name: string): number | null {
    const startTime = this.activeBenchmarks.get(name);
    if (!startTime) {
      console.warn(`Benchmark '${name}' was not started`);
      return null;
    }

    const endTime = performance.now();
    const duration = endTime - startTime;

    // Update benchmark data
    let benchmark = this.benchmarks.get(name);
    if (!benchmark) {
      benchmark = {
        name,
        startTime,
        endTime,
        duration,
        samples: [],
        averageDuration: 0,
        minDuration: Infinity,
        maxDuration: 0
      };
      this.benchmarks.set(name, benchmark);
    }

    // Add sample
    benchmark.samples.push(duration);
    benchmark.endTime = endTime;
    benchmark.duration = duration;

    // Keep only recent samples
    if (benchmark.samples.length > 100) {
      benchmark.samples.shift();
    }

    // Update statistics
    benchmark.averageDuration = benchmark.samples.reduce((sum, sample) => sum + sample, 0) / benchmark.samples.length;
    benchmark.minDuration = Math.min(...benchmark.samples);
    benchmark.maxDuration = Math.max(...benchmark.samples);

    this.activeBenchmarks.delete(name);
    return duration;
  }

  /**
   * Get benchmark results
   */
  getBenchmark(name: string): PerformanceBenchmark | null {
    return this.benchmarks.get(name) || null;
  }

  /**
   * Get all benchmark results
   */
  getAllBenchmarks(): PerformanceBenchmark[] {
    return Array.from(this.benchmarks.values());
  }

  /**
   * Clear benchmark data
   */
  clearBenchmarks(): void {
    this.benchmarks.clear();
    this.activeBenchmarks.clear();
  }

  /**
   * Check if performance is acceptable
   */
  isPerformanceAcceptable(): boolean {
    const metrics = this.getCurrentMetrics();
    return metrics.fps >= this.MIN_ACCEPTABLE_FPS && metrics.frameTime <= this.MAX_FRAME_TIME * 2;
  }

  /**
   * Get performance warnings
   */
  getPerformanceWarnings(): string[] {
    const warnings: string[] = [];
    const metrics = this.getCurrentMetrics();

    if (metrics.fps < this.MIN_ACCEPTABLE_FPS) {
      warnings.push(`Low FPS: ${metrics.fps} (target: ${this.TARGET_FPS})`);
    }

    if (metrics.frameTime > this.MAX_FRAME_TIME * 2) {
      warnings.push(`High frame time: ${metrics.frameTime}ms (target: ${this.MAX_FRAME_TIME}ms)`);
    }

    if (metrics.memoryUsage && metrics.memoryUsage > 100) {
      warnings.push(`High memory usage: ${metrics.memoryUsage}MB`);
    }

    return warnings;
  }

  /**
   * Generate performance report
   */
  generateReport(): string {
    const metrics = this.getCurrentMetrics();
    const benchmarks = this.getAllBenchmarks();
    const warnings = this.getPerformanceWarnings();

    let report = '=== Performance Report ===\n\n';
    
    report += 'Current Metrics:\n';
    report += `  FPS: ${metrics.fps} (avg: ${metrics.averageFps}, min: ${metrics.minFps}, max: ${metrics.maxFps})\n`;
    report += `  Frame Time: ${metrics.frameTime}ms\n`;
    if (metrics.memoryUsage) {
      report += `  Memory Usage: ${metrics.memoryUsage}MB\n`;
    }
    report += '\n';

    if (benchmarks.length > 0) {
      report += 'Benchmarks:\n';
      benchmarks.forEach(benchmark => {
        report += `  ${benchmark.name}:\n`;
        report += `    Average: ${benchmark.averageDuration.toFixed(2)}ms\n`;
        report += `    Min: ${benchmark.minDuration.toFixed(2)}ms\n`;
        report += `    Max: ${benchmark.maxDuration.toFixed(2)}ms\n`;
        report += `    Samples: ${benchmark.samples.length}\n`;
      });
      report += '\n';
    }

    if (warnings.length > 0) {
      report += 'Warnings:\n';
      warnings.forEach(warning => {
        report += `  - ${warning}\n`;
      });
      report += '\n';
    }

    report += `Performance Status: ${this.isPerformanceAcceptable() ? 'GOOD' : 'POOR'}\n`;

    return report;
  }

  /**
   * Get memory usage (if available)
   */
  private getMemoryUsage(): number | undefined {
    if ('memory' in performance) {
      const memory = (performance as any).memory;
      return Math.round(memory.usedJSHeapSize / 1024 / 1024 * 100) / 100; // MB
    }
    return undefined;
  }

  /**
   * Get default metrics when monitoring is not active
   */
  private getDefaultMetrics(): PerformanceMetrics {
    return {
      fps: 0,
      frameTime: 0,
      averageFps: 0,
      minFps: 0,
      maxFps: 0
    };
  }

  /**
   * Export performance data for analysis
   */
  exportData(): any {
    return {
      metrics: this.getCurrentMetrics(),
      benchmarks: this.getAllBenchmarks(),
      frameHistory: {
        fps: [...this.fpsHistory],
        frameTime: [...this.frameTimeHistory]
      },
      warnings: this.getPerformanceWarnings(),
      timestamp: Date.now()
    };
  }

  /**
   * Run automated performance tests
   */
  async runPerformanceTests(): Promise<{ passed: boolean; results: any[] }> {
    const results: any[] = [];
    let allPassed = true;

    // Test 1: Frame rate stability
    console.log('Running frame rate stability test...');
    this.start();

    await new Promise(resolve => setTimeout(resolve, 5000)); // Run for 5 seconds

    const metrics = this.getCurrentMetrics();
    const fpsStable = metrics.averageFps >= this.MIN_ACCEPTABLE_FPS;

    results.push({
      test: 'Frame Rate Stability',
      passed: fpsStable,
      expected: `>= ${this.MIN_ACCEPTABLE_FPS} FPS`,
      actual: `${metrics.averageFps} FPS`,
      details: metrics
    });

    if (!fpsStable) allPassed = false;

    // Test 2: Memory usage
    const memoryUsage = this.getMemoryUsage();
    const memoryAcceptable = !memoryUsage || memoryUsage < 200; // Less than 200MB

    results.push({
      test: 'Memory Usage',
      passed: memoryAcceptable,
      expected: '< 200MB',
      actual: memoryUsage ? `${memoryUsage}MB` : 'Unknown',
      details: { memoryUsage }
    });

    if (!memoryAcceptable) allPassed = false;

    this.stop();

    return { passed: allPassed, results };
  }

  /**
   * Cleanup and destroy the monitor
   */
  destroy(): void {
    this.stop();
    this.clearBenchmarks();
    this.frameTimeHistory = [];
    this.fpsHistory = [];
  }
}
