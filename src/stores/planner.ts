import { computed } from 'vue'
import { defineStore } from 'pinia'
import { blank, type Document } from '../services/documentModel'
import { useJournal } from './journal'

export const routines = [
  ['work','Oddiy ish jadvali','08:00–16:00'], ['summer','Yozgi ish jadvali','08:00–18:00'],
  ['lunch','Tushlik','12:00–14:00'], ['travel','Transport','20–30 daqiqa'],
  ['study','Shaxsiy ta’lim',''], ['prayer','Ibodat',''], ['sport','Sport',''], ['rest','Dam olish',''],
  ['morning','Ertalabki parvarish',''], ['evening','Kechki parvarish','']
] as const
export type Item = { id:string, title:string, done:boolean }
export function dateKey(d:Date) { return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-') }
export const usePlanner = defineStore('planner', () => {
  const journal = useJournal()
  const records = computed(()=>{
    const byKey = new Map<string,Document>()
    for (const doc of journal.documents) {
      if (doc.kind !== 'planner' || doc.content.deleted) continue
      const key = doc.content.title, current = byKey.get(key)
      if (!current || doc.content.updated > current.content.updated ||
        (doc.content.updated === current.content.updated && doc.id > current.id)) byKey.set(key,doc)
    }
    return byKey
  })
  const fields = computed<Record<string,string>>(()=>Object.fromEntries(
    Array.from(records.value,([key,doc])=>[key,doc.content.body])
  ))
  async function set(key:string,value:string) {
    if (!journal.loaded || !journal.ready) {journal.error='Saqlash joyi yuklanmoqda. Qayta urining.'; return false}
    const doc = records.value.get(key) ?? blank('planner')
    const saved = await journal.savePlanner(doc,key,value)
    if (!saved) journal.error=journal.failure || 'O‘zgarish saqlanmadi.'
    return saved
  }
  const schedule = computed(() => routines.map(([id,label,initial]) => ({ id,label,time:fields.value[id] ?? initial })))
  const work = computed(() => schedule.value[fields.value.season === 'summer' ? 1 : 0])
  const todaySchedule = computed(() => schedule.value.filter(r => r.time && (r.id !== 'work' && r.id !== 'summer' || r.id === work.value.id)))
  function items(group:string):Item[] {
    return Object.entries(fields.value).filter(([key])=>key.startsWith(group+'.')).map(([id,value])=>({id,title:value.slice(1),done:value.startsWith('1')})).sort((a,b)=>a.id.localeCompare(b.id))
  }
  function add(group:string,title:string) {
    return !!title.trim() && set(group+'.'+Date.now()+'.'+crypto.randomUUID(),'0'+title.trim())
  }
  return { fields, set, schedule, work, todaySchedule, items, add }
})

