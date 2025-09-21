<script>
  import { onMount } from 'svelte';
  
  let message = 'Loading...';
  let count = 0;
  
  onMount(() => {
    console.log('Debug page mounted');
    message = 'Page loaded successfully!';
    
    // Test timer
    setInterval(() => {
      count++;
    }, 1000);
  });
</script>

<div class="debug-container">
  <h1>Debug Page</h1>
  <p>Status: {message}</p>
  <p>Timer: {count} seconds</p>
  <button on:click={() => count = 0}>Reset</button>
</div>

<style>
  .debug-container {
    padding: 2rem;
    background: #1a1a2e;
    color: white;
    min-height: 100vh;
    font-family: Arial, sans-serif;
  }
  
  h1 {
    color: #4ade80;
  }
  
  button {
    padding: 0.5rem 1rem;
    background: #4ade80;
    color: white;
    border: none;
    border-radius: 0.3rem;
    cursor: pointer;
  }
</style>