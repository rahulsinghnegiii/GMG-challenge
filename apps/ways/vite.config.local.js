import baseConfig from 'config-vite';

export default () => {
  const config = baseConfig();
  
  return {
    ...config,
    server: {
      ...config.server,
      proxy: {},
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, PATCH, OPTIONS',
        'Access-Control-Allow-Headers': 'X-Requested-With, content-type, Authorization'
      }
    },
    optimizeDeps: {
      ...config.optimizeDeps,
      exclude: ['@ses/lockdown']
    }
  };
};