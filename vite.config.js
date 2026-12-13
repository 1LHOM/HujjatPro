import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Include runtime dependency notices in the standalone, offline HTML file.
const licenses = {
  name: 'license-notices',
  apply: 'build',
  transformIndexHtml() {
    const { packages } = JSON.parse(readFileSync('package-lock.json', 'utf8'))
    const notices = Object.entries(packages).flatMap(([path, entry]) => {
      if (!path || entry.dev || path.includes('/@types/') || !existsSync(path)) return []
      const license = readdirSync(path).find(name => /^LICEN[CS]E(?:[.-].+)?$/i.test(name))
      if (!license) return []
      return [path.replace(/^node_modules\//, '') + '\n' + readFileSync(path + '/' + license, 'utf8')]
    })
    notices.push(readFileSync('src/pdf-fonts/LICENSE.txt', 'utf8'))
    return [{ tag: 'script', attrs: { type: 'text/plain', id: 'licenses' }, children: notices.join('\n').replace(/<\/script/gi, '<\\/script') }]
  },
}

export default defineConfig({
  plugins: [react(), viteSingleFile(), licenses],
  assetsInclude: ['**/*.docx'],
  base: './',
  build: { target: 'es2020', cssCodeSplit: false },
})
