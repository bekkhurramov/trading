import { openDB, type DBSchema } from 'idb'
import { cloud } from './supabase'

import { blank } from './documentModel'
import type { Cached, Content, Document } from './documentModel'
export * from './documentModel'
interface WorkspaceDB extends DBSchema {
  plannerImports:{key:[string,string];value:{owner:string;key:string;value:string}}
  docs:{key:[string,string];value:Cached;indexes:{owner:string}}
}
let opening:ReturnType<typeof openDB<WorkspaceDB>> | undefined
function database() {
  return opening ??= openDB<WorkspaceDB>('xj.workspace',2,{
    blocked(){window.dispatchEvent(new Event('xj.workspace.upgrade-blocked'))},
    upgrade(db,oldVersion) {
    if (oldVersion < 1) db.createObjectStore('docs',{keyPath:['owner','id']}).createIndex('owner','owner')
    if (oldVersion < 2) db.createObjectStore('plannerImports',{keyPath:['owner','key']})
  }})
}
// Store the receipt and document together. A crash before legacy cleanup is safe to retry.
export async function migratePlanner(owner:string) {
  const prefix = 'xj.planner.' + owner + '.'
  const keys = Object.keys(localStorage).filter(key=>key.startsWith(prefix))
  if (!keys.length) return
  const db = await database()
  const tx = db.transaction(['plannerImports','docs'],'readwrite')
  const receipts = tx.objectStore('plannerImports')
  const migrated = new Map<string,string>()
  for (const source of keys) {
    const value = localStorage.getItem(source)
    if (value === null) continue
    const key = source.slice(prefix.length)
    const previous = await receipts.get([owner,key])
    if (previous?.value !== value) {
      const doc = blank('planner')
      doc.content.title = key
      doc.content.body = value
      // Undated legacy settings must not supersede newer edits from another device.
      doc.content.updated = new Date(0).toISOString()
      await tx.objectStore('docs').add({...doc,owner,revision:crypto.randomUUID(),base:null})
      await receipts.put({owner,key,value})
    }
    migrated.set(source,value)
  }
  await tx.done
  for (const [source,value] of migrated) {
    if (localStorage.getItem(source) === value) localStorage.removeItem(source)
  }
}
// The synchronous intent survives a reload between a click and the IndexedDB commit.
export function stagePlanner(owner:string,doc:Document,key:string,value:string) {
  const prefix = 'xj.planner-write.'+owner+'.'+key
  const previous = localStorage.getItem(prefix)
  const id = previous ? JSON.parse(previous).id : doc.id
  localStorage.setItem(prefix,JSON.stringify({id,value,revision:crypto.randomUUID(),updated:new Date().toISOString()}))
}
export async function replayPlanner(owner:string) {
  const prefix = 'xj.planner-write.'+owner+'.'
  const keys = Object.keys(localStorage).filter(k=>k.startsWith(prefix))
  if (!keys.length) return
  const db = await database()
  const tx = db.transaction(['docs','plannerImports'],'readwrite')
  const done = new Map<string,string>()
  for(const source of keys){
    // Read after acquiring the transaction so another tab's acknowledged edit wins.
    const key=source.slice(prefix.length)
    const receipt=await tx.objectStore('plannerImports').get([owner,source])
    const raw=localStorage.getItem(source)
    if(raw===null)continue
    const {id,value,revision,updated}=JSON.parse(raw)
    if(receipt?.value!==revision){
      const docs=tx.objectStore('docs')
      const current=await docs.get([owner,id])
      const doc=current ?? blank('planner',id)
      await docs.put({...doc,owner,revision,base:current?.base ?? null,
        content:{...doc.content,title:key,body:value,updated}})
      await tx.objectStore('plannerImports').put({owner,key:source,value:revision})
    }
    done.set(source,raw)
  }
  await tx.done
  for(const [source,raw] of done)if(localStorage.getItem(source)===raw)localStorage.removeItem(source)
}
export async function listDocs(owner:string) {
  return (await database()).getAllFromIndex('docs','owner',owner)
}
export async function writeDoc(owner:string, doc:Document, patch:Partial<Content>) {
  const tx = (await database()).transaction('docs','readwrite')
  const current = await tx.store.get([owner,doc.id])
  const record:Cached = {id:doc.id,kind:doc.kind,owner,revision:crypto.randomUUID(),base:current?.base ?? null,sending:current?.sending,
    content:{...(current?.content ?? doc.content),...patch,updated:new Date().toISOString()}}
  await tx.store.put(JSON.parse(JSON.stringify(record)))
  await tx.done
  return record
}
export async function moveGuest(owner:string) {
  if (owner === 'guest') return
  const tx = (await database()).transaction('docs','readwrite')
  for (const row of await tx.store.index('owner').getAll('guest')) {
    if (await tx.store.get([owner,row.id])) {
      tx.abort()
      await tx.done
      return
    }
    await tx.store.add({...row,owner,base:null})
    await tx.store.delete(['guest',row.id])
  }
  await tx.done
}

type Remote = Pick<Cached,'id'|'revision'|'kind'|'content'>
async function accept(owner:string, remote:Remote, sent?:Cached) {
  const tx = (await database()).transaction('docs','readwrite')
  const current = await tx.store.get([owner,remote.id])
  if (current && current.base !== current.revision) {
    if (sent && sent.revision === remote.revision) {
      await tx.store.put({...current,base:remote.revision,sending:undefined})
    } else if (sent && current.base === sent.base && remote.revision !== current.base) {
      // Keep a separate editable copy of concurrent offline changes.
      await tx.store.put({...current,id:current.revision,base:null,sending:undefined,content:{...current.content,title:current.kind==='planner'?current.content.title:current.content.title+' (mahalliy nusxa)'}})
      await tx.store.put({...remote,owner,base:remote.revision})
    }
  } else {
    await tx.store.put({...remote,owner,base:remote.revision})
  }
  await tx.done
}
export async function syncDocs(owner:string) {
  if (!cloud || owner==='guest') return
  const table = cloud.from('workspace_documents'), fields = 'id,kind,revision,content'
  for (const candidate of await listDocs(owner)) {
    if (candidate.base === candidate.revision) continue
    // Persist the exact request so a lost response can be retried after further edits.
    const tx = (await database()).transaction('docs','readwrite')
    const current = await tx.store.get([owner,candidate.id])
    if (!current || current.revision === current.base) continue
    const sending = current.sending ?? {revision:current.revision,content:current.content}
    await tx.store.put({...current,sending})
    await tx.done
    const row = {...current,...sending}
    const data = {revision:row.revision,content:row.content}
    const result = row.base
      ? await table.update(data).eq('owner_id',owner).eq('id',row.id).eq('revision',row.base).select(fields).maybeSingle()
      : await table.upsert({...data,id:row.id,kind:row.kind,owner_id:owner},{onConflict:'owner_id,id',ignoreDuplicates:true}).select(fields).maybeSingle()
    if (result.error) throw result.error
    const remote = result.data ?? (await table.select(fields).eq('owner_id',owner).eq('id',row.id).single().throwOnError()).data
    if (!remote) throw Error('Server tasdig‘i olinmadi.')
    await accept(owner,remote,row)
  }
  let cursor = ''
  for (;;) {
    let query = table.select(fields).eq('owner_id',owner).order('id').limit(16)
    if (cursor) query = query.gt('id',cursor)
    const {data,error} = await query
    if (error) throw error
    if (!data.length) break
    for (const row of data) await accept(owner,row)
    cursor = data[data.length-1].id
  }
}
