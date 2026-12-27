<script setup lang="ts">
import {computed} from 'vue'
import {useRoute} from 'vue-router'
import {ArrowUpRight,Target,Activity,CalendarDays} from '@lucide/vue'
import {pages,personalPages} from '../navigation'
import {useJournal} from '../stores/journal'
import {usePlanner} from '../stores/planner'
import {addDays,dateKey,weekday,displayDate} from '../services/calendar'
import {routineProgress,overallGoals} from '../services/lifePlan'
import CalendarWorkspace from '../components/CalendarWorkspace.vue'
import GrantWorkspace from '../components/GrantWorkspace.vue'
import GoalCards from '../components/GoalCards.vue'
import PlanList from '../components/PlanList.vue'
const route=useRoute(),store=useJournal(),planner=usePlanner()
const page=computed(()=>pages.find(p=>p.path===route.name) ?? pages.find(p=>p.path===route.path) ?? pages[0])
const activeDays=computed(()=>new Set(store.entries.map(e=>new Date(e.created_at).toDateString())).size)
const wordCount=computed(()=>store.entries.reduce((total,e)=>total+(e.body.match(/\S+/gu)?.length??0),0))
const today=new Date()
const week=computed(()=>Array.from({length:7},(_,i)=>{
  const date=addDays(today,i-6),r=routineProgress(date,planner.fields),tasks=planner.items('tasks.'+dateKey(date))
  const total=r.total+tasks.length,done=r.done+tasks.filter(t=>t.done).length
  return {date,key:dateKey(date),total,done,percent:total?Math.round(done/total*100):0}
}))
const weekTotal=computed(()=>week.value.reduce((n,d)=>n+d.total,0))
const weekDone=computed(()=>week.value.reduce((n,d)=>n+d.done,0))
const overall=computed(()=>overallGoals(planner.fields))
const planGroup=computed(()=>page.value.path==='/loyihalar'?'projects':'section.'+page.value.path.slice(1))
const planLabel=computed(()=>page.value.path==='/loyihalar'?'Yangi loyiha yoki bosqich':'Yangi reja yoki qayd')
</script>
<template>
  <div class="page-intro"><h1>{{page.title}}</h1></div>
  <CalendarWorkspace v-if="page.path==='/kalendar'"/>
  <GrantWorkspace v-else-if="page.path==='/universitet'"/>
  <template v-else-if="page.path==='/maqsadlar'">
    <section class="card section-overview"><div><div class="card-heading"><span class="tile"><Target :size="20"/></span><h2>2027-yil maqsadlari</h2></div><p class="muted">Bajarilgan bosqichlar: {{overall.done}} / {{overall.total}}</p></div><strong class="overview-number">{{Math.round(100*overall.done/overall.total)}}%</strong></section>
    <GoalCards/>
    <section class="card section personal-plans"><h2>Shaxsiy qo‘shimcha maqsadlar</h2><PlanList :key="store.owner" group="goal" label="Yangi maqsad" empty="Qo‘shimcha maqsadingizni kiriting." editable/></section>
  </template>
  <template v-else-if="page.path==='/hayot'">
    <section class="card section-overview"><div><div class="card-heading"><span class="tile"><CalendarDays :size="20"/></span><h2>Shaxsiy hayot va ish</h2></div><p class="muted">Barcha yordamchi bo‘limlar bir joyda.</p></div><RouterLink class="text-link" to="/kalendar">Kun tartibi <ArrowUpRight :size="15"/></RouterLink></section>
    <div class="hub-grid"><RouterLink v-for="p in personalPages" :key="p.path" :to="p.path" class="card hub-link"><span class="tile"><component :is="p.icon" :size="20"/></span><div><h2>{{p.title}}</h2><p>{{p.hint}}</p></div><ArrowUpRight :size="16"/></RouterLink></div>
  </template>
  <template v-else-if="page.path==='/hisobotlar'">
    <section class="card section-overview"><div><div class="card-heading"><span class="tile"><Activity :size="20"/></span><h2>So‘nggi 7 kun</h2></div><p class="muted">{{weekDone}} / {{weekTotal}} ta reja bandi bajarilgan</p></div><strong class="overview-number">{{weekTotal?Math.round(weekDone/weekTotal*100):0}}%</strong></section>
    <section class="card section report-section"><div v-for="d in week" :key="d.key" class="report-row"><div><strong>{{weekday(d.date)}}</strong><small>{{displayDate(d.date)}}</small></div><progress :value="d.done" :max="Math.max(1,d.total)" :aria-label="displayDate(d.date)+' bajarilish'"></progress><span>{{d.done}} / {{d.total}}</span><RouterLink class="text-link" :to="{path:'/kalendar',query:{date:d.key,view:'day'}}">Kun <ArrowUpRight :size="14"/></RouterLink></div></section>
    <section class="card section report-section"><h2>Kundalik hisoboti</h2><p>{{store.entries.length}} ta yozuv · {{activeDays}} faol kun · {{wordCount}} ta so‘z</p><RouterLink v-for="entry in store.entries.slice(0,3)" :key="entry.id" class="text-link" :to="{path:'/kundalik',query:{edit:entry.id}}">{{entry.body.slice(0,100)||'Kundalik yozuvi'}}</RouterLink><RouterLink v-if="!store.entries.length" class="text-link" to="/kundalik">Kundalikni ochish <ArrowUpRight :size="15"/></RouterLink></section>
  </template>
  <template v-else>
    <section v-if="page.path==='/ish'" class="card section-overview"><div><h2>Saqlangan ish jadvali</h2><strong class="overview-number">{{planner.work.time||'Belgilanmagan'}}</strong></div><RouterLink to="/kalendar" class="text-link">Rejani sozlash <ArrowUpRight :size="15"/></RouterLink></section>
    <section class="card section personal-plans"><div class="card-heading"><span class="tile"><component :is="page.icon" :size="20"/></span><h2>{{page.path==='/loyihalar'?'Loyiha rejalari':'Shaxsiy reja'}}</h2></div><p v-if="page.hint">{{page.hint}}</p><PlanList :key="store.owner+planGroup" :group="planGroup" :label="planLabel" empty="Birinchi bandni qo‘shing." editable/>
      <RouterLink v-if="page.path==='/moliyaviy-talim'" to="/bilimlar" class="text-link">Bilimlar bazasi <ArrowUpRight :size="15"/></RouterLink>
      <RouterLink v-else-if="page.path!=='/loyihalar'" to="/kalendar" class="text-link">Kalendar <ArrowUpRight :size="15"/></RouterLink>
    </section>
  </template>
</template>
<style scoped>
.section-overview{padding:var(--pad);margin-bottom:var(--gap);display:flex;align-items:center;justify-content:space-between;gap:16px}.overview-number{font-size:clamp(25px,3vw,38px);color:var(--accent);font-weight:700;white-space:normal}.personal-plans,.report-section{margin-top:var(--gap);max-width:none}.hub-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--gap)}.hub-link{padding:var(--pad);display:flex;gap:12px;align-items:center}.hub-link:hover{border-color:var(--primary);background:var(--tint)}.hub-link div{flex:1;min-width:0}.hub-link p{font-size:13px;color:var(--muted);margin-top:4px}.hub-link>svg{color:var(--muted)}.report-row{display:grid;grid-template-columns:minmax(80px,1fr) minmax(70px,2fr) auto auto;gap:12px;align-items:center;padding:12px 0;font-size:13px}.report-row+.report-row{border-top:1px solid var(--border)}.report-row small{display:block;color:var(--muted);font-size:10px}.report-row progress{width:100%;height:8px;accent-color:var(--primary)}.report-row .text-link{margin:0}@media(max-width:650px){.hub-grid{grid-template-columns:1fr}.report-row{gap:7px;font-size:11px}.report-row .text-link{font-size:11px}.section-overview{flex-wrap:wrap}}
</style>
