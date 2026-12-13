import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return;
            if (
              id.includes('node_modules/react/') ||
              id.includes('node_modules/react-dom/') ||
              id.includes('node_modules/scheduler/')
            ) {
              return 'vendor-react';
            }
            if (id.includes('node_modules/lucide-react/')) {
              return 'vendor-icons';
            }
            if (
              id.includes('node_modules/motion/') ||
              id.includes('node_modules/framer-motion/')
            ) {
              return 'vendor-motion';
            }
            if (id.includes('node_modules/pdfjs-dist/')) {
              return 'vendor-pdfjs';
            }
            if (
              id.includes('node_modules/pdf-lib/') ||
              id.includes('node_modules/react-pdf/') ||
              id.includes('node_modules/react-to-print/')
            ) {
              return 'vendor-pdf';
            }
            if (
              id.includes('node_modules/docx/') ||
              id.includes('node_modules/write-excel-file/') ||
              id.includes('node_modules/jszip/')
            ) {
              return 'vendor-office';
            }
            if (id.includes('node_modules/tesseract.js/')) {
              return 'vendor-ocr';
            }
            if (
              id.includes('node_modules/recharts/') ||
              id.includes('node_modules/victory-vendor/') ||
              id.includes('node_modules/d3-')
            ) {
              return 'vendor-charts';
            }
          },
        },
      },
    },
  };
});
