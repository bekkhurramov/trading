<script setup lang="ts">
import {computed} from 'vue'
import {GraduationCap,FileText,CalendarDays} from '@lucide/vue'
import {useJournal} from '../stores/journal'
import {usePlanner} from '../stores/planner'
import GoalCards from './GoalCards.vue'
import PlanList from './PlanList.vue'
const store=useJournal(),planner=usePlanner()
const applications=computed(()=>planner.items('university'))
</script>
<template>
  <section class="grant-hero"><div><p>2027 · Moliya yo‘nalishi</p><h2>To‘liq grantga tayyorgarlik</h2><p>Universitet tanlash, rasmiy talablarni tekshirish va hujjatlarni tayyorlash.</p></div><GraduationCap :size="54"/></section>
  <GoalCards :ids="['diploma','applications','grant']" class="grant-goals"/>
  <div class="grant-grid">
    <section class="card section"><div class="card-heading"><span class="tile"><GraduationCap :size="20"/></span><h2>Universitetlar va arizalar</h2><small class="count">{{applications.length}}</small></div><PlanList :key="store.owner" group="university" label="Universitet nomi va ariza holati" empty="O‘zingiz tekshirgan universitetlarni qo‘shing." editable/></section>
    <section class="card section"><div class="card-heading"><span class="tile"><FileText :size="20"/></span><h2>Hujjatlar ro‘yxati</h2></div><PlanList :key="store.owner" group="grant-docs" label="Yangi hujjat" empty="Rasmiy talablar asosida hujjatlarni kiriting." editable/></section>
    <section class="card section"><div class="card-heading"><span class="tile"><CalendarDays :size="20"/></span><h2>Ariza muddatlari</h2></div><p>Tekshirilgan sanani kalendarda tanlab, ariza vazifasini kiriting.</p><RouterLink to="/kalendar" class="text-link">Kalendarni ochish</RouterLink></section>
  </div>
</template>
<style scoped>
.grant-hero{display:flex;justify-content:space-between;align-items:center;gap:15px;background:#0d392c;color:#fff;padding:26px;border-radius:var(--radius);margin-bottom:var(--gap)}.grant-hero h2{font-size:clamp(21px,2vw,30px);margin:6px 0}.grant-hero p{font-size:13px;color:#c2e9db}.grant-hero svg{color:#78dbb1}.grant-goals{margin-bottom:var(--gap);grid-template-columns:repeat(3,minmax(0,1fr))}.grant-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--gap)}.grant-grid .section{margin:0;max-width:none}@media(max-width:1000px){.grant-goals,.grant-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:650px){.grant-goals,.grant-grid{grid-template-columns:1fr}.grant-hero svg{width:42px}}
</style>
