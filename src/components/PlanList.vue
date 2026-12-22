<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Plus } from '@lucide/vue'
import { useJournal } from '../stores/journal'
import { usePlanner } from '../stores/planner'
const props = defineProps<{ group:string, label:string, empty:string }>()
const journal=useJournal(), planner = usePlanner(), title = ref('')
const items = computed(()=>planner.items(props.group))
watch(()=>props.group,()=>title.value='')
const adding=ref(false)
async function add(){
  if(adding.value)return
  const submitted=title.value
  adding.value=true
  try {if(await planner.add(props.group,submitted) && title.value===submitted) title.value=''}
  finally {adding.value=false}
}
</script>
<template>
<p class="muted" v-if="!items.length">{{empty}}</p>
<label class="task-line" v-for="item in items" :key="item.id"><input type="checkbox" :checked="item.done" @change="planner.set(item.id,(item.done?'0':'1')+item.title)"><span>{{item.title}}</span></label>
<form class="inline-add" @submit.prevent="add"><input v-model="title" :aria-label="label" :placeholder="label" maxlength="180" required><button class="icon" :aria-label="label+' qo‘shish'" :disabled="!journal.ready || !journal.loaded || adding || !title.trim()"><Plus :size="17"/></button></form>
</template>
