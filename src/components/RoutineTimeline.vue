<script setup lang="ts">
import {computed,ref} from 'vue'
import {usePlanner} from '../stores/planner'
import {useJournal} from '../stores/journal'
import {categories,completionKey,scheduleFor} from '../services/lifePlan'
const props=defineProps<{date:Date;limit?:number;upcoming?:boolean}>()
const planner=usePlanner(),store=useJournal(),pending=ref('')
const slots=computed(()=>scheduleFor(props.date,planner.fields))
const shown=computed(()=>{const time=String(props.date.getHours()).padStart(2,'0')+':'+String(props.date.getMinutes()).padStart(2,'0');const remaining=props.upcoming?slots.value.filter(s=>s.start>=time):slots.value;const list=remaining.length||!props.upcoming?remaining:slots.value.slice(-1);return props.limit?list.slice(0,props.limit):list})
async function toggle(id:string,event:Event){
  if(pending.value)return
  const input=event.target as HTMLInputElement,key=completionKey(props.date,id)
  pending.value=id
  try{if(!await planner.set(key,input.checked?'1':'0'))input.checked=planner.fields[key]==='1'}
  finally{pending.value=''}
}
</script>
<template>
  <div class="routine-timeline">
    <p v-if="!shown.length" class="muted">Bu kun uchun reja belgilanmagan.</p>
    <label v-for="slot in shown" :key="slot.id" class="routine-row" :style="{'--slot-color':categories[slot.category].color}">
      <span class="routine-time">{{slot.start}}<small v-if="slot.end!==slot.start">{{slot.end}}</small></span>
      <span class="routine-marker"></span>
      <span class="routine-name"><strong>{{slot.title}}</strong><small>{{categories[slot.category].label}}</small></span>
      <input type="checkbox" :aria-label="slot.title+' — bajarildi'" :disabled="!store.ready||!store.loaded||!!pending" :checked="planner.fields[completionKey(date,slot.id)]==='1'" @change="toggle(slot.id,$event)">
    </label>
  </div>
</template>
<style scoped>
.routine-timeline{display:grid;gap:5px;margin-top:12px}.routine-row{display:grid;grid-template-columns:63px 4px minmax(0,1fr) 28px;gap:11px;align-items:center;padding:9px 7px;min-height:50px;border-bottom:1px solid var(--border);cursor:pointer}.routine-row:last-child{border-bottom:0}.routine-time{font-size:13px;font-weight:650;font-variant-numeric:tabular-nums;color:var(--ink)}.routine-time small,.routine-name small{display:block;font-size:11px;color:var(--muted);font-weight:400}.routine-marker{height:34px;background:var(--slot-color);border-radius:5px}.routine-name strong{display:block;font-size:13px;line-height:1.4;overflow-wrap:anywhere}.routine-row input{width:19px;height:19px;accent-color:var(--primary);justify-self:center}.routine-row:has(input:checked) strong{text-decoration:line-through;color:var(--muted)}.routine-row:has(input:checked) .routine-marker{opacity:.4}
</style>
