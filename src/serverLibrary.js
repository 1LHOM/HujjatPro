import {newDocument} from './templates.js'

async function sessionInfo() {
  if (!['http:', 'https:'].includes(window.location.protocol)) return null
  try {
    const response = await fetch('/api/session/', {
      cache: 'no-store',
      signal: AbortSignal.timeout(4500),
    })
    if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) return null
    const info = await response.json()
    return info.available ? info : null
  } catch {
    return null
  }
}

function serverRequest(csrfToken) {
  return async (url, options = {}) => {
    const response = await fetch(url, {
      ...options,
      cache: 'no-store',
      headers: {'X-CSRFToken': csrfToken, ...options.headers},
    })
    if (!response.ok) throw new Error('Server request failed (' + response.status + ')')
    return response.json()
  }
}

function sendReference(request, item) {
  const body = new FormData()
  body.append('file', item.file)
  body.append('meta', JSON.stringify({
    id: item.id,
    title: item.title,
    lastModified: item.file.lastModified,
    preview: item.type === 'PDF' ? {cover: item.cover} : {blocks: item.blocks},
  }))
  return request('/api/references/', {method: 'POST', body})
}

export async function openServerLibrary(openLocal) {
  const info = await sessionInfo()
  if (!info?.user) return {...await openLocal(), account: info ? {user: null} : null}

  const request = serverRequest(info.csrfToken)
  const account = {
    user: info.user,
    signOut: () => request('/api/logout/', {method: 'POST'}),
  }
  const [workspace, shelf] = await Promise.allSettled([request('/api/workspace/'), request('/api/references/')])
  const initialDocs = workspace.value?.drafts
  const references = shelf.value?.references ?? []
  const serverRefs = new Map(references.map(item => [item.id, item.fileUrl]))
  let revision = workspace.value?.revision
  let draftQueue = Promise.resolve()
  let referenceQueue = Promise.resolve()
  let submitted = 0

  function save(docs) {
    const turn = ++submitted
    const saving = draftQueue.then(async () => {
      if (revision === undefined) return false
      if (turn !== submitted) return true
      try {
        const stored = await request('/api/workspace/', {
          method: 'PUT',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({revision, drafts: docs}),
        })
        revision = stored.revision
        return true
      } catch {
        return false
      }
    })
    draftQueue = saving
    return saving
  }

  function saveReferences(items) {
    const saving = referenceQueue.then(async () => {
      if (shelf.status !== 'fulfilled') return false
      try {
        for (const item of [...items].reverse()) {
          if (serverRefs.has(item.id)) continue
          const stored = await sendReference(request, item)
          serverRefs.set(item.id, stored.fileUrl)
        }
        const ids = new Set(items.map(item => item.id))
        for (const [id, url] of serverRefs) {
          if (ids.has(id)) continue
          await request(url, {method: 'DELETE'})
          serverRefs.delete(id)
        }
        return true
      } catch {
        return false
      }
    })
    referenceQueue = saving
    return saving
  }

  return {
    account, references, save, saveReferences,
    docs: initialDocs?.length ? initialDocs : [newDocument()],
    unavailable: workspace.status === 'rejected' || shelf.status === 'rejected',
  }
}
