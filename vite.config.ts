import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      {
        name: 'inline-singlefile-html',
        apply: 'build',
        enforce: 'post',
        generateBundle(_options, bundle) {
          const htmlKey = Object.keys(bundle).find((key) => key.endsWith('.html'));
          if (!htmlKey) return;
          const htmlAsset = bundle[htmlKey];
          if (htmlAsset.type !== 'asset' || typeof htmlAsset.source !== 'string') return;

          let html = htmlAsset.source;
          const assetsToRemove: string[] = [];

          for (const [fileName, chunk] of Object.entries(bundle)) {
            if (chunk.type === 'asset' && fileName.endsWith('.css') && typeof chunk.source === 'string') {
              const escaped = fileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
              const linkRe = new RegExp(`<link[^>]+href=["']/?${escaped}["'][^>]*>`, 'gi');
              if (linkRe.test(html)) {
                html = html.replace(linkRe, () => `<style>${chunk.source}</style>`);
                assetsToRemove.push(fileName);
              }
            } else if (chunk.type === 'chunk' && fileName.endsWith('.js')) {
              const escaped = fileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
              const scriptRe = new RegExp(`<script[^>]+src=["']/?${escaped}["'][^>]*>\\s*</script>`, 'gi');
              if (scriptRe.test(html)) {
                const safeCode = chunk.code.replace(/<\/script>/gi, '<\\/script>');
                html = html.replace(scriptRe, () => `<script type="module">${safeCode}</script>`);
                assetsToRemove.push(fileName);
              }
            }
          }

          htmlAsset.source = html;
          for (const key of assetsToRemove) {
            delete bundle[key];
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
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
