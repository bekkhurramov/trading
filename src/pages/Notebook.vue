<script setup lang="ts">
import { computed,ref,watch } from 'vue'
import {useRoute,useRouter} from 'vue-router'
import {Plus,Trash2,Undo2,Pencil,Search,BookOpen,NotebookPen,LibraryBig,FolderPlus,Star,ChevronRight} from '@lucide/vue'
import {blank,finance,type Document,type DocKind} from '../services/documents'
import {useJournal} from '../stores/journal'
import DocumentEditor from '../components/DocumentEditor.vue'
import Composer from '../components/Composer.vue'
import GoalCards from '../components/GoalCards.vue'
const route=useRoute(),router=useRouter(),store=useJournal()
const kind=computed(()=>route.path==='/bilimlar'?'topic':route.path==='/oqish'?'course':'journal')
const meta={
 journal:{title:'Shaxsiy kundalik',add:'Yangi yozuv',icon:NotebookPen},
 topic:{title:'Bilimlar bazasi',add:'Yangi mavzu',icon:LibraryBig},
 course:{title:'Mening o‘qishim',add:'Kurs qo‘shish',icon:BookOpen}
}
const search=ref(''),filter=ref(''),trash=ref(false),categoryName=ref(''),categoryOpen=ref(false),creating=ref(false)
const records=computed(()=>store.documents.filter(d=>d.kind===kind.value || (kind.value==='course'&&d.kind==='study')))
const current=computed(()=>records.value.find(d=>d.id===route.query.edit && !d.content.deleted))
const categories=computed(()=>store.documents.filter(d=>d.kind==='category'&&!d.content.deleted))
const names=computed(()=>new Map([[finance,'Moliyaviy savodxonlik'],...categories.value.map(c=>[c.id,c.content.title] as [string,string])]))
const tags=computed(()=>[...new Set(records.value.flatMap(d=>d.content.tags.split(',').map(t=>t.trim()).filter(Boolean)))].sort())
const list=computed(()=>records.value.filter(d=>{
 const c=d.content
 if(c.deleted!==trash.value)return false
 if(filter.value===':favorite'&&!c.favorite || filter.value===':mastered'&&!c.mastered)return false
 if(filter.value && !filter.value.startsWith(':') && (kind.value==='topic'?c.category!==filter.value:!c.tags.split(',').map(t=>t.trim()).includes(filter.value)))return false
 const values=[c.title,c.body,c.date,c.tags,c.teacher,c.goals,c.learned,c.mistakes,c.mood,c.conclusions,c.tomorrow,names.value.get(c.category),...c.questions.flatMap(q=>[q.question,q.answer]),...c.lessons.map(l=>l.title),...c.files.map(f=>f.name)]
 return values.some(v=>v?.toLocaleLowerCase().includes(search.value.toLocaleLowerCase()))
}))
const latest=computed(()=>records.value.find(d=>!d.content.deleted))
const active=computed(()=>records.value.filter(d=>!d.content.deleted).length)
const open=(id?:string)=>router.push({path:route.path,query:id?{edit:id}:{}})
async function create(type:DocKind=kind.value){
 if(creating.value)return
 creating.value=true
 try{
 const doc=blank(type)
 if(type==='category'){
   if(!categoryName.value.trim()||[...names.value.values()].some(n=>n.toLocaleLowerCase()===categoryName.value.trim().toLocaleLowerCase()))return
   doc.content.title=categoryName.value
 }
 if(!await store.change(doc,{}))return
 if(type==='category'){categoryName.value='';categoryOpen.value=false;filter.value=doc.id}
 else {trash.value=false;await open(doc.id)}
 }finally{creating.value=false}
}
function percentage(d:Document){const l=d.content.lessons;return l.length?Math.round(100*l.filter(x=>x.done).length/l.length):0}
watch(()=>[route.path,store.owner],()=>{filter.value='';search.value='';trash.value=false;categoryOpen.value=false;categoryName.value=''})
</script>
<template><div class="notebook-page"><div class="page-intro"><div><h1>{{meta[kind].title}}</h1><p>{{active}} {{kind==='course'?'ta kurs va qayd':kind==='topic'?'ta mavzu':'ta yozuv'}}</p></div>
<button v-if="!current" class="primary" :disabled="!store.loaded||!store.ready||creating" @click="create()"><Plus :size="16"/>{{meta[kind].add}}</button></div>
<DocumentEditor v-if="current" :key="store.owner+current.id" :doc="current" :categories="categories" @close="open()"/>
<template v-else><GoalCards v-if="kind==='course'&&!trash" :ids="['english','math','career','finance']" compact class="study-overview"/><section class="card library-panel"><div class="library-toolbar"><label class="search-field"><Search :size="17"/><input v-model="search" aria-label="Qidirish" placeholder="Qidirish…" type="search"></label>
<select v-if="kind!=='course'" v-model="filter" aria-label="Filtr"><option value="">Barchasi</option><template v-if="kind==='topic'"><option value=":favorite">Sevimlilar</option><option value=":mastered">O‘rganilgan</option><option v-for="[id,name] in names" :value="id" :key="id">{{name}}</option></template><option v-else v-for="tag in tags" :key="tag">{{tag}}</option></select>
<button class="quiet" :aria-pressed="trash" @click="trash=!trash"><Trash2 :size="16"/>{{trash?'Faol yozuvlar':'Savat'}}</button>
<button v-if="kind==='topic'" class="quiet" @click="categoryOpen=!categoryOpen"><FolderPlus :size="16"/>Kategoriya</button></div>
<form v-if="categoryOpen" class="category-form" @submit.prevent="create('category')"><label class="field">Yangi kategoriya<input v-model="categoryName" required></label><button class="primary" :disabled="!categoryName.trim() || creating || [...names.values()].some(n=>n.toLocaleLowerCase()===categoryName.trim().toLocaleLowerCase())">Kategoriya yaratish</button></form>
<button v-if="kind==='course' && latest && !trash" class="resume" @click="open(latest.id)"><BookOpen :size="18"/>Oxirgi yozuvni davom ettirish<ChevronRight :size="16"/></button>
<p v-if="!list.length" class="empty-list">{{trash?'Savat bo‘sh.':search||filter?'Mos yozuv topilmadi.':'Hozircha yozuv yo‘q.'}}</p>
<article v-for="d in list" :key="d.id" class="entry doc-row"><span class="tile"><component :is="meta[kind].icon" :size="19"/></span>
<div class="row-main"><small>{{d.kind==='course'?'Kurs':d.kind==='study'?'O‘quv qaydi':d.kind==='topic'?names.get(d.content.category)||'Mavzu':d.content.date.replace('T',' · ')}}</small>
<h2>{{d.content.title||d.content.body.split('\n').find(s=>s.trim())||'Nomsiz'}} <Star v-if="d.content.favorite" :size="14"/></h2><p v-if="d.content.title&&d.content.body">{{d.content.body}}</p>
<small v-if="d.content.tags">{{d.content.tags}}</small><template v-if="d.kind==='course'"><small>{{d.content.lessons.filter(l=>l.done).length}} / {{d.content.lessons.length}} dars · {{percentage(d)}}%</small><progress :value="percentage(d)" max="100"></progress></template></div>
<div class="row-actions"><button v-if="!trash" class="icon" aria-label="Tahrirlash" @click="open(d.id)"><Pencil :size="16"/></button><button class="icon" :aria-label="trash?'Tiklash':'O‘chirish'" @click="store.change(d,{deleted:!trash})"><component :is="trash?Undo2:Trash2" :size="16"/></button></div></article></section>
<Composer v-if="kind!=='topic'&&!trash" :kind="kind==='course'?'study':'journal'"/>
<p v-if="store.failure" role="alert">{{store.failure}}</p></template></div></template>
