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
