import { computed, ref } from 'vue'
import { useDocuments } from './documents'
import { defineStore } from 'pinia'
import { cloud, loadEntries, sendEntry } from '../services/supabase'
import { acknowledge, guestPrefix, keepEntry, queueGuest, readEntries, type Entry, type Kind } from '../services/storage'

export const useJournal = defineStore('journal', () => {
  const owner = ref('guest'), email = ref(''), drafts = ref({journal:'',study:''})
  const rows = ref<Entry[]>([]), error = ref(''), busy = ref(false), ready = ref(!cloud)
  const online = ref(navigator.onLine), pending = ref(false), available = ref(0)
  const failed = ref({journal:false,study:false})
  const prefix = computed(() => 'xj.v1.' + owner.value + '.')
  const workspace = useDocuments(owner,online,ready,rows)
  const visible = (kind:'journal'|'study') => workspace.documents.value
    .filter(d=>d.kind===kind && !d.content.deleted)
    .map(d=>({id:d.id,body:d.content.body,created_at:d.content.date || d.content.updated,kind}))
  const entries = computed(()=>visible('journal'))
  const studies = computed(()=>visible('study'))
  const draftKey = (kind:Kind) => prefix.value + (kind === 'study' ? 'study.draft' : 'draft')

  function refresh() {
    const local = readEntries(localStorage,prefix.value+'entry.')
    rows.value = owner.value === 'guest' ? local.filter(e => !localStorage.getItem(guestPrefix+'claim.'+e.id)) : local
    pending.value = local.some(e => localStorage.getItem(prefix.value+'pending.'+e.id) !== null)
    available.value = owner.value === 'guest' ? 0 : readEntries(localStorage,guestPrefix+'entry.').filter(e => {
      const claim = localStorage.getItem(guestPrefix+'claim.'+e.id)
      return !claim || claim === owner.value
    }).length
  }
  function hydrate() {
    try {
      drafts.value = {journal:localStorage.getItem(draftKey('journal')) ?? '',study:localStorage.getItem(draftKey('study')) ?? ''}
      refresh()
    } catch { error.value = 'Qurilma xotirasidagi ma’lumotlarni o‘qib bo‘lmadi.' }
  }
  function edit(value:string, kind:Kind = 'journal') {
    drafts.value[kind] = value
    try { localStorage.setItem(draftKey(kind),value); failed.value[kind] = false }
    catch { failed.value[kind] = true; error.value = 'Qoralama saqlanmadi. Matnni nusxalab oling.' }
  }

  let sessionVersion = 0
  let retry:ReturnType<typeof setTimeout> | undefined
  let delay=1500
  const syncError='Sinxronlash tugamadi. Mahalliy nusxa saqlangan. Sozlamalarda qayta urining.'
  async function sync() {
    if (owner.value === 'guest' || !online.value || busy.value) return
    const user = owner.value, scope = prefix.value, version = sessionVersion
    clearTimeout(retry)
    busy.value = true
    try {
      do {
        for (const e of readEntries(localStorage,scope+'entry.')) {
          if (version !== sessionVersion) return
          if (localStorage.getItem(scope+'pending.'+e.id) === null) continue
          await sendEntry(e,user)
          if (version !== sessionVersion) return
          acknowledge(localStorage,user,e)
        }
        const remote = await loadEntries(user)
        if (version !== sessionVersion) return
        for (const row of remote) keepEntry(localStorage,scope,row)
        refresh()
      } while (pending.value && online.value)
      delay=1500
      if(error.value===syncError)error.value=''
    } catch {
      if (version === sessionVersion){
        error.value=syncError
        if(online.value)retry=setTimeout(()=>void sync(),delay)
        delay=Math.min(delay*2,60000)
      }
    } finally { if (version === sessionVersion) busy.value = false }
  }

  async function importGuest() {
    const version = sessionVersion
    if (owner.value === 'guest') return
    try {
      await navigator.locks.request('xj.v1.guest.import', async () => {
        if (version !== sessionVersion) return
        queueGuest(localStorage,owner.value)
        await workspace.transfer()
        refresh()
      })
      if (version === sessionVersion) await Promise.all([workspace.synchronize(),sync()])
    } catch { error.value = 'Ko‘chirish tugamadi. Mahalliy nusxalar saqlandi.' }
  }

  function save(kind:Kind = 'journal') {
    const body = drafts.value[kind]
    if (!ready.value || !body.trim() || body.length > 10000) return false
    try {
      const entry = {id:crypto.randomUUID(),body,created_at:new Date().toISOString(),kind}
      if (owner.value !== 'guest') localStorage.setItem(prefix.value+'pending.'+entry.id,'1')
      keepEntry(localStorage,prefix.value,entry)
      edit('',kind)
      refresh()
      void sync()
      return true
    } catch { error.value = 'Saqlash tugamadi. Qurilma xotirasini tekshiring.'; return false }
  }
  if(!cloud)hydrate()
  cloud?.auth.onAuthStateChange((_event,session) => {
    const next = session?.user.is_anonymous ? 'guest' : session?.user.id ?? 'guest'
    if (!ready.value || next !== owner.value) {
      clearTimeout(retry)
      delay=1500
      sessionVersion++
      owner.value = next
      rows.value = []; drafts.value = {journal:'',study:''}; error.value = ''; pending.value = false
      available.value = 0; busy.value = false; failed.value = {journal:false,study:false}
      hydrate()
    }
    email.value = next==='guest'?'':session?.user.email ?? ''
    ready.value = true
    setTimeout(() => void sync(),0)
  })
  window.addEventListener('storage',e => {
    if (e.key?.startsWith(prefix.value) || e.key?.startsWith(guestPrefix)) {
      try { refresh() } catch { error.value = 'Qurilma xotirasini o‘qib bo‘lmadi.' }
    }
  })
  window.addEventListener('online',() => {online.value = true; void sync()})
  window.addEventListener('offline',() => {online.value = false})
  window.addEventListener('beforeunload',e => {if (failed.value.journal || failed.value.study) {e.preventDefault(); e.returnValue=''}})
  return {...workspace,owner,email,drafts,entries,studies,error,busy,ready,online,pending,failed,available,edit,save,sync,importGuest}
})
