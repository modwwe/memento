import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read = path => JSON.parse(readFileSync(new URL('../data/'+path+'.json', import.meta.url)))
test('published data contains English terms with Vietnamese meanings grouped by part of speech',()=>{
 const index=read('words')
 assert.ok(index.length>20000)
 for (const word of ['apple','happy','book','light','computer','interaction','run','memory']){
    assert.ok(index.includes(word),word)
    assert.ok(read(word[0])[word][1].every(([pos,meaning])=>pos&&meaning))
 }
 assert.deepEqual(read('l').light[1].slice(0,3).map(m=>m[0]),['noun','adj','verb'])
})
