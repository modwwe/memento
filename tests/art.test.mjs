import test from 'node:test'
import assert from 'node:assert/strict'
import {illustrate,validArt} from '../art.mjs'
import {readFileSync} from 'node:fs'
test('illustrations follow the chosen meaning, with a fallback for unknown words',()=>{
 assert.equal(illustrate('light','noun','Ánh sáng','0'),'0')
 assert.notEqual(illustrate('cat','noun','Con mèo'),illustrate('dog','noun','Con chó'))
 assert.ok(illustrate('xyz','adv','Một nghĩa tự nhập'))
})
test('every editorial sense uses a packaged illustration',()=>{
 const entries=JSON.parse(readFileSync(new URL('../tools/editorial.json',import.meta.url)))
 for(const [word,[,senses]] of Object.entries(entries)){
   for(const row of senses)assert.ok(validArt(row[4]),word+' '+row[4])
 }
})
