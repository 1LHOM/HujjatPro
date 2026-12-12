import { completedCourseParts, courseModel, courseParts, createCoursePack, isCoursePack } from './coursepack.js'

// A cover and five editable sections make up each document.
export const templates = {
  report: {
    name: 'Loyiha hisoboti',
    color: '#1265F3',
    sections: [
      ['Kirish', 'Loyiha nima uchun kerakligini tushuntiring.',
        ['Loyihaning maqsadi', 'Loyiha qanday muammoni hal qiladi?'],
        ['Vazifalar', 'Maqsadga erishish uchun nimalar qilish kerak?']],
      ['Asosiy qism', 'Loyiha bosqichlarini yoritib bering.',
        ['Bajarilgan ishlar', 'Har bir bosqichda nima qilinganini yozing'],
        ['Usullar va vositalar', 'Foydalanilgan usul va vositalarni kiriting']],
      ['Natijalar', 'Erishilgan natijalarni misollar bilan ko‘rsating.',
        ['Asosiy natijalar', 'Qaysi natijalarga erishdingiz?'],
        ['Tahlil', 'Natijalarni dastlabki maqsad bilan solishtiring']],
      ['Xulosa', 'Loyihani yakunlab, keyingi qadamlarni belgilang.',
        ['Yakuniy fikrlar', 'Loyiha bo‘yicha asosiy xulosalarni yozing'],
        ['Tavsiyalar', 'Keyingi bosqich uchun takliflarni kiriting']],
      ['Manbalar', 'Hisobotda foydalanilgan manbalarni ko‘rsating.',
        ['Foydalanilgan manbalar', 'Har bir manbani yangi qatordan kiriting'],
        ['Qo‘shimcha ma’lumotlar', 'Izoh yoki havolalarni kiriting']],
    ],
  },
  course: {
    name: 'Kurs ishi',
    color: '#7549E9',
    sections: [
      ['Kirish', 'Tadqiqot mavzusi va maqsadini bayon qiling.',
        ['Mavzuning dolzarbligi', 'Mavzu nega muhimligini yozing'],
        ['Maqsad va vazifalar', 'Tadqiqotning maqsad va vazifalarini kiriting']],
      ['Nazariy qism', 'Mavzuning nazariy asoslarini tushuntiring.',
        ['Asosiy tushunchalar', 'Asosiy tushuncha va ta’riflarni kiriting'],
        ['Adabiyotlar tahlili', 'Mavzuga oid tadqiqotlarni taqqoslang']],
      ['Amaliy qism', 'Amaliy tadqiqot jarayonini izohlang.',
        ['Tadqiqot usullari', 'Tadqiqot qanday o‘tkazilganini yozing'],
        ['Tadqiqot natijalari', 'Asosiy kuzatuv va hisob-kitoblarni kiriting']],
      ['Xulosa', 'Tadqiqot bo‘yicha yakuniy fikrlaringizni yozing.',
        ['Asosiy xulosalar', 'Tadqiqot natijalarini umumlashtiring'],
        ['Takliflar', 'Amaliy takliflaringizni kiriting']],
      ['Adabiyotlar', 'Foydalanilgan adabiyotlarni sanab o‘ting.',
        ['Kitob va maqolalar', 'Muallif, asar nomi, nashr joyi va yilini kiriting'],
        ['Elektron manbalar', 'Havolalar va murojaat sanalarini yozing']],
    ],
  },
  practice: {
    name: 'Amaliyot hisoboti',
    color: '#09966B',
    sections: [
      ['Kirish', 'Amaliyot haqida umumiy ma’lumot bering.',
        ['Amaliyot joyi va muddati', 'Amaliyot qachon va qayerda o‘tdi?'],
        ['Amaliyot maqsadi', 'Qanday ko‘nikmalarni egallashni rejalashtirdingiz?']],
      ['Tashkilot', 'Amaliyot o‘tagan tashkilotingizni tanishtiring.',
        ['Faoliyat yo‘nalishi', 'Tashkilot faoliyatini qisqacha tavsiflang'],
        ['Bo‘lim vazifalari', 'Siz ishlagan bo‘lim nima bilan shug‘ullanadi?']],
      ['Amaliy ishlar', 'Bajargan topshiriqlaringizni yoritib bering.',
        ['Bajarilgan vazifalar', 'Ishlarni ketma-ketlikda yozing'],
        ['Vositalar', 'Qaysi dastur yoki uskunalardan foydalandingiz?']],
      ['Natijalar', 'Amaliyotdan olgan tajribangizni tasvirlang.',
        ['Yangi ko‘nikmalar', 'Nimalarni o‘rgandingiz?'],
        ['Muammolar va yechimlar', 'Qiyinchiliklarni qanday hal qildingiz?']],
      ['Xulosa', 'Amaliyot haqida yakuniy fikrlaringizni yozing.',
        ['Umumiy xulosa', 'Amaliyotning kasbiy rivojlanishingizga ta’sirini yozing'],
        ['Tavsiyalar', 'Amaliyotni yaxshilash uchun takliflaringizni kiriting']],
    ],
  },
}

export const colors = [
  ['#1265F3', 'Ko‘k'], ['#7549E9', 'Binafsha'], ['#09966B', 'Yashil'],
  ['#F28A24', 'To‘q sariq'], ['#E84568', 'Pushti'], ['#27364E', 'To‘q kulrang'],
]

const storageKey = 'hujjatpro.local.v1'

export function newDocument(template) {
  if (!template) return createCoursePack()
  const now = new Date()
  const date = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
  return {
    id: crypto.getRandomValues(new Uint32Array(4)).join('-'), template, step: 0, edited: false,
    title: '', author: '', organization: '', city: '', date,
    accent: templates[template].color,
    sections: templates[template].sections.map(([title, , ...blocks]) => ({
      title, blocks: blocks.map(([heading]) => ({heading, text: ''})),
    })),
  }
}

export function readLibrary(stored) {
  try {
    const data = stored ?? JSON.parse(localStorage.getItem(storageKey))
    if (Array.isArray(data)) {
      const valid = data.filter(doc => doc && (isCoursePack(doc)
        ? doc.parts?.length === courseParts.length
        : templates[doc.template] && doc.sections?.length === 5))
      if (valid.length && isCoursePack(valid[0])) return valid
      if (valid.some(isCoursePack)) return valid
      if (valid.length) return [newDocument(), ...valid]
    }
  } catch {
    // A browser may block localStorage when opening an HTML file directly.
  }
  return [newDocument()]
}

export function saveLibrary(documents) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(documents))
    return true
  } catch {
    return false
  }
}

export function completedParts(doc) {
  if (isCoursePack(doc)) return completedCourseParts(doc)
  return [Boolean(doc.title.trim() && doc.author.trim()),
    ...doc.sections.map(s => Boolean(s.title.trim() && s.blocks[0].text.trim()))]
}

export function displayDate(date) {
  return date ? date.split('-').reverse().join('.') : ''
}

export function asModel(doc) {
  if (isCoursePack(doc)) return courseModel(doc)
  const template = templates[doc.template]
  return {
    type: template.name, title: doc.title.trim(), author: doc.author.trim(),
    organization: doc.organization.trim(), city: doc.city.trim(),
    date: displayDate(doc.date), accent: doc.accent,
    sections: doc.sections.map(({title, blocks}, i) => ({
      title: title.trim() || template.sections[i][0],
      blocks: blocks.map(({heading, text}) => ({heading, text: text.trim()})),
    })),
  }
}
