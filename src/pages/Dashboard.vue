<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import {ListChecks,CalendarDays,GraduationCap,Target,ArrowUpRight,Clock,Activity,BriefcaseBusiness} from '@lucide/vue'
import {weekday,addDays,dateKey} from '../services/calendar'
import {activeAndNext,overallGoals,routineProgress,scheduleFor} from '../services/lifePlan'
import Composer from '../components/Composer.vue'
import ProfileCard from '../components/ProfileCard.vue'
import PlanList from '../components/PlanList.vue'
import RoutineTimeline from '../components/RoutineTimeline.vue'
import GoalCards from '../components/GoalCards.vue'
import {useJournal} from '../stores/journal'
import {usePlanner} from '../stores/planner'
const store=useJournal(),planner=usePlanner(),now=ref(new Date())
let timer:ReturnType<typeof setInterval>
onMounted(()=>timer=setInterval(()=>now.value=new Date(),60000))
onUnmounted(()=>clearInterval(timer))
const key=computed(()=>dateKey(now.value)),taskGroup=computed(()=>'tasks.'+key.value)
const tasks=computed(()=>planner.items(taskGroup.value)),taskDone=computed(()=>tasks.value.filter(t=>t.done).length)
const daily=computed(()=>routineProgress(now.value,planner.fields))
const overall=computed(()=>overallGoals(planner.fields))
const goalPercent=computed(()=>Math.round(overall.value.done/overall.value.total*100))
const total=computed(()=>daily.value.total+tasks.value.length)
const done=computed(()=>daily.value.done+taskDone.value)
const current=computed(()=>activeAndNext(now.value,planner.fields))
const courseCount=computed(()=>store.documents.filter(d=>d.kind==='course'&&!d.content.deleted).length)
const bars=computed(()=>Array.from({length:7},(_,i)=>{
  const d=addDays(now.value,i-6),r=routineProgress(d,planner.fields),ts=planner.items('tasks.'+dateKey(d))
  const total=r.total+ts.length,done=r.done+ts.filter(t=>t.done).length
  return {day:weekday(d,true),key:dateKey(d),done,total,percent:total?Math.round(done/total*100):0}
}))
const weekDone=computed(()=>bars.value.reduce((sum,b)=>sum+b.done,0))
const studyBlocks=computed(()=>scheduleFor(now.value,planner.fields).filter(s=>['english','math','development','university'].includes(s.category)).length)
</script>
<template>
  <ProfileCard :now="now"/>
  <div class="dashboard-life">
    <section class="mission" aria-label="2027-yil asosiy maqsadi">
      <div><span class="mission-year"><GraduationCap :size="18"/> 2027 · Moliya</span><h2>100% grant</h2><p>Xorijiy universitetga moliya yo‘nalishi bo‘yicha tayyorgarlik.</p><RouterLink to="/universitet" class="mission-link">Universitet va grant <ArrowUpRight :size="16"/></RouterLink></div>
      <div class="mission-progress"><small>2027 maqsad bosqichlari</small><strong>{{goalPercent}}<small>%</small></strong><progress :value="overall.done" :max="overall.total" aria-label="2027-yilgi maqsadlar bosqichlari"></progress><span>{{overall.done}} / {{overall.total}} bosqich</span></div>
    </section>
    <section class="card now-card">
      <div class="card-heading"><span class="tile"><Clock :size="20"/></span><h2>Hozir va keyin</h2></div>
      <div class="now-slot"><small>Hozirgi reja</small><strong>{{current.active?.title||'Bo‘sh vaqt'}}</strong><span v-if="current.active">{{current.active.start}} – {{current.active.end}}</span></div>
      <div class="next-slot"><small>Keyingi mashg‘ulot</small><strong>{{current.next?.title||'Reja yo‘q'}}</strong><span v-if="current.next">{{current.next.start}}</span></div>
      <RouterLink :to="{path:'/kalendar',query:{view:'day',date:key}}" class="text-link">Kunlik jadval <ArrowUpRight :size="15"/></RouterLink>
    </section>
    <section class="card daily-summary">
      <div><small>Bugungi natija</small><strong>{{done}}<span> / {{total}}</span></strong><progress :value="done" :max="Math.max(1,total)" aria-label="Bugungi natija"></progress></div>
      <div><small>Ta’lim mashg‘ulotlari</small><strong>{{studyBlocks}}</strong><RouterLink class="text-link" to="/oqish">O‘qish <ArrowUpRight :size="13"/></RouterLink></div>
      <div><small>Bugungi ish</small><strong class="figure">{{now.getDay()===0?'Dam olish':planner.work.time||'Belgilanmagan'}}</strong><RouterLink class="text-link" to="/ish">Ish faoliyati <ArrowUpRight :size="13"/></RouterLink></div>
    </section>
    <div class="dashboard-column left-column">
    <section class="card today-tasks">
      <div class="card-heading"><span class="tile"><ListChecks :size="19"/></span><h2>Bugungi vazifalar</h2><small class="count">{{taskDone}} / {{tasks.length}}</small></div>
      <PlanList :key="store.owner+taskGroup" :group="taskGroup" label="Yangi vazifa" empty="Soatbay rejaga qo‘shimcha vazifa yozing." editable/>
    </section>
    <section class="card study-card">
      <div class="card-heading"><span class="tile"><GraduationCap :size="19"/></span><h2>Ta’lim va rivojlanish</h2><RouterLink class="corner" to="/oqish" aria-label="O‘qish bo‘limi"><ArrowUpRight :size="17"/></RouterLink></div>
      <p class="muted">{{courseCount}} ta saqlangan kurs · bosqichlar bo‘yicha rivojlanish</p>
      <GoalCards :ids="['english','math','career','finance']" compact/>
    </section>
    <Composer class="quick-note"/>
    </div>
    <div class="dashboard-column right-column">
    <section class="card today-agenda">
      <div class="card-heading"><span class="tile"><CalendarDays :size="19"/></span><h2>Bugungi soatbay reja</h2><small class="count">{{daily.done}} / {{daily.total}}</small></div>
      <RoutineTimeline :date="now" :limit="5" :upcoming="true" :key="store.owner+key"/>
      <RouterLink :to="{path:'/kalendar',query:{view:'day',date:key}}" class="text-link">To‘liq kun tartibi <ArrowUpRight :size="15"/></RouterLink>
    </section>
    <section class="card week-card">
      <div class="card-heading"><span class="tile"><Activity :size="19"/></span><h2>Haftalik bajarilish</h2></div>
      <strong class="week-total">{{weekDone}} <small>ta bajarilgan band</small></strong>
      <div class="week-bars" role="img" :aria-label="bars.map(b=>b.key+' '+b.done+'/'+b.total).join(', ')"><div v-for="b in bars" :key="b.key"><span>{{b.percent}}%</span><div class="bar-track"><div :style="{height:b.percent+'%'}"></div></div><small>{{b.day}}</small></div></div>
      <RouterLink class="text-link" to="/hisobotlar">Hisobotlar <ArrowUpRight :size="15"/></RouterLink>
    </section>
    </div>
  </div>
</template>
<style scoped>
.dashboard-life{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:var(--gap);align-items:start}.dashboard-life>.card,.dashboard-column>.card{padding:var(--pad)}.dashboard-column{grid-column:span 6;display:grid;gap:var(--gap);min-width:0;align-content:start}.mission,.now-card{align-self:stretch}
.mission{grid-column:span 8;display:flex;justify-content:space-between;align-items:center;gap:22px;background:#103e30;color:#fff;padding:clamp(20px,3vw,34px);border-radius:var(--radius);position:relative;overflow:hidden;min-height:200px}.mission-year{display:flex;align-items:center;gap:7px;color:#b8ead5;font-size:13px;font-weight:600}.mission h2{font-size:clamp(35px,4vw,58px);letter-spacing:-.055em;margin:10px 0 5px;line-height:1.1}.mission p{font-size:14px;color:#d2eae0;max-width:420px}.mission-link{display:inline-flex;align-items:center;gap:6px;background:#d1f5e4;color:#103e30;font-size:13px;font-weight:650;padding:10px 13px;margin-top:18px;border-radius:8px}.mission-progress{min-width:126px;width:30%;display:grid;gap:7px;border-left:1px solid #ffffff38;padding-left:18px}.mission-progress>small,.mission-progress span{color:#b8ead5;font-size:11px}.mission-progress strong{font-size:36px;font-weight:700;line-height:1.2}.mission-progress strong small{font-size:19px}.mission progress,.daily-summary progress{width:100%;height:8px;appearance:none;border:0;border-radius:8px;overflow:hidden;background:#ffffff25}.mission progress::-webkit-progress-bar{background:#ffffff25}.mission progress::-webkit-progress-value{background:#83e2b5}.mission progress::-moz-progress-bar{background:#83e2b5}.now-card{grid-column:span 4;min-height:200px}.now-slot,.next-slot{display:grid;gap:3px;margin-top:12px}.now-slot{padding:11px;background:var(--tint);border-radius:9px;border-left:3px solid var(--primary)}.now-slot strong,.next-slot strong{font-size:14px}.now-slot small,.next-slot small,.now-slot span,.next-slot span{font-size:11px;color:var(--muted)}.next-slot{grid-template-columns:minmax(0,1fr) auto}.next-slot small{grid-column:1/-1}.next-slot strong{min-width:0}.daily-summary{grid-column:1/-1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}.daily-summary>div{display:grid;align-content:start;gap:4px;min-width:0}.daily-summary>div+div{border-left:1px solid var(--border);padding-left:16px}.daily-summary small{color:var(--muted);font-size:12px}.daily-summary strong{font-size:clamp(20px,2vw,29px);font-weight:700;line-height:1.3;overflow-wrap:anywhere}.daily-summary strong span{font-size:14px;color:var(--muted)}.daily-summary progress{height:5px;max-width:160px;background:var(--border)}.daily-summary progress::-webkit-progress-bar{background:var(--border)}.daily-summary progress::-webkit-progress-value{background:var(--primary)}.daily-summary progress::-moz-progress-bar{background:var(--primary)}.daily-summary .figure,.daily-summary .text-link{margin:0}.today-tasks,.today-agenda,.study-card,.week-card,.quick-note{grid-column:span 6}.study-card .goal-grid{margin-top:12px}.week-total{display:block;margin-top:18px;font-size:28px}.week-total small{font-size:12px;font-weight:400;color:var(--muted)}.week-bars{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px;height:140px;margin-top:10px}.week-bars>div{display:grid;grid-template-rows:auto 1fr auto;gap:5px;justify-items:center;min-width:0}.week-bars small,.week-bars span{font-size:10px;color:var(--muted)}.bar-track{height:100%;width:min(25px,100%);background:var(--canvas);border-radius:6px;display:flex;align-items:end;overflow:hidden}.bar-track div{background:var(--primary);border-radius:6px;width:100%}.today-tasks .muted{margin-top:12px}
@media(max-width:1120px){.mission,.now-card{grid-column:1/-1}.now-card{min-height:0}.today-tasks,.today-agenda,.study-card,.week-card,.quick-note{grid-column:span 6}}
@media(max-width:760px){.dashboard-life{grid-template-columns:minmax(0,1fr);gap:12px}.dashboard-life>*{grid-column:1!important}.dashboard-column{display:contents}.dashboard-column>*{grid-column:1}.mission{order:1}.daily-summary{order:2}.now-card{order:3}.today-tasks{order:4}.today-agenda{order:5}.study-card{order:6}.week-card{order:7}.quick-note{order:8}.mission{gap:12px;min-height:0;padding:19px}.mission h2{font-size:36px}.mission p{font-size:12px}.mission-progress{min-width:105px;padding-left:12px;width:35%}.mission-progress strong{font-size:27px}.mission-link{font-size:11px;padding:9px}.daily-summary{gap:9px;padding:13px!important}.daily-summary>div+div{padding-left:9px}.daily-summary small{font-size:10px}.daily-summary strong{font-size:19px}.daily-summary .text-link{font-size:11px}.daily-summary .figure{font-size:15px}.now-card{padding:16px}.week-bars{height:112px}}
</style>
