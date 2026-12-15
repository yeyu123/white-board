import { defineConfig } from 'vite'
import { cpSync } from 'node:fs'
export default defineConfig({
  optimizeDeps: { exclude: ['@excalidraw/mermaid-to-excalidraw'] },
  plugins: [
    {
      name: 'local-excalidraw-fonts',
      writeBundle() {
        cpSync(
          'node_modules/@excalidraw/excalidraw/dist/prod/fonts',
          'dist/fonts',
          { recursive: true },
        )
      },
    },
  ],
  build: { chunkSizeWarningLimit: 2500 },
})
