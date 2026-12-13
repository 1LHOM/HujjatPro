import { useEffect, useRef, useState } from 'react'
import { Download, FileText, Minus, Plus } from 'lucide-react'
import { getDocument, PDFWorker } from 'pdfjs-dist/build/pdf.mjs'
import InlinePdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?worker&inline'

let worker

function getWorker() {
  worker ??= new PDFWorker({port: new InlinePdfWorker()})
  return worker
}

function loadPdf(bytes) {
  return getDocument({data: new Uint8Array(bytes), worker: getWorker(), useSystemFonts: true})
}

function renderPage(page, scale) {
  const canvas = document.createElement('canvas')
  const viewport = page.getViewport({scale})
  canvas.width = Math.ceil(viewport.width)
  canvas.height = Math.ceil(viewport.height)
  return {canvas, rendering: page.render({canvas, viewport})}
}

export async function pdfCover(file) {
  const task = loadPdf(await file.arrayBuffer())
  try {
    const pdf = await task.promise
    const page = await pdf.getPage(1)
    const size = page.getViewport({scale: 1})
    const {canvas, rendering} = renderPage(page, 540 / Math.max(size.width, size.height))
    await rendering.promise
    return canvas.toDataURL('image/webp', .85)
  } finally {
    await task.destroy()
  }
}

export default function ProgramPdfViewer({bytes, url}) {
  const canvas = useRef(null)
  const [zoom, setZoom] = useState(100)
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    let active = true
    let task
    let renderTask
    setStatus('loading')

    async function render() {
      try {
        task = loadPdf(bytes.slice(0))
        const pdf = await task.promise
        const page = await pdf.getPage(1)
        if (!active) return

        const {canvas: image, rendering} = renderPage(page, 1.65)
        renderTask = rendering
        await renderTask.promise
        if (!active) return

        const target = canvas.current
        target.width = image.width
        target.height = image.height
        target.getContext('2d').drawImage(image, 0, 0)
        setStatus('ready')
      } catch {
        if (active) setStatus('error')
      }
    }

    render()
    return () => {
      active = false
      renderTask?.cancel()
      task?.destroy().catch(() => {})
    }
  }, [bytes])

  return <section className="project-card program-viewer" aria-labelledby="program-title">
    <div className="project-card-title program-title">
      <div className="project-icon"><FileText size={20}/></div>
      <div>
        <h2 id="program-title">Namunaviy o‘quv dastur</h2>
        <p>Sinov namunasi</p>
      </div>
      {url && <a href={url} download="namunaviy-oquv-dastur.pdf" className="project-pdf-download"
        title="PDF yuklab olish" aria-label="PDF yuklab olish"><Download size={19}/></a>}
    </div>
    <div className="program-panel" role="region" aria-label="PDF ko‘rish oynasi" tabIndex={0}>
      {status === 'loading' && <p className="pdf-message" role="status">PDF tayyorlanmoqda…</p>}
      {status === 'error' && <p className="pdf-message">PDFni ushbu oynada ko‘rsatib bo‘lmadi. Uni yuklab olib ochishingiz mumkin.</p>}
      <div className="program-page" hidden={status !== 'ready'} style={{width: `${zoom}%`}}>
        <canvas ref={canvas} role="img" aria-label="Namunaviy o‘quv dastur, 1-sahifa"/>
      </div>
    </div>
    <div className="program-toolbar">
      <span className="program-page-count">1 / 1 sahifa</span>
      <div className="program-zoom">
        <button type="button" aria-label="PDFni kichraytirish" onClick={() => setZoom(zoom - 15)} disabled={zoom <= 70}>
          <Minus size={16}/>
        </button>
        <output aria-label="PDF masshtabi">{zoom}%</output>
        <button type="button" aria-label="PDFni kattalashtirish" onClick={() => setZoom(zoom + 15)} disabled={zoom >= 145}>
          <Plus size={16}/>
        </button>
      </div>
    </div>
  </section>
}
