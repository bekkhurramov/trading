import { createClient } from '@supabase/supabase-js'
import { isEntry, sameEntry, type Entry } from './storage'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const cloud = url && /^https:\/\//.test(url) && key ? createClient(url,key) : null
const fields = 'id,body,created_at,kind'

export async function loadEntries(owner: string) {
  if (!cloud) throw Error('Supabase ulanmagan.')
  const rows: Entry[] = []
  let cursor = ''
  for (;;) {
    let query = cloud.from('journal_entries').select(fields).eq('owner_id',owner)
      .order('id').limit(500)
    if (cursor) query = query.gt('id',cursor)
    const {data,error} = await query
    if (error) throw error
    if (!data.length) return rows
    for (const row of data) {
      if (!isEntry(row)) throw Error('Server yozuvi formati noma’lum.')
      rows.push(row)
    }
    cursor = rows[rows.length - 1].id
  }
}

export async function sendEntry(entry: Entry, owner: string) {
  if (!cloud) throw Error('Supabase ulanmagan.')
  const table = cloud.from('journal_entries')
  const {error} = await table.upsert({id:entry.id, body:entry.body, created_at:entry.created_at,
    kind:entry.kind ?? 'journal', owner_id:owner}, {onConflict:'owner_id,id',ignoreDuplicates:true})
  if (error) throw error
  const result = await table.select(fields).eq('owner_id',owner).eq('id',entry.id).single()
  if (result.error) throw result.error
  if (!isEntry(result.data) || !sameEntry(result.data,entry)) throw Error('Server nusxasi farq qiladi.')
}
