import './vendor/fsrs.mjs'
import {studyDay,afterDays,stage} from './daily.mjs'
const scheduler=globalThis.FSRS.fsrs({enable_fuzz:false,learning_steps:['1m','10m'],relearning_steps:['10m']})
export const positions={noun:'Danh từ',adj:'Tính từ',verb:'Động từ',adv:'Trạng từ',pron:'Đại từ',prep:'Giới từ',conj:'Liên từ',intj:'Thán từ',det:'Từ hạn định',num:'Số từ',phrase:'Cụm từ',name:'Tên riêng',particle:'Tiểu từ',affix:'Phụ tố',prefix:'Tiền tố',suffix:'Hậu tố',proverb:'Tục ngữ',idiom:'Thành ngữ',article:'Mạo từ',contraction:'Dạng rút gọn'}
export function key(c){return JSON.stringify([c.word.toLowerCase(),c.pos,c.meaning.toLowerCase().trim()])}

export function save(cards,entry,now=Date.now()){
 if(cards.some(c=>key(c)===key(entry)))return cards
 return [...cards,{...entry,created:now,due:now,fsrs:globalThis.FSRS.createEmptyCard(new Date(now))}]
}
export function grade(card,rating,now=Date.now()){
 const input={...card.fsrs,due:new Date(card.due)}
 if(input.last_review)input.last_review=new Date(input.last_review)
 const next=scheduler.next(input,new Date(now),rating).card
 const first=stage(card)==='New'
 const introducedAt=first?now:(card.introducedAt??(input.reps===1?+input.last_review:undefined))
 if(next.state===2){
  // Graduate new cards on the next study day (Good) or in 4 days (Easy).
  // Previously graduated cards continue on FSRS, including after a lapse.
  if(first||input.state===1)next.scheduled_days=rating===4?4:1
  next.due=new Date(afterDays(now,Math.max(1,next.scheduled_days)))
 }else{
  const {end}=studyDay(now)
  next.due=new Date(Math.min(+next.due,end))
 }
 return {...card,introducedAt,due:+next.due,fsrs:next}
}
const validDate=n=>Number.isSafeInteger(n)&&n>=0&&n<8.64e15
function validate(c){
 const f=c.fsrs
 const validText=s=>typeof s==='string'&&s.length<=2000
 if(!validText(c.word)||!c.word.trim()||!validText(c.meaning)||!c.meaning.trim()||
    ![c.example,c.ipa,c.translation,c.art].every(s=>s===undefined||validText(s))||
    !Object.hasOwn(positions,c.pos)||typeof c.pos!=='string'||!validDate(c.due)||!validDate(c.created)||
    (c.introducedAt!==undefined&&!validDate(c.introducedAt))||
    !f||![0,1,2,3].includes(f.state)||![f.reps,f.lapses,f.learning_steps,f.scheduled_days].every(n=>Number.isSafeInteger(n)&&n>=0)||
    ![f.difficulty,f.stability].every(n=>Number.isFinite(n)&&n>=0)||f.difficulty>10||
    (f.reps&&!validDate(Date.parse(f.last_review)))||!Array.isArray(c.sources??[])||
    !(c.sources??[]).every(validText))throw new Error('Thẻ không hợp lệ')
 grade(c,3,Math.max(Date.now(),c.due))
 return c
}
export function restore(json){
 const file=JSON.parse(json)
 if(file.version!==1||!Array.isArray(file.cards))throw new Error('Sai định dạng')
 return merge([],file.cards.map(validate))
}
export function merge(old,imported){
 const map=new Map(old.map(c=>[key(c),c]))
 for(const card of imported){
   const prev=map.get(key(card))
   if(!prev||Date.parse(card.fsrs.last_review)>(Date.parse(prev.fsrs.last_review)||0))map.set(key(card),card)
 }
 return [...map.values()]
}
