<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { Search, Bell, UserRound, X, ArrowUpRight } from '@lucide/vue'
import { useRoute } from 'vue-router'
import { pages } from '../navigation'
import { useJournal } from '../stores/journal'
import { usePlanner } from '../stores/planner'
const store=useJournal(), planner=usePlanner(), route=useRoute()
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
onMounted(()=>window.addEventListener('keydown',shortcut))
onUnmounted(()=>window.removeEventListener('keydown',shortcut))
watch(()=>[route.fullPath,store.owner],close)
</script>
<template><button class="search-trigger" aria-label="Global qidiruv" @click="show('search')"><Search :size="16"/><span>Qidirish</span><kbd>Ctrl K</kbd></button>
<button class="icon" aria-label="Bildirishnomalar" @click="show('alerts')"><Bell :size="18"/></button><slot/>
<button class="avatar mini" aria-label="Profil menyusi" @click="show('profile')"><img v-if="planner.fields.avatar" :src="planner.fields.avatar" alt=""><UserRound v-else :size="17"/></button>
<dialog ref="dialog" class="tool-dialog" aria-labelledby="tool-title" @click="($event.target===dialog)&&close()"><div class="panel-content"><div class="chart-head"><h2 id="tool-title">{{titles[panel]}}</h2><button class="icon" aria-label="Yopish" @click="close"><X :size="17"/></button></div>
<template v-if="panel==='search'"><input ref="input" class="query" v-model="query" aria-label="Global qidiruv matni" placeholder="Bo‘lim yoki yozuv qidiring…"><div class="results"><RouterLink v-for="r in results" :key="r.to" :to="r.to" @click="close"><span>{{r.label}}</span><small>{{r.kind}}</small></RouterLink><p v-if="!results.length">Natija topilmadi.</p></div></template>
<template v-else-if="panel==='alerts'"><p v-if="!store.online">Internet uzilgan.</p><p v-if="store.failure || store.error">{{store.failure || store.error}}</p><p v-if="store.owner!=='guest' && (store.dirty || store.pending)">Sinxronlashni kutayotgan yozuvlar bor.</p><p v-else-if="store.online && !store.error && !store.failure">Yangi bildirishnoma yo‘q.</p></template>
<template v-else><p>{{store.email || 'Xurramov Og‘abek'}}</p><RouterLink to="/sozlamalar" class="text-link" @click="close">Hisob sozlamalari <ArrowUpRight :size="15"/></RouterLink></template></div></dialog></template>
