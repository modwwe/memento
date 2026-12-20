const lower = s => s.toLowerCase().trim()
const parts = s => s.split(/[,;]+/).map(lower).filter(Boolean)
const synonyms = [
 'hạnh phúc|sung sướng|vui sướng|vui vẻ','đẹp|xinh đẹp|xinh xắn',
 'tương tác|tác động qua lại|ảnh hưởng lẫn nhau','giao tiếp|giao thiệp|trao đổi thông tin',
 'bỏ rơi|ruồng bỏ|bỏ mặc','nhanh|nhanh chóng|mau lẹ|mau|mau chóng',
 'cứng|rắn|rắn chắc|cứng cáp','khó|khó khăn|gian nan|gian khổ|gay go|vất vả',
 'sáng chói|rực rỡ|sáng ngời|sáng sủa','vui tươi|vui vẻ|tươi vui',
 'nhanh trí|thông minh|sáng dạ|lanh trí','xinh xắn|đẹp đẽ|đẹp|xinh',
 'mạnh|mạnh mẽ|khỏe|khoẻ|khỏe mạnh','dễ|dễ dàng|đơn giản',
 'thích thú|hứng thú|quan tâm','tốt|tốt đẹp|hay','kết quả|thành quả',
 'nghiên cứu|học tập|học','tình yêu|tình yêu thương|tình thương',
 'giao tiếp|sự giao tiếp|sự trao đổi thông tin','kỷ niệm|kỉ niệm|ký ức|kí ức',
 'trí nhớ|khả năng ghi nhớ','chạy|chạy bộ|chạy đua|chạy thi','thắp|đốt|châm lửa',
 'bắt đầu|khởi đầu|khởi sự','kết thúc|chấm dứt','quan trọng|hệ trọng',
 'mua|mua sắm','trợ giúp|giúp đỡ|giúp','giữ gìn|bảo vệ','đáng yêu|dễ thương',
 'sự liên kết|liên kết|mối liên hệ','liên lạc|liên hệ','nhẹ|nhẹ cân',
 'can đảm|dũng cảm','lớn|to lớn|to','thông minh|sáng dạ','bé|nhỏ|nhỏ bé',
 'bình yên|yên bình|yên tĩnh|thanh bình','xây dựng|xây cất','nói|nói chuyện',
 'nghề nghiệp|nghề','thành công|thắng lợi','thay đổi|biến đổi|đổi thay'
].map(s=>s.split('|'))
// Two short translations listed together for several distinct English terms
// give extra evidence that the translations are close in this part of speech.
const pair=(p,a,b)=>p+'|'+(a<b?a+'|'+b:b+'|'+a)
export function collectPairs(records){
 const support=new Map()
 for(const [,rows] of records){
   const matches=new Set()
   for(const [p,g] of rows){
     if(g.length>72||/[();]/.test(g))continue
     const terms=parts(g)
     if(terms.length<2||terms.length>4)continue
     for(const [i,a] of terms.entries())for(const b of terms.slice(i+1))matches.add(pair(p,a,b))
   }
   for(const key of matches)support.set(key,(support.get(key)||0)+1)
 }
 return new Set([...support].filter(([,n])=>n>=3).map(([k])=>k))
}
function related(a,b,pos,pairs) {
 if(a===b || pairs?.has(pair(pos,a,b)) || synonyms.some(set=>set.includes(a)&&set.includes(b)))return true
 const [head,longer]=a.length<=b.length?[a,b]:[b,a]
 return head.includes(' ') && longer.startsWith(head+' ') && longer.length-head.length<16
}
export function groupMeanings(rows,pairs) {
 const groups=[]
 for (const [pos,gloss,example='',translation=''] of rows) {
   const candidates=parts(gloss)
   const matches=groups.filter(([p,g])=>pos===p && (lower(g)===lower(gloss) ||
     (g.length+gloss.length<115 && !/[()]/.test(g+gloss) &&
     parts(g).some(a=>candidates.some(b=>related(a,b,pos,pairs))))))
   const row=matches[0]
   if(!row) groups.push([pos,gloss,example,translation])
   else {
     const current=[pos,gloss,example,translation]
     for(const candidate of [current,...matches.slice(1)]){
       const [,other,phrase,vi]=candidate
       const existing=parts(row[1])
       const extra=other.split(/[,;]\s*/).filter(s=>!existing.includes(lower(s)))
       if(candidate!==current && row[1].length+extra.join(', ').length>115)continue
       if(extra.length && lower(row[1])!==lower(other))row[1]+=', '+extra.map(s=>s.charAt(0).toLowerCase()+s.slice(1)).join(', ')
       if(!row[2]&&phrase){row[2]=phrase;row[3]=vi}
       if(candidate!==current)groups.splice(groups.indexOf(candidate),1)
     }
   }
 }
 return groups
}
