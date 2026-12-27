import { LayoutDashboard, CalendarDays, NotebookPen, BriefcaseBusiness, Folders, GraduationCap, LibraryBig, Landmark, HeartPulse, Dumbbell, MoonStar, Wallet, Target, Repeat2, ChartNoAxesColumnIncreasing, Settings, Brain, UserRound } from '@lucide/vue'
import type { Component } from 'vue'
function page(path:string,title:string,icon:Component,hint=''){return {path,title,icon,hint}}
export const groups=[
  {title:'Ish maydoni',items:[
    page('/','Dashboard',LayoutDashboard),page('/kalendar','Kun tartibim',CalendarDays),page('/kundalik','Kundalik',NotebookPen)
  ]},
  {title:'Ta’lim va karyera',items:[
    page('/oqish','Mening o‘qishim',GraduationCap),page('/universitet','Universitet va grant',Landmark),
    page('/loyihalar','Loyihalarim',Folders),page('/bilimlar','Bilimlar bazasi',LibraryBig)
  ]},
  {title:'Rivojlanish',items:[
    page('/maqsadlar','Maqsadlar',Target),page('/hisobotlar','Hisobotlar',ChartNoAxesColumnIncreasing),
    page('/hayot','Shaxsiy hayot',UserRound)
  ]},
  {title:'Tizim',items:[page('/sozlamalar','Sozlamalar',Settings)]}
]
// Preserve every original URL and its search entry; lower-frequency sections live in a hub.
export const personalPages=[
  page('/ish','Ish faoliyatim',BriefcaseBusiness,'Ish va darsga oid rejalar'),
  page('/moliyaviy-talim','Moliyaviy ta’lim',Landmark,'Moliyaviy savodxonlik mavzulari'),
  page('/salomatlik','Salomatlik va parvarish',HeartPulse,'Parvarish bo‘yicha shaxsiy qaydlar'),
  page('/sport','Sport',Dumbbell,'Mashg‘ulotlarni rejalash'),
  page('/ibodat','Ibodat',MoonStar,'Ibodat va namoz jadvali'),
  page('/moliya','Shaxsiy moliya',Wallet,'Shaxsiy budjet va qaydlar'),
  page('/odatlar','Odatlar',Repeat2,'Takrorlanuvchi odatlar'),
  page('/psixologiya','Psixologiya',Brain,'O‘zingiz haqingizdagi kuzatuvlar')
]
export const pages=[...groups.flatMap(g=>g.items),...personalPages]
export const mobilePages=groups.flatMap(g=>g.items).filter(p=>['/','/kalendar','/oqish','/maqsadlar'].includes(p.path))
