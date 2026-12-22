export type DocKind = 'journal'|'study'|'topic'|'category'|'course'|'planner'
export interface Attachment { id:string; name:string; data:string; size:number }
export interface Question { id:string; question:string; answer:string }
export interface Lesson { id:string; title:string; done:boolean }
export interface Content {
  title:string; body:string; date:string; updated:string; deleted:boolean
  goals:string; learned:string; mistakes:string; mood:string; conclusions:string; tomorrow:string; tags:string
  category:string; favorite:boolean; mastered:boolean; teacher:string; start:string
  questions:Question[]; lessons:Lesson[]; files:Attachment[]
}
export interface Document {id:string; kind:DocKind; content:Content}
export interface Cached extends Document {
  owner:string; revision:string; base:string|null
  sending?:{revision:string; content:Content}
}
export const finance = 'finance'
export function blank(kind:DocKind, id:string = crypto.randomUUID()):Document {
  const now = new Date()
  const local = new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,16)
  return {id,kind,content:{title:'',body:'',date:local,updated:now.toISOString(),deleted:false,
    goals:'',learned:'',mistakes:'',mood:'',conclusions:'',tomorrow:'',tags:'',category:'',favorite:false,
    mastered:false,teacher:'',start:local.slice(0,10),questions:[],lessons:[],files:[]}}
}
