import { profile, measurements, records, applyChange, acknowledge, resolvePath, snapshot, remember } from './snapshot'
import { apiRequest, getAuthToken } from './client'
import { profileKey, readLocal } from './storage'

let database
function openDatabase() {
  if (!database) {
    database = new Promise((resolve, reject) => {
      const request = indexedDB.open('wout-offline', 1)
      request.onupgradeneeded = () => request.result.createObjectStore('accounts')
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  }
  return database
}

// One transaction updates both the visible snapshot and its pending changes.
// Never hold an IndexedDB transaction open while waiting for the network.
async function account(id, change, write = false) {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('accounts', write ? 'readwrite' : 'readonly')
    const store = tx.objectStore('accounts')
    const request = store.get(id)
    let result
    request.onsuccess = () => {
      const state = request.result || { cache: {}, queue: [], aliases: {}, revision: 0 }
      try {
        result = change(state)
        if (write) store.put(state, id)
      } catch (error) {
        tx.abort()
        reject(error)
      }
    }
    tx.oncomplete = () => resolve(result)
    tx.onabort = () => reject(tx.error || new Error('Не удалось сохранить данные на устройстве'))
  })
}

function notify(id, message) {
  window.dispatchEvent(new CustomEvent('wout-sync', { detail: { id, message } }))
}

const waiting = 'Изменения на устройстве. Ждём подключения к серверу'
const running = new Map()

export async function retryChanges() {
  const id = readLocal(profileKey)?.id
  if (!id) return
  await account(id, state => {
    for (const entry of state.queue) delete entry.error
  }, true)
  return uploadChanges()
}

export async function uploadChanges() {
  const id = readLocal(profileKey)?.id
  const token = getAuthToken()
  if (!id || !token) return
  if (running.has(id)) return running.get(id)
  async function drain() {
    while (token === getAuthToken()) {
      const state = await account(id, data => data)
      if (!state.queue.length) {
        notify(id, '')
        return
      }
      if (!navigator.onLine) return notify(id, waiting)
      notify(id, waiting)
      const op = state.queue.find(entry => !entry.error)
      if (!op) return notify(id, 'Сервер отклонил изменения. ' + state.queue[0].error)
      if (token !== getAuthToken()) return
      const path = resolvePath(op.path, state.aliases)
      try {
        const saved = await apiRequest('/api/v1' + path, {
          method: op.method, body: op.body, headers: { 'Idempotency-Key': op.key },
        })
        await account(id, data => acknowledge(data, op, saved), true)
      } catch (error) {
        if (error.status === 401) return notify(id, 'Для отправки изменений войдите снова')
        if (!error.status || error.status >= 500 || [408, 429].includes(error.status)) return notify(id, waiting)
        await account(id, data => {
          const failed = data.queue.find(item => item.key === op.key)
          if (failed) failed.error = error.message.slice(0, 120)
        }, true)
      }
    }
  }
  const task = (navigator.locks ? navigator.locks.request('wout-' + id, drain) : drain())
    .catch(() => notify(id, 'Не удалось прочитать локальные изменения'))
    .finally(() => running.delete(id))
  running.set(id, task)
  return task
}

export async function localRequest(url, options = {}) {
  const user = readLocal(profileKey)
  const token = getAuthToken()
  if (!user?.id || !token) return apiRequest(url, options)
  const path = url.slice('/api/v1'.length)
  const method = options.method || 'GET'
  if (method !== 'GET') {
    const createdAt = new Date().toISOString()
    const body = options.body && JSON.parse(JSON.stringify(options.body))
    if (path === measurements) body.measuredAt = createdAt
    if (path === records) body.recordedAt = createdAt
    const op = { key: crypto.randomUUID(), createdAt, path, method, body }
    const result = await account(user.id, state => {
      if (getAuthToken() !== token) throw new Error('Аккаунт изменился')
      state.cache[profile] ||= user
      const value = applyChange(state.cache, resolvePath(path, state.aliases), op, user)
      state.queue.push(op)
      state.revision++
      return value
    }, true)
    notify(user.id, waiting)
    uploadChanges()
    return result
  }

  const before = await account(user.id, state => {
    const resolved = resolvePath(path, state.aliases)
    return { resolved, cached: snapshot(state.cache, resolved), revision: state.revision, pending: state.queue.length }
  })
  const fallback = before.cached ?? (path === profile ? user : undefined)
  if ((!navigator.onLine || before.pending) && fallback !== undefined) return fallback
  if (!navigator.onLine && path !== profile) throw new Error('Данные ещё не загружены')
  let value
  try {
    if (token !== getAuthToken()) throw new Error('Аккаунт изменился')
    value = await apiRequest('/api/v1' + before.resolved, options)
  } catch (error) {
    if (error.status === 401 || error.status === 403 || fallback === undefined) throw error
    return fallback
  }
  return account(user.id, state => {
    if (state.revision !== before.revision) return snapshot(state.cache, resolvePath(path, state.aliases)) ?? value
    remember(state.cache, before.resolved, value)
    return value
  }, true)
}
