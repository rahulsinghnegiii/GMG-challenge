<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import type { PerformanceMonitor, PerformanceMetrics } from '../game/PerformanceMonitor.js';

  export let performanceMonitor: PerformanceMonitor | null = null;
  export let visible: boolean = false;

  let metrics: PerformanceMetrics = {
    fps: 0,
    frameTime: 0,
    averageFps: 0,
    minFps: 0,
    maxFps: 0
  };

  let updateInterval: number | null = null;
  let testResults: any[] = [];
  let isRunningTests = false;

  onMount(() => {
    if (performanceMonitor && visible) {
      startMonitoring();
    }
  });

  onDestroy(() => {
    stopMonitoring();
  });

  function startMonitoring() {
    if (!performanceMonitor) return;

    performanceMonitor.start();
    
    updateInterval = setInterval(() => {
      if (performanceMonitor) {
        metrics = performanceMonitor.getCurrentMetrics();
      }
    }, 100); // Update every 100ms
  }

  function stopMonitoring() {
    if (updateInterval) {
      clearInterval(updateInterval);
      updateInterval = null;
    }
    
    if (performanceMonitor) {
      performanceMonitor.stop();
    }
  }

  async function runPerformanceTests() {
    if (!performanceMonitor || isRunningTests) return;

    isRunningTests = true;
    testResults = [];

    try {
      const results = await performanceMonitor.runPerformanceTests();
      testResults = results.results;
    } catch (error) {
      console.error('Performance tests failed:', error);
      testResults = [{
        test: 'Performance Tests',
        passed: false,
        expected: 'Tests to complete successfully',
        actual: 'Error occurred',
        details: { error: error.message }
      }];
    } finally {
      isRunningTests = false;
    }
  }

  function generateReport() {
    if (!performanceMonitor) return;

    const report = performanceMonitor.generateReport();
    
    // Create downloadable report
    const blob = new Blob([report], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `performance-report-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function clearBenchmarks() {
    if (performanceMonitor) {
      performanceMonitor.clearBenchmarks();
    }
  }

  function toggleMonitoring() {
    if (updateInterval) {
      stopMonitoring();
    } else {
      startMonitoring();
    }
  }

  // Reactive statements
  $: if (visible && performanceMonitor && !updateInterval) {
    startMonitoring();
  } else if (!visible && updateInterval) {
    stopMonitoring();
  }

  // Performance status
  $: performanceStatus = metrics.fps >= 30 ? 'good' : metrics.fps >= 15 ? 'warning' : 'poor';
  $: memoryStatus = (metrics.memoryUsage || 0) < 100 ? 'good' : (metrics.memoryUsage || 0) < 200 ? 'warning' : 'poor';
</script>

{#if visible}
  <div class="performance-panel">
    <div class="panel-header">
      <h3>Performance Monitor</h3>
      <button class="close-btn" on:click={() => visible = false}>×</button>
    </div>

    <div class="panel-content">
      <!-- Real-time Metrics -->
      <div class="metrics-section">
        <h4>Real-time Metrics</h4>
        <div class="metrics-grid">
          <div class="metric" class:good={performanceStatus === 'good'} class:warning={performanceStatus === 'warning'} class:poor={performanceStatus === 'poor'}>
            <label>FPS</label>
            <value>{metrics.fps.toFixed(1)}</value>
          </div>
          <div class="metric">
            <label>Frame Time</label>
            <value>{metrics.frameTime.toFixed(2)}ms</value>
          </div>
          <div class="metric">
            <label>Avg FPS</label>
            <value>{metrics.averageFps.toFixed(1)}</value>
          </div>
          <div class="metric">
            <label>Min FPS</label>
            <value>{metrics.minFps.toFixed(1)}</value>
          </div>
          <div class="metric">
            <label>Max FPS</label>
            <value>{metrics.maxFps.toFixed(1)}</value>
          </div>
          {#if metrics.memoryUsage}
            <div class="metric" class:good={memoryStatus === 'good'} class:warning={memoryStatus === 'warning'} class:poor={memoryStatus === 'poor'}>
              <label>Memory</label>
              <value>{metrics.memoryUsage.toFixed(1)}MB</value>
            </div>
          {/if}
        </div>
      </div>

      <!-- Controls -->
      <div class="controls-section">
        <h4>Controls</h4>
        <div class="controls-grid">
          <button on:click={toggleMonitoring} class:active={updateInterval !== null}>
            {updateInterval ? 'Stop' : 'Start'} Monitoring
          </button>
          <button on:click={runPerformanceTests} disabled={isRunningTests}>
            {isRunningTests ? 'Running...' : 'Run Tests'}
          </button>
          <button on:click={generateReport}>
            Export Report
          </button>
          <button on:click={clearBenchmarks}>
            Clear Data
          </button>
        </div>
      </div>

      <!-- Test Results -->
      {#if testResults.length > 0}
        <div class="test-results-section">
          <h4>Test Results</h4>
          <div class="test-results">
            {#each testResults as result}
              <div class="test-result" class:passed={result.passed} class:failed={!result.passed}>
                <div class="test-name">{result.test}</div>
                <div class="test-status">{result.passed ? '✓ PASS' : '✗ FAIL'}</div>
                <div class="test-details">
                  <div>Expected: {result.expected}</div>
                  <div>Actual: {result.actual}</div>
                </div>
              </div>
            {/each}
          </div>
        </div>
      {/if}
    </div>
  </div>
{/if}

<style>
  .performance-panel {
    position: fixed;
    top: 80px;
    right: 20px;
    width: 350px;
    max-height: 80vh;
    background: rgba(0, 0, 0, 0.95);
    border: 2px solid #333;
    border-radius: 8px;
    color: white;
    font-family: 'Courier New', monospace;
    font-size: 12px;
    z-index: 1001;
    overflow-y: auto;
  }

  .panel-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 10px 15px;
    border-bottom: 1px solid #333;
    background: rgba(255, 255, 255, 0.1);
  }

  .panel-header h3 {
    margin: 0;
    font-size: 14px;
    color: #fff;
  }

  .close-btn {
    background: none;
    border: none;
    color: #fff;
    font-size: 20px;
    cursor: pointer;
    padding: 0;
    width: 24px;
    height: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .close-btn:hover {
    background: rgba(255, 255, 255, 0.2);
    border-radius: 4px;
  }

  .panel-content {
    padding: 15px;
  }

  .metrics-section,
  .controls-section,
  .test-results-section {
    margin-bottom: 20px;
  }

  .metrics-section h4,
  .controls-section h4,
  .test-results-section h4 {
    margin: 0 0 10px 0;
    font-size: 13px;
    color: #ccc;
    border-bottom: 1px solid #444;
    padding-bottom: 5px;
  }

  .metrics-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }

  .metric {
    background: rgba(255, 255, 255, 0.05);
    padding: 8px;
    border-radius: 4px;
    text-align: center;
    border: 1px solid #444;
  }

  .metric.good {
    border-color: #4CAF50;
    background: rgba(76, 175, 80, 0.1);
  }

  .metric.warning {
    border-color: #FF9800;
    background: rgba(255, 152, 0, 0.1);
  }

  .metric.poor {
    border-color: #F44336;
    background: rgba(244, 67, 54, 0.1);
  }

  .metric label {
    display: block;
    font-size: 10px;
    color: #aaa;
    margin-bottom: 2px;
  }

  .metric value {
    display: block;
    font-size: 14px;
    font-weight: bold;
    color: #fff;
  }

  .controls-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }

  .controls-grid button {
    background: #333;
    border: 1px solid #555;
    color: white;
    padding: 8px 12px;
    border-radius: 4px;
    cursor: pointer;
    font-size: 11px;
    transition: all 0.2s ease;
  }

  .controls-grid button:hover {
    background: #444;
    border-color: #666;
  }

  .controls-grid button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .controls-grid button.active {
    background: #4CAF50;
    border-color: #4CAF50;
  }

  .test-results {
    max-height: 200px;
    overflow-y: auto;
  }

  .test-result {
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid #444;
    border-radius: 4px;
    padding: 10px;
    margin-bottom: 8px;
  }

  .test-result.passed {
    border-color: #4CAF50;
    background: rgba(76, 175, 80, 0.1);
  }

  .test-result.failed {
    border-color: #F44336;
    background: rgba(244, 67, 54, 0.1);
  }

  .test-name {
    font-weight: bold;
    margin-bottom: 4px;
  }

  .test-status {
    font-size: 11px;
    margin-bottom: 6px;
  }

  .test-result.passed .test-status {
    color: #4CAF50;
  }

  .test-result.failed .test-status {
    color: #F44336;
  }

  .test-details {
    font-size: 10px;
    color: #aaa;
  }

  .test-details div {
    margin-bottom: 2px;
  }

  /* Responsive design */
  @media (max-width: 768px) {
    .performance-panel {
      width: 300px;
      right: 10px;
      top: 70px;
    }

    .metrics-grid {
      grid-template-columns: 1fr;
    }

    .controls-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
