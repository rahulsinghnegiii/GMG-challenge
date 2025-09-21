<script>
  import { onMount } from 'svelte';
  
  let count = 0;
  let mounted = false;
  
  onMount(() => {
    console.log('Test page mounted successfully');
    mounted = true;
  });
</script>

<div class="test-container">
  <h1>Test Page</h1>
  <p>Mounted: {mounted}</p>
  <p>Count: {count}</p>
  <button on:click={() => count++}>Increment</button>
  <a href="/">Go to Main Page</a>
</div>

<style>
  .test-container {
    padding: 2rem;
    background: #1a1a2e;
    color: white;
    min-height: 100vh;
    font-family: Arial, sans-serif;
  }
  
  h1 {
    color: #4ade80;
    margin-bottom: 2rem;
  }
  
  p {
    margin: 1rem 0;
    font-size: 1.2rem;
  }
  
  button {
    padding: 0.5rem 1rem;
    background: #4ade80;
    color: white;
    border: none;
    border-radius: 0.3rem;
    cursor: pointer;
    margin-right: 1rem;
  }
  
  a {
    color: #60a5fa;
    text-decoration: none;
    padding: 0.5rem 1rem;
    border: 1px solid #60a5fa;
    border-radius: 0.3rem;
  }
  
  a:hover {
    background: #60a5fa;
    color: white;
  }
</style>