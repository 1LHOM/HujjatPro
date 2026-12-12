export const courseParts = [
  ['Betlik', 'Muassasa nomi, fan nomi, tuzuvchi va o‘quv yilini kiriting.'],
  ['Namunaviy o‘quv dastur', 'Fan maqsadi, mazmuni va kutiladigan natijalarni kiriting.'],
  ['Ishchi o‘quv dastur', 'Fan bo‘yicha ishchi dasturni tuzing.'],
  ['Taqvim mavzular rejasi', 'Mavzular, mashg‘ulot soatlari va sanalarni kiriting.'],
  ['Ta’lim texnologiyalari', 'Dars bosqichlari va o‘qitish usullarini yozing.'],
  ['Ma’ruzalar to‘plami', 'Ma’ruza mavzulari, rejalari va matnlarini kiriting.'],
  ['Baholash vositalari', 'Nazorat topshiriqlari, testlar va baholash mezonlarini kiriting.'],
  ['Vizual didaktik materiallar', 'Ko‘rgazmali materiallar yoki ularga izoh qo‘shing.'],
]

export function createCoursePack() {
  return {
    id: crypto.getRandomValues(new Uint32Array(4)).join('-'),
    kind: 'coursepack',
    step: 0,
    title: '',
    accent: '#1265F3',
    parts: courseParts.map(() => ({text: '', imports: []})),
  }
}

export function isCoursePack(doc) {
  return doc.kind === 'coursepack'
}

function hasContent(block) {
  if (block.kind === 'image') return true
  if (block.kind === 'table') return block.rows.some(row => row.some(cell => cell.trim()))
  return Boolean(block.text.trim())
}

export function completedCourseParts(doc) {
  return doc.parts.map(({text, imports}) =>
    Boolean(text.trim() || imports.some(file => file.blocks.some(hasContent))))
}

export function courseModel(doc) {
  return {
    kind: doc.kind,
    title: doc.title.trim(),
    type: 'O‘quv-uslubiy hujjat',
    accent: doc.accent,
    sections: doc.parts.map((part, i) => ({
      title: courseParts[i][0],
      blocks: [
        ...part.imports.flatMap(file => file.blocks.filter(hasContent)),
        ...(part.text.trim() ? [{kind: 'text', text: part.text.trim()}] : []),
      ],
    })),
  }
}
