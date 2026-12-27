<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {useJournal} from '../stores/journal'
import {exportJSON,parseBackup,restoreBackup} from '../services/backup'

const store=useJournal(), input=ref<HTMLInputElement>(), message=ref(''), working=ref(false)
const disabled=computed(()=>!store.loaded||!store.ready||store.busy||working.value)
watch(()=>store.owner,()=>{message.value=''})
function download(){
 try{
   const json=exportJSON(store.owner,store.documents,store.drafts)
   const link=document.createElement('a')
   link.href=URL.createObjectURL(new Blob([json],{type:'application/json'}))
   link.download='xj-backup-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json'
   link.click()
   setTimeout(()=>URL.revokeObjectURL(link.href),30000)
   message.value='JSON tayyorlandi. Yuklangan faylni xavfsiz joyda saqlang.'
 }catch{message.value='Zaxira faylini yaratib bo‘lmadi.'}
}
async function restore(event:Event){
 const field=event.target as HTMLInputElement, file=field.files?.[0], owner=store.owner
 field.value=''
 if(!file||disabled.value)return
 working.value=true
 let committed=false
 try{
   const backup=parseBackup(await file.text(),owner)
   if(owner!==store.owner||!confirm(backup.docs.length+' ta yozuv tekshirildi. Mavjud ma’lumotlar saqlanadi. JSON fayldan tiklaysizmi?'))return
   const result=await restoreBackup(owner,backup.docs,store.documents)
   committed=true
   if(owner!==store.owner)return
   let warning=''
   for(const kind of ['journal','study'] as const){
     const draft=backup.drafts[kind]
     if(!draft)continue
     if(!store.drafts[kind])store.edit(draft,kind)
     if(store.failed[kind]||store.drafts[kind]!==draft)warning=' Ayrim qoralamalar tiklanmadi. JSON faylini saqlang.'
   }
   await store.afterRestore()
   if(owner===store.owner)message.value=`Qurilmaga ${result.added} ta yozuv qo‘shildi. Shundan ${result.copies} ta alohida nusxa. ${result.skipped} ta mavjud yozuv yoki reja o‘tkazib yuborildi.`+warning
 }catch{
   if(owner===store.owner)message.value=committed?'Yozuvlar saqlandi. Ro‘yxatni yangilash uchun sahifani qayta oching.':'Tiklab bo‘lmadi. JSON formati, hisob va bo‘sh joyni tekshiring.'
 }finally{working.value=false}
}
</script>
<template>
<p>JSON nusxaga shu qurilmadagi joriy hisob yozuvlari, savat, fayllar va qoralamalar kiradi. Fayl shifrlanmagan. Faqat o‘zingiz saqlagan faylni shu hisobda tiklang.</p>
<button class="primary" :disabled="disabled" @click="download">JSON yuklab olish</button>
<button class="quiet" :disabled="disabled" @click="input?.click()">JSON fayldan tiklash</button>
<input ref="input" hidden type="file" accept=".json,application/json" aria-label="Zaxira fayli" @change="restore">
<p v-if="message" role="status">{{message}}</p>
</template>
