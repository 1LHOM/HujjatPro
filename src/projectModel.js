import { createCoursePack } from './coursepack.js'

export const defaultSubject = 'Tarmoq tizimlari arxitekturasi va loyihalash'
export const programPortal = 'https://edu.profedu.uz/'

export const presetOptions = [
  {id: '9-day', label: '9-baza kunduzgi', base: '9', form: 'day'},
  {id: '9-dual', label: '9-baza dual', base: '9', form: 'dual'},
  {id: '11-day', label: '11-baza kunduzgi', base: '11', form: 'day'},
  {id: '11-dual', label: '11-baza dual', base: '11', form: 'dual'},
]

export const projectFields = [
  {key: 'base', label: 'Baza', options: [['9', '9-baza'], ['11', '11-baza']]},
  {key: 'form', label: 'Ta’lim shakli', options: [['day', 'Kunduzgi'], ['dual', 'Dual']]},
  {key: 'year', label: 'O‘quv yili', options: [['2025/2026', '2025 / 2026'], ['2026/2027', '2026 / 2027']]},
  {key: 'system', label: 'Ta’lim tizimi', options: [['traditional', 'An’anaviy'], ['module', 'Modul']]},
  {key: 'subjectType', label: 'Fan toifasi', options: [['general', 'Umumta’lim fani'], ['ukm', 'UKM'], ['mf', 'MF']]},
  {key: 'lesson', label: 'Dars turi', options: [
    ['theory', 'Nazariy-amaliy (N-A)'], ['practice', 'O‘quv amaliyoti'], ['workplace', 'Ishlab chiqarish amaliyoti'],
  ]},
  {key: 'hours', label: 'Jami soat', options: [['40', '40 soat'], ['60', '60 soat'], ['120', '120 soat']]},
]

export const defaultProject = {
  base: '9', form: 'day', year: '2025/2026', system: 'traditional',
  subjectType: 'mf', lesson: 'theory', hours: '40',
}

export function valuesForProject(project) {
  return projectFields.map(({key, label, options}) => [label, options.find(([value]) => value === project[key])?.[1] ?? ''])
}

export function projectPreset(project) {
  return presetOptions.find(({base, form}) => base === project.base && form === project.form) ?? presetOptions[0]
}

export function makeProjectDraft(project, subject) {
  const draft = createCoursePack()
  const name = subject.trim() || defaultSubject
  const params = valuesForProject(project).map(([label, value]) => label + ' — ' + value)
  const hours = params.at(-1)
  const lesson = params[5]
  const assessment = project.lesson === 'theory'
    ? '[Individual javob, yozma ish yoki sxema]'
    : '[Bajarilgan amaliy topshiriq va individual ish dalili]'
  const placement = project.form === 'dual' ? '[Ta’lim muassasasi / korxona]' : '[Ta’lim muassasasi]'
  const parts = [
    ['[Ta’lim muassasasi nomi]', 'O‘QUV-USLUBIY MAJMUA', name, ...params, 'Tuzuvchi — [F.I.Sh.]'],
    [name, ...params, 'Fan maqsadi — [Dasturdan kiriting]',
      'O‘quv natijalari — [Tasdiqlangan natijalar]', 'Mavzular — [Dasturdagi mavzular]',
      'Rasmiy manba — [Hujjat nomi, raqami va sanasi]'],
    [name, hours, lesson, 'Mashg‘ulot joyi — ' + placement,
      'Yuklama taqsimoti — [Nazariy, amaliy va mustaqil soatlar]',
      'Nazorat shakli — [Tasdiqlangan dasturdan kiriting]'],
    ['O‘quv yili — ' + params[2].split(' — ')[1], hours, '1. [Mavzu] | [Sana] | [Akademik soat]', lesson],
    [lesson, 'Mavzu — [Tasdiqlangan mavzu nomi]', 'Maqsad — [O‘quvchi nima qila oladi?]',
      'Dars rejasi — [Reja bandlari]', 'Bosqichlar — [Vaqt, o‘qituvchi va o‘quvchi faoliyati]'],
    ['Mavzu — [Dars rejasi bilan bir xil]', 'Reja bo‘yicha bayon — [Izoh va kasbiy misol]',
      'Mustahkamlash uchun savollar — [Savollar]'],
    ['Tekshiriladigan natija — [Dasturga muvofiq]', 'O‘quvchi dalili — ' + assessment,
      'Baholash mezoni — [Tasdiqlangan mezon va topshiriqlar]'],
    ['Material turi — [Sxema, rasm yoki jadval]', 'Dars mavzusi — [Mavzu]',
      'O‘quvchiga ko‘rsatma — [Material bilan bajariladigan vazifa]'],
  ]
  return {
    ...draft,
    title: name,
    project: {...project},
    parts: draft.parts.map((part, index) => ({...part, text: parts[index].join('\n')})),
  }
}
