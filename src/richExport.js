import {
  AlignmentType, BorderStyle, ExternalHyperlink, HeadingLevel, LevelFormat, LineRuleType,
  Paragraph, ShadingType, Table, TableCell, TableRow, TextRun, WidthType,
} from 'docx'
import { alignmentValues, imageData, inlineStyles, lineSpacings } from './richContent.js'

const headingLevels = [HeadingLevel.HEADING_2, HeadingLevel.HEADING_3, HeadingLevel.HEADING_4]
const border = {color:'D9D9D9', style:BorderStyle.SINGLE, size:4}
const alignments = {
  left: AlignmentType.LEFT, center: AlignmentType.CENTER,
  right: AlignmentType.RIGHT, justify: AlignmentType.JUSTIFIED,
}

export function documentTable(rows) {
  return new Table({
    width: {size: 100, type: WidthType.PERCENTAGE},
    borders: {top:border, bottom:border, left:border, right:border, insideHorizontal:border, insideVertical:border},
    margins: {top:80, bottom:80, left:100, right:100},
    rows,
  })
}

export function makeRichExporter({clean, makeImage}) {
  const numbering = []

  function inline(node) {
    if (node.type === 'hardBreak') return new TextRun({break:1})
    if (node.type !== 'text') return []
    const {font, size, color, fill, bold, italics, underline, strike, link} = inlineStyles(node.marks)
    const run = new TextRun({
      text: clean(node.text), font, size: size && Math.round(size * 2), color,
      bold: bold || undefined, italics: italics || undefined, strike: strike || undefined,
      underline: underline ? {} : undefined,
      shading: fill ? {type:ShadingType.CLEAR, color:'auto', fill} : undefined,
      style: link ? 'Hyperlink' : undefined,
    })
    return link ? new ExternalHyperlink({link, children:[run]}) : run
  }

  function paragraph(node, context) {
    const attributes = node.attrs ?? {}
    const alignment = alignmentValues.includes(attributes.textAlign) ? alignments[attributes.textAlign] : undefined
    const heading = node.type === 'heading' ? headingLevels[attributes.level - 1] : undefined
    const line = lineSpacings.includes(attributes.lineSpacing) ? attributes.lineSpacing : 1.15
    return new Paragraph({
      heading, alignment,
      children: (node.content ?? []).flatMap(inline),
      spacing: {line:Math.round(line * 240), lineRule:LineRuleType.AUTO, after:context.inCell ? 35 : 100},
      numbering: context.numbering,
      indent: context.indent,
      widowControl: true,
    })
  }

  function list(node, context) {
    const ordered = node.type === 'orderedList'
    const reference = 'hujjatpro-list-' + numbering.length
    const depth = Math.min(context.depth ?? 0, 8)
    const left = 360 + depth * 360
    const start = Math.max(1, Number(node.attrs?.start) || 1)
    numbering.push({
      reference,
      levels: [{
        level: 0, start, format: ordered ? LevelFormat.DECIMAL : LevelFormat.BULLET,
        text: ordered ? '%1.' : '•', alignment: AlignmentType.LEFT,
        style: {paragraph: {indent: {left, hanging:240}}},
      }],
    })
    return (node.content ?? []).flatMap(item => {
      const children = item.content ?? []
      return children.flatMap((child, index) => block(child, {
        ...context, depth: depth + 1,
        numbering: index === 0 ? {reference, level:0} : undefined,
        indent: index === 0 ? undefined : {left},
      }))
    })
  }

  function table(node) {
    const rows = node.content ?? []
    return documentTable(rows.map(row => {
      const cells = row.content ?? []
      return new TableRow({
        tableHeader: cells.length > 0 && cells.every(cell => cell.type === 'tableHeader'),
        children: cells.map(cell => {
          const children = render(cell, {inCell:true})
          return new TableCell({
            columnSpan: cell.attrs?.colspan > 1 ? cell.attrs.colspan : undefined,
            rowSpan: cell.attrs?.rowspan > 1 ? cell.attrs.rowspan : undefined,
            shading: cell.type === 'tableHeader' ? {type:ShadingType.CLEAR, fill:'EBF2FC'} : undefined,
            children: children.length ? children : [new Paragraph('')],
          })
        }),
      })
    }))
  }

  function block(node, context) {
    switch (node.type) {
      case 'heading':
      case 'paragraph':
        return [paragraph(node, context)]
      case 'orderedList':
      case 'bulletList':
        return list(node, context)
      case 'table':
        return [table(node)]
      case 'image': {
        const attributes = node.attrs ?? {}
        const image = imageData(attributes.src)
        if (!image) return []
        return [makeImage({...image, width:Number(attributes.width) || 420, height:Number(attributes.height) || 280, alt:attributes.alt})]
      }
      default:
        return []
    }
  }

  function render(doc, context = {}) {
    return (doc.content ?? []).flatMap(node => block(node, context))
  }

  return {render, numbering}
}
