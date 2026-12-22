import { LayoutDashboard, CalendarDays, NotebookPen, BriefcaseBusiness, Folders, GraduationCap, LibraryBig, Landmark, HeartPulse, Dumbbell, MoonStar, Wallet, Target, Repeat2, ChartNoAxesColumnIncreasing, Settings, Brain } from '@lucide/vue'
import type { Component } from 'vue'

function page(path: string, title: string, icon: Component, hint = '') {
  return { path, title, icon, hint }
}
export const groups = [
  { title: 'Ish maydoni', items: [
    page('/', 'Dashboard', LayoutDashboard), page('/kalendar', 'Kun tartibim', CalendarDays), page('/kundalik', 'Kundalik', NotebookPen)
  ] },
  { title: 'Karyera va ta’lim', items: [
    page('/ish', 'Ish faoliyatim', BriefcaseBusiness, 'Ish vaqtini kun tartibida sozlashingiz mumkin.'),
    page('/loyihalar', 'Loyihalarim', Folders, 'Loyiha g‘oyalarini hozircha kundalikka yozib boring.'),
    page('/oqish', 'Mening o‘qishim', GraduationCap), page('/bilimlar', 'Bilimlar bazasi', LibraryBig),
    page('/moliyaviy-talim', 'Moliyaviy ta’lim', Landmark, 'Moliyaviy savodxonlik mavzularini bilimlar bazasiga kiriting.')
  ] },
  { title: 'Shaxsiy hayot', items: [
    page('/salomatlik', 'Salomatlik va parvarish', HeartPulse, 'Ertalabki va kechki parvarishni kun tartibida belgilang.'),
    page('/sport', 'Sport', Dumbbell, 'Mashg‘ulot vaqtini kun tartibida belgilang.'),
    page('/ibodat', 'Ibodat', MoonStar, 'Ibodat uchun qulay vaqtni kun tartibida belgilang.'),
    page('/moliya', 'Shaxsiy moliya', Wallet, 'Moliyaviy rejalaringizni kundalikka yozib boring.')
  ] },
  { title: 'Rivojlanish', items: [
    page('/maqsadlar', 'Maqsadlar', Target), page('/odatlar', 'Odatlar', Repeat2, 'Takrorlanadigan mashg‘ulotlarni kun tartibida belgilang.'),
    page('/hisobotlar', 'Hisobotlar', ChartNoAxesColumnIncreasing)
  ] },
  { title: 'Tizim', items: [page('/sozlamalar', 'Sozlamalar', Settings)] }
]
export const pages = [...groups.flatMap(group => group.items), page('/psixologiya', 'Psixologiya', Brain, 'Kuzatuvlaringizni kundalikka yozib boring.')]

