import {blank,type Document,type Content} from './documentModel'

const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i
const kinds=['journal','study','course','topic','category','planner']
const isString=(v:unknown):v is string=>typeof v==='string'
export function validDoc(doc:Document):boolean{
 if(!doc || !uuid.test(doc.id) || !kinds.includes(doc.kind))return false
 const c=doc.content
 if(!c || typeof c!=='object')return false
 const model=blank(doc.kind,doc.id).content
 if((Object.keys(model) as (keyof Content)[]).some(k=>typeof c[k]!==typeof model[k]))return false
 if(!Number.isFinite(Date.parse(c.updated)))return false
 if(doc.kind==='planner' && c.title==='avatar' && c.body && !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(c.body))return false
 if(!Array.isArray(c.lessons)||!c.lessons.every(l=>l&&uuid.test(l.id)&&isString(l.title)&&typeof l.done==='boolean'))return false
 if(!Array.isArray(c.questions)||!c.questions.every(q=>q&&uuid.test(q.id)&&isString(q.question)&&isString(q.answer)))return false
 if(!Array.isArray(c.files))return false
 let size=0
 for(const f of c.files){
   if(!f||!uuid.test(f.id)||!isString(f.name)||!isString(f.data)||!Number.isSafeInteger(f.size)||f.size<0)return false
   size+=f.size
   if(size>2097152 || f.data.length!==Math.ceil(f.size/3)*4)return false
   try{if(atob(f.data).length!==f.size)return false}catch{return false}
 }
 return true
}
