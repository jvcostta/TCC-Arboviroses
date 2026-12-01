// @ts-check
import { defineConfig } from 'astro/config';

// Saída estática servida pela FastAPI. A CSP da API não permite inline:
// nenhuma folha de estilo nem script pode ser embutido no HTML.
export default defineConfig({
  output: 'static',
  build: {
    format: 'directory',
    inlineStylesheets: 'never',
  },
  vite: {
    build: {
      // o Astro embute scripts e assets pequenos; 0 obriga arquivo separado
      assetsInlineLimit: 0,
    },
    server: {
      proxy: {
        '/api': 'http://localhost:8000',
      },
    },
  },
});
