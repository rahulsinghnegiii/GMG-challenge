/**
 * JSDoc configuration for generating API documentation
 * Run with: npx jsdoc -c jsdoc.config.js
 */

module.exports = {
  source: {
    include: [
      './src/lib/game/',
      './src/lib/components/',
      './src/lib/stores/',
      './README.md'
    ],
    includePattern: '\\.(js|ts|svelte)$',
    exclude: [
      './src/lib/tests/',
      './node_modules/'
    ]
  },
  opts: {
    destination: './docs/api/',
    recurse: true,
    readme: './README.md'
  },
  plugins: [
    'plugins/markdown',
    'plugins/summarize'
  ],
  templates: {
    cleverLinks: false,
    monospaceLinks: false
  },
  markdown: {
    parser: 'gfm'
  },
  metadata: {
    title: 'Svelte-PixiJS Game Demo API Documentation',
    description: 'API documentation for the Svelte-PixiJS game demo project',
    version: '1.0.0'
  }
};
