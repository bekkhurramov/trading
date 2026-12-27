<script setup lang="ts">
import {onUnmounted,ref, watch} from 'vue'
import {onBeforeRouteLeave,onBeforeRouteUpdate} from 'vue-router'
import {ArrowLeft, Paperclip, Download, X, Plus, CheckCheck} from '@lucide/vue'
import {useJournal} from '../stores/journal'
import {finance,type Document,type Content,type Attachment} from '../services/documents'
import MarkdownEditor from './MarkdownEditor.vue'
const props=defineProps<{doc:Document; categories:Document[]}>()
const emit=defineEmits<{close:[]}>()
const store=useJournal()
const copy=(content:Content):Content=>JSON.parse(JSON.stringify(content))
const form=ref(copy(props.doc.content)), fileError=ref(''), adding=ref(false)
const fields = [{key:'goals',label:'Kunlik maqsadlar'},{key:'learned',label:'Bugun o‘rganganlarim'},
 {key:'mistakes',label:'Yo‘l qo‘ygan xatolarim'},{key:'mood',label:'Kayfiyat va hissiyotlar'},
 {key:'conclusions',label:'Muhim xulosalar'},{key:'tomorrow',label:'Ertangi reja'}] as const
const recoveryKey='xj.recovery.'+store.owner+'.'+props.doc.id
const unfinished=ref(0), failed=ref(false), recovered=ref(false)
try {
 const saved=sessionStorage.getItem(recoveryKey)
 if(saved){
   form.value=JSON.parse(saved)
   failed.value=recovered.value=true
 }
} catch {store.error='Vaqtinchalik nusxani ochib bo‘lmadi.'}
function protect(){
 try{sessionStorage.setItem(recoveryKey,JSON.stringify(form.value))}
 catch{store.error='Vaqtinchalik nusxa saqlanmadi. Sahifani yopmasdan matnni nusxalang.'}
}
function beforeUnload(e:BeforeUnloadEvent){
 if(unfinished.value || failed.value || adding.value){e.preventDefault();e.returnValue=''}
}
window.addEventListener('beforeunload',beforeUnload)
onUnmounted(()=>window.removeEventListener('beforeunload',beforeUnload))
let queue=Promise.resolve()
async function canLeave(){
 await queue
 if(!failed.value && !unfinished.value && !adding.value)return true
 store.error='Saqlash tugamadi. Sahifadan chiqishdan oldin saqlashni qayta urining yoki matnni nusxalang.'
 return false
}
onBeforeRouteLeave(canLeave)
onBeforeRouteUpdate(canLeave)
watch(()=>props.doc.content,content=>{if(!unfinished.value && !failed.value)form.value=copy(content)})
function persist(patch:Partial<Content>){
 const snapshot=copy(form.value), owner=store.owner, doc=props.doc
 protect()
 unfinished.value++
 queue=queue.then(async()=>{
   const ok=owner===store.owner && await store.change(doc,failed.value ? snapshot : patch)
   failed.value=!ok
   unfinished.value--
   if(ok && !unfinished.value){
     recovered.value=false
     try{sessionStorage.removeItem(recoveryKey)}catch{}
   }
 })
 return queue
}
function set<K extends keyof Content>(key:K,value:Content[K]){
 form.value[key]=value
 return persist({[key]:value})
}
function retry(){return persist(copy(form.value))}
const newId=()=>crypto.randomUUID()
const value=(event:Event)=>(event.target as HTMLInputElement).value
function progress(){const lessons=form.value.lessons;return lessons.length?Math.round(100*lessons.filter(l=>l.done).length/lessons.length):0}
async function attach(event:Event){
 const el=event.target as HTMLInputElement, files=Array.from(el.files??[]), owner=store.owner, id=props.doc.id
 el.value=''; fileError.value=''; adding.value=true
 try{
  if(form.value.files.reduce((n,f)=>n+f.size,0)+files.reduce((n,f)=>n+f.size,0)>2*1024*1024)throw Error('Har bir yozuvga jami 2 MiB gacha fayl biriktirish mumkin.')
  const additions:Attachment[]=[]
  for(const file of files){
   const data=await new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(',')[1]);r.onerror=()=>reject(Error('Fayl o‘qilmadi.'));r.readAsDataURL(file)})
   additions.push({id:crypto.randomUUID(),name:file.name,size:file.size,data})
  }
  if(store.owner===owner && props.doc.id===id)await set('files',[...form.value.files,...additions])
 }catch(err){fileError.value=err instanceof Error?err.message:'Fayl saqlanmadi.'}finally{adding.value=false}
}
function download(file:Attachment){
 const bytes=Uint8Array.from(atob(file.data),c=>c.charCodeAt(0))
 const url=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}))
 const a=document.createElement('a');a.href=url;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
</script>
<template><section class="card doc-editor" spellcheck="false" autocorrect="off" autocapitalize="off">
<div class="editor-top"><button class="quiet" @click="emit('close')"><ArrowLeft :size="16"/>Ro‘yxatga</button><small role="status"><CheckCheck :size="15"/>{{unfinished?'Saqlanmoqda…':store.status}}</small></div>
<p v-if="failed" role="alert">{{recovered?'Vaqtinchalik nusxa tiklandi. Saqlashdan oldin tekshiring.':'O‘zgarishlar saqlanmadi. Qurilmada bo‘sh joyni tekshiring.'}}</p>
<button v-if="failed" class="quiet" :disabled="!!unfinished" @click="retry">Saqlashni qayta urinish</button>
<label class="field"> {{doc.kind==='course'?'Kurs nomi':'Sarlavha'}}<input class="title-field" :value="form.title" @input="set('title',value($event))" placeholder="Nomsiz"></label>
<div v-if="doc.kind==='journal'" class="form-grid">
<label class="field">Sana va vaqt<input type="datetime-local" :value="form.date" @input="set('date',value($event))"></label>
<label class="field">Teglar<input :value="form.tags" placeholder="Vergul bilan ajrating" @input="set('tags',value($event))"></label>
</div>
<template v-if="doc.kind==='course'"><div class="form-grid"><label class="field">O‘qituvchi<input :value="form.teacher" @input="set('teacher',value($event))"></label>
<label class="field">Boshlanish sanasi<input type="date" :value="form.start" @input="set('start',value($event))"></label></div>
<div class="subhead"><h2>Darslar</h2><strong>{{progress()}}%</strong></div><progress :value="progress()" max="100"></progress>
<div v-for="(lesson,i) in form.lessons" :key="lesson.id" class="line-item"><input type="checkbox" :aria-label="'Dars yakunlandi '+(i+1)" :checked="lesson.done" @change="set('lessons',form.lessons.map(l=>l.id===lesson.id?{...l,done:!l.done}:l))">
<input :aria-label="'Dars nomi '+(i+1)" :value="lesson.title" @input="set('lessons',form.lessons.map(l=>l.id===lesson.id?{...l,title:value($event)}:l))">
<button aria-label="Darsni olib tashlash" @click="set('lessons',form.lessons.filter(l=>l.id!==lesson.id))"><X :size="16"/></button></div>
<button class="quiet" @click="set('lessons',[...form.lessons,{id:newId(),title:'',done:false}])"><Plus :size="15"/>Dars qo‘shish</button></template>
<template v-if="doc.kind==='topic'"><label class="field">Kategoriya<select :value="form.category" @change="set('category',value($event))"><option value="">Kategoriyasiz</option><option :value="finance">Moliyaviy savodxonlik</option><option v-for="c in categories" :key="c.id" :value="c.id">{{c.content.title}}</option></select></label>
<div class="chip-row"><label><input type="checkbox" :checked="form.favorite" @change="set('favorite',!form.favorite)"> Sevimli</label><label><input type="checkbox" :checked="form.mastered" @change="set('mastered',!form.mastered)"> O‘rganilgan</label></div></template>
<h2>{{doc.kind==='journal'?'Kundalik matni':'Shaxsiy konspekt'}}</h2><MarkdownEditor :model-value="form.body" @update:model-value="set('body',$event)"/>
<template v-if="doc.kind==='journal'"><div class="form-grid"><label v-for="field in fields" :key="field.key" class="field">{{field.label}}<textarea rows="3" :value="form[field.key]" @input="set(field.key,value($event))"></textarea></label></div>
<label class="attach"><Paperclip :size="17"/>Rasm yoki fayl biriktirish <small>Jami 2 MiB</small><input type="file" multiple :disabled="adding" @change="attach"></label>
<p v-if="fileError" role="alert">{{fileError}}</p><div v-for="file in form.files" :key="file.id" class="line-item"><button class="quiet" @click="download(file)"><Download :size="16"/>{{file.name}}</button><button aria-label="Faylni olib tashlash" @click="set('files',form.files.filter(f=>f.id!==file.id))"><X :size="16"/></button></div></template>
<template v-if="doc.kind==='topic'"><h2>Savol va javoblar</h2><div v-for="(q,i) in form.questions" :key="q.id" class="qa"><label class="field">Savol {{i+1}}<input :value="q.question" @input="set('questions',form.questions.map(x=>x.id===q.id?{...x,question:value($event)}:x))"></label>
<label class="field">Javob {{i+1}}<textarea :value="q.answer" @input="set('questions',form.questions.map(x=>x.id===q.id?{...x,answer:value($event)}:x))"></textarea></label>
<button class="quiet" @click="set('questions',form.questions.filter(x=>x.id!==q.id))">Savolni olib tashlash</button></div>
<button class="quiet" @click="set('questions',[...form.questions,{id:newId(),question:'',answer:''}])"><Plus :size="15"/>Savol qo‘shish</button></template>
</section></template>
