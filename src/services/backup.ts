import type {Document} from './documentModel'
import {validDoc} from './validation'
import {restoreDocs} from './documents'

type Drafts={journal:string;study:string}
export function exportJSON(owner:string,documents:Document[],drafts:Drafts){
 const docs=documents.map(({id,kind,content})=>({id,kind,content}))
 return JSON.stringify({format:'xj',version:1,owner,createdAt:new Date().toISOString(),docs,drafts})
}
export function parseBackup(text:string,owner:string){
 const data=JSON.parse(text)
 if(data?.format!=='xj'||data.version!==1||data.owner!==owner||!Array.isArray(data.docs)||
   typeof data.drafts?.journal!=='string'||typeof data.drafts?.study!=='string')throw Error('format')
 const docs:Document[]=data.docs
 if(!docs.every(validDoc)||new Set(docs.map(d=>d.id)).size!==docs.length)throw Error('document')
 return {docs,drafts:data.drafts as Drafts}
}
export async function restoreBackup(owner:string,docs:Document[],existing:Document[]){
 return restoreDocs(owner,docs,new Map(existing.map(d=>[d.id,d])))
}
