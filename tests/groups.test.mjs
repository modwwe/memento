import test from 'node:test'
import assert from 'node:assert/strict'
import {groupMeanings} from '../tools/groups.mjs'

test('near glosses share one card while different senses and parts of speech stay apart',()=>{
 const meanings = groupMeanings([
   ['noun','Ánh sáng, ánh sáng ban ngày'],['noun','Ánh sáng mặt trời','in the sunlight'],
   ['noun','Đèn'],['adj','Nhẹ, nhẹ cân'],['verb','Thắp sáng']
 ])
 assert.equal(meanings.length,4)
 assert.deepEqual(meanings[0],['noun','Ánh sáng, ánh sáng ban ngày, ánh sáng mặt trời','in the sunlight',''])
})

test('different grammatical and domain meanings stay apart when grouping close synonyms',()=>{
 const groups=groupMeanings([['adj','Cứng, rắn'],['adj','Rắn chắc, cứng cáp'],
  ['adj','Khó, khó khăn'],['adj','Gian nan, gian khổ'],['adv','Hết sức'],
  ['noun','Bờ (sông)'],['noun','Bờ (biển)']])
 assert.deepEqual(groups.map(r=>r[1]),['Cứng, rắn, rắn chắc, cứng cáp',
  'Khó, khó khăn, gian nan, gian khổ','Hết sức','Bờ (sông)','Bờ (biển)'])
})
