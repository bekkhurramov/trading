import { beforeEach, expect, test } from 'vitest'
import { acknowledge, guestPrefix, keepEntry, queueGuest, readEntries } from '../src/services/storage'

class MemoryStorage extends Map<string,string> {
  get length() { return this.size }
  key(i:number) { return [...this.keys()][i] ?? null }
  getItem(key:string) { return this.get(key) ?? null }
  setItem(key:string,value:string) { this.set(key,value) }
  removeItem(key:string) { this.delete(key) }
}
const db = new MemoryStorage()
const row = {id:'00000000-0000-4000-8000-000000000001',body:'old journal',created_at:'2026-01-01T00:00:00Z'}
beforeEach(() => { db.clear(); keepEntry(db,guestPrefix,row) })
test('legacy entries survive repeated imports until confirmation', () => {
  queueGuest(db,'A'); queueGuest(db,'A'); queueGuest(db,'B')
  expect(readEntries(db,'xj.v1.A.entry.')).toEqual([row])
  expect(readEntries(db,'xj.v1.B.entry.')).toEqual([])
  expect(readEntries(db,guestPrefix+'entry.')).toEqual([row])
  acknowledge(db,'A',row)
  expect(db.getItem('xj.v1.A.pending.'+row.id)).toBeNull()
  expect(readEntries(db,guestPrefix+'entry.')).toEqual([])
})
test('different content at the same ID preserves both copies', () => {
  keepEntry(db,'xj.v1.A.',{...row,body:'another note'})
  expect(() => queueGuest(db,'A')).toThrow()
  expect(readEntries(db,guestPrefix+'entry.')).toEqual([row])
  expect(readEntries(db,'xj.v1.A.entry.')[0].body).toBe('another note')
})
test('a partial local write can be retried by the same owner', () => {
  const write = db.setItem.bind(db)
  db.setItem = (key,value) => { if (key.includes('.A.entry.')) throw Error('quota'); write(key,value) }
  try { expect(() => queueGuest(db,'A')).toThrow('quota') } finally { db.setItem = write }
  queueGuest(db,'B'); queueGuest(db,'A')
  expect(readEntries(db,'xj.v1.B.entry.')).toEqual([])
  expect(readEntries(db,'xj.v1.A.entry.')).toEqual([row])
})
