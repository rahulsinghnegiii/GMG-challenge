<script lang="ts">
  import { onMount } from 'svelte';
  import type { AudioManager, AudioSettings } from '../game/AudioManager.js';

  export let audioManager: AudioManager | null = null;
  
  let settings: AudioSettings = {
    masterVolume: 1.0,
    musicVolume: 0.7,
    sfxVolume: 0.8,
    muted: false
  };
  
  let showControls = false;

  onMount(() => {
    if (audioManager) {
      settings = audioManager.getSettings();
    }
  });

  function updateMasterVolume(event: Event) {
    const target = event.target as HTMLInputElement;
    const volume = parseFloat(target.value);
    settings.masterVolume = volume;
    updateSettings();
  }

  function updateMusicVolume(event: Event) {
    const target = event.target as HTMLInputElement;
    const volume = parseFloat(target.value);
    settings.musicVolume = volume;
    updateSettings();
  }

  function updateSfxVolume(event: Event) {
    const target = event.target as HTMLInputElement;
    const volume = parseFloat(target.value);
    settings.sfxVolume = volume;
    updateSettings();
  }

  function toggleMute() {
    settings.muted = !settings.muted;
    updateSettings();
  }

  function updateSettings() {
    if (audioManager) {
      audioManager.updateSettings(settings);
    }
  }

  function toggleControls() {
    showControls = !showControls;
  }
</script>

<div class="audio-controls">
  <button class="audio-toggle" on:click={toggleControls} title="Audio Settings">
    🎵
  </button>
  
  {#if showControls}
    <div class="audio-panel">
      <h3>Audio Settings</h3>
      
      <div class="control-group">
        <label for="master-volume">Master Volume</label>
        <input
          id="master-volume"
          type="range"
          min="0"
          max="1"
          step="0.1"
          value={settings.masterVolume}
          on:input={updateMasterVolume}
          disabled={settings.muted}
        />
        <span class="volume-value">{Math.round(settings.masterVolume * 100)}%</span>
      </div>
      
      <div class="control-group">
        <label for="music-volume">Music Volume</label>
        <input
          id="music-volume"
          type="range"
          min="0"
          max="1"
          step="0.1"
          value={settings.musicVolume}
          on:input={updateMusicVolume}
          disabled={settings.muted}
        />
        <span class="volume-value">{Math.round(settings.musicVolume * 100)}%</span>
      </div>
      
      <div class="control-group">
        <label for="sfx-volume">Sound Effects</label>
        <input
          id="sfx-volume"
          type="range"
          min="0"
          max="1"
          step="0.1"
          value={settings.sfxVolume}
          on:input={updateSfxVolume}
          disabled={settings.muted}
        />
        <span class="volume-value">{Math.round(settings.sfxVolume * 100)}%</span>
      </div>
      
      <div class="control-group">
        <button class="mute-button" on:click={toggleMute}>
          {settings.muted ? '🔇 Unmute' : '🔊 Mute'}
        </button>
      </div>
    </div>
  {/if}
</div>

<style>
  .audio-controls {
    position: fixed;
    top: 20px;
    right: 20px;
    z-index: 1000;
  }

  .audio-toggle {
    background: rgba(0, 0, 0, 0.7);
    border: 2px solid #fff;
    border-radius: 50%;
    width: 50px;
    height: 50px;
    color: white;
    font-size: 20px;
    cursor: pointer;
    transition: all 0.3s ease;
  }

  .audio-toggle:hover {
    background: rgba(0, 0, 0, 0.9);
    transform: scale(1.1);
  }

  .audio-panel {
    position: absolute;
    top: 60px;
    right: 0;
    background: rgba(0, 0, 0, 0.9);
    border: 2px solid #fff;
    border-radius: 10px;
    padding: 20px;
    min-width: 250px;
    color: white;
    font-family: 'Arial', sans-serif;
  }

  .audio-panel h3 {
    margin: 0 0 15px 0;
    text-align: center;
    color: #fff;
    font-size: 18px;
  }

  .control-group {
    margin-bottom: 15px;
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .control-group label {
    flex: 1;
    font-size: 14px;
    color: #ccc;
  }

  .control-group input[type="range"] {
    flex: 2;
    height: 6px;
    background: #333;
    border-radius: 3px;
    outline: none;
    -webkit-appearance: none;
  }

  .control-group input[type="range"]::-webkit-slider-thumb {
    -webkit-appearance: none;
    width: 18px;
    height: 18px;
    background: #fff;
    border-radius: 50%;
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .control-group input[type="range"]::-webkit-slider-thumb:hover {
    background: #f0f0f0;
    transform: scale(1.1);
  }

  .control-group input[type="range"]:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .volume-value {
    flex: 0 0 40px;
    text-align: right;
    font-size: 12px;
    color: #aaa;
  }

  .mute-button {
    width: 100%;
    padding: 10px;
    background: #333;
    border: 1px solid #666;
    border-radius: 5px;
    color: white;
    cursor: pointer;
    font-size: 14px;
    transition: all 0.2s ease;
  }

  .mute-button:hover {
    background: #444;
    border-color: #888;
  }

  .mute-button:active {
    transform: translateY(1px);
  }

  /* Responsive design */
  @media (max-width: 768px) {
    .audio-controls {
      top: 10px;
      right: 10px;
    }

    .audio-toggle {
      width: 40px;
      height: 40px;
      font-size: 16px;
    }

    .audio-panel {
      min-width: 200px;
      padding: 15px;
    }

    .control-group {
      flex-direction: column;
      align-items: stretch;
      gap: 5px;
    }

    .control-group label {
      text-align: center;
    }

    .volume-value {
      text-align: center;
    }
  }
</style>
