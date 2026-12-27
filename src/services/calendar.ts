const months = ['yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentabr','oktabr','noyabr','dekabr']
const weekdays = ['Yakshanba','Dushanba','Seshanba','Chorshanba','Payshanba','Juma','Shanba']
const shortDays = ['Ya','Du','Se','Ch','Pa','Ju','Sh']

export function monthYear(date:Date) {
  return months[date.getMonth()]+' '+date.getFullYear()
}
export function displayDate(date:Date) {
  return date.getDate()+'-'+monthYear(date)
}
export function weekday(date:Date, short=false) {
  return (short ? shortDays : weekdays)[date.getDay()]
}

// Use local calendar dates, not UTC timestamps, for daily planner keys.
export function dateKey(date: Date) {
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-')
}
export type CalendarView = 'month' | 'week' | 'day'
export function addDays(date: Date, amount: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()+amount, 12)
}
export function beginningOfWeek(date: Date) {
  return addDays(date, -((date.getDay()+6)%7))
}
export function weekDays(date: Date) {
  const start = beginningOfWeek(date)
  return Array.from({length:7}, (_,i)=>addDays(start,i))
}
export function monthDays(date: Date) {
  const first = new Date(date.getFullYear(),date.getMonth(),1,12)
  const start = beginningOfWeek(first)
  const last = new Date(date.getFullYear(),date.getMonth()+1,0,12)
  const length = Math.ceil((last.getDate()+(first.getDay()+6)%7)/7)*7
  return Array.from({length},(_,i)=>addDays(start,i))
}
export function shiftDate(date: Date, view: CalendarView, amount: number) {
  if(view!=='month') return addDays(date,amount*(view==='week'?7:1))
  const target = new Date(date.getFullYear(),date.getMonth()+amount,1,12)
  const maximum = new Date(target.getFullYear(),target.getMonth()+1,0).getDate()
  return new Date(target.getFullYear(),target.getMonth(),Math.min(date.getDate(),maximum),12)
}
export function parseDateKey(value: string) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const [year,month,day] = value.split('-').map(Number)
  const date = new Date(0)
  date.setFullYear(year,month-1,day)
  date.setHours(12,0,0,0)
  return dateKey(date)===value ? date : null
}
