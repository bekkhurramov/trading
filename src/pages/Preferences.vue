<script setup lang="ts">
import {ref} from 'vue'
import {Cloud,HardDrive} from '@lucide/vue'
import BackupTools from '../components/BackupTools.vue'
import {cloud} from '../services/supabase'
import {useJournal} from '../stores/journal'
const store=useJournal(),email=ref(''),password=ref(''),register=ref(false),working=ref(false),message=ref('')
const moving=ref(false)
async function transfer(){
 if(moving.value)return
 moving.value=true
 try{await store.importGuest()}finally{moving.value=false}
}
async function auth(){
 if(!cloud||working.value||!store.ready)return
 if(store.owner!=='guest' && (store.dirty||store.pending||store.busy||store.syncing) &&
    !confirm('Sinxronlash tugamagan. Yozuvlar shu qurilmada qoladi. Hisobdan chiqasizmi?'))return
 working.value=true;message.value=''
 try{
 const credentials={email:email.value.trim(),password:password.value}
 const result=store.owner!=='guest'?await cloud.auth.signOut({scope:'local'}):register.value?await cloud.auth.signUp(credentials):await cloud.auth.signInWithPassword(credentials)
 if(result.error)throw result.error
 if(register.value && !store.email)message.value='Tasdiqlash xatini tekshiring.'
 password.value=''
 }catch{message.value='Amal bajarilmadi. Internet ulanishi va kirish ma’lumotlarini tekshiring.'}finally{working.value=false}
}
</script><template><div class="page-intro"><h1>Sozlamalar</h1></div><section class="card section"><div class="card-heading"><HardDrive :size="20"/><h2>Saqlash joyi</h2></div><p>{{store.owner==='guest'?'Yozuvlar shu brauzerda avtomatik saqlanadi.':'Hisob yozuvlari shu qurilma va Supabase bazasida saqlanadi.'}}</p><p v-if="(store.available + store.guestCount)">Bu qurilmada {{(store.available + store.guestCount)}} ta mahalliy yozuv bor.</p><button v-if="(store.available + store.guestCount)" class="primary" :disabled="moving" @click="transfer">Yozuvlarni {{store.email}} hisobiga ko‘chirish</button><button v-if="store.email" class="primary" :disabled="store.busy" @click="store.sync(); store.synchronize()">{{store.busy?'Sinxronlanmoqda…':'Sinxronlash'}}</button><p v-if="store.failure" role="alert">{{store.failure}}</p><BackupTools/></section><section class="card section"><div class="card-heading"><Cloud :size="20"/><h2>Supabase hisobi</h2></div><p v-if="!cloud">Supabase ulanmagan. Ulanish uchun loyiha URL manzili va ochiq kalit kerak.</p><form v-else class="auth" @submit.prevent="auth"><p v-if="store.email">{{store.email}}</p><template v-else><label>E-mail<input v-model="email" type="email" autocomplete="email" required></label><label>Parol<input v-model="password" type="password" :autocomplete="register?'new-password':'current-password'" :minlength="register?8:1" required></label></template><button class="primary" :disabled="working||!store.ready">{{working?'Kutilmoqda…':store.email?'Hisobdan chiqish':register?'Ro‘yxatdan o‘tish':'Kirish'}}</button><button v-if="!store.email" type="button" @click="register=!register">{{register?'Mavjud hisobga kirish':'Yangi hisob ochish'}}</button><p role="status">{{message}}</p></form></section></template>
