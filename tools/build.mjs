// node tools/build.mjs <viwiktionary.jsonl.gz>
import {createReadStream,readFileSync,writeFileSync} from 'node:fs'
import {createGunzip} from 'node:zlib'
import {createInterface} from 'node:readline'
import {groupMeanings,collectPairs} from './groups.mjs'

const dict=new Map()
const clean = s=>(s||'').replace(/\s+/g,' ').trim()
const positions=new Set('noun verb adj adv pron prep conj intj det num phrase name particle affix prefix suffix proverb idiom article contraction'.split(' '))
const lines=createInterface({input:createReadStream(process.argv[2]).pipe(createGunzip()),crlfDelay:Infinity})
for await(const line of lines) {
 if(!line.includes('"en"')) continue
 const {word,lang_code,pos,senses,sounds}=JSON.parse(line)
 if(lang_code!=='en'||!positions.has(pos)||!/^[a-zA-Z][a-zA-Z' -]{0,55}$/.test(word))continue
 const key=word.toLowerCase().trim()
 const record=dict.get(key)||['',[]]
 const variants=sounds?.map(x=>x.ipa).filter(Boolean)||[]
 const ipa=variants.find(x=>/^\/[^/]+\/$/.test(x)) || variants.find(x=>/[ʃθəðŋɪɔʊˌˈʌæ]/.test(x))
 if(!record[0] && ipa)record[0]=ipa.replace(/^[[/]|[\]/]$/g,'')
 for(const s of senses||[]) {
   const gloss=clean(s.glosses?.at(-1)).replace(/\s*\[từ thế kỷ .+?\]/gi,'').replace(/[.;,]+$/,'').trim()
   if(!gloss||gloss.length>260||/^(xem |như |viết tắt của $|;)|[{}<>]|https?:/i.test(gloss))continue
   const ex=s.examples?.find(e=>e.text&&e.text.length<130&&!/[{}<>]/.test(e.text))
   record[1].push([pos,gloss[0].toUpperCase()+gloss.slice(1),clean(ex?.text),clean(ex?.translation).slice(0,190)])
 }
 if(record[1].length)dict.set(key,record)
}
const pairs=collectPairs(dict.values())
let raw=0, grouped=0
for(const row of dict.values()) {
 raw+=row[1].length
 row[1]=groupMeanings(row[1],pairs)
 grouped+=row[1].length
}
// Editor choices come first. Additional senses remain accessible under “Xem thêm”.
for(const [word,[ipa,list]] of Object.entries(JSON.parse(readFileSync('tools/editorial.json')))){
 const rest=dict.get(word)?.[1]||[]
 const seen=list.flatMap(([p,g])=>g.toLowerCase().split(/[,;] */).map(x=>[p,x]))
 const extra=rest.filter(([p,g])=>!seen.some(([q,t])=>p===q&&g.toLowerCase().split(/[,;] */).includes(t)))
 dict.set(word,[ipa,[...list,...extra],list.length])
}
const index=[...dict.keys()].sort()
const write=(name,val)=>writeFileSync('data/'+name+'.json',JSON.stringify(val)+'\n')
for(const letter of 'abcdefghijklmnopqrstuvwxyz'){
 write(letter,Object.fromEntries(index.filter(w=>w[0]===letter).map(w=>[w,dict.get(w)])))
}
write('words',index)
console.log({words:index.length,raw,grouped,relatedPairs:pairs.size})
