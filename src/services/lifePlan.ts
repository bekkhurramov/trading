import {dateKey,addDays} from './calendar'

export type PlanMode = 'standard'|'summer'|'sunday'
export type Category = 'routine'|'work'|'english'|'math'|'development'|'university'|'prayer'|'rest'
export type Slot = {id:string; title:string; start:string; end:string; category:Category}
export const categories:Record<Category,{label:string;color:string}> = {
  routine:{label:'Kun tartibi',color:'#64748b'},work:{label:'Ish',color:'#4388ef'},
  english:{label:'Ingliz tili',color:'#25a778'},math:{label:'Matematika',color:'#9364d8'},
  development:{label:'Dasturlash',color:'#d89734'},university:{label:'Ta’lim va grant',color:'#2097ad'},
  prayer:{label:'Ibodat',color:'#7c9765'},rest:{label:'Dam olish',color:'#87909d'}
}
const slot=(id:string,title:string,start:string,end:string,category:Category):Slot=>({id,title,start,end,category})
const morning=[
  slot('wake','Uyg‘onish','07:00','07:00','routine'),
  slot('morning','Yuz parvarishi va tayyorgarlik','07:00','07:15','routine'),
  slot('breakfast','Nonushta','07:15','07:25','routine'),
  slot('commute','Ishxonaga borish','07:25','08:00','routine'),
  slot('work-am','Dasturchilik va mentorlik','08:00','12:00','work'),
  slot('lunch','Tushlik, namoz va shaxsiy vaqt','12:00','14:00','prayer')
]
const evening=[
  slot('relax','Dam olish va shaxsiy vaqt','21:45','22:15','rest'),
  slot('review','Kun yakuni va ertangi reja','22:15','22:30','routine'),
  slot('care','Kechki parvarish','22:30','22:45','routine'),
  slot('sleep','Uyqu','22:45','07:00','rest')
]
export const templates:Record<PlanMode,Slot[]> = {
  standard:[...morning,
    slot('work-pm','Ish','14:00','16:00','work'),
    slot('home','Uyga qaytish va dam olish','16:00','17:00','rest'),
    slot('road','Yo‘l harakati nazariyasi','17:00','17:40','university'),
    slot('break','Tanaffus','17:40','18:00','rest'),
    slot('english','Ingliz tili','18:00','19:00','english'),
    slot('math','Matematika','19:00','19:45','math'),
    slot('dinner','Kechki ovqat va namoz','19:45','20:15','prayer'),
    slot('weekly','Haftalik mavzu','20:15','20:45','university'),
    slot('fullstack','Full Stack dasturlash','20:45','21:45','development'),
    ...evening],
  summer:[...morning,
    slot('work-pm','Ish','14:00','18:00','work'),
    slot('home','Uyga qaytish va dam olish','18:00','19:00','rest'),
    slot('english','Ingliz tili','19:00','19:40','english'),
    slot('math','Matematika','19:40','20:10','math'),
    slot('dinner','Kechki ovqat va namoz','20:10','20:40','prayer'),
    slot('weekly','Haftalik mavzu yoki yo‘l nazariyasi','20:40','21:10','university'),
    slot('fullstack','Full Stack dasturlash','21:10','21:45','development'),
    ...evening],
  sunday:[
    slot('wake','Uyg‘onish','07:00','07:00','routine'),
    slot('morning','Ertalabki tayyorgarlik','07:00','07:25','routine'),
    slot('rest-day','Dam olish, oila va do‘stlar','07:25','21:45','rest'),
    ...evening]
}
export const weeklySubjects=['Dam olish, oila va do‘stlar','Makroiqtisodiyot','Moliyaviy bozorlar nazariyasi','Universitet va grant','Xalqaro moliya','Motivatsion xat va hujjatlar','Haftalik takrorlash']
export const timeMinutes=(value:string)=>Number(value.slice(0,2))*60+Number(value.slice(3))
const validTime=(value:unknown):value is string=>typeof value==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)
export function validSlot(value:unknown):value is Slot{
  if(!value||typeof value!=='object')return false
  const s=value as Partial<Slot>
  return typeof s.id==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(s.id)&&typeof s.title==='string'&&s.title.trim().length>0&&s.title.length<=180&&validTime(s.start)&&validTime(s.end)&&typeof s.category==='string'&&Object.hasOwn(categories,s.category)
}
export function templateError(slots:Slot[]){
  if(slots.length>40||!slots.every(validSlot)||new Set(slots.map(s=>s.id)).size!==slots.length)return 'Nom, vaqt va kategoriyani tekshiring.'
  const ranges=slots.flatMap(s=>{
    const a=timeMinutes(s.start),b=timeMinutes(s.end)
    return a===b?[]:b>a?[[a,b]]:[[a,1440],[0,b]]
  }).sort((a,b)=>a[0]-b[0])
  if(ranges.some((r,i)=>i>0&&r[0]<ranges[i-1][1]))return 'Vaqtlar bir-biriga ustma-ust tushmasligi kerak.'
  return ''
}
export const templateKey=(mode:PlanMode)=>'routine.template.'+mode
export function readTemplate(mode:PlanMode,fields:Record<string,string>):Slot[]{
  try{
    const cached=JSON.parse(fields[templateKey(mode)]??'null')
    if(Array.isArray(cached)&&!templateError(cached))return cached.map(s=>({...s}))
  }catch{/* invalid template never replaces the built-in plan */}
  return templates[mode].map(s=>({...s}))
}
export function modeFor(date:Date,fields:Record<string,string>):PlanMode{
  return date.getDay()===0?'sunday':fields.season==='summer'?'summer':'standard'
}
export function weeklySubject(date:Date,fields:Record<string,string>){
  return fields['routine.subject.'+date.getDay()]?.trim()||weeklySubjects[date.getDay()]
}
export function scheduleFor(date:Date,fields:Record<string,string>){
  const mode=modeFor(date,fields)
  return readTemplate(mode,fields).map(s=>s.id==='weekly'&&(s.title==='Haftalik mavzu'||s.title==='Haftalik mavzu yoki yo‘l nazariyasi')?{...s,title:weeklySubject(date,fields)+(mode==='summer'?' / Yo‘l nazariyasi':'')}:s).sort((a,b)=>a.start.localeCompare(b.start))
}
export const completionKey=(date:Date,id:string)=>'routine.done.'+dateKey(date)+'.'+id
export function routineProgress(date:Date,fields:Record<string,string>){
  const slots=scheduleFor(date,fields)
  return {total:slots.length,done:slots.filter(s=>fields[completionKey(date,s.id)]==='1').length}
}
// A sleep block spanning midnight belongs to the day on which it started.
export function activeAndNext(now:Date,fields:Record<string,string>){
  const mins=now.getHours()*60+now.getMinutes()
  const today=scheduleFor(now,fields), yesterday=scheduleFor(addDays(now,-1),fields)
  const active=today.find(s=>{
    const a=timeMinutes(s.start),b=timeMinutes(s.end)
    return a!==b&&mins>=a&&(b>a?mins<b:true)
  })??yesterday.find(s=>timeMinutes(s.end)<timeMinutes(s.start)&&mins<timeMinutes(s.end))
  const next=today.find(s=>timeMinutes(s.start)>mins)??scheduleFor(addDays(now,1),fields)[0]
  return {active,next}
}
export const goals2027=[
  {id:'english',title:'Ingliz tilini B2 darajasiga olib chiqish',category:'english',steps:['Boshlang‘ich darajani aniqlash','A2 mavzularini yakunlash','B1 mavzularini yakunlash','B2 darajasiga mos sinovdan o‘tish']},
  {id:'math',title:'Matematikani mustahkamlash',category:'math',steps:['Boshlang‘ich mavzularni takrorlash','Algebra va tenglamalar','Funksiyalar va grafiklar','Imtihon uslubidagi sinovlar']},
  {id:'diploma',title:'Kasb-hunar diplomini olish',category:'university',steps:['Bitiruv talablarini aniqlash','Talab etilgan ishlarni yakunlash','Diplomni olish']},
  {id:'applications',title:'Xorijiy universitetlarga ariza topshirish',category:'university',steps:['Universitetlar ro‘yxatini tuzish','Rasmiy talab va muddatlarni tekshirish','Hujjatlar va motivatsion xat','Arizalarni topshirish']},
  {id:'grant',title:'100% grant olishga harakat qilish',category:'university',steps:['To‘liq grant dasturlarini aniqlash','Moslik talablarini tekshirish','Grant arizalarini topshirish','Natijalarni kuzatish']},
  {id:'finance',title:'Moliyaviy bilimlarni chuqurlashtirish',category:'university',steps:['Makroiqtisodiyot asoslari','Moliyaviy bozorlar nazariyasi','Xalqaro moliya asoslari']},
  {id:'career',title:'Dasturchilik karyerasini rivojlantirish',category:'development',steps:['Frontend bilimlarini mustahkamlash','Backend asoslari','Ma’lumotlar bazasi','Full Stack portfolio loyihasi']}
] as const
export type Goal2027 = typeof goals2027[number]
export const goalKey=(id:string,index:number)=>'goal2027.'+id+'.'+index
export function goalProgress(goal:Goal2027,fields:Record<string,string>){
  return {total:goal.steps.length,done:goal.steps.filter((_,i)=>fields[goalKey(goal.id,i)]==='1').length}
}
export function overallGoals(fields:Record<string,string>){
  return goals2027.reduce((a,g)=>{const p=goalProgress(g,fields);return {total:a.total+p.total,done:a.done+p.done}},{total:0,done:0})
}

export function upcomingReminders(now:Date,fields:Record<string,string>){
  const minutes=Number(fields['routine.reminder.minutes']||0)
  if(![5,10,15,30].includes(minutes))return []
  const current=now.getHours()*60+now.getMinutes()
  return [now,addDays(now,1)].flatMap((date,day)=>scheduleFor(date,fields)
    .map(s=>({...s,date:dateKey(date),inMinutes:timeMinutes(s.start)+day*1440-current}))
    .filter(s=>s.inMinutes>=0&&s.inMinutes<=minutes&&fields[completionKey(date,s.id)]!=='1'))
}
