<script setup lang="ts">
import {ref,watch} from 'vue'
import {Feather, ArrowUpRight, Check} from '@lucide/vue'
import {useJournal} from '../stores/journal'
const props=withDefaults(defineProps<{kind?:'journal'|'study'}>(),{kind:'journal'})
const store=useJournal(), saved=ref(false)
watch(()=>[store.owner,props.kind],()=>saved.value=false)
function input(e:Event){saved.value=false;store.edit((e.target as HTMLTextAreaElement).value,props.kind)}
function submit(){saved.value=store.save(props.kind)}
</script>
<template><form class="card compose" @submit.prevent="submit"><div class="card-heading"><span class="tile purple"><Feather :size="19"/></span><h2>{{kind==='study'?'O‘quv qaydi':'Tezkor qayd'}}</h2></div>
<label class="sr-only" for="note">Qayd matni</label><textarea spellcheck="false" autocorrect="off" autocapitalize="off" id="note" :value="store.drafts[kind]" placeholder="Bugun nimalarni o‘rgandingiz?" maxlength="10000" :disabled="!store.ready" @input="input"></textarea>
<div class="compose-foot"><small aria-live="polite">{{saved?'Yozuv saqlandi':store.failed[kind]?'Saqlanmadi':store.drafts[kind]?'Qoralama saqlandi':kind==='study'?'O‘quv yozuvlariga':'Shaxsiy kundalikka'}}</small><button class="primary" :disabled="!store.ready || !store.drafts[kind].trim()">Saqlash <component :is="saved?Check:ArrowUpRight" :size="15"/></button></div></form></template>
