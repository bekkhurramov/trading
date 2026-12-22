<script setup lang="ts">
import {computed} from 'vue'
import {useRoute} from 'vue-router'
import {ArrowUpRight} from '@lucide/vue'
import {pages} from '../navigation'
import {useJournal} from '../stores/journal'
import {usePlanner} from '../stores/planner'
import {monthYear} from '../services/calendar'
import PlanList from '../components/PlanList.vue'
const route=useRoute(), store=useJournal(), planner=usePlanner()
const page=computed(()=>pages.find(p=>p.path===route.path)!)
const month=new Date(), first=new Date(month.getFullYear(),month.getMonth(),1)
const offset=(first.getDay()+6)%7, count=new Date(month.getFullYear(),month.getMonth()+1,0).getDate()
const activeDays=computed(()=>new Set(store.entries.map(e=>new Date(e.created_at).toDateString())).size)
const wordCount=computed(()=>store.entries.reduce((total,e)=>total+(e.body.match(/\S+/gu)?.length ?? 0),0))
const action=computed(()=>['/ish','/salomatlik','/sport','/ibodat','/odatlar'].includes(route.path)?pages[1]:pages.find(p=>p.path===(route.path==='/moliyaviy-talim'?'/bilimlar':'/kundalik'))!)
</script>
<template><div class="page-intro"><h1>{{page.title}}</h1></div>
<div v-if="page.path==='/kalendar'" class="calendar-layout">
<section class="card section"><h2>Kun tartibi shabloni</h2><p>{{store.owner==='guest'?'Vaqtlar ushbu qurilmada saqlanadi.':'Vaqtlar hisobingiz bilan sinxronlanadi.'}}</p>
<label class="schedule-field">Ish mavsumi<select :disabled="!store.ready || !store.loaded" :value="planner.fields.season || 'work'" @change="planner.set('season',($event.target as HTMLSelectElement).value)"><option value="work">Oddiy</option><option value="summer">Yozgi</option></select></label>
<label v-for="row in planner.schedule" :key="row.id" class="schedule-field">{{row.label}}<input :disabled="!store.ready || !store.loaded" :value="row.time" placeholder="Vaqt belgilang" maxlength="40" @change="planner.set(row.id,($event.target as HTMLInputElement).value.trim())"></label></section>
<section class="card section"><h2>{{monthYear(month)}}</h2><div class="calendar"><b v-for="d in ['Du','Se','Ch','Pa','Ju','Sh','Ya']" :key="d">{{d}}</b><span v-for="n in offset" :key="'s'+n"></span><span v-for="n in count" :key="n" :class="{today:n===month.getDate()}">{{n}}</span></div></section></div>
<section v-else class="card section"><div class="card-heading"><span class="tile"><component :is="page.icon" :size="20"/></span><h2>{{page.path==='/hisobotlar'?'Kundalik hisoboti':page.path==='/maqsadlar'?'Maqsadlar ro‘yxati':page.title}}</h2></div>
<PlanList v-if="page.path==='/maqsadlar'" :key="store.owner" group="goal" label="Yangi maqsad" empty="Birinchi maqsadingizni kiriting."/>
<template v-else-if="page.path==='/hisobotlar'"><p>Jami yozuvlar soni: {{store.entries.length}} · {{activeDays}} faol kun · {{wordCount}} ta so‘z</p>
<h2 class="report-heading">So‘nggi yozuvlar</h2><RouterLink v-for="entry in store.entries.slice(0,3)" :key="entry.id" class="text-link" :to="{path:'/kundalik',query:{edit:entry.id}}">{{entry.body.slice(0,100) || 'Kundalik yozuvi'}}</RouterLink>
<RouterLink v-if="!store.entries.length" class="text-link" to="/kundalik">Birinchi yozuvni kiriting <ArrowUpRight :size="15"/></RouterLink></template>
<template v-else><p>{{page.hint}}</p><RouterLink class="text-link" :to="action.path">{{action.title}} <ArrowUpRight :size="15"/></RouterLink></template></section></template>

