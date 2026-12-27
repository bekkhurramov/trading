<script setup lang="ts">
import {computed,ref} from 'vue'
import {Target,GraduationCap,ArrowUpRight} from '@lucide/vue'
import {useJournal} from '../stores/journal'
import {usePlanner} from '../stores/planner'
import {goals2027,goalKey,goalProgress,categories} from '../services/lifePlan'
const props=defineProps<{ids?:readonly string[];compact?:boolean}>()
const store=useJournal(),planner=usePlanner(),pending=ref('')
const goals=computed(()=>goals2027.filter(g=>!props.ids||props.ids.includes(g.id)).map(g=>({...g,...goalProgress(g,planner.fields)})))
async function toggle(id:string,index:number,event:Event){
  const key=goalKey(id,index),input=event.target as HTMLInputElement
  if(pending.value)return
  pending.value=key
  try{if(!await planner.set(key,input.checked?'1':'0'))input.checked=planner.fields[key]==='1'}
  finally{pending.value=''}
}
</script>
<template>
  <div class="goal-grid" :class="{compact}">
    <section v-for="goal in goals" :key="goal.id" class="card goal-card">
      <div class="goal-top"><span v-if="!compact" class="tile" :style="{color:categories[goal.category].color}"><GraduationCap v-if="goal.category==='university'" :size="20"/><Target v-else :size="20"/></span><h2>{{goal.title}}</h2></div>
      <div class="goal-progress"><small>{{goal.done}} / {{goal.total}} bosqich</small><strong>{{Math.round(goal.done/goal.total*100)}}%</strong></div>
      <progress :value="goal.done" :max="goal.total" :aria-label="goal.title+' bosqichlari'"></progress>
      <div v-if="!compact" class="goal-steps">
        <label v-for="(step,i) in goal.steps" :key="i" class="task-line"><input type="checkbox" :disabled="!store.loaded||!store.ready||!!pending" :checked="planner.fields[goalKey(goal.id,i)]==='1'" @change="toggle(goal.id,i,$event)"><span>{{step}}</span></label>
      </div>
      <RouterLink v-else class="text-link" to="/maqsadlar">Bosqichlar <ArrowUpRight :size="14"/></RouterLink>
    </section>
  </div>
</template>
<style scoped>
.goal-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--gap)}.goal-card{padding:var(--pad);display:grid;gap:12px;align-content:start}.goal-top{display:flex;align-items:center;gap:10px}.goal-top h2{font-size:15px;overflow-wrap:anywhere}.goal-progress{display:flex;justify-content:space-between;align-items:center;gap:8px;color:var(--muted);font-size:13px}.goal-progress strong{color:var(--accent);font-weight:700}.goal-card progress{width:100%;height:7px;border:0;border-radius:8px;background:var(--border);appearance:none;overflow:hidden}.goal-card progress::-webkit-progress-bar{background:var(--border)}.goal-card progress::-webkit-progress-value{background:var(--primary);border-radius:8px}.goal-card progress::-moz-progress-bar{background:var(--primary);border-radius:8px}.goal-steps .task-line{align-items:flex-start;min-height:28px;margin-top:8px}.goal-steps input{width:19px;height:19px;flex-shrink:0;margin-top:2px}.compact .goal-card{padding:12px;gap:7px;border-left:3px solid var(--primary);background:var(--canvas)}.compact .goal-top h2{font-size:13px}.compact .text-link{margin-top:0;font-size:12px}@media(max-width:800px){.goal-grid{grid-template-columns:1fr}}@media(max-width:600px){.goal-grid.compact{grid-template-columns:repeat(2,minmax(0,1fr))}.compact .goal-top{align-items:flex-start}.compact .goal-card{padding:12px}}
</style>
