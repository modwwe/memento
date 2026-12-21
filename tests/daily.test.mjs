import test from 'node:test'
import assert from 'node:assert/strict'
import {save,grade,restore} from '../study.mjs'
import {plan,studyDay,stage,preferences} from '../daily.mjs'

const min=60000
const morning=+new Date(2026,5,1,9)
function fresh(n=1,at=morning){
 let cards=[]
 for(let i=0;i<n;i++)cards=save(cards,{word:'word'+i,meaning:'nghĩa',pos:'noun'},at)
 return cards
}

test('only New has a daily cap. Adding a word never spends a slot',()=>{
 const deck=fresh(25)
 assert.equal(plan(deck,{at:morning}).New.length,20)
 for(let i=0;i<20;i++)deck[i]=grade(deck[i],4,morning)
 const saved=restore(JSON.stringify({version:1,cards:deck}))
 const full=plan(saved,{at:morning})
 assert.equal(full.used,20)
 assert.equal(full.New.length,0)
 assert.equal(full.waiting,5)
 assert.equal(full.next,undefined)
 assert.equal(plan(saved,{at:morning,limit:22}).New.length,2)
 assert.equal(plan(saved,{at:morning,limit:10}).New.length,0)
 assert.equal(plan(saved,{at:studyDay(morning).end}).New.length,5)
})
test('New, Studying, Review and relearning follow ratings. Only first answer counts',()=>{
 const [c]=fresh()
 const good=grade(c,3,morning)
 const graduate=grade(good,3,morning+min)
 const easy=grade(c,4,morning)
 assert.equal(stage(c),'New')
 assert.equal(stage(good),'Studying')
 assert.equal(good.due,morning+10*min)
 assert.equal(graduate.due,+new Date(2026,5,2,4))
 assert.equal(easy.due,+new Date(2026,5,5,4))
 assert.equal(stage(graduate),'Review')
 assert.equal(plan([graduate],{at:morning+min}).used,1)
 const again=grade(graduate,1,graduate.due)
 assert.equal(stage(again),'Studying')
 assert.equal(again.due,graduate.due+10*min)
 assert.equal(plan([again],{at:graduate.due,limit:0}).used,0)
})
test('when New is disabled, all overdue Reviews and Studying cards can be answered',()=>{
 const all=fresh(55)
 const reviewed=all.slice(0,30).map(c=>grade(c,4,morning))
 const at=reviewed[0].due
 const studying=all.slice(30,54).map(c=>grade(c,1,at-min))
 const q=plan([...reviewed,...studying,all[54]],{at,limit:0})
 assert.equal(q.New.length,0)
 assert.equal(q.Review.length,30)
 assert.equal(q.Studying.length,24)
 assert.equal(q.total,54)
 assert.equal(q.next,reviewed[0]) // Same timestamp. Keep the original order.
})
test('one queue always takes the earliest time, even for the last graded card',()=>{
 const [a,b,c]=fresh(3)
 const pending=grade(a,3,morning)
 const hard=grade(b,2,morning+100)
 assert.equal(plan([pending,c],{at:morning}).next,c)
 assert.equal(plan([pending,hard],{at:morning+200}).next,hard)
 assert.equal(plan([pending],{at:morning}).next,pending)
 const laterToday={...pending,due:morning+180*min}
 assert.equal(plan([laterToday],{at:morning}).next,laterToday)
 assert.equal(plan([pending],{at:pending.due}).next,pending)
 const later=grade(c,4,morning)
 assert.equal(plan([later],{at:morning}).total,0)
})
test('no learning across 04:00, even one minute before rollover. Midnight does not reset New',()=>{
 const at=+new Date(2026,5,2,3,56)
 const [a,b]=fresh(2)
 const pending=grade(a,3,at)
 const before=plan([pending,b],{at,limit:1})
 assert.equal(studyDay(at).start,+new Date(2026,5,1,4))
 assert.equal(before.used,1)
 assert.equal(before.total,0)
 assert.equal(before.next,undefined)
 assert.equal(pending.due,+new Date(2026,5,2,4))
 const next=plan([pending,b],{at:pending.due,limit:1})
 assert.equal(next.used,0)
 assert.equal(next.New.length,1)
 assert.deepEqual(next.queue,[b,pending])
})
test('invalid settings fall back to defaults. Deletion does not free new slots',()=>{
 assert.deepEqual(preferences({limit:-4}),{limit:20})
 const {day}=studyDay(morning)
 assert.equal(plan(fresh(),{at:morning,usage:{day,used:20}}).total,0)
})
test('mixed states never change time ordering, even when New has a backlog',()=>{
 const [a,b,c,d]=fresh(4)
 const review={...grade(c,4,morning),due:morning+2*min}
 const learning=grade(b,3,morning)
 const p=plan([learning,review,d,a],{at:morning+12*min,limit:3})
 assert.deepEqual(p.queue,[d,review,learning])
 assert.equal(p.next,d)
 assert.equal(p.waiting,1)
})
