<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { PanelLeft, ChevronRight, Sun, Moon, Menu, X, BookOpen, HardDrive } from '@lucide/vue'
import { groups,mobilePages } from './navigation'
import WorkspaceTools from './components/WorkspaceTools.vue'
import { useJournal } from './stores/journal'
const route=useRoute(), store=useJournal(), opened=ref(false)
const drawerClose=ref<HTMLButtonElement>(), drawerToggle=ref<HTMLButtonElement>()
const mobileScreen=matchMedia('(max-width:800px)')
function onResize(){if(!mobileScreen.matches)opened.value=false}
onMounted(()=>mobileScreen.addEventListener('change',onResize))
onUnmounted(()=>mobileScreen.removeEventListener('change',onResize))
watch(opened,async value=>{
  await nextTick()
  if(value)drawerClose.value?.focus()
  else if(mobileScreen.matches)drawerToggle.value?.focus()
})
function preference(key:string){try{return localStorage.getItem(key)}catch{return null}}
const savedTheme=preference('xj.theme')
const dark=ref(savedTheme ? savedTheme==='dark' : matchMedia('(prefers-color-scheme: dark)').matches)
const collapsed=ref(preference('xj.sidebar')==='compact')
watch(dark,v=>{document.documentElement.dataset.theme=v?'dark':'light';try{localStorage.setItem('xj.theme',v?'dark':'light')}catch{store.error='Mavzu tanlovi saqlanmadi.'}},{immediate:true})
watch(collapsed,v=>{try{localStorage.setItem('xj.sidebar',v?'compact':'full')}catch{store.error='Menyu tanlovi saqlanmadi.'}})
watch(()=>route.fullPath,()=>opened.value=false)
const group=computed(()=>groups.find(g=>g.items.some(p=>p.path===route.path))?.title || 'Shaxsiy hayot')
</script>
<template><a class="skip" href="#content">Asosiy qismga o‘tish</a>
<div class="shell" :class="{collapsed}" @keydown.esc="opened=false">
<button v-if="opened" class="scrim" aria-label="Menyuni yopish" @click="opened=false"></button>
<aside id="sidebar" :class="{opened}"><RouterLink class="brand" to="/" aria-label="Xurramov Journal"><span class="brand-icon"><BookOpen :size="22"/></span><span>Xurramov <b>Journal</b></span></RouterLink>
<button v-if="opened" ref="drawerClose" class="drawer-close icon" aria-label="Navigatsiyani yopish" @click="opened=false"><X :size="17"/></button><nav aria-label="Asosiy menyu"><div class="nav-group" v-for="g in groups" :key="g.title"><small class="nav-label">{{g.title}}</small><RouterLink v-for="p in g.items" :key="p.path" :to="p.path" :title="p.title" :aria-label="p.title" class="nav-link" @click="opened=false"><component :is="p.icon" :size="17"/><span>{{p.title}}</span></RouterLink></div></nav>
<div class="mode"><i></i>{{store.owner==='guest'?'Lokal rejim':'Shaxsiy hisob'}}</div></aside>
<div class="workspace" :inert="opened"><header><div class="crumb"><button class="desk icon" aria-controls="sidebar" :aria-expanded="!collapsed" :aria-label="collapsed?'Menyuni kengaytirish':'Menyuni yig‘ish'" @click="collapsed=!collapsed"><PanelLeft :size="18"/></button><button ref="drawerToggle" class="mobile icon" aria-label="Menyu" aria-controls="sidebar" :aria-expanded="opened" @click="opened=!opened"><Menu :size="20"/></button><span>{{group}}</span><ChevronRight :size="14"/><strong>{{route.meta.title}}</strong></div>
<div class="header-right"><WorkspaceTools><button class="icon" :aria-label="dark?'Yorug‘ mavzu':'Qorong‘i mavzu'" @click="dark=!dark"><component :is="dark?Sun:Moon" :size="18"/></button></WorkspaceTools></div></header>
<main id="content" tabindex="-1"><div v-if="!store.online" class="notice" role="status"><HardDrive :size="16"/>Internet uzilgan. {{store.pending?'Serverga yuborilmagan yozuvlar bor.':'Yozuvlar qurilmada saqlanadi.'}}</div><div v-if="store.error" class="notice" role="alert">{{store.error}}<button aria-label="Xabarni yopish" @click="store.error=''"><X :size="16"/></button></div><RouterView/></main><nav class="mobile-bottom" aria-label="Tezkor menyu"><RouterLink v-for="p in mobilePages" :key="p.path" :to="p.path"><component :is="p.icon" :size="21"/><span>{{p.path==='/'?'Bosh sahifa':p.path==='/oqish'?'Ta’lim':p.path==='/kalendar'?'Kalendar':p.title}}</span></RouterLink></nav></div></div></template>

