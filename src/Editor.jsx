import {
  ArrowLeft, ArrowRight, Building2, CalendarDays, Check, ChevronDown, ChevronRight,
  Download, FileText, MapPin, UserRound,
} from 'lucide-react'
import { colors, displayDate, templates } from './templates'
import { Miniature } from './Preview'
import { isCoursePack } from './coursepack'
import { CourseFields, CourseHeading } from './CourseEditor'

export function Steps({doc, parts, completed, navigate, openTemplates}) {
  const count = completed.filter(Boolean).length
  return <aside className={isCoursePack(doc) ? "card sidebar course-sidebar" : "card sidebar"}>
    <div className="progress">
      <h2>Hujjat qismlari</h2>
      <div className="progress-info">
        <span>{count} / {parts.length} qism to‘ldirildi</span>
        <strong>{Math.round(count/parts.length*100)}%</strong>
      </div>
      <progress max={parts.length} value={count} aria-label="To‘ldirilgan qismlar"/>
    </div>
    <nav aria-label="Hujjat qismlari" className="steps">
      {parts.map((part,i) => <button key={i} className={'step' + (completed[i] ? ' completed' : '')}
        aria-current={doc.step === i ? 'step' : undefined} onClick={()=>navigate(i)}>
        <span className="step-number">{completed[i] ? <Check size={16} strokeWidth={2.5}/> : i+1}</span>
        <span className="step-title" title={part}>{part}</span>
        {doc.step === i && <ChevronRight className="step-arrow" size={18}/>}
      </button>)}
    </nav>
    {!isCoursePack(doc) && <div className="template-box">
      <h3>Shablon</h3>
      <button className="template-select" onClick={openTemplates} aria-label="Shablonni tanlash">
        <Miniature template={doc.template}/>
        <span>{templates[doc.template].name}</span>
        <ChevronDown size={16}/>
      </button>
    </div>}
  </aside>
}

function Field({label, icon:Icon, ...props}) {
  return <label className="field">
    <span>{label}{props.required && <span className="star"> *</span>}
      {props.value.length >= props.maxLength - 10 && <small className="field-limit" aria-live="polite">{props.value.length}/{props.maxLength}</small>}
    </span>
    <span className="input-wrap">
      {Icon && <Icon size={19}/>}
      <input type="text" {...props} />
    </span>
  </label>
}

function DateField({value, onChange}) {
  return <label className="field">
    <span>Sana</span>
    <span className="input-wrap date">
      <CalendarDays size={18}/>
      <span aria-hidden="true">{displayDate(value) || 'kk.oo.yyyy'}</span>
      <input type="date" value={value} min="0001-01-01" max="9999-12-31" onChange={onChange}/>
    </span>
  </label>
}

function CoverFields({doc, update}) {
  const bind = key => ({value:doc[key], onChange:e=>update({[key]:e.target.value})})
  return <div className="fields">
    <Field label="Hujjat nomi" placeholder="Hujjat nomini kiriting" required maxLength={120} {...bind('title')}/>
    <Field label="Muallif" icon={UserRound} placeholder="Ism va familiyangiz" required maxLength={64} {...bind('author')}/>
    <Field label="Tashkilot nomi" icon={Building2} placeholder="Tashkilot nomini kiriting" maxLength={90} {...bind('organization')}/>
    <div className="split">
      <Field label="Shahar" icon={MapPin} placeholder="Shahar nomi" maxLength={36} {...bind('city')}/>
      <DateField {...bind('date')}/>
    </div>
    <fieldset className="colors">
      <legend>Muqova rangi</legend>
      <div>
        {colors.map(([color,name])=><label key={color} title={name} style={{'--color':color}}>
          <input type="radio" name="accent" value={color} aria-label={name} checked={color===doc.accent} onChange={()=>update({accent:color})}/>
          <span>{color===doc.accent && <Check size={16} strokeWidth={3}/>}</span>
        </label>)}
      </div>
    </fieldset>
  </div>
}

function TextFields({doc, update}) {
  const index = doc.step-1
  const section = doc.sections[index]
  const [title, , ...fields] = templates[doc.template].sections[index]
  function changeSection(change) {
    update({sections: doc.sections.map((s,i) => i===index ? {...s,...change} : s)})
  }
  function changeText(index, value) {
    changeSection({blocks:section.blocks.map((block,i)=>i===index ? {...block,text:value} : block)})
  }
  return <div className="fields text-fields">
    <Field label="Qism sarlavhasi" placeholder={title} maxLength={80} required value={section.title}
      onChange={e=>changeSection({title:e.target.value})}/>
    {section.blocks.map(({heading,text},i)=><label className="field" key={i}>
      <span>{heading}{!i && <span className="star"> *</span>}</span>
      <textarea value={text} placeholder={fields[i][1]} required={!i}
        onChange={e=>changeText(i,e.target.value)}/>
    </label>)}
  </div>
}

export default function Editor({doc,update,updatePart,navigate,download,busy,openUpload}) {
  const course = isCoursePack(doc)
  const [name,description] = course ? [] : doc.step ? templates[doc.template].sections[doc.step-1]
    : ['Muqova', 'Hujjatning asosiy ma’lumotlarini kiriting.']
  return <section className="card editor" aria-labelledby="heading">
    {course ? <CourseHeading step={doc.step} openUpload={openUpload}/> : <div className="section-header">
      <div className="section-icon"><FileText size={24}/></div>
      <div>
        <h2 id="heading">{name}</h2>
        <p>{description}</p>
      </div>
    </div>}
    {course ? <CourseFields key={doc.id + '-' + doc.step} part={doc.parts[doc.step]} update={updatePart}/> : doc.step ? <TextFields key={doc.step} doc={doc} update={update}/> : <CoverFields doc={doc} update={update}/>}
    <div className="form-actions">
      <button className="btn secondary" disabled={!doc.step} onClick={()=>navigate(doc.step-1)}><ArrowLeft/>Orqaga</button>
      {doc.step === (course ? doc.parts.length - 1 : doc.sections.length)
        ? <button className="btn primary" disabled={busy} onClick={download}><Download/>DOCX yuklash</button>
        : <button className="btn primary" onClick={()=>navigate(doc.step+1)}>Keyingi qism<ArrowRight/></button>
      }
    </div>
  </section>
}
