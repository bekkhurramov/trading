import { computed, ref, watch, type Ref } from 'vue'
import { blank, stagePlanner, replayPlanner, migratePlanner, listDocs, moveGuest, syncDocs, writeDoc, type Cached, type Content, type Document } from '../services/documents'
import type { Entry } from '../services/storage'

export function useDocuments(owner:Ref<string>, online:Ref<boolean>, ready:Ref<boolean>, legacy:Ref<Entry[]>) {
  const cache = ref<Cached[]>([]), guestCount = ref(0), writes = ref(0), syncing = ref(false)
  const failure = ref(''), loaded = ref(false)
  const channel = new BroadcastChannel('xj.workspace.changed')
  let readVersion = 0, retryDelay = 1500, timer:ReturnType<typeof setTimeout>
  const dirty = computed(()=>cache.value.some(row=>row.base !== row.revision))
  let requested=false
  const documents = computed(() => {
    const index = new Map<string,Document>()
    for (const row of legacy.value) {
      const doc = blank(row.kind ?? 'journal',row.id)
      const time = new Date(row.created_at)
      doc.content.date = new Date(time.getTime()-time.getTimezoneOffset()*60000).toISOString().slice(0,16)
      doc.content.updated = row.created_at
      doc.content.body = row.body
      index.set(row.id,doc)
    }
    for (const doc of cache.value) index.set(doc.id,doc)
    return [...index.values()].sort((a,b)=>b.content.updated.localeCompare(a.content.updated))
  })
  async function refresh() {
    const version = ++readVersion, user = owner.value
    await migratePlanner(user)
    await replayPlanner(user)
    if (user!=='guest') {await migratePlanner('guest'); await replayPlanner('guest')}
    const [rows,guests] = await Promise.all([listDocs(user),user==='guest'?[]:listDocs('guest')])
    if (version !== readVersion || user !== owner.value) return
    if (failure.value.startsWith('Yangilash uchun')) failure.value=''
    cache.value = rows; guestCount.value = guests.length; loaded.value = true
  }
  function schedule(delay=650) {
    clearTimeout(timer)
    timer = setTimeout(()=>void synchronize(),delay)
  }
  async function synchronize() {
    const user = owner.value
    if (!ready.value || user==='guest' || !online.value) return
    if(syncing.value){requested=true;return}
    requested=false
    syncing.value = true
    try {
      await navigator.locks.request('xj.workspace.sync.'+user,async()=>{
        if (owner.value===user) await syncDocs(user)
      })
      if (user===owner.value) {
        retryDelay=1500
        await refresh()
        if (failure.value.startsWith('Server')) failure.value=''
        channel.postMessage(user)
        if (dirty.value || requested) schedule()
      }
    } catch {
      if (user===owner.value) {
        failure.value='Server bilan sinxronlash tugamadi. Qurilmadagi nusxa saqlangan.'
        if (online.value) {schedule(retryDelay); retryDelay=Math.min(retryDelay*2,60000)}
      }
    }
    finally {if (user===owner.value) syncing.value=false}
  }
  async function change(doc:Document,patch:Partial<Content>) {
    if (!ready.value || !loaded.value) return false
    const user = owner.value
    writes.value++
    try {
      await writeDoc(user,doc,patch)
      if (user===owner.value) {failure.value=''; await refresh(); schedule()}
      channel.postMessage(user)
      return true
    } catch {if (user===owner.value) failure.value='Qurilmaga saqlanmadi. Xotirani tekshiring va qayta urining.';return false}
    finally {writes.value--}
  }
  async function savePlanner(doc:Document,key:string,value:string){
    if(!loaded.value || !ready.value)return false
    const user=owner.value
    try{
      stagePlanner(user,doc,key,value)
      await replayPlanner(user)
      if(user===owner.value){await refresh();schedule()}
      channel.postMessage(user)
      return true
    }catch{if(user===owner.value)failure.value='Reja saqlashni yakunlay olmadi. Qurilma xotirasini tekshiring.';return false}
  }
  async function transfer() {
    const user = owner.value
    await replayPlanner('guest')
    await moveGuest(user)
    channel.postMessage('guest')
    if (user===owner.value) await refresh()
  }
  function reload() {
    if(!ready.value)return
    const user=owner.value
    void refresh().catch(()=>{if(user===owner.value)failure.value='Qurilma bazasini ochib bo‘lmadi.'})
  }
  window.addEventListener('xj.workspace.upgrade-blocked',()=>{
    failure.value='Yangilash uchun boshqa ochiq Journal sahifalarini yoping.'
  })
  channel.onmessage = reload
  window.addEventListener('storage',e=>{
    if ((e.key?.startsWith('xj.planner.') || e.key?.startsWith('xj.planner-write.')) && e.newValue!==null) { reload(); schedule() }
  })
  watch([owner,ready],()=>{cache.value=[];guestCount.value=0;failure.value='';syncing.value=false;loaded.value=false;reload();schedule()},{immediate:true,flush:'sync'})
  watch(online,connected=>{if(connected)schedule()})
  window.addEventListener('focus',()=>{reload(); schedule()})
  const status = computed(()=>failure.value || (writes.value?'Saqlanmoqda…':syncing.value?'Sinxronlanmoqda…':owner.value==='guest'?'Qurilmaga saqlandi':dirty.value?'Qurilmaga saqlandi · yuborish kutilmoqda':'Saqlandi'))
  async function afterRestore(){
    channel.postMessage(owner.value)
    await refresh()
    schedule()
  }
  return {documents,guestCount,savePlanner,change,transfer,synchronize,loaded,status,failure,dirty,afterRestore,syncing}
}
