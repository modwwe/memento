import test from 'node:test'
import assert from 'node:assert/strict'
import {save,grade,restore} from '../study.mjs'
import {plan} from '../daily.mjs'
const time=Date.UTC(2026,1,1)
const light={word:'light',pos:'adj',meaning:'Nhẹ, nhẹ cân',art:'1'}
test('new cards are due immediately, saved independently and deduplicated on import',()=>{
 const cards=save(save([],light,time),{...light,pos:'noun',meaning:'Ánh sáng',art:'0'},time+1)
 const fromFile=restore(JSON.stringify({version:1,cards:[...cards,...cards]}))
 assert.deepEqual(plan(fromFile,{at:time+1}).queue.map(c=>c.pos),['adj','noun'])
 assert.equal(save(fromFile,light,time+2).length,2)
 assert.throws(()=>restore('{"version":1,"cards":[{}]}'))
})
test('the four grades schedule different reviews after reload, without changing the other sense',()=>{
 const c=save([],light,time)[0]
 const options=[1,2,3,4].map(n=>grade(c,n,time))
 const dates=options.map(x=>x.due)
 assert.ok(dates[0]>time && dates[1]>dates[0] && dates[2]>dates[1] && dates[3]>dates[2])
 const imported=restore(JSON.stringify({version:1,cards:[options[2]]}))
 assert.equal(plan(imported,{at:time}).next,imported[0])
 const next=plan(imported,{at:dates[2]}).next
 assert.equal(grade(next,3,dates[2]).fsrs.reps,2)
})
test('a stale duplicate in the same backup cannot erase an earlier reviewed card',()=>{
 const c=save([],light,time)[0]
 const backup=JSON.stringify({version:1,cards:[grade(c,3,time),c]})
 assert.equal(restore(backup)[0].fsrs.reps,1)
})
