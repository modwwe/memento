// Study days are based on local calendar dates, including daylight-saving transitions.
export const dateKey=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')
export function studyDay(at=Date.now()){
 const date=new Date(at)
 if(date.getHours()<4)date.setDate(date.getDate()-1)
 date.setHours(4,0,0,0)
 const start=+date,day=dateKey(date)
 const end=date.setDate(date.getDate()+1)
 return {day,start,end}
}
export function afterDays(at,days){
 const date=new Date(studyDay(at).start)
 return date.setDate(date.getDate()+days)
}
export function preferences(input={}){
 const limit=input?.limit
 return {limit:Number.isInteger(limit)&&limit>=0&&limit<=9999?limit:20}
}
export function usedToday(usage,day){
 return usage?.day===day && Number.isSafeInteger(usage.used) && usage.used>=0 ? usage.used : 0
}
export const stages=['New','Studying','Review']
export const stage=c=>['New','Studying','Review','Studying'][c.fsrs.state]

export function plan(cards,options={}){
 const {at=Date.now(),usage}=options
 const {limit}=preferences(options)
 const {day,start,end}=studyDay(at)
 let started=0,nextTime=Infinity
 const eligible=[]
 for(const c of cards){
  // Old backups with a single review also have a known first-study date.
  const first=c.introducedAt??(c.fsrs.reps===1?+new Date(c.fsrs.last_review):null)
  if(first!=null&&first>=start&&first<end)started++
  if(c.due<end)eligible.push(c)
  else nextTime=Math.min(nextTime,studyDay(c.due).start)
 }
 const used=Math.max(started,usedToday(usage,day))
 const slots=Math.max(0,limit-used)
 const groups={New:[],Studying:[],Review:[]}
 const queue=[]
 let waiting=0
 // Stable sort: a card's learning state never affects its place in line.
 eligible.sort((a,b)=>a.due-b.due)
 for(const c of eligible){
  const group=stage(c)
  if(group==='New'&&groups.New.length>=slots){waiting++;continue}
  groups[group].push(c)
  queue.push(c)
 }
 if(waiting&&limit)nextTime=Math.min(nextTime,end)
 return {...groups,waiting,used,limit,day,start,end,nextTime,queue,next:queue[0],total:queue.length}
}
