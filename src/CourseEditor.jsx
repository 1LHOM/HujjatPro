import { useState } from 'react'
import { FileText, Plus, Trash2 } from 'lucide-react'
import { courseParts } from './coursepack'
import RichEditor from './RichEditor'
import { importedContent, plainContent } from './richContent'
import { Dialog } from './Dialogs'

function ImportContent({file, update, remove}) {
  const [confirm, setConfirm] = useState(false)
  return <section className="imported-file">
    <div className="imported-file-header">
      <FileText size={18} />
      <h3 title={file.name}>{file.name}</h3>
      <button className="icon-button" aria-label={`${file.name} faylini olib tashlash`} onClick={() => setConfirm(true)}>
        <Trash2 size={17}/>
      </button>
    </div>
    {file.warnings.length > 0 && <p className="upload-warning">{file.warnings.join(' ')}</p>}
    <RichEditor compact label={`${file.name} matni`} content={importedContent(file)}
      onChange={content => update({...file, content, blocks: undefined})}/>
    {confirm && <Dialog title="Hujjatni bo‘limdan olib tashlash" close={() => setConfirm(false)}>
      <p>«{file.name}» va shu faylga kiritilgan tahrirlar bo‘limdan olib tashlanadi.</p>
      <div className="dialog-actions">
        <button className="btn secondary" onClick={() => setConfirm(false)}>Bekor qilish</button>
        <button className="btn danger" onClick={remove}>Olib tashlash</button>
      </div>
    </Dialog>}
  </section>
}

export function UploadDialog({step, close, add}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [file, setFile] = useState(null)

  async function upload(event) {
    event.preventDefault()
    if (!file || busy) return
    setBusy(true)
    setError('')
    try {
      await add(file)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Faylni qo‘shib bo‘lmadi.')
    } finally {
      setBusy(false)
    }
  }

  return <Dialog title="Hujjat qo‘shish" close={() => { if (!busy) close() }}>
    <form className="upload-form" onSubmit={upload}>
      <p><strong>{courseParts[step][0]}</strong> bo‘limi uchun tayyor Word shablonini tanlang.</p>
      <label className="file-picker">
        <span>Word fayli</span>
        <input type="file" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          disabled={busy} onChange={e => {setFile(e.target.files[0] ?? null); setError('')}}/>
      </label>
      <p>10 MB gacha. Matn, jadval va PNG, JPEG, GIF yoki BMP rasmlar olinadi. Word’dagi sahifa bezagi va shriftlar o‘zgartiriladi.</p>
      {error && <p role="alert" className="upload-warning">{error}</p>}
      <div className="dialog-actions">
        <button type="button" className="btn secondary" disabled={busy} onClick={close}>Bekor qilish</button>
        <button className="btn primary" disabled={!file || busy}>{busy ? 'O‘qilmoqda…' : 'Bo‘limga qo‘shish'}</button>
      </div>
    </form>
  </Dialog>
}

export function CourseHeading({step, openUpload}) {
  const [title, description] = courseParts[step]
  return <>
    <div className="section-header course-heading">
      <div className="section-icon"><FileText size={24}/></div>
      <div>
        <h2 id="heading">{title}</h2>
        <p>{description}</p>
      </div>
    </div>
    <div className="course-tools">
      <button className="btn secondary upload-btn" onClick={openUpload}><Plus/>Hujjat qo‘shish</button>
      <span>DOCX shabloni</span>
    </div>
  </>
}

export function CourseFields({part, update}) {
  const label = part.imports.length ? 'Qo‘shimcha matn' : 'Bo‘lim matni'
  return <div className="fields course-fields">
    {part.imports.map(file => <ImportContent key={file.id} file={file}
      update={edited => update({imports: part.imports.map(item => item.id === file.id ? edited : item)})}
      remove={() => update({imports: part.imports.filter(item => item.id !== file.id)})}/>)}
    <div className="field">
      <span>{label}</span>
      <RichEditor label={label} content={part.content ?? plainContent(part.text)}
        onChange={content => update({content, text: ''})}/>
    </div>
  </div>
}
