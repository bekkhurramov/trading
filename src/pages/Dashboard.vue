<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import {ListChecks, CalendarDays, BriefcaseBusiness, GraduationCap, Target, ArrowUpRight, Activity} from '@lucide/vue'
import {weekday} from '../services/calendar'
import Composer from '../components/Composer.vue'
import ProfileCard from '../components/ProfileCard.vue'
import PlanList from '../components/PlanList.vue'
import {useJournal} from '../stores/journal'
import {usePlanner,dateKey} from '../stores/planner'
const store=useJournal(), planner=usePlanner(), now=ref(new Date()), span=ref(7)
let timer:ReturnType<typeof setInterval>
onMounted(()=>timer=setInterval(()=>now.value=new Date(),60000))
onUnmounted(()=>clearInterval(timer))
const taskGroup=computed(()=>'tasks.'+dateKey(now.value))
const courses=computed(()=>store.documents.filter(d=>d.kind==='course'&&!d.content.deleted))
const goals=computed(()=>planner.items('goal').filter(g=>!g.done))
const bars=computed(()=>Array.from({length:span.value},(_,i)=>{const d=new Date(now.value);d.setDate(d.getDate()-span.value+1+i);return {label:weekday(d,true),date:dateKey(d),value:store.entries.filter(e=>dateKey(new Date(e.created_at))===dateKey(d)).length}}))
const max=computed(()=>Math.max(2,...bars.value.map(b=>b.value)))
</script>
<template><ProfileCard :now="now"/>
<div class="bento">
<section class="card wide"><div class="card-heading"><span class="tile"><ListChecks :size="19"/></span><h2>Bugungi vazifalar</h2><small class="count">{{planner.items(taskGroup).filter(t=>t.done).length}} / {{planner.items(taskGroup).length}}</small></div><PlanList :key="store.owner" :group="taskGroup" label="Yangi vazifa" empty="Bugun bajaradigan birinchi vazifangizni kiriting."/></section>
<section class="card wide"><div class="card-heading"><span class="tile violet"><CalendarDays :size="19"/></span><h2>Bugungi kun tartibi</h2><RouterLink class="corner" to="/kalendar" aria-label="Kun tartibini sozlash"><ArrowUpRight :size="17"/></RouterLink></div><ul class="timeline"><li v-for="r in planner.todaySchedule" :key="r.id"><span>{{r.label}}</span><b>{{r.time}}</b></li></ul><RouterLink v-if="!planner.todaySchedule.length" class="text-link" to="/kalendar">Vaqt belgilang →</RouterLink></section>
<section class="card third"><div class="card-heading"><span class="tile amber"><BriefcaseBusiness :size="18"/></span><h2>Ish faoliyati</h2></div><strong class="figure">{{planner.work.time || 'Vaqt belgilanmagan'}}</strong><p class="muted">{{planner.work.label}}</p><RouterLink class="text-link" to="/ish">Ish faoliyatim <ArrowUpRight :size="14"/></RouterLink></section>
<section class="card third"><div class="card-heading"><span class="tile green"><GraduationCap :size="19"/></span><h2>Ta’lim jarayoni</h2></div><strong class="figure">{{courses.length}} <small>kurs</small></strong><p class="muted">{{courses[0]?.content.title || (store.studies.length ? store.studies.length+' ta o‘quv qaydi':'Kurs qo‘shib, darslarni belgilang.')}}</p><RouterLink class="text-link" to="/oqish">Mening o‘qishim <ArrowUpRight :size="14"/></RouterLink></section>
<section class="card third"><div class="card-heading"><span class="tile violet"><Target :size="18"/></span><h2>Faol maqsadlar</h2></div><strong class="figure">{{goals.length}} <small>maqsad</small></strong><p class="muted">{{goals[0]?.title || 'Birinchi maqsadingizni belgilang.'}}</p><RouterLink class="text-link" to="/maqsadlar">Maqsadlar <ArrowUpRight :size="14"/></RouterLink></section>
<Composer class="wide"/>
<section class="card wide"><div class="card-heading"><span class="tile green"><Activity :size="18"/></span><h2>Haftalik faollik</h2><select v-model.number="span" class="count" aria-label="Faollik davri"><option :value="7">7 kun</option><option :value="14">14 kun</option></select></div><div class="histogram" role="img" :aria-label="bars.map(b=>b.date+' '+b.value+' yozuv').join(', ')"><div v-for="(b,i) in bars" :key="b.date" :title="b.date+' · '+b.value"><b>{{b.value}}</b><i :style="{height:(b.value/max*48)+'px'}"></i><small>{{span===7||i%2===0?b.label:''}}</small></div></div><RouterLink class="text-link" to="/kundalik">{{bars.some(b=>b.value)?'Kundalikni ochish':'Birinchi yozuvni kiriting'}} <ArrowUpRight :size="14"/></RouterLink></section>
</div></template>

