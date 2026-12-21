import {save,restore,merge,grade,key,positions} from './study.mjs'
import {plan,studyDay,dateKey,preferences,usedToday,stages,stage} from './daily.mjs'
import {illustrate,picture,findArt} from './art.mjs'
import {icon} from './icons.mjs'
const $=s=>document.querySelector(s)
const $$=s=>[...document.querySelectorAll(s)]
const html=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const modal=$('#modal'), query=$('#query'), suggest=$('#suggest'), results=$('#results')
const storage='memento.vi.v1'
let cards=[], days=[], accent='en-US', auto=false, safe=true
let word='', ipa='', entries=[], max=3, expanded=false, searchId=0, filter='', groupFilter='all'
let front=null, flipped=false, undo=null, toastTimer, view='', words=[], recent=[]
let limits=preferences(), usage=null, displayedDay='', libraryDue=''
const now=()=>Date.now()
const today=(at=now())=>plan(cards,{at,...limits,usage})
const signature=p=>[p.day,p.New.length,p.Studying.length,p.Review.length].join('/')
$$('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)))
function notify(text,review=false){
 clearTimeout(toastTimer)
 const el=$('#toast')
 if(modal.open)modal.append(el)
 else document.body.append(el)
 el.innerHTML=html(text)+(review?' <a href="#on-tap">Ôn ngay →</a>':'')
 el.hidden=false
 toastTimer=setTimeout(()=>el.hidden=true,3400)
}
modal.addEventListener('close',()=>document.body.append($('#toast')))
function read(){
 try{
  const raw=localStorage.getItem(storage)
  if(!raw){cards=[];days=[];recent=[];limits=preferences();usage=null;return}
  const file=JSON.parse(raw)
  cards=restore(raw)
  limits=preferences(file.limits)
  const {day,used}=plan(cards,{...limits,usage:file.usage})
  usage={day,used}
  days=Array.isArray(file.days)?file.days.filter(x=>typeof x==='string'):[]
  recent=Array.isArray(file.recent)?file.recent.filter(x=>typeof x==='string').slice(0,5):[]
  auto=!!file.auto
  accent=file.accent==='en-GB'?'en-GB':'en-US'
  safe=true
 }catch{safe=false;notify('Không đọc được bộ nhớ. Hãy kiểm tra quyền lưu trữ của trình duyệt.')}
}
function persist(next=cards,nextDays=days,nextUsage=usage,nextLimits=limits){
 if(!safe){notify('Bộ nhớ không khả dụng. Hãy kiểm tra quyền lưu trữ.');return false}
 try{
  localStorage.setItem(storage,JSON.stringify({version:1,cards:next,days:nextDays,accent,auto,recent,usage:nextUsage,limits:nextLimits}))
  usage=nextUsage;limits=nextLimits
  cards=next;days=nextDays;header();return true
 }catch{notify('Không lưu được. Hãy xuất bộ nhớ và kiểm tra dung lượng.');return false}
}
function header(p=today()){
 const d=new Date(p.start)
 if(!days.includes(dateKey(d)))d.setDate(d.getDate()-1)
 let n=0
 while(days.includes(dateKey(d))){n++;d.setDate(d.getDate()-1)}
 $('#streak').innerHTML=icon('flame')+n+' ngày'
 $('#count').textContent=p.total
}
function speak(text,button){
 const api=window.speechSynthesis
 if(!api||!window.SpeechSynthesisUtterance)return notify('Trình duyệt chưa hỗ trợ giọng đọc.')
 api.cancel()
 const voice=new SpeechSynthesisUtterance(text)
 voice.lang=accent
 const voices=api.getVoices()
 const match=voices.find(v=>v.lang.replace('_','-')===accent)||voices.find(v=>/^en[-_]/.test(v.lang))
 if(match)voice.voice=match
 voice.rate=.9
 voice.onstart=()=>button?.classList.add('playing')
 voice.onend=()=>button?.classList.remove('playing')
 voice.onerror=e=>{
   voice.onend()
   if(!['canceled','interrupted'].includes(e.error))notify('Không phát được âm thanh. Hãy kiểm tra giọng tiếng Anh trên thiết bị.')
 }
 api.speak(voice)
}
window.speechSynthesis?.getVoices()
const speaker=(w,label='Nghe phát âm')=>'<button class="icon sound" data-say="'+html(w)+'" aria-label="'+label+'" title="'+label+'">'+icon('sound')+'</button>'
const badge=pos=>'<span class="badge '+pos+'">'+positions[pos]+'</span>'
const phonetic=ipa=>ipa?'<span class="ipa">/'+html(ipa)+'/</span>':''
const dictionary=new Map()
async function fetchData(name){
 const response=await fetch('./data/'+name+'.json')
 if(!response.ok)throw Error()
 return response.json()
}
function byPosition(list){
 const seen=new Set(), first=[],rest=[]
 for(const c of list){
  if(seen.has(c.pos))rest.push(c)
  else {first.push(c);seen.add(c.pos)}
 }
 return first.concat(rest)
}
async function lookup(q,remember=true){
 q=q.trim().toLowerCase().replaceAll('’',"'").replace(/\s+/g,' ')
 if(!q){query.focus();return}
 const id=++searchId
 suggest.hidden=true
 results.innerHTML='<p class="empty">Đang tra từ…</p>'
 try {
  const letter=q[0]
  if(/[a-z]/.test(letter)&&!dictionary.has(letter)){
   const data=await fetchData(letter)
   if(dictionary.size>=4)dictionary.delete(dictionary.keys().next().value)
   dictionary.set(letter,data)
  }
  if(id!==searchId)return
  const dict=dictionary.get(letter)
  word=q
  const [pronunciation,senses,n]=dict&&Object.hasOwn(dict,q)?dict[q]:['',[]]
  ipa=pronunciation
  entries=senses.map(([pos,meaning,example,translation,id])=>({word,ipa,pos,meaning,example,translation,art:illustrate(word,pos,meaning,id)}))
  if(!n)entries=byPosition(entries)
  max=n||Math.max(3,Math.min(6,new Set(entries.map(x=>x.pos)).size))
  expanded=false
  if(remember){
   query.value=q
   if(entries.length){
    recent=[q,...recent.filter(x=>x!==q)].slice(0,5)
    persist()
    hints()
   }
  }
  renderResults()
 }catch(e){
  if(id===searchId){
   results.innerHTML='<div class="empty">Không tải được kho từ. <button class="soft" id="retry">Thử lại</button></div>'
   $('#retry').onclick=()=>lookup(q,remember)
  }
 }
}
function hints(){
 const list=recent.length?recent:['spring','run','book','dream','light']
 $('#hints').innerHTML=(recent.length?'Gần đây':'Gợi ý')+list.map(w=>'<button>'+html(w)+'</button>').join('')
}
function timeLeft(due,at=now()){
 const m=(due-at)/60000
 if(m<=0)return 'Đến hạn'
 if(m<60)return Math.ceil(m)+' phút'
 if(m<1440)return Math.ceil(m/60)+' giờ'
 return Math.round(m/1440)+' ngày'
}
function example(c,translation=false){
 if(!c.example)return ''
 const i=c.example.toLowerCase().indexOf(c.word.toLowerCase())
 const s=i<0?html(c.example):html(c.example.slice(0,i))+'<strong>'+html(c.example.slice(i,i+c.word.length))+'</strong>'+html(c.example.slice(i+c.word.length))
 return '<p class="example" lang="en">'+s+'</p>'+(translation&&c.translation?'<p class="translation">'+html(c.translation)+'</p>':'')
}
function wordTitle(w,p){
 return '<div class="term"><h2 lang="en">'+html(w)+'</h2>'+phonetic(p)+speaker(w)+'</div>'
}
function savedEntries(){
 const saved=new Map()
 cards.forEach((card,i)=>{
   for(const source of card.sources||[])saved.set(source,i)
 })
 cards.forEach((card,i)=>saved.set(key(card),i))
 return saved
}
function renderResults(){
 const saved=savedEntries()
 const displayed=new Set()
 const list=expanded?entries:entries.slice(0,max)
 const canMerge=entries.some((c,i)=>!saved.has(key(c))&&entries.slice(i+1).some(d=>c.pos===d.pos&&!saved.has(key(d))))
 results.innerHTML='<div class="row resultHead">'+wordTitle(word,ipa)+(canMerge?'<button class="merge" title="Các nghĩa gần nhau đã được gộp tự động. Bạn có thể gộp thêm." id="combine">'+icon('merge')+'Gộp thêm</button>':'')+'</div>'+
 (entries.length?'<div class="grid">'+list.map((c,i)=>{
  const index=saved.get(key(c))
  const exists=index!==undefined
  if(exists){
    if(displayed.has(index))return ''
    displayed.add(index)
    c=cards[index]
  }
  return '<article><div class="pic">'+picture(c.art)+'<button data-custom="'+i+'" class="icon float" aria-label="Đổi hình hoặc sửa nghĩa" title="Đổi hình hoặc sửa nghĩa">'+icon('edit')+'</button></div><div class="body">'+
    badge(c.pos)+'<h3>'+html(c.meaning)+'</h3>'+example(c)+
    '<button class="add '+(exists?'saved':'')+'" data-add="'+i+'" '+(exists?'disabled':'')+'>'+icon(exists?'check':'plus')+(exists?'Đã thêm':'Thêm vào bộ nhớ')+'</button></div></article>'
 }).join('')+'</div>':'<div class="empty"><h3>Chưa tìm thấy từ này</h3><p>Kiểm tra chính tả hoặc tự thêm nghĩa bạn muốn học.</p></div>')+
 '<div class="actions">'+(entries.length>max?'<button class="more" id="more">'+(expanded?'Thu gọn':'Xem thêm '+(entries.length-max)+' nghĩa')+icon('down')+'</button>':'')+
 '<button class="more" id="manual">'+icon('plus')+(entries.length?'Thêm nghĩa khác':'Tạo thẻ thủ công')+'</button></div>'
 if($('#combine'))$('#combine').onclick=()=>combine(entries.filter(c=>!saved.has(key(c))))
 if($('#more'))$('#more').onclick=()=>{expanded=!expanded;renderResults();if(!expanded)results.scrollIntoView()}
 $('#manual').onclick=()=>editor({word,ipa,pos:'noun',meaning:''})
}
function addCard(c){
 const next=save(cards,c)
 if(next===cards){notify('Thẻ này đã có trong bộ nhớ.');return}
 if(!persist(next))return
 modal.close();renderResults()
 const available=today().New.includes(next.at(-1))
 notify('Đã thêm “'+c.word+'” vào bộ nhớ'+(available?'':' · Chờ lượt New'),available)
}
function suggestions(){
 const term=query.value.trim().toLowerCase()
 if(!term||!words.length){suggest.hidden=true;return}
 let lo=0,hi=words.length
 while(lo<hi){const m=(lo+hi)>>1;if(words[m]<term)lo=m+1;else hi=m}
 const matches=words.slice(lo,lo+6).filter(w=>w.startsWith(term))
 suggest.innerHTML=matches.map(w=>'<button type="button">'+icon('search')+html(w)+'</button>').join('')
 suggest.hidden=!matches.length
}
query.oninput=suggestions
query.onfocus=()=>query.select()
query.onkeydown=e=>{
 if(e.key==='Escape')suggest.hidden=true
 if(e.key==='ArrowDown'&&!suggest.hidden){e.preventDefault();suggest.firstElementChild?.focus()}
}
suggest.onkeydown=e=>{
 if(e.key==='Escape'){suggest.hidden=true;query.focus()}
 if(e.key==='ArrowDown'){e.preventDefault();e.target.nextElementSibling?.focus()}
 if(e.key==='ArrowUp'){e.preventDefault();(e.target.previousElementSibling||query).focus()}
}
$('#search').onsubmit=e=>{e.preventDefault();lookup(query.value);query.blur()}
$('#hints').onclick=suggest.onclick=e=>{const b=e.target.closest('button');if(b)lookup(b.textContent)}
document.addEventListener('click',e=>{
 if(!e.target.closest('#search'))suggest.hidden=true
 const b=e.target.closest('button')
 if(!b)return
 const d=b.dataset
 if(d.say)speak(d.say,b)
 if(d.add!==undefined)addCard(entries[d.add])
 if(d.custom!==undefined){
   const source=entries[d.custom]
   const index=savedEntries().get(key(source))
   if(index===undefined)editor(source)
   else editor(cards[index],index)
 }
 if(d.edit!==undefined)editor(cards[d.edit],Number(d.edit))
 if(d.grade)rate(Number(d.grade))
})
function dialog(title,body){
 modal.innerHTML='<div class="row"><h2 id="mtitle">'+title+'</h2><button class="icon" aria-label="Đóng" id="close">'+icon('close')+'</button></div>'+body
 $('#close').onclick=()=>modal.close()
 if(!modal.open)modal.showModal()
}
function combine(list){
 const options=list.filter(c=>list.filter(other=>other.pos===c.pos).length>1)
 dialog('Gộp thêm nghĩa','<p>Memento đã tự gộp những nghĩa gần nhau. Bạn có thể chọn thêm các nghĩa cùng từ loại để ôn chung.</p><div class="choices">'+options.map((c,i)=>'<label><input type="checkbox" value="'+i+'">'+badge(c.pos)+'<span>'+html(c.meaning)+'</span></label>').join('')+'</div><button id="join" class="primary wide" disabled>Lưu thẻ gộp</button>')
 const selected=()=>$$('.choices input:checked').map(el=>options[el.value])
 $('.choices').onchange=()=>{
   const rows=selected()
   $$('.choices input').forEach(el=>el.disabled=!!rows.length&&options[el.value].pos!==rows[0].pos)
   $('#join').disabled=rows.length<2
 }
 $('#join').onclick=()=>{
   const rows=selected()
   const meaning=rows.map(c=>c.meaning).join(' · ')
   if(meaning.length>1500)return notify('Hãy chọn ít nghĩa hơn cho một thẻ.')
   addCard({...rows[0],meaning,sources:rows.map(key)})
 }
}
function editor(c,index=-1){
 const editing=index>=0
 const refresh=()=>view==='bo-nho'?library():renderResults()
 let art=c.art
 dialog(editing?'Sửa thẻ':'Tạo thẻ','<form id="editor"><div class="split"><label>Từ tiếng Anh<input required name="word" maxlength="70" value="'+html(c.word)+'"></label><label>Từ loại<select name="pos">'+Object.entries(positions).map(([v,name])=>'<option value="'+v+'" '+(c.pos===v?'selected':'')+'>'+name+'</option>').join('')+'</select></label></div>'+
 '<label>Nghĩa tiếng Việt<textarea name="meaning" maxlength="1500" required>'+html(c.meaning)+'</textarea></label>'+
 '<label>Ví dụ tiếng Anh<input name="example" maxlength="350" value="'+html(c.example)+'"></label>'+
 '<label>Bản dịch ví dụ<input name="translation" maxlength="350" value="'+html(c.translation)+'"></label>'+
 '<label>Hình minh họa<input id="artQuery" placeholder="Tìm hình bằng tiếng Anh hoặc Việt"></label><div id="pictures"></div>'+
 '<div class="row">'+(editing?'<button type="button" class="danger" id="remove">Xóa thẻ</button>':'<span></span>')+'<button class="primary">Lưu thẻ</button></div></form>')
 const pictures=()=>{
  const ids=findArt($('#artQuery').value,art)
  $('#pictures').innerHTML=ids.map(id=>'<button type="button" class="'+(id===art?'chosen':'')+'" data-pic="'+id+'">'+picture(id)+'</button>').join('')||'<p>Thử từ khóa khác.</p>'
 }
 pictures()
 $('#artQuery').oninput=pictures
 $('#pictures').onclick=e=>{const btn=e.target.closest('button');if(btn){art=btn.dataset.pic;pictures()}}
 if(editing)$('#remove').onclick=()=>{
  dialog('Xóa thẻ?','<p>'+html(c.word)+' · '+html(c.meaning)+'</p><p>Lịch ôn của thẻ này cũng sẽ bị xóa.</p><button class="danger" id="delete">Xác nhận xóa</button>')
  $('#delete').onclick=()=>{if(persist(cards.filter(x=>x!==c))){modal.close();refresh();notify('Đã xóa thẻ')}}
 }
 $('#editor').onsubmit=e=>{
  e.preventDefault()
  const values=Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,v.trim()]))
  if(!values.meaning||!values.word){notify('Hãy nhập từ và nghĩa.');return}
  const updated={...c,...values,art:art||illustrate(values.word,values.pos,values.meaning)}
  if(values.word!==c.word||values.pos!==c.pos){updated.ipa='';delete updated.sources}
  else if(c.meaning)updated.sources=[...new Set([...(c.sources||[]),key(c)])]
  if(!editing)return addCard(updated)
  if(cards.some(x=>x!==c&&key(x)===key(updated)))return notify('Đã có thẻ này.')
  if(persist(cards.map(x=>x===c?updated:x))){modal.close();refresh();notify('Đã cập nhật thẻ')}
 }
}
const labels={New:'Thẻ mới',Studying:'Đang học',Review:'Ôn lại'}
function library(){
 const p=today()
 libraryDue=signature(p)
 const counts={all:cards.length,today:p.total,New:0,Studying:0,Review:0}
 for(const c of cards)counts[stage(c)]++
 const tabs={all:'Tất cả',today:'Hôm nay',New:'New',Studying:'Studying',Review:'Review'}
 const filters=Object.entries(tabs).map(([k,label])=>
   '<button data-group="'+k+'" aria-pressed="'+(groupFilter===k)+'" class="'+(groupFilter===k?'active':'')+'">'+label+' <small>'+counts[k]+'</small></button>').join('')
 $('#library').innerHTML='<div class="row title"><h1>Bộ nhớ</h1><a href="'+(cards.length?'#on-tap':'#tra-tu')+'" class="primary">'+(cards.length?'Ôn tập · '+p.total:'Tra từ mới')+icon('arrow')+'</a></div>'+
 (cards.length?'<div class="row filters"><input id="filter" aria-label="Tìm trong bộ nhớ" placeholder="Tìm từ hoặc nghĩa…" value="'+html(filter)+'"><div>'+filters+'</div></div><div id="list"></div>':
 '<div class="empty">'+icon('layers')+'<h2>Bộ nhớ đang trống</h2><p>Tra một từ và thêm nghĩa bạn muốn ghi nhớ.</p><a class="soft" href="#tra-tu">Tra từ</a></div>')
 if(!cards.length)return
 $('#filter').oninput=e=>{filter=e.target.value;listCards()}
 $$('#library [data-group]').forEach(b=>b.onclick=()=>{groupFilter=b.dataset.group;library()})
 listCards()
}
const clockLabel=ms=>new Date(ms).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'})
const dateLabel=ms=>new Date(ms).toLocaleDateString('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric'})
function listCards(limit=60){
 const p=today(),active=new Set(p.queue)
 const ids=new Map(cards.map((c,i)=>[c,i]))
 const source=groupFilter==='today'?p.queue:cards.slice().reverse()
 const match=source.filter(c=>(groupFilter==='all'||groupFilter==='today'||stage(c)===groupFilter)&&(c.word+' '+c.meaning).toLowerCase().includes(filter.trim().toLowerCase()))
 $('#list').innerHTML=match.slice(0,limit).map(c=>{
  const state=stage(c)
  const status=active.has(c)?(c.due>now()?'Hẹn '+clockLabel(c.due):'Sẵn sàng'):
    (state==='New'?'Chờ lượt mới':dateLabel(c.due))
  return '<article class="entry">'+picture(c.art)+'<div class="entryText"><div class="term"><b>'+html(c.word)+'</b>'+speaker(c.word)+badge(c.pos)+'</div><p>'+html(c.meaning)+'</p></div><span class="due"><span class="stage '+state+'">'+state+'</span>'+status+'</span><button class="icon" data-edit="'+ids.get(c)+'" aria-label="Sửa thẻ">'+icon('edit')+'</button></article>'
 }).join('')||'<p class="empty">Không tìm thấy thẻ phù hợp.</p>'
 if(match.length>limit){
  $('#list').insertAdjacentHTML('beforeend','<button id="next" class="soft">Xem thêm</button>')
  $('#next').onclick=()=>listCards(limit+60)
 }
}
function dailySummary(p,c){
 const stageOfCurrent=c?stage(c):''
 const counters=stages.map(name=>'<div class="counter '+name+'" '+(stageOfCurrent===name?'aria-current="step"':'')+'><span>'+name+'</span><b>'+p[name].length+'</b><small>'+labels[name]+'</small></div>')
 const progress=p.limit===0?'Đã tạm dừng <b>New</b>':
   p.used>p.limit?'Đã học <b>'+p.used+'</b> thẻ mới':'Đã học <b>'+p.used+'/'+p.limit+'</b> thẻ mới'
 return '<div class="counters" aria-label="Hàng đợi hôm nay">'+counters.join('')+'</div>'+
  '<div class="progressRow"><span>'+progress+'</span>'+
  '<button class="more" id="changeLimit">'+icon('gear')+'Giới hạn New</button></div>'
}
function doneMessage(p){
 let message='Chọn một nghĩa để bắt đầu học.'
 if(cards.length){
  const lines=[]
  if(p.waiting)lines.push(p.waiting+' thẻ mới đang chờ'+(p.limit?' lượt học tiếp theo.':' vì giới hạn đang là 0.'))
  if(Number.isFinite(p.nextTime))lines.push('Lượt tiếp theo lúc '+clockLabel(p.nextTime)+' ngày '+dateLabel(p.nextTime)+'.')
  message=lines.join(' ')
 }
 return '<div class="empty done">'+icon('check')+'<h2>'+(cards.length?'Đã ôn hết thẻ đến hạn':'Chưa có thẻ để ôn')+'</h2><p>'+message+'</p><a href="#tra-tu" class="primary">Tra từ mới '+icon('arrow')+'</a></div>'
}
function intervalLabel(c,n,at){
 const next=grade(c,n,at)
 if(next.fsrs.scheduled_days)return next.fsrs.scheduled_days+' ngày'
 if(next.due>=studyDay(at).end)return '04:00'
 return timeLeft(next.due,at)
}
function review(){
 const stamp=now(),p=today(stamp)
 const c=p.next,started=c!==front
 if(started)flipped=false
 front=c
 displayedDay=p.day
 const root=$('#review')
 const back=undo?'<button class="more" id="undo">↶ Hoàn tác</button>':''
 root.innerHTML='<div class="row title"><h1>Ôn tập</h1>'+back+'</div>'+dailySummary(p,c)
 $('#changeLimit').onclick=()=>{settings();$('#newLimit').select()}
 if(undo)$('#undo').onclick=()=>{
   if(persist(undo.cards,undo.days,undo.usage)){undo=null;front=null;flipped=false;review()}
 }
 if(!c){root.insertAdjacentHTML('beforeend',doneMessage(p));return}
 const grades=['Quên','Khó','Nhớ','Dễ']
 const controls=flipped?'<div class="ratings">'+grades.map((label,i)=>'<button data-grade="'+(i+1)+'" title="'+['Again','Hard','Good','Easy'][i]+'">'+label+'<small>'+intervalLabel(c,i+1,stamp)+'</small></button>').join('')+'</div>':'<button class="primary wide" id="flip">Hiện đáp án</button>'
 const ahead=c.due>stamp?'Học sớm · hẹn '+clockLabel(c.due):'Còn '+p.total+' thẻ'
 root.insertAdjacentHTML('beforeend','<div class="session"><div class="row">'+badge(c.pos)+'<span id="scheduleHint">'+ahead+'</span></div><div class="face">'+wordTitle(c.word,c.ipa)+
  (flipped?picture(c.art)+'<h3>'+html(c.meaning)+'</h3>'+example(c,true)+(c.example?speaker(c.example,'Nghe câu ví dụ'):''):
   '<p>Bạn nhớ nghĩa của từ này không?</p>'+(c.example?'<details><summary>Gợi ý bằng ví dụ</summary>'+example(c)+'</details>':'<details><summary>Gợi ý bằng hình ảnh</summary>'+picture(c.art)+'</details>'))+
  '</div>'+controls+'</div><p class="shortcuts">'+(flipped?'Dùng phím 1 – 4 để đánh giá':'Nhấn phím cách để hiện đáp án')+'</p>')
 if(!flipped)$('#flip').onclick=()=>{flipped=true;review()}
 if(started&&auto)speak(c.word,$('#review .sound'))
}
function rate(n){
 if(!front||!flipped||view!=='on-tap')return
 const at=now(),p=today(at)
 if(front!==p.next||displayedDay!==p.day){flipped=false;review();return}
 const before={cards,days,usage}
 const next=grade(front,n,at)
 const nextUsage={day:p.day,used:p.used+Number(stage(front)==='New')}
 if(!persist(cards.map(c=>c===front?next:c),[...new Set([...days,p.day])],nextUsage))return
 undo=before;front=null;flipped=false;review()
}
function settings(){
 dialog('Cài đặt','<form id="limits"><label for="newLimit">Số thẻ New mỗi ngày</label>'+
 '<div class="row"><input id="newLimit" type="number" inputmode="numeric" min="0" max="9999" step="1" required value="'+limits.limit+'"><button class="primary">Lưu giới hạn</button></div>'+
 '<p>Chỉ tính lần chấm đầu tiên của mỗi thẻ mới. Đặt 0 để tạm dừng New. Studying và Review không giới hạn.</p>'+
 '<p>Ngày học bắt đầu lúc 04:00 theo giờ trên thiết bị.</p></form><hr>'+
 '<label>Giọng đọc<select id="accent"><option value="en-US">Tiếng Anh (Mỹ)</option><option value="en-GB">Tiếng Anh (Anh)</option></select></label>'+
 '<label class="line"><input type="checkbox" id="auto">Tự đọc từ khi ôn tập</label><button class="soft" id="try">'+icon('sound')+'Nghe thử</button><hr><h3>Dữ liệu cá nhân</h3>'+
 '<p>Thẻ và lịch ôn được lưu trên trình duyệt này. Hãy xuất bản sao trước khi đổi thiết bị hoặc xóa dữ liệu web.</p>'+
 '<div class="split"><button id="export" class="soft">Xuất bộ nhớ</button><button id="import" class="soft">Nhập bộ nhớ</button></div><p>Khi nhập tệp, thẻ trùng sẽ giữ lịch ôn mới hơn.</p>'+
 '<hr><p>Kho từ Anh–Việt từ <a href="https://kaikki.org/viwiktionary/" target="_blank" rel="noopener">Wiktionary qua Kaikki</a>. Lịch ôn dùng FSRS.</p><a href="https://github.com/modwwe/memento/blob/main/PHOTOS.md" target="_blank" rel="noopener">Nguồn ảnh và tác giả</a>')
 $('#accent').value=accent;$('#auto').checked=auto
 $('#limits').onsubmit=e=>{
   e.preventDefault()
   const limit=$('#newLimit').valueAsNumber
   if(!persist(cards,days,usage,preferences({limit})))return
   modal.close()
   if(view==='on-tap')review()
   if(view==='bo-nho')library()
   notify('Đã đặt giới hạn '+limit+' thẻ New mỗi ngày')
 }
 $('#accent').onchange=e=>{accent=e.target.value;persist()}
 $('#auto').onchange=e=>{auto=e.target.checked;persist()}
 $('#try').onclick=e=>speak('Welcome to Memento.',e.currentTarget)
 $('#export').onclick=()=>{
   const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,cards,days,usage,limits})],{type:'application/json'}))
   const a=document.createElement('a')
   a.href=url;a.download='memento-'+dateKey(new Date())+'.json';a.click()
   setTimeout(()=>URL.revokeObjectURL(url),3000)
 }
 $('#import').onclick=()=>$('#load').click()
}
$('#settings').onclick=settings
$('#load').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 e.target.value=''
 try{
  if(file.size>12000000)throw Error()
  const json=await file.text(), imported=restore(json), backup=JSON.parse(json),history=backup.days
  const nextDays=Array.isArray(history)?history.filter(v=>typeof v==='string'&&/^\d{4}-\d{1,2}-\d{1,2}$/.test(v)):[]
  const combined=merge(cards,imported)
  const {day,used}=plan(combined,{usage})
  const nextUsage={day,used:Math.max(used,usedToday(backup.usage,day))}
  const nextLimits=cards.length||!backup.limits?limits:preferences(backup.limits)
  if(persist(combined,[...new Set([...days,...nextDays])],nextUsage,nextLimits)){
   modal.close();route();notify('Đã nhập bộ nhớ · '+cards.length+' thẻ')
  }
 }catch{modal.close();notify('Tệp không hợp lệ. Hãy chọn bản sao JSON của Memento.')}
}
function route(){
 const page=location.hash.slice(1)
 view=['bo-nho','on-tap'].includes(page)?page:'tra-tu'
 $('#toast').hidden=true
 front=null;flipped=false;undo=null
 if(modal.open)modal.close()
 for(const a of $$('nav a'))a.setAttribute('aria-current',a.hash==='#'+view?'page':'false')
 $('#lookup').hidden=view!=='tra-tu'
 $('#library').hidden=view!=='bo-nho'
 $('#review').hidden=view!=='on-tap'
 if(view==='bo-nho'){filter='';groupFilter='all';library()}
 else if(view==='on-tap')review()
 else if(word)renderResults()
 else lookup(recent[0]||'light',false)
 header()
 window.scrollTo(0,0)
}
window.onhashchange=route
window.addEventListener('storage',e=>{if(e.key===storage){read();route();hints()}})
document.addEventListener('keydown',e=>{
 if(modal.open||view!=='on-tap'||!front||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
 if(!flipped&&e.code==='Space'&&!e.target.closest('button,summary,a')){
  e.preventDefault();$('#flip').click()
 }else if(flipped&&/^[1-4]$/.test(e.key))rate(+e.key)
})
function refreshSchedule(){
 const p=today()
 header(p)
 if(modal.open)return
 if(view==='on-tap'){
   if(displayedDay!==p.day||p.next!==front)review()
   else if(front&&front.due<=now())$('#scheduleHint').textContent='Còn '+p.total+' thẻ'
 }
 if(view==='bo-nho'&&libraryDue!==signature(p)&&document.activeElement!==$('#filter'))library()
}
setInterval(refreshSchedule,15000)
window.addEventListener('focus',refreshSchedule)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshSchedule()})
modal.addEventListener('close',refreshSchedule)
read();hints();route()
fetchData('words').then(index=>{words=index;if(document.activeElement===query)suggestions()}).catch(()=>{})
