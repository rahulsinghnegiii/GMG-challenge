// @ts-ignore
import { defineConfig } from 'vite';
import baseConfig from 'config-vite';

export default defineConfig(() => {
  const config = baseConfig();
  
  return {
    ...config,
    optimizeDeps: {
      ...config.optimizeDeps,
      exclude: ['@ses/lockdown']
    },
    define: {
      ...config.define,
      'globalThis.Temporal': 'null'
    },
    build: {
      ...config.build,
      commonjsOptions: {
        ...config.build?.commonjsOptions,
        transformMixedEsModules: true
      }
    }
  };
});