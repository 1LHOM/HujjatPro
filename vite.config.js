import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Distribute the dependency license notices with the standalone HTML file.
const licenses = {
  name: 'license-notices',
  apply: 'build',
  transformIndexHtml() {
    const dependencies = [
      'react', 'react-dom', 'scheduler', 'lucide-react', '@fontsource-variable/inter',
      'docx', 'fflate', 'nanoid',
    ]
    const notices = dependencies.map(name => {
      const license = readFileSync('node_modules/' + name + '/LICENSE', 'utf8')
      return name + '\n' + license
    })
    return [{ tag: 'script', attrs: { type: 'text/plain', id: 'licenses' }, children: notices.join('\n') }]
  },
}

export default defineConfig({
  plugins: [react(), viteSingleFile(), licenses],
  base: './',
  build: { target: 'es2020', cssCodeSplit: false },
})
