<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { CalendarDays, ChevronLeft, ChevronRight, Clock, ListChecks } from '@lucide/vue'
import {useRoute} from 'vue-router'
import {scheduleFor,routineProgress,categories} from '../services/lifePlan'
import RoutineSettings from './RoutineSettings.vue'
import RoutineTimeline from './RoutineTimeline.vue'
import { useJournal } from '../stores/journal'
import { usePlanner } from '../stores/planner'
import { dateKey, displayDate, monthYear, monthDays, weekDays, shiftDate, weekday, parseDateKey, type CalendarView } from '../services/calendar'
import PlanList from './PlanList.vue'

const store=useJournal(), planner=usePlanner()
const route=useRoute()
const today=ref(dateKey(new Date())), selected=ref(parseDateKey(String(route.query.date||''))??new Date()), view=ref<CalendarView>(route.query.view==='day'?'day':route.query.view==='week'?'week':'month')
const modes: {key:CalendarView,label:string}[] = [{key:'month',label:'Oy'},{key:'week',label:'Hafta'},{key:'day',label:'Kun'}]
const labels=['Du','Se','Ch','Pa','Ju','Sh','Ya']
let clock:ReturnType<typeof setInterval>|undefined
onMounted(()=>{clock=setInterval(()=>today.value=dateKey(new Date()),60000)})
onUnmounted(()=>{if(clock!==undefined)clearInterval(clock)})
const selectedKey=computed(()=>dateKey(selected.value))
const taskGroup=computed(()=>'tasks.'+selectedKey.value)
const selectedTasks=computed(()=>planner.items(taskGroup.value))
const doneCount=computed(()=>selectedTasks.value.filter(t=>t.done).length)
const routine=computed(()=>routineProgress(selected.value,planner.fields))
const progress=computed(()=>selectedTasks.value.length?Math.round(doneCount.value/selectedTasks.value.length*100):0)
const days=computed(()=>{
  const dates=view.value==='month'?monthDays(selected.value):view.value==='week'?weekDays(selected.value):[selected.value]
  return dates.map(date=>{
    const key=dateKey(date), tasks=planner.items('tasks.'+key)
    return {date,key,tasks,blocks:scheduleFor(date,planner.fields).filter(s=>['road','english','math','weekly','fullstack','rest-day'].includes(s.id)),done:tasks.filter(t=>t.done).length,inMonth:date.getMonth()===selected.value.getMonth()}
  })
})
const period=computed(()=>{
  if(view.value==='month')return monthYear(selected.value)
  if(view.value==='day')return displayDate(selected.value)
  const week=weekDays(selected.value)
  return displayDate(week[0])+' – '+displayDate(week[6])
})
function selectDate(date:Date){selected.value=date}
function navigate(amount:number){selected.value=shiftDate(selected.value,view.value,amount)}
function jump(value:string){const date=parseDateKey(value);if(date)selectDate(date)}
</script>

<template>
  <div class="planner-workspace">
    <div class="planner-main">
      <section class="card planner-calendar" aria-label="Kalendar">
        <div class="planner-toolbar">
          <div class="planner-period">
            <div class="card-heading"><CalendarDays :size="20"/><h2>{{period}}</h2></div>
            <div class="calendar-nav">
              <button type="button" class="calendar-control" aria-label="Oldingi davr" @click="navigate(-1)"><ChevronLeft :size="18"/></button>
              <button type="button" class="calendar-control" @click="selectDate(new Date())">Bugun</button>
              <button type="button" class="calendar-control" aria-label="Keyingi davr" @click="navigate(1)"><ChevronRight :size="18"/></button>
            </div>
          </div>
          <div class="planner-options">
            <div class="calendar-modes" role="group" aria-label="Kalendar ko‘rinishi">
              <button v-for="mode in modes" :key="mode.key" type="button" :aria-pressed="view===mode.key" @click="view=mode.key">{{mode.label}}</button>
            </div>
            <label class="calendar-date-input"><span>Sanaga o‘tish</span><input type="date" :value="selectedKey" @change="jump(($event.target as HTMLInputElement).value)"></label>
          </div>
        </div>
        <div v-if="view==='month'" class="month-grid">
          <div v-for="label in labels" :key="label" class="calendar-weekday">{{label}}</div>
          <button v-for="day in days" :key="day.key" type="button" class="month-day"
            :class="{outside:!day.inMonth,chosen:day.key===selectedKey,current:day.key===today}"
            :aria-label="displayDate(day.date)+', '+day.tasks.length+' ta vazifa'"
            :aria-pressed="day.key===selectedKey" :aria-current="day.key===today?'date':undefined" @click="selectDate(day.date)">
            <span class="day-number">{{day.date.getDate()}}</span>
            <span v-if="day.tasks.length" class="day-count" :class="{complete:day.done===day.tasks.length}">{{day.done}}/{{day.tasks.length}}</span>
            <span v-if="day.tasks.length" class="day-preview">{{day.tasks[0].title}}</span>
          </button>
        </div>
        <div v-else-if="view==='week'" class="week-grid">
          <button v-for="day in days" :key="day.key" type="button" class="week-day"
            :class="{chosen:day.key===selectedKey,current:day.key===today}"
            :aria-pressed="day.key===selectedKey" :aria-current="day.key===today?'date':undefined"
            :aria-label="displayDate(day.date)+', '+day.tasks.length+' ta vazifa'" @click="selectDate(day.date)">
            <span class="calendar-weekday">{{weekday(day.date,true)}}</span>
            <strong class="day-number">{{day.date.getDate()}}</strong>
            <span v-if="day.tasks.length" class="day-count" :class="{complete:day.done===day.tasks.length}">{{day.done}}/{{day.tasks.length}}</span>
            <span v-for="block in day.blocks" :key="block.id" class="week-block" :style="{borderColor:categories[block.category].color}" :title="block.start+' · '+block.title"><small>{{block.start}}</small>{{block.title}}</span>
          </button>
        </div>
        <div v-else class="daily-heading"><strong>{{weekday(selected)}}</strong><span>{{displayDate(selected)}}</span></div>
      </section>

      <section class="card planner-tasks" aria-label="Soatbay kun tartibi">
        <div class="planner-task-heading"><div><div class="card-heading"><Clock :size="19"/><h2>Soatbay reja</h2></div><p class="muted">{{displayDate(selected)}} · {{routine.done}} / {{routine.total}} bajarildi</p></div><strong class="completion">{{routine.total?Math.round(routine.done/routine.total*100):0}}%</strong></div>
        <progress class="calendar-progress" :value="routine.done" :max="Math.max(1,routine.total)" aria-label="Soatbay reja bajarilishi"></progress>
        <RoutineTimeline :key="store.owner+':'+selectedKey" :date="selected"/>
      </section>
    </div>

    <div class="planner-side">
      <section class="card planner-tasks" aria-label="Tanlangan kun vazifalari">
        <div class="planner-task-heading">
          <div><div class="card-heading"><ListChecks :size="19"/><h2>{{displayDate(selected)}} vazifalari</h2></div><p class="muted">{{weekday(selected)}} · {{doneCount}} / {{selectedTasks.length}} bajarildi</p></div>
          <strong class="completion">{{progress}}%</strong>
        </div>
        <progress class="calendar-progress" :value="doneCount" :max="Math.max(1,selectedTasks.length)" :aria-label="doneCount+' ta bajarildi, jami '+selectedTasks.length"></progress>
        <PlanList :key="store.owner+':'+taskGroup" :group="taskGroup" label="Yangi vazifa" empty="Bu kun uchun vazifa yo‘q." editable/>
      </section>
      <RoutineSettings/>
    </div>

  </div>
</template>

<style scoped>
.planner-workspace {display:grid;grid-template-columns:minmax(0,1.9fr) minmax(260px,1fr);gap:var(--gap);align-items:start;max-width:1400px}
.planner-main,.planner-side {display:grid;gap:var(--gap);min-width:0;align-content:start}
.planner-calendar,.planner-tasks,.planner-schedule {padding:var(--pad);min-width:0}
.planner-toolbar,.planner-period,.planner-options,.calendar-nav,.planner-task-heading {display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.planner-toolbar {flex-direction:column;align-items:stretch;gap:14px;margin-bottom:18px}
.planner-period,.planner-options,.planner-task-heading {justify-content:space-between}
.planner-period h2 {font-size:clamp(15px,1.2vw,19px);text-transform:capitalize;overflow-wrap:anywhere}
.calendar-nav {gap:4px}
.calendar-control,.calendar-modes button {display:inline-flex;align-items:center;justify-content:center;min-height:36px;padding:7px 12px;border-radius:8px;border:1px solid var(--border);font-size:13px;white-space:nowrap}
.calendar-control:hover,.calendar-modes button:hover {background:var(--canvas)}
.calendar-modes {display:flex;gap:2px;background:var(--canvas);border:1px solid var(--border);border-radius:9px;padding:3px}
.calendar-modes button {border:1px solid transparent;min-height:32px;color:var(--muted)}
.calendar-modes button[aria-pressed=true] {background:var(--surface);color:var(--accent);border-color:var(--border);font-weight:650}
.calendar-date-input {display:flex;gap:6px;align-items:center;flex-wrap:wrap;color:var(--muted);font-size:12px;min-width:0}
.calendar-date-input input {border:1px solid var(--border);background:var(--canvas);padding:8px;border-radius:8px;color:var(--ink);min-width:0;max-width:100%}
.month-grid,.week-grid {display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}
.calendar-weekday {font-size:12px;color:var(--muted);font-weight:600;text-align:center;padding:7px 0}
.month-day,.week-day {background:var(--surface);border:1px solid var(--border);border-radius:8px;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:5px;padding:7px;min-height:78px;text-align:left;overflow:hidden}
.month-day:hover,.week-day:hover {background:var(--canvas)}
.month-day.outside {color:var(--muted);background:var(--canvas)}
.month-day.chosen,.week-day.chosen {border-color:var(--primary);background:var(--tint)}
.day-number {font-size:13px;font-weight:650;width:24px;height:24px;display:grid;place-items:center;border-radius:50%}
.current .day-number {background:var(--primary);color:#fff}
.day-count {font-size:10px;font-weight:650;color:var(--accent);background:var(--tint);border-radius:5px;padding:2px 4px;white-space:nowrap;max-width:100%}
.day-count.complete {background:var(--green-bg);color:var(--green)}
.day-preview {font-size:10px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}
.week-day {align-items:center;min-height:120px;padding:8px 4px;justify-content:flex-start}.week-block {display:block;width:100%;font-size:10px;line-height:1.3;padding:4px 3px;border-left:3px solid;border-radius:4px;background:var(--canvas);overflow:hidden;text-overflow:ellipsis;white-space:normal;overflow-wrap:anywhere;min-height:32px}.week-block small {display:block;font-size:10px;color:var(--muted)}
.daily-heading {display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;align-items:center;background:var(--tint);border-radius:10px;padding:14px;color:var(--accent)}
.planner-task-heading p {margin-top:6px}
.completion {font-size:19px;color:var(--accent);font-variant-numeric:tabular-nums}
.calendar-progress {width:100%;height:8px;display:block;margin:15px 0;accent-color:var(--primary);appearance:none;border:0;border-radius:8px;overflow:hidden;background:var(--border)}
.calendar-progress::-webkit-progress-bar {background:var(--border);border-radius:8px}
.calendar-progress::-webkit-progress-value {background:var(--primary);border-radius:8px}
.calendar-progress::-moz-progress-bar {background:var(--primary);border-radius:8px}
.planner-schedule .schedule-field input,.planner-schedule .schedule-field select {width:48%}
@media(max-width:1150px) {.planner-workspace {grid-template-columns:minmax(0,1fr)}.planner-main,.planner-side{display:contents}.planner-calendar{order:1}.planner-side .planner-tasks{order:2}.planner-main .planner-tasks{order:3}.planner-side .routine-settings{order:4}}
@media(max-width:640px) {
  .month-grid,.week-grid {gap:3px}
  .month-day {min-height:58px;padding:3px;align-items:center;gap:3px}
  .day-preview {display:none}
  .day-count {font-size:9px;padding:1px 2px}
  .week-grid{grid-template-columns:repeat(7,minmax(94px,1fr));overflow-x:auto;scroll-snap-type:x proximity;padding-bottom:7px}.week-day {min-height:86px;padding:4px;scroll-snap-align:start}.week-block {font-size:10px}
  .calendar-control {padding:6px 9px}
  .planner-options {align-items:flex-start}
}
</style>
