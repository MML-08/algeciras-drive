import { defineConfig } from 'vite';

// `vite build --mode portable` feeds tools/portable.mjs, which embeds the
// chunks in one offline HTML file. Module preload links cannot resolve
// from blob: modules, so that build turns them off.
export default defineConfig(({ mode }) => ({
  // Relative URLs work on GitHub Pages project sites and in any subfolder.
  base: './',
  build: {
    target: 'es2022',
    outDir: mode === 'portable' ? 'dist-portable' : 'dist',
    modulePreload: mode !== 'portable',
    // The generated city, terrain and texture data are large by design.
    chunkSizeWarningLimit: 20000,
    assetsInlineLimit: 0,
    rolldownOptions: {
      // Keep classic-script evaluation order across shared chunks.
      output: { strictExecutionOrder: true },
    },
  },
}));
