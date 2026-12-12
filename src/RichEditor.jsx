import { useRef, useState } from 'react'
import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import {
  AlignCenter, AlignJustify, AlignLeft, AlignRight, Bold, Eraser, ImagePlus,
  Italic, Link2, List, ListOrdered, Redo2, Strikethrough, Table2, Underline, Undo2,
} from 'lucide-react'
import { editorExtensions } from './editorExtensions'
import { alignmentValues, fontFamilies, fontSizes, hexColor, lineSpacings, sizeInPoints, validFont, validLink } from './richContent'
import { Dialog } from './Dialogs'

const colors = [
  ['#142036', 'To‘q ko‘k'], ['#075EEA', 'Ko‘k'], ['#C52831', 'Qizil'],
  ['#06714A', 'Yashil'], ['#643ACC', 'Binafsha'], ['#000000', 'Qora'],
]
const highlights = [['#FFF2A8', 'Sariq'], ['#CEEAD6', 'Yashil'], ['#D8E9FF', 'Ko‘k'], ['#F8D7E7', 'Pushti']]
const styles = ['Oddiy matn', 'Sarlavha 1', 'Sarlavha 2', 'Sarlavha 3']
const alignments = [
  ['left', AlignLeft, 'Chapga tekislash'], ['center', AlignCenter, 'Markazga tekislash'],
  ['right', AlignRight, 'O‘ngga tekislash'], ['justify', AlignJustify, 'Ikki chetga tekislash'],
]

function Tool({label, icon: Icon, active, disabled, action}) {
  return <button type="button" className="format-tool" title={label} aria-label={label}
    aria-pressed={active} disabled={disabled} onMouseDown={event => event.preventDefault()} onClick={action}>
    <Icon size={16}/>
  </button>
}

function Select({label, value, onChange, children, className = ''}) {
  return <select className={'format-select ' + className} aria-label={label} title={label}
    value={value} onChange={event => onChange(event.target.value)}>
    {children}
  </select>
}

function LinkDialog({editor, close}) {
  const [href, setHref] = useState(editor.getAttributes('link').href ?? '')
  const [error, setError] = useState('')
  const current = editor.isActive('link')
  function save(event) {
    event.preventDefault()
    const url = validLink(href.trim())
    if (!url) {
      setError('https://, http:// yoki mailto: bilan boshlanadigan havolani kiriting.')
      return
    }
    const command = editor.chain().focus().extendMarkRange('link')
    if (editor.state.selection.empty && !current) {
      command.insertContent({type:'text', text:url, marks:[{type:'link', attrs:{href:url}}]}).run()
    } else command.setLink({href:url}).run()
    close()
  }
  return <Dialog title="Havola" close={close}>
    <form className="upload-form" onSubmit={save}>
      <label className="field">Manzil
        <input className="rename" type="text" inputMode="url" data-focus aria-label="Havola manzili"
          placeholder="https://example.com" value={href} onChange={event => {setHref(event.target.value); setError('')}}/>
      </label>
      {error && <p role="alert" className="upload-warning">{error}</p>}
      <div className="dialog-actions">
        {current && <button type="button" className="btn secondary" onClick={() => {
          editor.chain().focus().extendMarkRange('link').unsetLink().run()
          close()
        }}>Havolani olib tashlash</button>}
        <button className="btn primary" disabled={!href.trim()}>Saqlash</button>
      </div>
    </form>
  </Dialog>
}

function readImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

function Toolbar({editor}) {
  const picker = useRef(null)
  const [dialog, setDialog] = useState(false)
  const [imageError, setImageError] = useState('')
  const state = useEditorState({editor, selector: ({editor}) => {
    if (!editor) return null
    const attrs = editor.getAttributes('textStyle')
    const heading = editor.getAttributes('heading')
    const block = heading.level ? heading : editor.getAttributes('paragraph')
    const color = hexColor(attrs.color)
    const fill = hexColor(editor.getAttributes('highlight').color)
    return {
      heading: heading.level ? String(heading.level) : '0',
      font: validFont(attrs.fontFamily) ?? 'Arial',
      size: sizeInPoints(attrs.fontSize) ?? '',
      spacing: block.lineSpacing ?? '',
      color: color ? '#' + color : '',
      fill: fill ? '#' + fill : '',
      align: alignmentValues.includes(block.textAlign) ? block.textAlign : 'left',
      bold: editor.isActive('bold'), italic: editor.isActive('italic'), underline: editor.isActive('underline'),
      strike: editor.isActive('strike'), bulletList: editor.isActive('bulletList'),
      orderedList: editor.isActive('orderedList'), link: editor.isActive('link'),
      table: editor.isActive('table'), undo: editor.can().undo(), redo: editor.can().redo(),
    }
  }})
  if (!editor || !state) return null

  const command = action => () => action(editor.chain().focus()).run()
  const size = state.size && !fontSizes.includes(state.size) ? [...fontSizes, state.size].sort((a, b) => a - b) : fontSizes

  async function addImage(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    setImageError('')
    if (!['image/png', 'image/jpeg', 'image/gif', 'image/bmp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setImageError('5 MB gacha bo‘lgan PNG, JPEG, GIF yoki BMP rasmini tanlang.')
      return
    }
    try {
      const src = await readImage(file)
      const image = new Image()
      image.src = src
      await image.decode()
      const scale = Math.min(1, 560 / image.naturalWidth, 720 / image.naturalHeight)
      if (!editor.isDestroyed) editor.chain().focus().setImage({
        src, alt: file.name, width: Math.max(1, Math.round(image.naturalWidth * scale)),
        height: Math.max(1, Math.round(image.naturalHeight * scale)),
      }).run()
    } catch {
      setImageError('Rasmni ochib bo‘lmadi.')
    }
  }

  function changeTable(value) {
    const actions = {
      row: chain => chain.addRowAfter(),
      column: chain => chain.addColumnAfter(),
      header: chain => chain.toggleHeaderRow(),
      merge: chain => chain.mergeOrSplit(),
      removeRow: chain => chain.deleteRow(),
      removeColumn: chain => chain.deleteColumn(),
      delete: chain => chain.deleteTable(),
    }
    if (actions[value]) command(actions[value])()
  }

  return <>
    <div className="format-toolbar" role="group" aria-label="Matn formatlash vositalari">
      <div className="format-group ribbon-history">
        <Tool label="Bekor qilish (Ctrl+Z)" icon={Undo2} disabled={!state.undo} action={command(c => c.undo())}/>
        <Tool label="Qayta bajarish (Ctrl+Shift+Z)" icon={Redo2} disabled={!state.redo} action={command(c => c.redo())}/>
      </div>
      <div className="format-group ribbon-type">
        <Select label="Matn uslubi" value={state.heading} onChange={value =>
          command(c => value === '0' ? c.setParagraph() : c.setHeading({level: Number(value)}))()}>
          {styles.map((name, index) => <option value={String(index)} key={name}>{name}</option>)}
        </Select>
        <Select label="Shrift" value={state.font} onChange={value => command(c => c.setFontFamily(value))()}>
          {fontFamilies.map(font => <option key={font}>{font}</option>)}
        </Select>
        <Select label="Shrift o‘lchami" value={state.size} onChange={value =>
          command(c => value ? c.setFontSize(value + 'pt') : c.unsetFontSize())()}>
          <option value="">{state.heading === '1' ? 15 : state.heading === '2' ? 13 : 12} pt</option>
          {size.map(value => <option key={value}>{value}</option>)}
        </Select>
      </div>
      <div className="format-group">
        <Tool label="Qalin (Ctrl+B)" icon={Bold} active={state.bold} action={command(c => c.toggleBold())}/>
        <Tool label="Qiya (Ctrl+I)" icon={Italic} active={state.italic} action={command(c => c.toggleItalic())}/>
        <Tool label="Tagiga chizish (Ctrl+U)" icon={Underline} active={state.underline} action={command(c => c.toggleUnderline())}/>
        <Tool label="Ustidan chizish" icon={Strikethrough} active={state.strike} action={command(c => c.toggleStrike())}/>
        <Tool label="Matn formatini tozalash" icon={Eraser} action={command(c => c.unsetAllMarks())}/>
      </div>
      <div className="format-group ribbon-colors">
        <Select label="Matn rangi" value={colors.some(([value]) => value === state.color) ? state.color : ''}
          onChange={value => command(c => value ? c.setColor(value) : c.unsetColor())()}>
          <option value="">Matn rangi</option>
          {colors.map(([value,label]) => <option key={value} value={value}>{label}</option>)}
        </Select>
        <Select label="Ajratish rangi" value={highlights.some(([value]) => value === state.fill) ? state.fill : ''}
          onChange={value => command(c => value ? c.setHighlight({color:value}) : c.unsetHighlight())()}>
          <option value="">Ajratish</option>
          {highlights.map(([value,label]) => <option key={value} value={value}>{label}</option>)}
        </Select>
      </div>
      <div className="format-group">
        {alignments.map(([value, Icon, label]) => <Tool key={value} label={label} icon={Icon}
          active={state.align === value} action={command(c => c.setTextAlign(value))}/>)}
        <Select label="Qator oralig‘i" value={state.spacing} onChange={value => command(c => {
          const type = editor.isActive('heading') ? 'heading' : 'paragraph'
          return c.updateAttributes(type, {lineSpacing: value ? Number(value) : null})
        })()}>
          <option value="">Oraliq</option>
          {lineSpacings.map(value => <option key={value}>{value}</option>)}
        </Select>
      </div>
      <div className="format-group">
        <Tool label="Belgili ro‘yxat" icon={List} active={state.bulletList} action={command(c => c.toggleBulletList())}/>
        <Tool label="Raqamli ro‘yxat" icon={ListOrdered} active={state.orderedList} action={command(c => c.toggleOrderedList())}/>
      </div>
      <div className="format-group">
        <Tool label="Havola qo‘shish yoki tahrirlash" icon={Link2} active={state.link} action={() => setDialog(true)}/>
        <Tool label="Rasm qo‘shish" icon={ImagePlus} action={() => picker.current.click()}/>
        <Tool label="Jadval qo‘shish (3 × 3)" icon={Table2} disabled={state.table}
          action={command(c => c.insertTable({rows:3, cols:3, withHeaderRow:true}))}/>
        <input ref={picker} type="file" accept="image/png,image/jpeg,image/gif,image/bmp" hidden onChange={addImage}/>
        {state.table && <Select label="Jadval amallari" value="" onChange={changeTable}>
          <option value="">Jadval</option>
          <option value="row">Qator qo‘shish</option>
          <option value="column">Ustun qo‘shish</option>
          <option value="header">Sarlavha qatori</option>
          <option value="merge">Kataklarni birlashtirish / ajratish</option>
          <option value="removeRow">Qatorni o‘chirish</option>
          <option value="removeColumn">Ustunni o‘chirish</option>
          <option value="delete">Jadvalni o‘chirish</option>
        </Select>}
      </div>
    </div>
    {imageError && <p className="upload-warning" role="alert">{imageError}</p>}
    {dialog && <LinkDialog editor={editor} close={() => setDialog(false)}/>}
  </>
}

export default function RichEditor({label, content, onChange, compact = false}) {
  const editor = useEditor({
    extensions: editorExtensions,
    content,
    editorProps: {attributes: {class: 'word-content', role:'textbox', 'aria-label':label, 'aria-multiline':'true'}},
    onUpdate: ({editor}) => onChange(editor.getJSON()),
  })
  return <div className={'rich-editor' + (compact ? ' compact-editor' : '')}>
    <Toolbar editor={editor}/>
    <EditorContent editor={editor} className="rich-surface"/>
  </div>
}
