import { useEffect, useRef, useState } from 'react'
import { Check, ChevronRight, FileText, Plus, Trash2, X } from 'lucide-react'
import { templates, displayDate, completedParts } from './templates'
import { Miniature, DocumentPages, PageControls } from './Preview'
import { isCoursePack } from './coursepack'

export function Dialog({title, close, className='', children}) {
  const ref = useRef(null)
  useEffect(()=>{
    const modal = ref.current
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    modal.showModal()
    modal.querySelector('[data-focus]')?.select()
    return () => {
      document.body.style.overflow = previous
      modal.close()
    }
  },[])
  return <dialog aria-labelledby="dialog-heading" ref={ref} className={className}
    onCancel={event => {event.preventDefault(); close()}} onClick={e=>{if(e.target===ref.current)close()}}>
    <div className="dialog-body">
      <div className="dialog-top">
        <h2 id="dialog-heading">{title}</h2>
        <button className="icon-button" onClick={close} aria-label="Yopish"><X size={21}/></button>
      </div>
      {children}
    </div>
  </dialog>
}

export function TemplateDialog({create, current, close, select}) {
  return <Dialog title={create ? 'Yangi hujjat' : 'Shablonlar'} close={close} className="templates-dialog">
    <p>{create ? 'Yangi hujjat uchun shablon tanlang.' : 'Boshqa shablonni tanlasangiz, joriy hujjatingiz qoralama sifatida saqlanadi.'}</p>
    <div className="templates">
      {Object.entries(templates).map(([id,template])=>
        <button key={id} aria-pressed={!create && id===current} onClick={()=>select(id)}>
          <div><Miniature template={id}/></div>
          <h3>{template.name} {!create && id===current && <Check size={16}/>}</h3>
          <span>{template.sections.map(([title])=>title).join(', ')}</span>
        </button>
      )}
    </div>
  </Dialog>
}

export function DocumentsDialog({docs, close, choose, remove, create, remote}) {
  const [pending, setPending] = useState(null)
  return <Dialog title="Hujjatlarim" close={close}>
    <p>{remote ? 'Qoralamalar hisobingizda saqlanadi.' : 'Qoralamalar shu brauzerda saqlanadi.'}</p>
    <div className="document-list">
      {docs.map((doc,index) => pending===doc.id
        ? <div className="delete-row" key={doc.id}>
            <strong>Hujjat o‘chirilsinmi?</strong>
            <button className="btn secondary" onClick={()=>setPending(null)}>Yo‘q</button>
            <button className="btn danger" onClick={()=>{remove(doc.id);setPending(null)}}>O‘chirish</button>
          </div>
        : <div key={doc.id}>
          <button className="document-select" onClick={()=>choose(index)}>
            <FileText size={24} color={doc.accent}/>
            <span>
              <strong>{doc.title.trim() || 'Nomsiz hujjat'}</strong>
              <small>{isCoursePack(doc) ? 'O‘quv-uslubiy hujjat' : templates[doc.template].name} · {completedParts(doc).filter(Boolean).length}/{completedParts(doc).length}{doc.date && ` · ${displayDate(doc.date)}`}</small>
            </span>
          </button>
          {index===0 && <Check className="current-check" size={18}/>}
          <button className="icon-button delete" onClick={()=>setPending(doc.id)} aria-label="Hujjatni o‘chirish"><Trash2 size={17}/></button>
        </div>)}
    </div>
    <div className="dialog-actions"><button className="btn primary" onClick={create}><Plus/>Yangi hujjat</button></div>
  </Dialog>
}

export function TitleDialog({name, close, rename}) {
  const [value, setValue] = useState(name)
  return <Dialog title="Hujjat nomini o‘zgartirish" close={close}>
    <form onSubmit={e=>{e.preventDefault();rename(value.trim());close()}}>
      <input required data-focus aria-label="Hujjat nomi" className="rename" placeholder="Hujjat nomini kiriting"
        value={value} maxLength={120} onChange={e=>setValue(e.target.value)}/>
      <div className="dialog-actions">
        <button type="button" className="btn secondary" onClick={close}>Bekor qilish</button>
        <button className="btn primary" disabled={!value.trim()}>Saqlash</button>
      </div>
    </form>
  </Dialog>
}

export function PreviewDialog({model,page,setPage,close,downloadButton}) {
  return <Dialog title="Oldindan ko‘rish" close={close} className="preview-dialog">
    <DocumentPages model={model} page={page} onChange={setPage} expanded/>
    <div className="preview-actions">
      <PageControls page={page} total={model.kind === 'coursepack' ? model.sections.length : model.sections.length + 1} onChange={setPage}/>
      {downloadButton}
    </div>
  </Dialog>
}

export function DownloadDialog({close,parts,completed,navigate,download,busy}) {
  return <Dialog title="Hujjat hali to‘ldirilmagan" close={close}>
    <p>Quyidagi qismlar hali tayyor emas. Hozir yuklab olsangiz, mavjud matn va materiallar faylga qo‘shiladi.</p>
    <div className="missing-parts">
      {parts.map((name,i)=>!completed[i] && <button key={i} onClick={()=>{close();navigate(i)}}>{i+1}. {name}<ChevronRight size={16}/></button>)}
    </div>
    <div className="dialog-actions">
      <button className="btn secondary" onClick={close}>Bekor qilish</button>
      <button className="btn primary" disabled={busy} onClick={download}>{busy?'Tayyorlanmoqda…':'Baribir yuklab olish'}</button>
    </div>
  </Dialog>
}

export function HelpDialog({close}) {
  return <Dialog title="Yordam" close={close}>
    <div className="help">
      <h3>Hujjatni qanday yarataman?</h3>
      <p>«Yangi hujjat» tugmasini bosing va sakkizta bo‘limni ketma-ket to‘ldiring. «Hujjat qo‘shish» orqali joriy bo‘limga tayyor DOCX shablonini yuklashingiz mumkin. Istalgan qismga uning nomi orqali o‘tishingiz mumkin. Formatlash panelidan shrift, sarlavha, ro‘yxat, jadval, rasm va havolalarni tanlang. Ko‘rish oynasida sahifalar vertikal joylashadi.</p>
      <h3>Hujjat qayerda saqlanadi?</h3>
      <p>O‘zgarishlar shu qurilmadagi brauzer xotirasiga yoziladi. «Hujjatlarim» orqali qoralamangizni oching. Brauzer ma’lumotlarini tozalasangiz, qoralamalar ham o‘chadi.</p>
      <h3>Qanday qilib Word faylini olaman?</h3>
      <p>«DOCX yuklab olish» tugmasini bosing. Barcha qismlar bitta faylga birlashadi. Har bir qism yangi sahifadan boshlanadi. Uzun matn Word’da qo‘shimcha sahifalarga bo‘linadi.</p>
    </div>
  </Dialog>
}
