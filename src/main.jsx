import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  BookOpen, Check, ChevronDown, CircleAlert, CircleHelp, CloudCheck, Download, Eye, FilePenLine, House,
  LayoutGrid, LoaderCircle, Pencil, Plus, UserRound,
} from 'lucide-react'
import { completedParts, newDocument, asModel } from './templates'
import { openDrafts } from './library'
import { openServerLibrary } from './serverLibrary'
import { courseParts, isCoursePack } from './coursepack'
import { UploadDialog } from './CourseEditor'
import { importDocx } from './importDocx'
import { createDocx } from './export'
import { coverPng } from './landscape'
import Editor, { Steps } from './Editor'
import Preview from './Preview'
import ProjectPage from './ProjectPage'
import { HomePage, ReferencesPage } from './Shelves'
import { defaultProject, defaultSubject } from './projectModel'
import { compactCover } from './cover'
import { Dialog, DocumentsDialog, DownloadDialog, HelpDialog, PreviewDialog, TemplateDialog, TitleDialog } from './Dialogs'
import logo from './logo.svg?inline'
import './style.css'
import './shelves.css'

document.querySelector('link[rel="icon"]').href = logo

const navigation = [
  ['', 'Asosiy sahifa', House],
  ['loyiha', 'Hujjat yaratish', FilePenLine],
  ['meyoriy-hujjatlar', 'Me’yoriy hujjatlar', BookOpen],
]

function activeRoute() {
  const route = window.location.hash.slice(1)
  return ['loyiha', 'meyoriy-hujjatlar', 'muharrir'].includes(route) ? route : ''
}

function Header({open, create, legacy, route, account}) {
  return <header className="header">
    <div className="container topbar">
      <a className="brand" href="#" aria-label="HujjatPro"><img src={logo} width="38" height="40" alt=""/>Hujjat<span>Pro</span></a>
      <nav className="main-menu" aria-label="Asosiy menyu">
        {navigation.map(([path, title, Icon]) => <a key={title} href={'#' + path}
          aria-current={route === path || (path === 'loyiha' && route === 'muharrir') ? 'page' : undefined}>
          <Icon size={18} aria-hidden="true"/>{title}
        </a>)}
      </nav>
      {legacy && route === 'muharrir' && <button className="icon-button legacy-templates" onClick={()=>open('templates')}
        aria-label="Shablonlar" title="Shablonlar"><LayoutGrid size={18}/></button>}
      {account && (account.user ? <button className="session-link" type="button" onClick={()=>open('account')} aria-label="Hisob">
        <UserRound size={19}/><span>{account.user.username}</span>
      </button> : <a className="session-link" href="/accounts/login/" aria-label="Kirish"><UserRound size={19}/><span>Kirish</span></a>)}
      <button className="help-btn" aria-label="Yordam" onClick={()=>open('help')}><CircleHelp/><span>Yordam</span></button>
      <button className="btn new-btn" onClick={create} aria-label="Yangi hujjat"><Plus/><span>Yangi hujjat</span></button>
    </div>
  </header>
}

function App({drafts}) {
  const [docs,setDocs] = useState(drafts.docs)
  const [route, setRoute] = useState(activeRoute)
  const [references, setReferences] = useState(drafts.references ?? [])
  const currentReferences = useRef(references)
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
    const sync = () => {
      setRoute(activeRoute())
      open(null)
      window.scrollTo({top: 0})
    }
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  },[])
  useEffect(() => {
    const pageTitle = route === 'muharrir' ? title : navigation.find(([path]) => path === route)[1]
    document.title = pageTitle + ' — HujjatPro'
  }, [title, route])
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

  function changePage(path) {
    const url = new URL(window.location.href)
    url.hash = path
    if (url.href !== window.location.href) window.history.pushState(null, '', url)
    setRoute(path)
    close()
    window.scrollTo({top:0})
  }

  function create(draft = {...newDocument(), edited: true}) {
    showDocuments([draft, ...docs])
    changePage('muharrir')
  }

  function openDocument(index) {
    showDocuments([docs[index], ...docs.filter((_, i) => i !== index)])
    changePage('muharrir')
  }

  async function saveReferences(update) {
    const next = update(currentReferences.current)
    currentReferences.current = next
    setReferences(next)
    try {
      return await drafts.saveReferences?.(next) ?? false
    } catch {
      return false
    }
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

  async function signOut() {
    try {
      await drafts.account.signOut()
      window.location.reload()
    } catch {
      setNotice('Hisobdan chiqib bo‘lmadi. Qayta urinib ko‘ring.')
    }
  }

  const downloadButton = <button className="btn primary download-btn" disabled={busy} onClick={requestDownload}>
    {busy ? <><LoaderCircle className="spin"/>Tayyorlanmoqda…</> : <><Download/><span>DOCX<span className="long-label"> yuklab olish</span></span></>}
  </button>

  return <>
    <Header open={open} create={()=>create()} legacy={!course} route={route} account={drafts.account}/>
    {drafts.unavailable && <p className="container server-alert" role="alert">Serverdagi fayllarni ochib bo‘lmadi. Sahifani yangilab ko‘ring.</p>}
    {!route && <HomePage docs={docs} openDocument={openDocument} manage={()=>open('documents')} create={()=>create()}/>}
    {route === 'meyoriy-hujjatlar' && <ReferencesPage items={references} saveItems={saveReferences} remote={Boolean(drafts.account?.user)}/>}
    {route === 'loyiha' && <ProjectPage project={project} setProject={setProject} subject={subject} setSubject={setSubject}
      onBack={()=>changePage('muharrir')} onCreate={create}/>}
    {route === 'muharrir' && <main className="container">
      <div className="title-row">
        <div className="document-title">
          <h1 title={title}>{title}</h1>
          <button className="icon-button rename-btn" aria-label="Hujjat nomini o‘zgartirish" onClick={()=>open('rename')}><Pencil size={18}/></button>
        </div>
        <div className={'saved' + (!saved ? ' unsaved' : '')} title={saved ? (drafts.account?.user ? 'Serverda avtomatik saqlandi' : 'Shu brauzerda avtomatik saqlandi') : 'Saqlash holatini tekshiring'}>
          {saved ? <><CloudCheck size={19}/>Saqlandi</> : <><CircleAlert size={18}/>Saqlanmadi</>}
        </div>
        <div className="title-actions">
          <button className="btn secondary open-preview" onClick={()=>open('preview')} aria-label="Ko‘rib chiqish"><Eye/><span>Ko‘rib chiqish</span></button>
          {downloadButton}
        </div>
      </div>
      {!saved && <p className="save-alert">Qoralama saqlanmadi. Sahifani yopishdan oldin DOCX faylini yuklab oling.</p>}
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
    {modal==='documents' && <DocumentsDialog docs={docs} close={close} remote={Boolean(drafts.account?.user)}
      choose={openDocument}
      remove={id=>showDocuments(docs.filter(item=>item.id!==id))} create={()=>create()}/>}
    {modal==='rename' && <TitleDialog name={doc.title} close={close} rename={title=>update({title})}/>}
    {modal==='preview' && <PreviewDialog model={model} page={page} setPage={setPage} close={close} downloadButton={downloadButton}/>}
    {modal==='steps' && <Dialog title="Hujjat qismlari" close={close} className="step-dialog">
      <Steps doc={doc} parts={parts} completed={completed} navigate={i=>{navigate(i);close()}} openTemplates={()=>open('templates')}/>
    </Dialog>}
    {modal==='help' && <HelpDialog close={close}/>}
    {modal==='account' && drafts.account?.user && <Dialog title={drafts.account.user.username} close={close}>
      <p>Hisobdagi hujjatlaringiz serverda saqlanadi.</p>
      <div className="dialog-actions">
        {drafts.account.user.staff && <a className="btn secondary shelf-button" href="/admin/">Admin paneli</a>}
        <button className="btn primary" onClick={signOut}>Chiqish</button>
      </div>
    </Dialog>}
    {modal==='download' && <DownloadDialog parts={parts} completed={completed} close={close} navigate={navigate} busy={busy} download={download}/>}
    {modal==='error' && <Dialog title="Faylni yaratib bo‘lmadi" close={close}>
      <p>Ma’lumotlaringiz muharrirda saqlanib turibdi. Qayta urinib ko‘ring.</p>
      <div className="dialog-actions"><button className="btn primary" onClick={download}>Qayta urinish</button></div>
    </Dialog>}
    {notice && <div className="notice" role="status"><Check size={18}/>{notice}</div>}
  </>
}

const root = createRoot(document.getElementById('root'))
openServerLibrary(openDrafts).then(drafts => root.render(<App drafts={drafts}/>))
