import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';

const pkg = JSON.parse(readFileSync(path.resolve(__dirname, 'package.json'), 'utf8')) as { dependencies: Record<string, string> };

// As telas vêm do código-fonte do desktop e as regras do packages/core (não há cópia).
// O `dedupe` faz os imports desses arquivos usarem o node_modules do tablet, então não é
// preciso instalar as dependências do desktop para gerar o APK.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@desktop': path.resolve(__dirname, '../desktop/src'),
      '@myfinances/core': path.resolve(__dirname, '../packages/core/src/index.ts'),
    },
    dedupe: Object.keys(pkg.dependencies),
  },
  server: { fs: { allow: ['..'] } },
  // WebView do Android 7+ (atualizada pela Play Store)
  build: { target: 'chrome107', chunkSizeWarningLimit: 3000 },
});
