import {expect,test} from 'vitest'
import {dateKey, monthDays, weekDays, shiftDate, parseDateKey} from '../src/services/calendar'

test('weeks start on Monday and cross month/year boundaries',()=>{
  expect(weekDays(new Date(2027,0,1)).map(dateKey)).toEqual([
    '2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03'
  ])
})
test('month grid has complete Monday-to-Sunday weeks, including leap days',()=>{
  const days=monthDays(new Date(2028,1,29))
  expect(days).toHaveLength(35)
  expect(dateKey(days[0])).toBe('2028-01-31')
  expect(days.map(dateKey)).toContain('2028-02-29')
  expect(dateKey(days.at(-1)!)).toBe('2028-03-05')
})
test('month navigation clamps end of month and handles leap years',()=>{
  expect(dateKey(shiftDate(new Date(2027,0,31),'month',1))).toBe('2027-02-28')
  expect(dateKey(shiftDate(new Date(2028,0,31),'month',1))).toBe('2028-02-29')
  expect(dateKey(shiftDate(new Date(2026,11,31),'month',1))).toBe('2027-01-31')
  expect(dateKey(shiftDate(new Date(2026,11,28),'week',1))).toBe('2027-01-04')
  expect(dateKey(shiftDate(new Date(2027,0,1),'day',-1))).toBe('2026-12-31')
})
test('date jumps reject invalid dates instead of silently rolling over',()=>{
  expect(parseDateKey('2027-02-29')).toBeNull()
  expect(parseDateKey('2027-04-31')).toBeNull()
  expect(parseDateKey('2027-5-01')).toBeNull()
  expect(dateKey(parseDateKey('2028-02-29')!)).toBe('2028-02-29')
})
