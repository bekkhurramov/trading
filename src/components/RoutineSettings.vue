<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {Settings,Plus,Trash2} from '@lucide/vue'
import {useJournal} from '../stores/journal'
import {usePlanner} from '../stores/planner'
import {categories,readTemplate,templates,templateKey,templateError,weeklySubjects,type PlanMode,type Slot} from '../services/lifePlan'
const store=useJournal(),planner=usePlanner()
const mode=ref<PlanMode>('standard'),editing=ref(false),saving=ref(false),draft=ref<Slot[]>([])
const modes=[{id:'standard',label:'Oddiy'},{id:'summer',label:'Yozgi'},{id:'sunday',label:'Yakshanba'}] as const
const error=computed(()=>templateError(draft.value))
function edit(){editing.value=true;draft.value=readTemplate(mode.value,planner.fields)}
watch([mode,()=>store.owner],()=>{editing.value=false;draft.value=[]})
function add(){draft.value.push({id:crypto.randomUUID(),title:'Yangi mashg‘ulot',start:'00:00',end:'00:00',category:'routine'})}
async function save(){
  if(error.value||saving.value)return
  saving.value=true
  try{if(await planner.set(templateKey(mode.value),JSON.stringify(draft.value)))editing.value=false}
  finally{saving.value=false}
}
function reset(){draft.value=templates[mode.value].map(s=>({...s}))}
const days=['Yakshanba','Dushanba','Seshanba','Chorshanba','Payshanba','Juma','Shanba']
</script>
<template>
  <section class="card routine-settings">
    <div class="card-heading"><Settings :size="19"/><h2>Takrorlanuvchi reja</h2></div>
    <label class="schedule-field">Ish mavsumi<select :disabled="!store.ready||!store.loaded" :value="planner.fields.season||'work'" @change="planner.set('season',($event.target as HTMLSelectElement).value)"><option value="work">Oddiy</option><option value="summer">Yozgi</option></select></label>
    <label class="schedule-field">Sayt ichida eslatma<select :disabled="!store.ready||!store.loaded" :value="planner.fields['routine.reminder.minutes']||'0'" @change="planner.set('routine.reminder.minutes',($event.target as HTMLSelectElement).value)"><option value="0">O‘chiq</option><option value="5">5 daqiqa</option><option value="10">10 daqiqa</option><option value="15">15 daqiqa</option><option value="30">30 daqiqa</option></select></label>
    <div class="settings-modes" role="group" aria-label="Reja shabloni">
      <button v-for="m in modes" :key="m.id" type="button" :aria-pressed="mode===m.id" @click="mode=m.id">{{m.label}}</button>
    </div>
    <template v-if="!editing">
      <p class="muted">{{readTemplate(mode,planner.fields).length}} ta mashg‘ulot · avtomatik takrorlanadi</p>
      <button class="primary" :disabled="!store.ready||!store.loaded" @click="edit">Rejani tahrirlash</button>
    </template>
    <form v-else class="template-editor" @submit.prevent="save">
      <div v-for="(slot,i) in draft" :key="slot.id" class="slot-edit">
        <label>Mashg‘ulot<input v-model="slot.title" required maxlength="180"></label>
        <div class="slot-times"><label>Boshlanish<input v-model="slot.start" type="time" required></label><label>Tugash<input v-model="slot.end" type="time" required></label></div>
        <div class="slot-times"><label>Kategoriya<select v-model="slot.category"><option v-for="(c,id) in categories" :key="id" :value="id">{{c.label}}</option></select></label>
          <button type="button" class="icon" :aria-label="slot.title+' — shablondan olib tashlash'" @click="draft.splice(i,1)"><Trash2 :size="17"/></button></div>
      </div>
      <button type="button" class="text-link" :disabled="draft.length>=40" @click="add"><Plus :size="15"/> Mashg‘ulot qo‘shish</button>
      <p v-if="error" role="alert" class="muted">{{error}}</p>
      <div class="settings-modes"><button class="primary" :disabled="!!error||saving||!store.loaded||!store.ready" type="submit">Rejani saqlash</button><button type="button" @click="editing=false">Bekor</button><button type="button" @click="reset">Standartga qaytarish</button></div>
    </form>
    <details class="settings-details"><summary>Haftalik darslar</summary>
      <label v-for="day in [1,2,3,4,5,6,0]" :key="day" class="schedule-field">{{days[day]}}<input :value="planner.fields['routine.subject.'+day]||weeklySubjects[day]" :disabled="!store.loaded||!store.ready" maxlength="180" @change="planner.set('routine.subject.'+day,($event.target as HTMLInputElement).value.trim())"></label>
    </details>
    <details class="settings-details"><summary>Avvalgi ish jadvali va sozlamalar</summary>
      <label v-for="row in planner.schedule" :key="row.id" class="schedule-field">{{row.label}}<input :value="row.time" maxlength="40" :disabled="!store.loaded||!store.ready" @change="planner.set(row.id,($event.target as HTMLInputElement).value.trim())"></label>
      <p class="muted">Avvalgi sozlamalar saqlanadi. Soatbay rejani yuqoridagi shablonda tahrirlang.</p>
    </details>
    <p class="muted">Namoz vaqtlarini mahalliy namoz jadvaliga muvofiq sozlang. Yozgi reja alohida tahrirlanadi.</p>
  </section>
</template>
<style scoped>
.routine-settings{padding:var(--pad);min-width:0;display:grid;gap:14px}.settings-modes{display:flex;flex-wrap:wrap;gap:6px}.settings-modes button:not(.primary){border:1px solid var(--border);border-radius:8px;padding:8px 10px;font-size:13px;min-height:40px}.settings-modes button[aria-pressed=true]{background:var(--tint);color:var(--accent);border-color:var(--primary)}.settings-details{border-top:1px solid var(--border);padding-top:13px}.settings-details summary{cursor:pointer;font-size:13px;font-weight:600}.template-editor{display:grid;gap:9px}.slot-edit{display:grid;gap:8px;background:var(--canvas);padding:10px;border:1px solid var(--border);border-radius:9px}.slot-edit label{display:grid;gap:4px;font-size:11px;color:var(--muted);min-width:0}.slot-edit input,.slot-edit select{width:100%;min-width:0;background:var(--surface);color:var(--ink);border:1px solid var(--border);border-radius:6px;padding:7px;font-size:13px}.slot-times{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px;align-items:end}.routine-settings p{margin:0}.routine-settings .schedule-field{margin:0}.routine-settings .schedule-field input{width:60%}
</style>
