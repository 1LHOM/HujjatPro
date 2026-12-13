import { readLibrary, saveLibrary } from './templates.js'

function openLibrary() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('hujjatpro', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('library')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('IndexedDB is blocked'))
  })
}

function read(db, key) {
  return new Promise((resolve, reject) => {
    const request = db.transaction('library').objectStore('library').get(key)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function write(db, key, value) {
  return new Promise(resolve => {
    const transaction = db.transaction('library', 'readwrite')
    transaction.oncomplete = () => resolve(true)
    transaction.onabort = transaction.onerror = () => resolve(false)
    transaction.objectStore('library').put(value, key)
  })
}

function upgrade(docs) {
  if (docs.some(doc => doc.kind === 'coursepack')) return docs
  return readLibrary(docs)
}

export async function openDrafts() {
  try {
    const db = await openLibrary()
    const [docs, references] = await Promise.all([read(db, 'drafts'), read(db, 'references')])
    return {
      docs: docs?.length ? upgrade(docs) : readLibrary(),
      save: async docs => {
        try {
          return await write(db, 'drafts', docs)
        } catch {
          return false
        }
      },
      references: references ?? [],
      saveReferences: references => write(db, 'references', references),
    }
  } catch {
    return {docs: readLibrary(), save: async docs => saveLibrary(docs)}
  }
}
