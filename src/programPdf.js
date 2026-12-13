import { jsPDF } from 'jspdf'
import { valuesForProject } from './projectModel.js'
import regularFont from './pdf-fonts/OpenSans-Regular.ttf?inline'
import boldFont from './pdf-fonts/OpenSans-Bold.ttf?inline'

export function createProgramPdf(project, subject) {
  const pdf = new jsPDF({format: 'a4', unit: 'mm', compress: true, putOnlyUsedFonts: true})
  pdf.addFileToVFS('OpenSans-Regular.ttf', regularFont.split(',', 2)[1])
  pdf.addFileToVFS('OpenSans-Bold.ttf', boldFont.split(',', 2)[1])
  pdf.addFont('OpenSans-Regular.ttf', 'Open Sans', 'normal')
  pdf.addFont('OpenSans-Bold.ttf', 'Open Sans', 'bold')
  const x = 20
  const width = 170
  function line(text, left, top, {size = 11, bold = false, color = '#233B36'} = {}) {
    pdf.setFont('Open Sans', bold ? 'bold' : 'normal')
    pdf.setFontSize(size)
    pdf.setTextColor(color)
    pdf.text(text, left, top)
  }
  function paragraph(text, top) {
    pdf.setFont('Open Sans', 'normal')
    pdf.setFontSize(11)
    const lines = pdf.splitTextToSize(text, width)
    line(lines, x, top)
    return top + lines.length * 4.45
  }

  // jsPDF accepts arrays of wrapped lines as well as individual strings.
  function title(text, top) {
    pdf.setFont('Open Sans', 'bold')
    pdf.setFontSize(17)
    const lines = pdf.splitTextToSize(text, width)
    pdf.setTextColor('#233B36')
    pdf.text(lines, x, top)
    return top + lines.length * 6.9
  }

  pdf.setProperties({title: 'Namunaviy o‘quv dastur – sinov namunasi'})
  pdf.setFillColor('#2B6959').rect(0, 0, 210, 5, 'F')
  line('HUJJATPRO  /  SINOV NAMUNASI', x, 24, {size: 9, bold: true, color: '#286959'})
  line('Namunaviy o‘quv dastur', x, 38, {size: 24, bold: true})
  let y = title(subject, 51) + 9

  line('Dastur pasporti', x, y, {size: 13, bold: true})
  y += 6
  const entries = valuesForProject(project)
  entries.forEach(([label, value], index) => {
    if (index % 2 === 0) pdf.setFillColor('#EEF5F0').rect(x, y - 1, width, 10, 'F')
    line(label, x + 3, y + 5.5, {size: 10, color: '#4F655E'})
    line(value, x + 66, y + 5.5, {size: 10.5, bold: true})
    y += 10
  })

  y += 11
  line('O‘quv mazmuni', x, y, {size: 13, bold: true})
  y = paragraph('Fan maqsadi, mavzular ketma-ketligi va kutiladigan natijalar tasdiqlangan dastur asosida to‘ldiriladi.', y + 8)
  y += 10
  line('Yuklama va baholash', x, y, {size: 13, bold: true})
  paragraph('Tanlangan umumiy soat nazariy, amaliy va mustaqil mashg‘ulotlarga rasmiy talabga ko‘ra taqsimlanadi. Baholash mezonlari tegishli dasturdan olinadi.', y + 8)

  pdf.setDrawColor('#C8DCD1').line(x, 270, x + width, 270)
  line('Tanlangan parametrlardan yaratilgan sinov namunasi.', x, 279, {size: 9, color: '#4F655E'})
  line('1', 187, 279, {size: 9, bold: true})
  return pdf.output('arraybuffer')
}
