import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Builds to one self-contained HTML file so the tool runs offline from a laptop.
export default defineConfig({ plugins: [react(), viteSingleFile()] })
