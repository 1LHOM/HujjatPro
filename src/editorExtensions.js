import { Extension } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { Color, FontFamily, FontSize, TextStyle } from '@tiptap/extension-text-style'
import TextAlign from '@tiptap/extension-text-align'
import Highlight from '@tiptap/extension-highlight'
import Image from '@tiptap/extension-image'
import { TableKit } from '@tiptap/extension-table'
import { imageData, lineSpacings, validLink } from './richContent.js'

const LocalImage = Image.extend({
  parseHTML() {
    return [{
      tag: 'img[src^="data:image/"]',
      getAttrs: element => imageData(element.getAttribute('src')) ? null : false,
    }]
  },
})

const LineSpacing = Extension.create({
  name: 'lineSpacing',
  addGlobalAttributes() {
    return [{
      types: ['heading', 'paragraph'],
      attributes: {
        lineSpacing: {
          default: null,
          parseHTML: element => {
            const value = Number(element.style.lineHeight)
            return lineSpacings.includes(value) ? value : null
          },
          renderHTML: attrs => lineSpacings.includes(attrs.lineSpacing)
            ? {style: `line-height: ${attrs.lineSpacing}`} : {},
        },
      },
    }]
  },
})

export const editorExtensions = [
  StarterKit.configure({
    heading: {levels: [1, 2, 3]},
    blockquote: false,
    code: false,
    codeBlock: false,
    horizontalRule: false,
    link: {
      openOnClick: false,
      defaultProtocol: 'https',
      autolink: false,
      isAllowedUri: url => Boolean(validLink(url)),
    },
  }),
  TextStyle, Color, FontFamily, FontSize, LineSpacing,
  TextAlign.configure({types: ['heading', 'paragraph'], alignments: ['left', 'center', 'right', 'justify']}),
  Highlight.configure({multicolor: true}),
  LocalImage.configure({allowBase64: true, resize: {enabled: true, minWidth: 36, minHeight: 36, alwaysPreserveAspectRatio: true}}),
  TableKit.configure({table: {resizable: false, allowTableNodeSelection: true}}),
]
