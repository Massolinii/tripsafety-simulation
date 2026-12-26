import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// Relative links, so the build works in any folder.
export default defineConfig({ base: './', plugins: [vue({ template: { compilerOptions: { isCustomElement: tag => tag.startsWith('px-') } } }), tailwindcss()] })
