<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { Search, Bell, UserRound, X, ArrowUpRight } from '@lucide/vue'
import { useRoute } from 'vue-router'
import { pages } from '../navigation'
import { useJournal } from '../stores/journal'
import { usePlanner } from '../stores/planner'
import {upcomingReminders} from '../services/lifePlan'
const store=useJournal(), planner=usePlanner(), route=useRoute()
const time=ref(new Date()),dismissed=ref<string[]>([]),reminders=computed(()=>store.loaded&&store.ready?upcomingReminders(time.value,planner.fields):[])
const fresh=computed(()=>reminders.value.find(r=>!dismissed.value.includes(r.date+'.'+r.id)))
let timer:ReturnType<typeof setInterval>|undefined
function dismiss(){if(fresh.value)dismissed.value=[...dismissed.value,fresh.value.date+'.'+fresh.value.id]}
watch(()=>store.owner,()=>{dismissed.value=[]})
const dialog=ref<HTMLDialogElement>(), input=ref<HTMLInputElement>(), query=ref('')
const panel=ref<'search'|'alerts'|'profile'>('search')
const titles={search:'Global qidiruv',alerts:'Bildirishnomalar',profile:'Shaxsiy profil'}
const results=computed(()=>{
  const term=query.value.trim().toLocaleLowerCase()
  const links=pages.filter(p=>p.title.toLocaleLowerCase().includes(term)).map(p=>({label:p.title,to:p.path,kind:'Bo‘lim'}))
  if(!term)return links
  for(const d of store.documents){
    if(d.content.deleted || d.kind==='category' || d.kind==='planner')continue
    if(!(d.content.title+' '+d.content.body).toLocaleLowerCase().includes(term))continue
    const path=d.kind==='topic'?'/bilimlar':d.kind==='journal'?'/kundalik':'/oqish'
    links.push({label:d.content.title||d.content.body||'Nomsiz',to:path+'?edit='+d.id,kind:pages.find(p=>p.path===path)!.title})
  }
  return links
})
function close(){dialog.value?.close()}
async function show(value:typeof panel.value){
  panel.value=value;query.value=''
  if(!dialog.value?.open)dialog.value?.showModal()
  if(value==='search'){await nextTick();input.value?.focus()}
}
function shortcut(e:KeyboardEvent){if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();void show('search')}}
onMounted(()=>{window.addEventListener('keydown',shortcut);timer=setInterval(()=>time.value=new Date(),30000)})
onUnmounted(()=>{window.removeEventListener('keydown',shortcut);if(timer!==undefined)clearInterval(timer)})
watch(()=>[route.fullPath,store.owner],close)
</script>
<template><button class="search-trigger" aria-label="Global qidiruv" @click="show('search')"><Search :size="16"/><span>Qidirish</span><kbd>Ctrl K</kbd></button>
<button class="icon reminder-bell" aria-label="Bildirishnomalar" @click="show('alerts')"><Bell :size="18"/><span v-if="reminders.length" class="reminder-dot"></span></button><slot/>
<button class="avatar mini" aria-label="Profil menyusi" @click="show('profile')"><img v-if="planner.fields.avatar" :src="planner.fields.avatar" alt=""><UserRound v-else :size="17"/></button>
<dialog ref="dialog" class="tool-dialog" aria-labelledby="tool-title" @click="($event.target===dialog)&&close()"><div class="panel-content"><div class="chart-head"><h2 id="tool-title">{{titles[panel]}}</h2><button class="icon" aria-label="Yopish" @click="close"><X :size="17"/></button></div>
<template v-if="panel==='search'"><input ref="input" class="query" v-model="query" aria-label="Global qidiruv matni" placeholder="Bo‘lim yoki yozuv qidiring…"><div class="results"><RouterLink v-for="r in results" :key="r.to" :to="r.to" @click="close"><span>{{r.label}}</span><small>{{r.kind}}</small></RouterLink><p v-if="!results.length">Natija topilmadi.</p></div></template>
<template v-else-if="panel==='alerts'"><RouterLink v-for="r in reminders" :key="r.date+r.id" class="reminder-link" :to="{path:'/kalendar',query:{date:r.date,view:'day'}}" @click="close">{{r.start}} · {{r.title}} <small>{{r.inMinutes===0?'Hozir':r.inMinutes+' daqiqadan keyin'}}</small></RouterLink><p v-if="!store.online">Internet uzilgan.</p><p v-if="store.failure || store.error">{{store.failure || store.error}}</p><p v-if="store.owner!=='guest' && (store.dirty || store.pending)">Sinxronlashni kutayotgan yozuvlar bor.</p><p v-else-if="store.online && !store.error && !store.failure && !reminders.length">Yangi bildirishnoma yo‘q.</p></template>
<template v-else><p>{{store.email || 'Xurramov Og‘abek'}}</p><RouterLink to="/sozlamalar" class="text-link" @click="close">Hisob sozlamalari <ArrowUpRight :size="15"/></RouterLink></template></div></dialog><div v-if="fresh&&!dialog?.open" class="reminder-toast" role="status"><div><strong>{{fresh.title}}</strong><small>{{fresh.inMinutes===0?'Hozir':fresh.inMinutes+' daqiqadan keyin'}} · {{fresh.start}}</small><RouterLink :to="{path:'/kalendar',query:{date:fresh.date,view:'day'}}" class="text-link" @click="dismiss">Kun tartibini ochish</RouterLink></div><button class="icon" aria-label="Eslatmani yopish" @click="dismiss"><X :size="17"/></button></div></template>

<style scoped>
.reminder-bell{position:relative}.reminder-dot{position:absolute;top:7px;right:7px;width:7px;height:7px;border-radius:50%;background:var(--primary)}.reminder-link{display:grid;gap:3px;padding:10px;border-bottom:1px solid var(--border);font-size:14px;font-weight:600}.reminder-link small,.reminder-toast small{font-weight:400;color:var(--muted);font-size:12px}.reminder-toast{position:fixed;right:18px;bottom:18px;z-index:4;max-width:min(360px,calc(100vw - 36px));display:flex;align-items:flex-start;gap:8px;padding:14px;background:var(--surface);border:1px solid var(--primary);border-radius:12px;box-shadow:0 8px 32px #0002}.reminder-toast strong,.reminder-toast small{display:block}.reminder-toast .text-link{margin-top:6px}@media(max-width:800px){.reminder-toast{bottom:78px}}
</style>
