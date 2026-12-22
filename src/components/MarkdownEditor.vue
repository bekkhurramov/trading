<script setup lang="ts">
import {computed, nextTick, ref} from 'vue'
import MarkdownIt from 'markdown-it'
import {Bold,Italic,List,ListOrdered,Table2,Link2,Eye,Pencil} from '@lucide/vue'
const props=defineProps<{modelValue:string}>()
const emit=defineEmits<{ 'update:modelValue':[value:string] }>()
const input=ref<HTMLTextAreaElement>(), preview=ref(false)
const md=new MarkdownIt({html:false,typographer:false,linkify:false,breaks:true}).disable('image')
const rendered=computed(()=>md.render(props.modelValue))
const actions=[
  {name:'Qalin',icon:Bold,before:'**',after:'**'}, {name:'Kursiv',icon:Italic,before:'_',after:'_'},
  {name:'Ro‘yxat',icon:List,before:'\n- ',after:''},{name:'Raqamli ro‘yxat',icon:ListOrdered,before:'\n1. ',after:''},
  {name:'Jadval',icon:Table2,before:'\n| Ustun 1 | Ustun 2 |\n| --- | --- |\n| ',after:' |  |\n'},
  {name:'Havola',icon:Link2,before:'[',after:'](https://)'}
]
async function insert(before:string,after:string){
  const area=input.value
  if(!area)return
  const {selectionStart:start,selectionEnd:end,value}=area
  emit('update:modelValue',value.slice(0,start)+before+value.slice(start,end)+after+value.slice(end))
  await nextTick();area.focus();area.setSelectionRange(start+before.length,end+before.length)
}
</script>
<template><div class="markdown-box"><div class="format-bar">
<button v-for="a in actions" :key="a.name" :aria-label="a.name" :title="a.name" :disabled="preview" @mousedown.prevent @click="insert(a.before,a.after)"><component :is="a.icon" :size="16"/></button>
<button class="view-toggle" @click="preview=!preview"><component :is="preview?Pencil:Eye" :size="15"/>{{preview?'Yozish':'Ko‘rib chiqish'}}</button></div>
<div v-if="preview" class="markdown-output" v-html="rendered"></div>
<textarea v-else ref="input" aria-label="Asosiy matn" :value="modelValue" rows="7" spellcheck="false" autocorrect="off" autocapitalize="off" @input="emit('update:modelValue',($event.target as HTMLTextAreaElement).value)"></textarea></div></template>
