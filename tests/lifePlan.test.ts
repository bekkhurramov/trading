import {expect,test} from 'vitest'
import {activeAndNext,completionKey,goalKey,goalProgress,goals2027,modeFor,readTemplate,routineProgress,scheduleFor,templateError,templateKey,templates,upcomingReminders} from '../src/services/lifePlan'
test('default ordinary, summer and Sunday templates have no overlaps',()=>{
  for(const mode of ['standard','summer','sunday'] as const)expect(templateError(templates[mode])).toBe('')
  expect(modeFor(new Date(2027,0,3),{season:'summer'})).toBe('sunday')
  expect(modeFor(new Date(2027,0,4),{season:'summer'})).toBe('summer')
  expect(scheduleFor(new Date(2027,0,4),{}).find(s=>s.id==='english')?.start).toBe('18:00')
  expect(scheduleFor(new Date(2027,0,4),{}).find(s=>s.id==='weekly')?.title).toBe('Makroiqtisodiyot')
  expect(scheduleFor(new Date(2027,0,3),{}).some(s=>s.category==='work')).toBe(false)
})
test('saved templates are validated and completion belongs to a date',()=>{
  const day=new Date(2027,0,4),custom=[{id:'english',title:'English',start:'18:00',end:'19:00',category:'english'}]
  const fields={[templateKey('standard')]:JSON.stringify(custom),[completionKey(day,'english')]:'1'}
  expect(routineProgress(day,fields)).toEqual({total:1,done:1})
  expect(routineProgress(new Date(2027,0,5),fields)).toEqual({total:1,done:0})
  expect(readTemplate('standard',{[templateKey('standard')]:'invalid'})).toEqual(templates.standard)
  expect(readTemplate('standard',{[templateKey('standard')]:JSON.stringify([{bad:true}])})).toEqual(templates.standard)
  expect(templateError([{...templates.standard[1],start:'07:10',end:'08:00'},templates.standard[2]])).not.toBe('')
})
test('now and next account for night time and next morning',()=>{
  const night=activeAndNext(new Date(2027,0,5,2,10),{})
  expect(night.active?.id).toBe('sleep')
  expect(night.next?.start).toBe('07:00')
  const evening=activeAndNext(new Date(2027,0,4,18,30),{})
  expect(evening.active?.id).toBe('english')
  expect(evening.next?.id).toBe('math')
})
test('goal checklist measures completed steps and not imaginary skill levels',()=>{
  const goal=goals2027[0]
  expect(goalProgress(goal,{})).toEqual({total:4,done:0})
  expect(goalProgress(goal,{[goalKey(goal.id,0)]:'1'})).toEqual({total:4,done:1})
})

test('reminders are opt in and skip completed dated activities',()=>{
  const now=new Date(2027,0,4,17,55)
  expect(upcomingReminders(now,{})).toHaveLength(0)
  const fields={'routine.reminder.minutes':'10'}
  expect(upcomingReminders(now,fields).map(s=>s.id)).toEqual(['english'])
  expect(upcomingReminders(now,{...fields,[completionKey(now,'english')]:'1'})).toHaveLength(0)
})
