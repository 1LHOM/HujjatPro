import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Check, ChevronDown, CircleAlert, CircleHelp, CloudCheck, Download, Eye, FolderOpen,
  LayoutGrid, LoaderCircle, Pencil, Plus, SlidersHorizontal,
} from 'lucide-react'
import { completedParts, newDocument, asModel } from './templates'
import { openDrafts } from './library'
import { courseParts, isCoursePack } from './coursepack'
import { UploadDialog } from './CourseEditor'
import { importDocx } from './importDocx'
import { createDocx } from './export'
import { coverPng } from './landscape'
import Editor, { Steps } from './Editor'
import Preview from './Preview'
import ProjectPage from './ProjectPage'
import { defaultProject, defaultSubject } from './projectModel'
import { compactCover } from './cover'
import { Dialog, DocumentsDialog, DownloadDialog, HelpDialog, PreviewDialog, TemplateDialog, TitleDialog } from './Dialogs'
import logo from './logo.svg?inline'
import './style.css'

document.querySelector('link[rel="icon"]').href = logo

function Header({open, create, legacy, projectPage, changePage}) {
  return <header className="header">
    <div className="container topbar">
      <div className="brand"><img src={logo} width="38" height="40" alt=""/>Hujjat<span>Pro</span></div>
      <div className="separator"/>
      <nav className="main-menu" aria-label="Asosiy menyu">
        <button onClick={()=>open('documents')} aria-label="Hujjatlarim"><FolderOpen/><span>Hujjatlarim</span></button>
        {legacy && <button onClick={()=>open('templates')} aria-label="Shablonlar"><LayoutGrid/><span>Shablonlar</span></button>}
        <button className="project-nav" aria-label="Loyiha tanlash" aria-current={projectPage ? 'page' : undefined}
          onClick={()=>changePage(true)}><SlidersHorizontal/><span>Loyiha tanlash</span></button>
      </nav>
      <button className="help-btn" aria-label="Yordam" onClick={()=>open('help')}><CircleHelp/><span>Yordam</span></button>
      <button className="btn new-btn" onClick={create} aria-label="Yangi hujjat"><Plus/><span>Yangi hujjat</span></button>
    </div>
  </header>
}

function App({drafts}) {
  const [docs,setDocs] = useState(drafts.docs)
  const [projectPage, setProjectPage] = useState(() => window.location.hash === '#loyiha')
  const [project, setProject] = useState(defaultProject)
  const [subject, setSubject] = useState(defaultSubject)
  const doc = docs[0]
  const [page,setPage] = useState(doc.step)
  const [modal,open] = useState(null)
  const [saved,setSaved] = useState(true)
  const [busy,setBusy] = useState(false)
  const [notice,setNotice] = useState('')
  const model = asModel(doc)
  const course = isCoursePack(doc)
  const parts = course ? courseParts.map(([name]) => name) : ['Muqova', ...model.sections.map(s=>s.title)]
  const completed = completedParts(doc)
  const title = model.title || 'Nomsiz hujjat'
  const close = ()=>open(null)

  useEffect(()=>{
    let current = true
    drafts.save(docs).then(ok => { if (current) setSaved(ok) })
    return () => {current = false}
  },[docs,drafts])
  useEffect(() => {
    const sync = () => setProjectPage(window.location.hash === '#loyiha')
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  },[])
  useEffect(()=>{document.title=(projectPage ? 'Loyiha tanlash' : title) + ' — HujjatPro'},[title, projectPage])
  useEffect(()=>{
    if (!notice) return
    const timer = setTimeout(()=>setNotice(''), 3400)
    return ()=>clearTimeout(timer)
  },[notice])

  function update(change) {
    setDocs(([current, ...others]) => [{...current, ...change, edited:current.edited || change.step == null}, ...others])
    setPage(change.step ?? doc.step)
  }

  function updatePart(change) {
    setDocs(([current, ...others]) => [{
      ...current,
      parts: current.parts.map((part, i) => i === doc.step ? {...part, ...change} : part),
    }, ...others])
  }

  async function addTemplate(file) {
    const imported = await importDocx(file)
    updatePart({imports: [...doc.parts[doc.step].imports, imported]})
    close()
    setNotice('Hujjat bo‘limga qo‘shildi')
  }

  function changePage(showProject) {
    const url = new URL(window.location.href)
    url.hash = showProject ? 'loyiha' : ''
    if (url.href !== window.location.href) window.history.pushState(null, '', url)
    setProjectPage(showProject)
    close()
    window.scrollTo({top:0})
  }

  function create(draft = newDocument()) {
    showDocuments([draft, ...docs])
    changePage(false)
  }

  function navigate(step) {
    update({step})
    window.scrollTo({top:0})
  }

  function showDocuments(nextDocs) {
    const list = nextDocs.length ? nextDocs : [newDocument()]
    setPage(list[0].step)
    setDocs(list)
    close()
    window.scrollTo({top:0})
  }

  function select(template) {
    if (modal === 'templates' && doc.template === template) return close()
    const next = newDocument(template)
    const replace = modal === 'templates' && !doc.edited
    showDocuments([next, ...(replace ? docs.slice(1) : docs)])
  }

  async function download() {
    if (busy) return
    setBusy(true)
    try {
      const coverImage = course ? undefined : await coverPng(model.accent, compactCover(model))
      const blob = await createDocx({...model,coverImage})
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = (model.title || model.type).replace(/[\\/:*?"<>|]/g, '-') + '.docx'
      document.body.append(link)
      link.click()
      link.remove()
      setTimeout(()=>URL.revokeObjectURL(url), 30000)
      close()
      setNotice('DOCX fayli tayyor')
    } catch (error) {
      console.error(error)
      open('error')
    } finally {
      setBusy(false)
    }
  }

  function requestDownload() {
    if (completed.every(Boolean)) download()
    else open('download')
  }

  const downloadButton = <button className="btn primary download-btn" disabled={busy} onClick={requestDownload}>
    {busy ? <><LoaderCircle className="spin"/>Tayyorlanmoqda…</> : <><Download/><span>DOCX<span className="long-label"> yuklab olish</span></span></>}
  </button>

  return <>
    <Header open={open} create={()=>create()} legacy={!course && !projectPage} projectPage={projectPage} changePage={changePage}/>
    {projectPage ? <ProjectPage project={project} setProject={setProject} subject={subject} setSubject={setSubject}
      onBack={()=>changePage(false)} onCreate={create}/> : <main className="container">
      <div className="title-row">
        <div className="document-title">
          <h1 title={title}>{title}</h1>
          <button className="icon-button rename-btn" aria-label="Hujjat nomini o‘zgartirish" onClick={()=>open('rename')}><Pencil size={18}/></button>
        </div>
        <div className={'saved' + (!saved ? ' unsaved' : '')} title={saved ? 'Shu brauzerda avtomatik saqlandi' : 'Brauzer xotirasini tekshiring'}>
          {saved ? <><CloudCheck size={19}/>Saqlandi</> : <><CircleAlert size={18}/>Saqlanmadi</>}
        </div>
        <div className="title-actions">
          <button className="btn secondary open-preview" onClick={()=>open('preview')} aria-label="Ko‘rib chiqish"><Eye/><span>Ko‘rib chiqish</span></button>
          {downloadButton}
        </div>
      </div>
      {!saved && <p className="save-alert">Brauzer qoralamani saqlay olmadi. Sahifani yopishdan oldin DOCX faylini yuklab oling.</p>}
      <div className="workspace">
        <Steps doc={doc} parts={parts} completed={completed} navigate={navigate} openTemplates={()=>open('templates')}/>
        <button className="mobile-parts btn secondary" onClick={()=>open('steps')}>
          <span>{doc.step+1}/{parts.length}</span>{parts[doc.step]}<ChevronDown size={18}/>
        </button>
        <Editor doc={doc} update={update} updatePart={updatePart} navigate={navigate} download={requestDownload} busy={busy} openUpload={()=>open('upload')}/>
        <Preview key={doc.id} model={model} page={page} setPage={setPage} expand={()=>open('preview')}/>
      </div>
    </main>}
    {modal==='templates' && <TemplateDialog current={doc.template} close={close} select={select}/>}
    {modal==='upload' && <UploadDialog step={doc.step} close={close} add={addTemplate}/>}
    {modal==='documents' && <DocumentsDialog docs={docs} close={close}
      choose={index=>{showDocuments([docs[index],...docs.filter((_,i)=>i!==index)]); changePage(false)}}
      remove={id=>showDocuments(docs.filter(item=>item.id!==id))} create={()=>create()}/>}
    {modal==='rename' && <TitleDialog name={doc.title} close={close} rename={title=>update({title})}/>}
    {modal==='preview' && <PreviewDialog model={model} page={page} setPage={setPage} close={close} downloadButton={downloadButton}/>}
    {modal==='steps' && <Dialog title="Hujjat qismlari" close={close} className="step-dialog">
      <Steps doc={doc} parts={parts} completed={completed} navigate={i=>{navigate(i);close()}} openTemplates={()=>open('templates')}/>
    </Dialog>}
    {modal==='help' && <HelpDialog close={close}/>}
    {modal==='download' && <DownloadDialog parts={parts} completed={completed} close={close} navigate={navigate} busy={busy} download={download}/>}
    {modal==='error' && <Dialog title="Faylni yaratib bo‘lmadi" close={close}>
      <p>Ma’lumotlaringiz muharrirda saqlanib turibdi. Qayta urinib ko‘ring.</p>
      <div className="dialog-actions"><button className="btn primary" onClick={download}>Qayta urinish</button></div>
    </Dialog>}
    {notice && <div className="notice" role="status"><Check size={18}/>{notice}</div>}
  </>
}

const root = createRoot(document.getElementById('root'))
openDrafts().then(drafts => root.render(<App drafts={drafts}/>))
