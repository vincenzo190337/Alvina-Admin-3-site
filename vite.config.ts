import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  const laravelTarget = process.env.VITE_LARAVEL_URL || 'http://127.0.0.1:8000';
  const enableLaravelProxy =
    process.env.ALVINA_EXPRESS_RUNTIME !== '1' && process.env.VITE_LARAVEL_PROXY === 'true';

  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      ...(enableLaravelProxy
        ? {
            proxy: {
              '/api': {
                target: laravelTarget,
                changeOrigin: true,
                ws: false,
              },
              '/sanctum': {
                target: laravelTarget,
                changeOrigin: true,
                ws: false,
              },
              '/storage': {
                target: laravelTarget,
                changeOrigin: true,
                ws: false,
              },
            },
          }
        : {}),
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
