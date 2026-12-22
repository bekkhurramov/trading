<script setup lang="ts">
import { computed, ref } from 'vue'
import { displayDate, weekday } from '../services/calendar'
import { Camera, UserRound, CalendarDays } from '@lucide/vue'
import {usePlanner} from '../stores/planner'
import {useJournal} from '../stores/journal'
const props=defineProps<{now:Date}>()
const planner=usePlanner(),store=useJournal(),file=ref<HTMLInputElement>()
const greeting=computed(()=>props.now.getHours()<5?'Xayrli tun':props.now.getHours()<12?'Xayrli tong':props.now.getHours()<18?'Xayrli kun':'Xayrli kech')
async function upload(e:Event){
  const field=e.target as HTMLInputElement, image=field.files?.[0], owner=store.owner
  field.value=''
  if(!image)return
  if(!['image/jpeg','image/png','image/webp'].includes(image.type)||image.size>8*1024*1024){store.error='JPG, PNG yoki WebP rasm tanlang (8 MB gacha).';return}
  try{
    const bitmap=await createImageBitmap(image)
    const canvas=document.createElement('canvas');canvas.width=canvas.height=192
    const size=Math.min(bitmap.width,bitmap.height)
    canvas.getContext('2d')!.drawImage(bitmap,(bitmap.width-size)/2,(bitmap.height-size)/2,size,size,0,0,192,192)
    bitmap.close()
    if(owner===store.owner)planner.set('avatar',canvas.toDataURL('image/jpeg',0.86))
  }catch{store.error='Rasmni o‘qib bo‘lmadi.'}
}
</script>
<template><section class="identity"><div class="identity-avatar"><span class="avatar large"><img v-if="planner.fields.avatar" :src="planner.fields.avatar" alt="Xurramov Og‘abek"><UserRound v-else :size="37"/></span><button :disabled="!store.ready || !store.loaded" aria-label="Profil rasmini yuklash" @click="file?.click()"><Camera :size="13"/></button><input ref="file" type="file" hidden accept="image/jpeg,image/png,image/webp" @change="upload"></div>
<div><p class="greeting">{{greeting}},</p><h1>Xurramov Og‘abek</h1><p class="profession">Frontend Developer / IT Mentor</p></div>
<div class="identity-date"><CalendarDays :size="18"/><div><strong>{{displayDate(now)}}</strong><small>{{weekday(now)}}</small></div></div></section></template>

