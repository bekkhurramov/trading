export type Kind = 'journal' | 'study'
export interface Entry { id: string; body: string; created_at: string; kind?: Kind }
export const guestPrefix = 'xj.v1.guest.'

export function isEntry(value: unknown): value is Entry {
  if (!value || typeof value !== 'object') return false
  const e = value as Partial<Entry>
  return typeof e.id === 'string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(e.id)
    && typeof e.body === 'string' && !!e.body.trim() && e.body.length <= 10000
    && typeof e.created_at === 'string' && Number.isFinite(Date.parse(e.created_at))
    && (e.kind === undefined || e.kind === 'journal' || e.kind === 'study')
}

export function sameEntry(a: Entry, b: Entry) {
  return a.id === b.id && a.body === b.body && Date.parse(a.created_at) === Date.parse(b.created_at)
    && (a.kind ?? 'journal') === (b.kind ?? 'journal')
}

export function readEntries(storage: Storage, prefix: string): Entry[] {
  const entries: Entry[] = []
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i)
    if (!key?.startsWith(prefix)) continue
    const row = JSON.parse(storage.getItem(key) ?? 'null')
    if (!isEntry(row) || key !== prefix + row.id) throw Error('Yozuv formati noma’lum.')
    entries.push(row)
  }
  return entries.sort((a,b) => Date.parse(b.created_at) - Date.parse(a.created_at))
}

export function keepEntry(storage: Storage, scope: string, entry: Entry) {
  const key = scope + 'entry.' + entry.id
  const raw = storage.getItem(key)
  if (raw === null) storage.setItem(key, JSON.stringify(entry))
  else {
    const existing = JSON.parse(raw)
    if (!isEntry(existing) || !sameEntry(existing, entry)) throw Error('Yozuv nusxalari farq qiladi.')
  }
}

// The caller holds the origin-wide import lock while reserving guest rows.
export function queueGuest(storage: Storage, owner: string) {
  if (owner === 'guest') throw Error('Hisobga kiring.')
  const scope = 'xj.v1.' + owner + '.'
  for (const entry of readEntries(storage, guestPrefix + 'entry.')) {
    const claim = guestPrefix + 'claim.' + entry.id
    const reserved = storage.getItem(claim)
    if (reserved && reserved !== owner) continue
    storage.setItem(claim, owner)
    storage.setItem(scope + 'pending.' + entry.id, '1')
    keepEntry(storage, scope, entry)
  }
}

export function acknowledge(storage: Storage, owner: string, entry: Entry) {
  const claim = guestPrefix + 'claim.' + entry.id
  if (storage.getItem(claim) === owner) {
    const key = guestPrefix + 'entry.' + entry.id
    const raw = storage.getItem(key)
    if (raw !== null) {
      const original = JSON.parse(raw)
      if (!isEntry(original) || !sameEntry(original, entry)) throw Error('Mahalliy nusxa farq qiladi.')
      storage.removeItem(key)
    }
    storage.removeItem(claim)
  }
  storage.removeItem('xj.v1.' + owner + '.pending.' + entry.id)
}
