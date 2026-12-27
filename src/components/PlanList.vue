<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Plus } from '@lucide/vue'
import { useJournal } from '../stores/journal'
import { usePlanner, type Item } from '../stores/planner'
const props = defineProps<{ group:string, label:string, empty:string, editable?:boolean }>()
const journal=useJournal(), planner = usePlanner(), title = ref('')
const items = computed(()=>planner.items(props.group))
const adding=ref(false), working=ref(''), editing=ref(''), editTitle=ref(''), confirming=ref('')
const ready=computed(()=>journal.ready&&journal.loaded)
watch(()=>[props.group,journal.owner],()=>{title.value='';editing.value='';editTitle.value='';confirming.value=''})
async function add(){
  if(adding.value||!ready.value)return
  const submitted=title.value, group=props.group, owner=journal.owner
  adding.value=true
  try {if(await planner.add(group,submitted) && title.value===submitted && props.group===group && journal.owner===owner) title.value=''}
  finally {adding.value=false}
}
async function save(item:Item,value:string){
  if(!ready.value||working.value)return false
  working.value=item.id
  try {return await planner.set(item.id,value)}
  finally {working.value=''}
}
async function toggle(item:Item,event:Event){
  const checkbox=event.target as HTMLInputElement
  if(!await save(item,(checkbox.checked?'1':'0')+item.title))checkbox.checked=item.done
}
function startEdit(item:Item){editing.value=item.id;editTitle.value=item.title;confirming.value=''}
async function rename(item:Item){
  const next=editTitle.value.trim()
  if(next&&await save(item,(item.done?'1':'0')+next))editing.value=''
}
async function remove(item:Item){
  if(await save(item,'')){confirming.value='';editing.value=''}
}
</script>
<template>
<p class="muted" v-if="!items.length">{{empty}}</p>
<div v-for="item in items" :key="item.id" class="plan-row" :class="{'with-actions':editable}">
  <form v-if="editing===item.id" class="plan-edit" @submit.prevent="rename(item)">
    <input v-model="editTitle" aria-label="Vazifa nomini tahrirlash" maxlength="180" required>
    <button class="plan-action" type="submit" :disabled="!ready || !!working || !editTitle.trim()">Saqlash</button>
    <button class="plan-action" type="button" @click="editing=''">Bekor</button>
  </form>
  <template v-else>
    <label class="task-line"><input type="checkbox" :checked="item.done" :disabled="!ready || !!working" @change="toggle(item,$event)"><span>{{item.title}}</span></label>
    <div v-if="editable" class="plan-actions">
      <template v-if="confirming===item.id">
        <button class="plan-action danger" type="button" :disabled="!ready || !!working" @click="remove(item)">O‘chirishni tasdiqlash</button>
        <button class="plan-action" type="button" @click="confirming=''">Bekor</button>
      </template>
      <template v-else>
        <button class="plan-action" type="button" :aria-label="item.title+' — tahrirlash'" :disabled="!ready || !!working" @click="startEdit(item)">Tahrirlash</button>
        <button class="plan-action danger" type="button" :aria-label="item.title+' — o‘chirish'" :disabled="!ready || !!working" @click="confirming=item.id">O‘chirish</button>
      </template>
    </div>
  </template>
</div>
<form class="inline-add" @submit.prevent="add"><input v-model="title" :aria-label="label" :placeholder="label" maxlength="180" required><button class="icon" :aria-label="label+' qo‘shish'" :disabled="!ready || adding || !title.trim()"><Plus :size="17"/></button></form>
</template>
<style scoped>
.plan-row {min-width:0}
.plan-row.with-actions {display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 0;border-bottom:1px solid var(--border)}
.with-actions .task-line {margin:0;flex:1;min-width:0}
.task-line span {overflow-wrap:anywhere;min-width:0}
.plan-actions,.plan-edit {display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0}
.plan-action {border:1px solid var(--border);border-radius:6px;padding:5px 8px;font-size:11px;color:var(--muted)}
.plan-action:hover {background:var(--canvas)}
.plan-action.danger {color:var(--ink)}
.plan-edit {flex:1}
.plan-edit input {flex:1;min-width:100px;background:var(--canvas);border:1px solid var(--border);border-radius:6px;padding:6px 8px;font-size:13px}
</style>
