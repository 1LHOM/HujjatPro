// The same document data drives editing, the browser preview, and DOCX export.
export const fontFamilies = ['Arial', 'Calibri', 'Times New Roman', 'Georgia', 'Verdana', 'Courier New']
export const fontSizes = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 60, 72]
export const lineSpacings = [1, 1.15, 1.5, 2]
export const alignmentValues = ['left', 'center', 'right', 'justify']

export function validFont(value) {
  const name = value?.split(',')[0].trim().replace(/^['"]|['"]$/g, '')
  return fontFamilies.find(font => font.toLowerCase() === name?.toLowerCase())
}

export function sizeInPoints(value) {
  const parts = /^([\d.]+)(pt|px)$/i.exec(value ?? '')
  if (!parts) return
  const size = Number(parts[1]) * (parts[2] === 'px' ? .75 : 1)
  return size >= 6 && size <= 96 ? size : undefined
}

export function hexColor(value) {
  const hex = /^#([a-f\d]{6})$/i.exec(value ?? '')
  if (hex) return hex[1].toUpperCase()
  const short = /^#([a-f\d]{3})$/i.exec(value ?? '')
  if (short) return [...short[1]].map(char => char.repeat(2)).join('').toUpperCase()
  const rgb = /^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i.exec(value ?? '')
  if (rgb && rgb.slice(1).every(value => Number(value) <= 255)) {
    return rgb.slice(1).map(value => Number(value).toString(16).padStart(2, '0')).join('').toUpperCase()
  }
}

export function validLink(href) {
  try {
    const url = new URL(href)
    if (['https:', 'http:', 'mailto:'].includes(url.protocol)) return url.href
  } catch {
    // Invalid or relative link.
  }
}

export function imageData(src) {
  const match = /^data:image\/(png|jpeg|gif|bmp);base64,([a-z\d+/=]+)$/i.exec(src ?? '')
  if (!match) return
  return {format: match[1] === 'jpeg' ? 'jpg' : match[1], data: match[2]}
}

function paragraph(text = '') {
  return {type: 'paragraph', ...(text ? {content: [{type: 'text', text}]} : {})}
}

export function plainContent(text = '') {
  return {type: 'doc', content: text.split(/\r\n?|\n/).map(line => paragraph(line))}
}

export function importedContent(file) {
  if (file.content) return file.content
  return {type: 'doc', content: file.blocks.flatMap(block => {
    if (block.kind === 'table') {
      const width = block.rows.reduce((max, row) => Math.max(max, row.length), 0)
      return [{
        type: 'table',
        content: block.rows.map(row => ({
          type: 'tableRow',
          content: Array.from({length: width}, (_, index) => ({
            type: 'tableCell',
            content: plainContent(row[index] ?? '').content,
          })),
        })),
      }]
    }
    if (block.kind === 'image') return [{
      type: 'image',
      attrs: {
        src: `data:image/${block.format === 'jpg' ? 'jpeg' : block.format};base64,${block.data}`,
        width: block.width,
        height: block.height,
      },
    }]
    return plainContent(block.text).content
  })}
}

export function hasRichContent(node) {
  if (!node) return false
  if (node.type === 'image') return Boolean(node.attrs?.src)
  if (node.type === 'table') return true
  return Boolean(node.text?.trim() || node.content?.some(hasRichContent))
}

export function inlineStyles(marks = []) {
  const attrs = marks.find(mark => mark.type === 'textStyle')?.attrs
  const highlight = marks.find(mark => mark.type === 'highlight')
  return {
    font: validFont(attrs?.fontFamily),
    size: sizeInPoints(attrs?.fontSize),
    color: hexColor(attrs?.color),
    fill: highlight && (hexColor(highlight.attrs?.color) ?? 'FFF2A8'),
    bold: marks.some(mark => mark.type === 'bold'),
    italics: marks.some(mark => mark.type === 'italic'),
    underline: marks.some(mark => mark.type === 'underline'),
    strike: marks.some(mark => mark.type === 'strike'),
    link: validLink(marks.find(mark => mark.type === 'link')?.attrs?.href),
  }
}
