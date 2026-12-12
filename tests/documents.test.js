import test from 'node:test'
import assert from 'node:assert/strict'
import { strFromU8, unzipSync } from 'fflate'
import { newDocument, templates, completedParts, asModel } from '../src/templates.js'
import { createDocx } from '../src/export.js'

for (const [key, template] of Object.entries(templates)) {
  test(template.name, async () => {
    const doc = newDocument(key)
    assert.equal(doc.sections.length, 5)
    assert.deepEqual(completedParts(doc), Array(6).fill(false))
    doc.title = 'Birinchi <loyiha> & ikkinchi'
    doc.author = 'G‘ayrat O‘rinboyev'
    doc.date = '2026-04-15'
    for (const [i, section] of doc.sections.entries()) {
      section.blocks[0].text = 'Matn ' + i + '\nЎзбекча'
    }
    assert.deepEqual(completedParts(doc), Array(6).fill(true))
    assert.equal(newDocument(key).sections[0].blocks[0].text, '')

    const model = asModel(doc)
    const blob = await createDocx(model)
    const zip = unzipSync(new Uint8Array(await blob.arrayBuffer()))
    const xml = strFromU8(zip['word/document.xml'])
    assert.ok(xml.includes('Birinchi &lt;loyiha&gt; &amp; ikkinchi'))
    assert.ok(xml.includes(doc.author))
    assert.ok(xml.includes('15.04.2026'))
    assert.equal(xml.match(/Ўзбекча/g).length, 5)
    const parts = xml.split('<w:pageBreakBefore')
    assert.equal(parts.length, 6)
    assert.ok(parts[0].includes(template.name.toUpperCase()))
    model.sections.forEach((section, i) => {
      assert.ok(parts[i+1].includes(section.title))
      assert.ok(parts[i+1].includes('Matn ' + i))
      assert.ok(!parts[i+1].includes(section.blocks[1].heading))
    })
  })
}

test('O‘quv-uslubiy hujjat has eight parts and exports edited template content in order', async () => {
  const doc = newDocument()
  assert.equal(doc.parts.length, 8)
  assert.deepEqual(completedParts(doc), Array(8).fill(false))
  doc.parts[0].text = 'Betlik matni'
  doc.parts[3].imports.push({blocks: [
    {kind: 'text', text: 'Shablondan olingan matn'},
    {kind: 'table', rows: [['Mavzu', 'Soat'], ['Kirish', '2']]},
  ]})
  doc.parts[3].text = 'Qo‘shimcha matn'
  assert.deepEqual(completedParts(doc), [true, false, false, true, false, false, false, false])

  const model = asModel(doc)
  const blob = await createDocx(model)
  const xml = strFromU8(unzipSync(new Uint8Array(await blob.arrayBuffer()))['word/document.xml'])
  const parts = xml.split('<w:pageBreakBefore')
  assert.equal(parts.length, 8)
  model.sections.forEach((section, index) => assert.ok(parts[index].includes(section.title)))
  assert.ok(parts[0].includes('Betlik matni'))
  assert.match(parts[3], /Shablondan olingan matn.*<w:tbl>.*Mavzu.*Kirish.*<\/w:tbl>.*Qo‘shimcha matn/s)
  assert.ok(!parts[4].includes('Shablondan olingan matn'))
})
