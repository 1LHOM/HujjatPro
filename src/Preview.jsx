import { useEffect, useRef } from 'react'
import { ChevronLeft, ChevronRight, Eye, Maximize2 } from 'lucide-react'
import { paintCover } from './landscape'
import { templates } from './templates'
import { imageSource } from './importDocx'
import RichPreview from './RichPreview'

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

function CoursePage({section, page, accent}) {
  return <article className="course-paper" aria-label={section.title} style={{'--accent':accent}}>
    <div className="course-page-body">
      <h3>{section.title}</h3>
      {section.blocks.map((block, index) => {
        if (block.kind === 'rich') return <RichPreview key={index} content={block.content}/>
        if (block.kind === 'image') return <img key={index} src={imageSource(block)} alt="Shablondagi rasm"
          style={{width:`calc(${block.width * .75} * var(--word-pt))`}}/>
        if (block.kind === 'table') return <table key={index}><tbody>
          {block.rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>)}
        </tbody></table>
        return <div key={index}>{block.text.split('\n').map((line, i) => <p key={i}>{line || '\u00a0'}</p>)}</div>
      })}
      {page > 0 && <span className="course-page-number">{page + 1}</span>}
    </div>
  </article>
}

function Paper({model, page}) {
  return <div className="paper" style={{'--accent':model.accent}}>
    <div className="sheet" key={page}>
      {page === 0 ? <Cover model={model}/> : <Section section={model.sections[page-1]} page={page}/>}
    </div>
  </div>
}

export function CoverThumbnail({model}) {
  if (model.kind === 'coursepack') {
    const cover = model.sections[0]
    return <CoursePage section={cover.blocks.length ? cover : {...cover, title: model.title || cover.title}}
      page={0} accent={model.accent}/>
  }
  return <Paper model={model} page={0}/>
}

export function DocumentPages({model, page, onChange, expanded = false}) {
  const scroller = useRef(null)
  const reported = useRef(-1)
  const course = model.kind === 'coursepack'

  useEffect(() => {
    if (!course || reported.current === page) return
    const frame = requestAnimationFrame(() => {
      const element = scroller.current
      const target = element.children[page]
      if (!target) return
      element.scrollTop = target.offsetTop - element.firstElementChild.offsetTop
      reported.current = page
    })
    return () => cancelAnimationFrame(frame)
  }, [course, page])

  const bodyClass = expanded ? 'large-preview' : 'paper-area'
  if (!course) return <div className={bodyClass}><Paper model={model} page={page}/></div>

  function scroll(event) {
    const element = event.currentTarget
    const offset = element.scrollTop + 5 + element.firstElementChild.offsetTop
    const atEnd = element.scrollTop + element.clientHeight >= element.scrollHeight - 2
    const pages = Array.from(element.children)
    const lastVisible = pages.filter(child => child.offsetTop <= offset).length - 1
    const index = atEnd ? pages.length - 1 : lastVisible
    if (index >= 0 && index !== page) {
      reported.current = index
      onChange(index)
    }
  }

  return <div ref={scroller} className={bodyClass + ' course-scroll'} tabIndex={0}
    role="region" aria-label="Sahifalarni vertikal ko‘rish" onScroll={scroll}>
    {model.sections.map((section, index) => <CoursePage key={section.title} section={section} page={index} accent={model.accent}/>)}
  </div>
}

export function Miniature({template}) {
  return <span className="miniature" style={{'--accent':templates[template].color}}>
    <Artwork accent={templates[template].color}/>
    <span aria-hidden="true"><i/><i/><i/><i/></span>
  </span>
}

export function PageControls({page, total, onChange}) {
  return <div className="page-controls">
    <button className="icon-button" disabled={page === 0} onClick={() => onChange(page-1)} aria-label="Oldingi qismni ko‘rish"><ChevronLeft size={19}/></button>
    <span aria-live="polite"><strong>{page+1}</strong> <span>/</span> {total}</span>
    <button className="icon-button" disabled={page === total - 1} onClick={() => onChange(page+1)} aria-label="Keyingi qismni ko‘rish"><ChevronRight size={19}/></button>
  </div>
}

export default function Preview({model, page, setPage, expand}) {
  return <aside className="card preview">
    <div className="preview-header">
      <h2><Eye size={21}/>Oldindan ko‘rish</h2>
      <button className="icon-button expand" aria-label="Kattalashtirish" title="Kattalashtirish" onClick={expand}><Maximize2 size={18}/></button>
    </div>
    <DocumentPages model={model} page={page} onChange={setPage}/>
    <PageControls page={page} total={model.kind === 'coursepack' ? model.sections.length : model.sections.length + 1} onChange={setPage}/>
  </aside>
}
