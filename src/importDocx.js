import { strFromU8, unzipSync } from 'fflate'

const WORD = [
  'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
  'http://purl.oclc.org/ooxml/wordprocessingml/main',
]
const REL = [
  'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
  'http://purl.oclc.org/ooxml/officeDocument/relationships',
]
const IMAGE_TYPES = {png: 'png', jpg: 'jpg', jpeg: 'jpg', gif: 'gif', bmp: 'bmp'}
const MAX_FILE_SIZE = 10 * 1024 * 1024
const MAX_UNPACKED_SIZE = 25 * 1024 * 1024
const MAIN = 'word/document.xml'
const RELS = 'word/_rels/document.xml.rels'

function parse(bytes) {
  const xml = strFromU8(bytes)
  if (/<!DOCTYPE/i.test(xml)) throw new Error('Bu DOCX fayli qo‘llab-quvvatlanmaydi.')
  const document = new DOMParser().parseFromString(xml, 'application/xml')
  if (document.querySelector('parsererror')) throw new Error('DOCX fayli shikastlangan.')
  return document
}

function wordNode(element, name) {
  return element.localName === name && WORD.includes(element.namespaceURI)
}

function attribute(element, namespaces, name) {
  return namespaces.map(ns => element.getAttributeNS(ns, name)).find(value => value !== null)
}

function paragraphText(paragraph) {
  let result = ''
  for (const node of paragraph.getElementsByTagName('*')) {
    if (wordNode(node, 't')) result += node.textContent
    if (wordNode(node, 'br') || wordNode(node, 'cr')) result += '\n'
    if (wordNode(node, 'tab')) result += '\t'
  }
  return result
}

function toBase64(bytes) {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
  }
  return btoa(binary)
}

async function imageSize(src) {
  const img = new Image()
  img.src = src
  await img.decode()
  return {width: img.naturalWidth, height: img.naturalHeight}
}

export function imageSource(block) {
  const mime = block.format === 'jpg' ? 'jpeg' : block.format
  return `data:image/${mime};base64,${block.data}`
}

async function extractImages(block, relationships, files, warnings) {
  const images = []
  for (const element of block.getElementsByTagName('*')) {
    const id = element.localName === 'blip' ? attribute(element, REL, 'embed')
      : element.localName === 'imagedata' ? attribute(element, REL, 'id') : null
    if (!id && !['blip', 'imagedata'].includes(element.localName)) continue
    const path = relationships.get(id)
    const extension = path?.split('.').at(-1)?.toLowerCase()
    const format = IMAGE_TYPES[extension]
    const bytes = format && files[path]
    if (!bytes) {
      warnings.add('Ayrim rasmlar qo‘llab-quvvatlanadigan formatda emas.')
      continue
    }
    try {
      const picture = {kind: 'image', format, data: toBase64(bytes)}
      const size = await imageSize(imageSource(picture))
      const container = element.closest('inline, anchor')
      const extent = container && Array.from(container.children).find(node => node.localName === 'extent')
      const width = Number(extent?.getAttribute('cx')) / 9525
      const height = Number(extent?.getAttribute('cy')) / 9525
      images.push({...picture, ...(width > 0 && height > 0 ? {width, height} : size)})
    } catch {
      warnings.add('Ayrim rasmlarni o‘qib bo‘lmadi.')
    }
  }
  return images
}

function fileRelationships(files) {
  if (!files[RELS]) return new Map()
  const nodes = parse(files[RELS]).getElementsByTagNameNS('*', 'Relationship')
  const relationships = new Map()
  for (const node of nodes) {
    const target = node.getAttribute('Target')
    if (!target || node.getAttribute('TargetMode') === 'External') continue
    const path = new URL(target, 'https://docx.invalid/word/document.xml')
    if (path.origin !== 'https://docx.invalid') continue
    relationships.set(node.getAttribute('Id'), path.pathname.slice(1))
  }
  return relationships
}

function readTable(table) {
  return Array.from(table.children).filter(node => wordNode(node, 'tr')).map(row =>
    Array.from(row.children).filter(node => wordNode(node, 'tc')).map(cell =>
      Array.from(cell.getElementsByTagNameNS(cell.namespaceURI, 'p')).map(paragraphText).join('\n')))
    .filter(row => row.length)
}

function bodyBlocks(parent) {
  return Array.from(parent.children).flatMap(node => {
    if (wordNode(node, 'p') || wordNode(node, 'tbl')) return [node]
    if (wordNode(node, 'sdt') || wordNode(node, 'sdtContent') || wordNode(node, 'customXml')) return bodyBlocks(node)
    return []
  })
}

export async function importDocx(file) {
  if (!file.name.toLowerCase().endsWith('.docx')) throw new Error('DOCX formatidagi faylni tanlang.')
  if (file.size > MAX_FILE_SIZE) throw new Error('Fayl hajmi 10 MB dan oshmasligi kerak.')

  let files
  try {
    let total = 0
    files = unzipSync(new Uint8Array(await file.arrayBuffer()), {
      filter: ({name, originalSize}) => {
        if (name !== MAIN && name !== RELS && !name.startsWith('word/media/')) return false
        total += originalSize
        if (total > MAX_UNPACKED_SIZE) throw new Error('Too large')
        return true
      },
    })
  } catch {
    throw new Error('DOCX fayli shikastlangan yoki ichidagi materiallar hajmi juda katta.')
  }

  if (!files[MAIN]) throw new Error('Faylda Word hujjati topilmadi.')
  const body = Array.from(parse(files[MAIN]).documentElement.children).find(node => wordNode(node, 'body'))
  if (!body) throw new Error('Word hujjati tarkibini o‘qib bo‘lmadi.')

  const relationships = fileRelationships(files)
  const warnings = new Set()
  const blocks = []
  let lines = []
  function appendText() {
    if (lines.some(line => line.trim())) blocks.push({kind: 'text', text: lines.join('\n').trim()})
    lines = []
  }
  for (const node of bodyBlocks(body)) {
    if (wordNode(node, 'tbl')) {
      appendText()
      const rows = readTable(node)
      if (rows.length) blocks.push({kind: 'table', rows})
    } else {
      lines.push(paragraphText(node))
    }
    const images = await extractImages(node, relationships, files, warnings)
    if (images.length) {
      appendText()
      blocks.push(...images)
    }
  }
  appendText()
  if (!blocks.length) throw new Error('DOCX faylida qo‘shish mumkin bo‘lgan matn, jadval yoki rasm topilmadi.')
  return {
    id: crypto.getRandomValues(new Uint32Array(4)).join('-'),
    name: file.name,
    blocks,
    warnings: [...warnings],
  }
}
