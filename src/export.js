import {
  AlignmentType, BorderStyle, Document, Footer, Header, HeadingLevel,
  HorizontalPositionRelativeFrom, ImageRun, LineRuleType, Packer, PageNumber,
  Paragraph, TableCell, TableRow, TextRun, TextWrappingType, VerticalPositionRelativeFrom,
} from 'docx'
import { coverTitleSize } from './cover.js'
import { documentTable, makeRichExporter } from './richExport.js'

// Layout in points. Word stores distances in twips and font sizes in half-points.
const width = 210 * 72 / 25.4
const height = 297 * 72 / 25.4
const side = width * 0.12
const top = 70
const twips = pt => Math.round(pt * 20)
const navy = '15254A'
const muted = '64748B'

function spacing(line, after = 0) {
  return { line: twips(line), lineRule: LineRuleType.EXACT, before: 0, after: twips(after) }
}

// Exclude characters XML 1.0 cannot represent. docx escapes XML markup itself.
function clean(value = '') {
  return value.replace(/[^\t\n\r\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, '')
}

function coverHeader(data) {
  const background = new ImageRun({
    type: 'png',
    data,
    transformation: { width: width * 96 / 72, height: height * 96 / 72 },
    floating: {
      horizontalPosition: { relative: HorizontalPositionRelativeFrom.PAGE, offset: 0 },
      verticalPosition: { relative: VerticalPositionRelativeFrom.PAGE, offset: 0 },
      behindDocument: true,
      wrap: { type: TextWrappingType.NONE },
    },
  })
  return new Header({ children: [new Paragraph({ children: [background] })] })
}

function cover(model, accent) {
  const { type, title, author, organization, city, date } = model
  const paragraphs = [
    new Paragraph({
      indent: { right: twips(width - 2 * side - 62) },
      spacing: spacing(height * 0.24 - top, 16),
      border: { bottom: { color: accent, style: BorderStyle.SINGLE, size: 24, space: 0 } },
    }),
  ]

  function line(text, size, color, lineHeight, gap, style = {}) {
    if (!text?.trim()) return
    paragraphs.push(new Paragraph({
      spacing: spacing(lineHeight, gap),
      children: [new TextRun({ text: clean(text), size: size * 2, color, ...style })],
    }))
  }

  line(type?.toUpperCase(), 16, accent, 21, 12, { bold: true, characterSpacing: twips(1.5) })
  if (title?.trim()) {
    const size = coverTitleSize(title)
    paragraphs.push(new Paragraph({
      heading: HeadingLevel.TITLE,
      spacing: spacing(size * 1.16, 22),
      children: [new TextRun({ text: clean(title), size: size * 2 })],
    }))
  }
  line(author, 17, '334155', 23, organization?.trim() ? 4 : 14)
  line(organization, 16, muted, 22, 14)
  line([city, date].filter(part => part?.trim()).join(' · '), 15, muted, 21, 0)
  return paragraphs
}

function section({ title, blocks }) {
  const paragraphs = [new Paragraph({
    heading: HeadingLevel.HEADING_1,
    pageBreakBefore: true,
    text: clean(title),
  })]
  for (const { heading, text } of blocks) {
    if (!text?.trim()) continue
    if (heading?.trim()) {
      paragraphs.push(new Paragraph({ heading: HeadingLevel.HEADING_2, text: clean(heading) }))
    }
    const lines = clean(text).split(/\r\n?|\n/)
    lines.forEach((line, index) => {
      paragraphs.push(new Paragraph({
        text: line,
        spacing: spacing(18, index === lines.length - 1 ? 14 : 8),
        widowControl: true,
      }))
    })
  }
  return paragraphs
}

function courseText(text, after = 6) {
  return clean(text).split(/\r\n?|\n/).map(line => new Paragraph({
    text: line,
    spacing: spacing(18, after),
    widowControl: true,
  }))
}

function courseTable(rows) {
  const columns = rows.reduce((max, row) => Math.max(max, row.length), 0)
  return documentTable(rows.map(row => new TableRow({
    children: Array.from({length: columns}, (_, index) => new TableCell({children: courseText(row[index] ?? '', 0)})),
  })))
}

function courseImage(block) {
  const scale = Math.min(1, (width - 2 * side) * 96 / 72 / block.width, 700 / block.height)
  return new Paragraph({
    spacing: {before: twips(8), after: twips(8)},
    children: [new ImageRun({
      type: block.format,
      altText: block.alt ? {name:clean(block.alt), description:clean(block.alt), title:clean(block.alt)} : undefined,
      data: Uint8Array.from(atob(block.data), char => char.charCodeAt(0)),
      transformation: {
        width: Math.max(1, Math.round(block.width * scale)),
        height: Math.max(1, Math.round(block.height * scale)),
      },
    })],
  })
}

function courseSection({title, blocks}, index, rich) {
  return [
    new Paragraph({heading: HeadingLevel.HEADING_1, pageBreakBefore: index > 0, text: clean(title)}),
    ...blocks.flatMap(block => {
      if (block.kind === 'rich') return rich.render(block.content)
      if (block.kind === 'table') return [courseTable(block.rows)]
      if (block.kind === 'image') return [courseImage(block)]
      return courseText(block.text)
    }),
  ]
}

function pageFooter() {
  return new Footer({ children: [
    new Paragraph({
      alignment: AlignmentType.RIGHT,
      children: [new TextRun({ children: [PageNumber.CURRENT], color: muted, size: 20 })],
    }),
  ] })
}

export async function createDocx(model) {
  const accent = model.accent.replace(/^#/, '')
  const course = model.kind === 'coursepack'
  const rich = makeRichExporter({clean, makeImage:courseImage})
  const children = course
    ? model.sections.flatMap((section, index) => courseSection(section, index, rich))
    : [...cover(model, accent), ...model.sections.flatMap(section)]
  const document = new Document({
    numbering: {config:rich.numbering},
    creator: clean(model.author),
    lastModifiedBy: clean(model.author),
    title: clean(model.title),
    styles: { default: {
      document: { run: { font: 'Arial', size: 24, color: '26354B' } },
      title: { run: { bold: true, color: navy } },
      heading1: {
        run: { size: 48, bold: true, color: navy },
        paragraph: { outlineLevel: 0, keepNext: true, spacing: spacing(30, 18) },
      },
      heading2: {
        run: { size: 30, bold: true, color: accent },
        paragraph: { outlineLevel: 1, keepNext: true, spacing: spacing(20, 8) },
      },
      heading3: {
        run: {size:26, bold:true, color:navy},
        paragraph: {outlineLevel:2, keepNext:true},
      },
      heading4: {
        run: {size:24, bold:true, color:navy},
        paragraph: {outlineLevel:3, keepNext:true},
      },
    } },
    sections: [{
      properties: {
        titlePage: true,
        page: {
          size: { width: twips(width), height: twips(height) },
          margin: {
            left: twips(side), right: twips(side), top: twips(top), bottom: twips(64),
            header: twips(24), footer: twips(32),
          },
        },
      },
      headers: model.coverImage ? { first: coverHeader(model.coverImage) } : {},
      footers: { default: pageFooter() },
      children,
    }],
  })
  return Packer.toBlob(document)
}
