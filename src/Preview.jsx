import { useEffect, useRef } from 'react'
import { ChevronLeft, ChevronRight, Eye, Maximize2 } from 'lucide-react'
import { paintCover } from './landscape'
import { templates } from './templates'

import { compactCover, coverTitleSize } from './cover'

export function Artwork({accent, compact}) {
  const ref = useRef(null)
  useEffect(() => {
    paintCover(ref.current, accent, compact)
  }, [accent, compact])
  return <canvas aria-hidden="true" width="840" height="1188" ref={ref}/>
}

function Cover({model}) {
  const {title, author, organization, type, accent, date, city} = model
  const fontSize = coverTitleSize(title)
  return <>
    <Artwork accent={accent} compact={compactCover(model)} />
    <div className="cover-text">
      <div className="cover-category">{type}</div>
      <div className="cover-title" style={{fontSize: fontSize+'em'}}>{title || 'Hujjat nomi'}</div>
      {(author || !title) && <div className="cover-author">{author || 'Muallif ismi'}</div>}
      {(organization || !title) && <div className="cover-org">{organization || 'Tashkilot nomi'}</div>}
      <div className="cover-date">{[city || (!title && 'Shahar'), date].filter(Boolean).join(' · ')}</div>
    </div>
  </>
}

function Section({section, page}) {
  const hasText = section.blocks.some(block => block.text)
  return <>
    <div className="page-text" tabIndex={hasText ? 0 : undefined}>
      <h3>{section.title}</h3>
      {section.blocks.map(({heading, text}) => (text || !hasText) && <div key={heading}>
        <h4>{heading}</h4>
        {text ? text.split('\n').map((line, i) => <p key={i}>{line || '\u00a0'}</p>) :
          <div className="empty-lines" aria-hidden="true"><i/><i/><i/><i/></div>}
      </div>)}
    </div>
    <span className="page-number">{page+1}</span>
  </>
}

export function Paper({model, page}) {
  return <div className="paper" style={{'--accent':model.accent}}>
    <div className="sheet" key={page}>
      {page === 0 ? <Cover model={model}/> : <Section section={model.sections[page-1]} page={page}/>}
    </div>
  </div>
}

export function Miniature({template}) {
  return <span className="miniature" style={{'--accent':templates[template].color}}>
    <Artwork accent={templates[template].color}/>
    <span aria-hidden="true"><i/><i/><i/><i/></span>
  </span>
}

export function PageControls({page, onChange}) {
  return <div className="page-controls">
    <button className="icon-button" disabled={page === 0} onClick={() => onChange(page-1)} aria-label="Oldingi qismni ko‘rish"><ChevronLeft size={19}/></button>
    <span aria-live="polite"><strong>{page+1}</strong> <span>/</span> 6</span>
    <button className="icon-button" disabled={page === 5} onClick={() => onChange(page+1)} aria-label="Keyingi qismni ko‘rish"><ChevronRight size={19}/></button>
  </div>
}

export default function Preview({model, page, setPage, expand}) {
  return <aside className="card preview">
    <div className="preview-header">
      <h2><Eye size={21}/>Oldindan ko‘rish</h2>
      <button className="icon-button expand" aria-label="Kattalashtirish" title="Kattalashtirish" onClick={expand}><Maximize2 size={18}/></button>
    </div>
    <div className="paper-area">
      <Paper model={model} page={page} />
    </div>
    <PageControls page={page} onChange={setPage}/>
  </aside>
}
