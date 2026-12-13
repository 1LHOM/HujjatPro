import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, ChevronDown, Files, FolderOpen, LayoutGrid,
} from 'lucide-react'
import { courseParts } from './coursepack'
import {
  defaultProject, defaultSubject, makeProjectDraft, presetOptions, programPortal, projectFields, projectPreset,
} from './projectModel'
import { createProgramPdf } from './programPdf'
import ProgramPdfViewer from './ProgramPdfViewer'
import './projects.css'

function Choice({label, value, options, onChange, className = ''}) {
  return <label className={'project-field ' + className}>
    <span>{label}</span>
    <span className="project-select">
      <select aria-label={label} value={value} onChange={event => onChange(event.target.value)}>
        {options.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
      </select>
      <ChevronDown size={17} aria-hidden="true"/>
    </span>
  </label>
}

function ProjectSettings({project, setProject}) {
  const current = projectPreset(project)
  function applyPreset(id) {
    const {base, form} = presetOptions.find(option => option.id === id)
    setProject({...project, base, form})
  }

  return <section className="project-card project-settings" aria-labelledby="project-settings-title">
    <div className="project-settings-head">
      <div className="project-card-title">
        <div className="project-icon"><LayoutGrid size={20}/></div>
        <div>
          <h2 id="project-settings-title">Loyiha parametrlari</h2>
          <p>Tanlov o‘zgarsa, dastur namunasi yangilanadi.</p>
        </div>
      </div>
      <Choice label="Loyiha" className="project-preset" value={current.id}
        options={presetOptions.map(({id, label}) => [id, label])} onChange={applyPreset}/>
    </div>
    <div className="project-filter-grid">
      {projectFields.map(({key, label, options}) =>
        <Choice key={key} label={label} value={project[key]} options={options}
          onChange={value => setProject({...project, [key]: value})}/>)}
    </div>
  </section>
}

export default function ProjectPage({project, setProject, subject, setSubject, onBack, onCreate}) {
  const name = subject.trim() || defaultSubject
  const bytes = useMemo(() => createProgramPdf(project, name), [project, name])
  const [url, setUrl] = useState('')
  useEffect(() => {
    const next = URL.createObjectURL(new Blob([bytes], {type: 'application/pdf'}))
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [bytes])

  return <main className="project-shell">
    <div className="project-intro">
      <div>
        <button className="project-back" onClick={onBack}><ArrowLeft size={16}/>Muharrirga qaytish</button>
        <h1>Loyiha tanlash</h1>
        <p>Ta’lim parametrlarini belgilang, dastur namunasini ko‘ring va o‘quv-uslubiy majmua yarating.</p>
      </div>
      <a className="project-portal-link" href={programPortal} target="_blank" rel="noreferrer">
        <BookOpen size={17}/>Me’yoriy hujjatlar portali<ArrowUpRight size={15}/>
      </a>
    </div>

    <ProjectSettings project={project} setProject={setProject}/>

    <div className="project-results">
      <ProgramPdfViewer bytes={bytes} url={url}/>
      <section className="project-card project-create" aria-labelledby="project-create-title">
        <div className="project-card-title">
          <div className="project-icon project-icon-sand"><FolderOpen size={21}/></div>
          <div>
            <h2 id="project-create-title">Hujjat yaratish</h2>
            <p>Tanlangan parametrlar bilan qoralama oching.</p>
          </div>
        </div>
        <label className="project-field subject-field">
          <span>Fan yoki modul nomi</span>
          <input type="text" maxLength={110} placeholder={defaultSubject}
            value={subject} onChange={event => setSubject(event.target.value)}/>
        </label>
        <div className="project-output">
          <div className="project-output-title"><Files size={18}/>DOCX tarkibi</div>
          <ol>{courseParts.map(([title]) => <li key={title}>{title}</li>)}</ol>
        </div>
        <button type="button" className="project-create-button" onClick={() => onCreate(makeProjectDraft(project, name))}>
          Hujjat yaratish<ArrowRight size={19}/>
        </button>
        <p className="project-source-note">
          Qavs ichidagi maydonlarni muharrirda to‘ldiring.
        </p>
      </section>
    </div>
  </main>
}
