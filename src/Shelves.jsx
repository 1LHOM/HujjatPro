import { useEffect, useRef, useState } from 'react'
import {
  ArrowDownToLine, ArrowRight, ArrowUpRight, BookOpen, ChevronLeft, ChevronRight, FileText,
  FolderOpen, Plus, Search, X,
} from 'lucide-react'
import { Dialog } from './Dialogs'
import { CoverThumbnail } from './Preview'
import { pdfCover } from './ProgramPdfViewer'
import { asModel, completedParts } from './templates'
import { courseParts } from './coursepack'
import { importDocx } from './importDocx'
import { programPortal } from './projectModel'

const templateFiles = import.meta.glob('./shelf-templates/*.docx', {eager: true, import: 'default', query: '?inline'})
const templateCovers = import.meta.glob('./shelf-templates/*.webp', {eager: true, import: 'default', query: '?inline'})
const readyTemplates = Object.keys(templateFiles).sort().map((path, index) => ({
  title: courseParts[index][0],
  filename: path.split('/').at(-1),
  href: templateFiles[path],
  cover: templateCovers[path.replace(/\.docx$/, '.webp')],
}))

const tones = ['sage', 'amber', 'rose', 'lavender', 'blue']

function searchKey(value) {
  return value.toLowerCase().replace(/['‘’ʻʼ]/g, '').trim()
}

function CoverFrame({tone, children}) {
  return <div className="shelf-frame" data-tone={tone} aria-hidden="true">
    <div className="shelf-portrait">{children}</div>
  </div>
}

function ShelfCard({tone, title, subtitle, children, action, href, filename, onClick}) {
  const props = {className: 'shelf-card', 'aria-label': `${title} · ${action}`}
  const content = <>
    <CoverFrame tone={tone}>{children}</CoverFrame>
    <span className="shelf-card-caption"><strong>{title}</strong><small>{subtitle}</small></span>
    <span className="shelf-card-action" aria-hidden="true">
      {href ? <ArrowDownToLine size={17}/> : <ArrowRight size={17}/>}
    </span>
  </>
  return href ? <a {...props} href={href} download={filename}>{content}</a>
    : <button type="button" {...props} onClick={onClick}>{content}</button>
}

function SearchBox({value, setValue, label}) {
  return <div className="shelf-search">
    <Search size={19} aria-hidden="true"/>
    <input type="search" aria-label={label} placeholder={label} value={value}
      onChange={event => setValue(event.target.value)}/>
    {value && <button type="button" aria-label="Qidiruvni tozalash" onClick={() => setValue('')}><X size={17}/></button>}
  </div>
}

export function HomePage({docs, openDocument, manage, create}) {
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState(false)
  const shelf = useRef(null)
  const term = searchKey(query)
  const matches = value => searchKey(value).includes(term)
  const drafts = docs.map((doc, index) => ({doc, index, model: asModel(doc), completed: completedParts(doc)}))
    .filter(({doc, model, completed}) => (model.title || doc.edited || completed.some(Boolean)) && matches(model.title || 'Nomsiz hujjat'))
  const examples = readyTemplates.filter(template => matches(template.title) || (term && matches('Tarmoq tizimlari arxitekturasi va loyihalash')))

  return <main className="site-shell container">
    <section className="home-hero" aria-labelledby="home-title">
      <div>
        <h1 id="home-title">Hujjatlar javoni</h1>
        <p>Qoralamalarni davom ettiring yoki shablon yordamida yangi o‘quv-uslubiy hujjat yarating.</p>
        <a className="btn primary shelf-button" href="#loyiha">Hujjat yaratish<ArrowRight size={17}/></a>
      </div>
      <div className="home-hero-art" aria-hidden="true"/>
    </section>

    <SearchBox value={query} setValue={setQuery} label="Hujjat yoki shablon izlash"/>

    <section className="shelf-section" aria-labelledby="my-docs-title">
      <div className="shelf-section-head">
        <h2 id="my-docs-title"><span className="clay-tile"><FolderOpen size={18}/></span>Hujjatlarim</h2>
        {drafts.length > 0 && <button type="button" className="btn secondary shelf-small" onClick={manage}>Boshqarish</button>}
      </div>
      {drafts.length ? <div className="shelf-grid" role="list" aria-label="Saqlangan hujjatlar">
        {drafts.map(({doc, index, model, completed}, position) => <div key={doc.id} role="listitem">
          <ShelfCard tone={tones[position % tones.length]} title={model.title || 'Nomsiz hujjat'}
            subtitle={`${completed.filter(Boolean).length}/${completed.length} qism to‘ldirilgan`}
            action="Muharrirda ochish" onClick={() => openDocument(index)}>
            <CoverThumbnail model={model}/>
          </ShelfCard>
        </div>)}
      </div> : <div className="shelf-empty draft-empty">
        <span className="clay-tile"><FileText size={22}/></span>
        <div><h3>{term ? 'Mos hujjat topilmadi' : 'Hujjatlar hali yo‘q'}</h3>
          {!term && <p>Yaratilgan hujjatlar bu yerda betligi bilan ko‘rinadi.</p>}</div>
        {!term && <button type="button" className="btn secondary" onClick={create}><Plus/>Yangi hujjat</button>}
      </div>}
    </section>

    <section className="shelf-section templates-shelf" aria-labelledby="shelf-templates-title">
      <div className="shelf-section-head">
        <h2 id="shelf-templates-title"><span className="clay-tile clay-tile-gold"><BookOpen size={18}/></span>Tayyor shablonlar</h2>
        {examples.length > 2 && <div className="shelf-section-actions">
          <button type="button" className="btn secondary shelf-small" onClick={() => setExpanded(!expanded)}
            aria-expanded={expanded}>{expanded ? 'Yig‘ish' : 'Barchasi'}</button>
          {!expanded && <>
            <button type="button" className="shelf-arrow" aria-label="Oldingi shablonlar"
              onClick={() => shelf.current.scrollBy({left:-shelf.current.clientWidth * .75, behavior:'smooth'})}><ChevronLeft size={19}/></button>
            <button type="button" className="shelf-arrow" aria-label="Keyingi shablonlar"
              onClick={() => shelf.current.scrollBy({left:shelf.current.clientWidth * .75, behavior:'smooth'})}><ChevronRight size={19}/></button>
          </>}
        </div>}
      </div>
      {examples.length ? <div className={expanded ? 'shelf-grid' : 'shelf-carousel'} ref={shelf}
        role="region" aria-label="Shablonlar javoni" tabIndex={expanded ? undefined : 0}>
        {examples.map((template, index) => <ShelfCard key={template.filename} tone={tones[index % tones.length]}
          title={template.title} subtitle="DOCX shablon" action="Yuklab olish" href={template.href} filename={template.filename}>
          <img src={template.cover} alt="" loading="lazy"/>
        </ShelfCard>)}
      </div> : <p className="shelf-empty">Mos shablon topilmadi.</p>}
    </section>
  </main>
}

function referenceName(file) {
  return file.name.replace(/\.(docx|pdf)$/i, '')
}

function hasReference(items, file) {
  return items.some(item => item.file.name === file.name && item.file.size === file.size && item.file.lastModified === file.lastModified)
}

function ReferenceCover({item}) {
  if (item.cover) return <img src={item.cover} className="reference-scanned" alt="" loading="lazy"/>
  return <CoverThumbnail model={{kind: 'coursepack', title: item.title, accent: '#356454', sections: [
    {title: item.title, blocks: item.blocks},
  ]}}/>
}

function ReferenceDialog({item, close, remove}) {
  const [url, setUrl] = useState('')
  const [confirm, setConfirm] = useState(false)
  useEffect(() => {
    if (item.fileUrl) {
      setUrl(item.fileUrl)
      return
    }
    const file = item.type === 'PDF' ? new Blob([item.file], {type: 'application/pdf'}) : item.file
    const href = URL.createObjectURL(file)
    setUrl(href)
    return () => URL.revokeObjectURL(href)
  }, [item.file, item.fileUrl, item.type])

  return <Dialog title={item.title} close={close} className="reference-dialog">
    <div className="reference-dialog-preview"><CoverFrame tone="sage"><ReferenceCover item={item}/></CoverFrame></div>
    <div className="dialog-actions reference-dialog-actions">
      {confirm ? <>
        <p>Fayl javondan olib tashlansinmi?</p>
        <button className="btn secondary" onClick={() => setConfirm(false)}>Bekor qilish</button>
        <button className="btn danger" onClick={() => remove(item.id)}>Olib tashlash</button>
      </> : <>
        <button className="btn secondary" onClick={() => setConfirm(true)}>Javondan olib tashlash</button>
        {item.type === 'PDF' && url && <a href={url} target="_blank" rel="noreferrer" className="btn secondary shelf-button">
          To‘liq PDF<ArrowUpRight size={16}/>
        </a>}
        {url && <a href={url} download={item.file.name} className="btn primary shelf-button"><ArrowDownToLine size={17}/>Yuklab olish</a>}
      </>}
    </div>
  </Dialog>
}

async function readReference(file) {
  const title = referenceName(file)
  const base = {id: crypto.getRandomValues(new Uint32Array(4)).join('-'), title, file}
  if (/\.pdf$/i.test(file.name)) {
    try {
      return {...base, type: 'PDF', cover: await pdfCover(file)}
    } catch {
      throw new Error('PDFni o‘qib bo‘lmadi. Fayl shikastlanmagan va parolsiz ekanini tekshiring.')
    }
  }
  const {blocks} = await importDocx(file)
  return {...base, type: 'DOCX', blocks: blocks.slice(0, 12)}
}

export function ReferencesPage({items, saveItems, remote}) {
  const picker = useRef(null)
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [selected, setSelected] = useState(null)
  const shown = items.filter(item => searchKey(item.title).includes(searchKey(query)))

  async function addFiles(event) {
    const files = Array.from(event.target.files)
    event.target.value = ''
    if (!files.length) return
    setBusy(true)
    setMessage('')
    const added = []
    const errors = []
    for (const file of files) {
      if (hasReference(items, file) || hasReference(added, file)) {
        errors.push(`${file.name} javonda bor.`)
        continue
      }
      try {
        added.unshift(await readReference(file))
      } catch (error) {
        errors.push(`${file.name} · ${error.message}`)
      }
    }
    let count = 0
    const persisted = !added.length || await saveItems(current => {
      const unique = added.filter(item => !hasReference(current, item.file))
      count = unique.length
      return [...unique, ...current]
    })
    setMessage([count ? `${count} ta hujjat qo‘shildi.` : '', ...errors,
      persisted ? '' : remote ? 'Ayrim fayllar serverga saqlanmadi.' : 'Brauzer fayllarni saqlay olmadi. Sahifa yangilanganda bu fayllar yo‘qoladi.'].filter(Boolean).join(' '))
    setBusy(false)
  }

  async function remove(id) {
    setSelected(null)
    const saved = await saveItems(current => current.filter(item => item.id !== id))
    setMessage(saved ? 'Hujjat javondan olib tashlandi.' : 'O‘zgarishni saqlab bo‘lmadi.')
  }

  return <main className="site-shell container">
    <section className="references-heading" aria-labelledby="references-title">
      <div>
        <h1 id="references-title">Me’yoriy hujjatlar</h1>
        <p>Portaldan olgan PDF va DOCX fayllaringizni javonga qo‘shing.</p>
      </div>
      <div className="references-actions">
        <a className="btn secondary shelf-button" href={new URL('meyorlar', programPortal).href} target="_blank" rel="noreferrer">
          Portalni ochish<ArrowUpRight size={17}/>
        </a>
        <button className="btn primary" type="button" disabled={busy} onClick={() => picker.current.click()}>
          <Plus/>{busy ? 'Qo‘shilmoqda…' : 'Fayl qo‘shish'}
        </button>
        <input hidden ref={picker} type="file" aria-label="PDF yoki DOCX fayllarni tanlash" accept=".pdf,.docx" multiple onChange={addFiles}/>
      </div>
    </section>
    <SearchBox value={query} setValue={setQuery} label="Me’yoriy hujjat izlash"/>
    {message && <p className="shelf-feedback" role="status">{message}</p>}
    {shown.length ? <div className="shelf-grid reference-grid" role="list" aria-label="Me’yoriy hujjatlar javoni">
      {shown.map((item, index) => <div role="listitem" key={item.id}>
        <ShelfCard tone={tones[index % tones.length]} title={item.title} subtitle={item.type}
          action="Ko‘rib chiqish" onClick={() => setSelected(item)}>
          <ReferenceCover item={item}/>
        </ShelfCard>
      </div>)}
    </div> : <div className="shelf-empty reference-empty">
      <span className="clay-tile"><BookOpen size={27}/></span>
      <h2>{query ? 'Mos hujjat topilmadi' : 'Javon hali bo‘sh'}</h2>
      {!query && <p>Fayllar birinchi sahifasi bilan A4 kartochkalarda ko‘rinadi.</p>}
    </div>}
    {selected && <ReferenceDialog item={selected} close={() => setSelected(null)} remove={remove}/>}
  </main>
}
