import {sprites,keywords,grid} from './data/images.mjs'
const photos=['forest','feather','candle','book','sea','run','spring','bird','apple','match','sun','soft','balloons']
const labels=['Rừng cây','Lông vũ','Nến','Sách','Biển','Chạy bộ','Mùa xuân','Chim','Táo','Diêm','Nắng','Lông tơ','Khinh khí cầu']
const topics=[
 ['0',/rừng|cây cối|khu rừng/],['1',/lông vũ|nhẹ cân|lông chim/],['2',/thắp sáng|ngọn nến|đốt nến/],
 ['3',/sách|tài liệu|đọc sách/],['4',/đại dương|biển cả|thuyền buồm|biển khơi/],['5',/chạy bộ|chạy đua/],
 ['6',/mùa xuân|hoa anh đào/],['7',/con chim|chim chóc|chim cổ đỏ/],['8',/quả táo|trái táo/],['9',/châm lửa|que diêm/],
 ['10',/ánh sáng|ánh nắng|tia nắng/],['12',/khinh khí cầu/],
 ['1f4ac',/giao tiếp|đối thoại|trò chuyện|thảo luận/],['1f9e0',/trí nhớ|suy nghĩ|trí óc|tư duy|tâm trí/],
 ['1f4bb',/máy tính|phần mềm|lập trình|tin học/],['1f4da',/học tập|học hỏi|kiến thức|nghiên cứu/],
 ['1f3af',/mục tiêu|mục đích|đích đến/],['1f4a1',/phát minh|sáng tạo|ý tưởng|giải pháp/],
 ['1f60a',/hạnh phúc|vui vẻ|sung sướng/],['1f3c6',/thành công|chiến thắng|thắng lợi/],
 ['1f91d',/hợp tác|tương tác|giúp đỡ|hỗ trợ/],['1f4c8',/phát triển|tăng lên|tăng trưởng|tiến bộ/],
 ['1f4b0',/tài chính|tiền bạc|thu nhập/],['1f4bc',/kinh doanh|doanh nghiệp|nghề nghiệp/],
 ['1f4cd',/địa điểm|vị trí/],['23f0',/thời gian|thời điểm/],['1f3a8',/nghệ thuật|hội họa/],
 ['1f30d',/thế giới|trái đất/],['1f6e1',/bảo vệ|bảo đảm|an toàn/],['2764',/yêu thương|tình yêu/]
]
const keyword=s=>Object.hasOwn(keywords,s)?keywords[s]:null
export const validArt=id=>Object.hasOwn(sprites,id)||Object.hasOwn(photos,id)&&/^\d+$/.test(id)
export function illustrate(word,pos,meaning,preferred){
 if(preferred&&validArt(preferred))return preferred
 const text=meaning.toLowerCase()
 const topic=topics.find(([id,re])=>validArt(id)&&re.test(text))
 if(topic)return topic[0]
 const brief=text.split(/[,;(]/)[0].trim().replace(/^(sự|cái|con|quả|chiếc|một|việc) /,'')
 const found=keyword(brief)||keyword(word.toLowerCase())
 if(found)return found
 return ({noun:'1f4e6',verb:'26a1',adj:'1f3a8',adv:'1f4ab'})[pos]||'1f4dd'
}
export function picture(id){
 if(!validArt(id))id='3'
 if(Object.hasOwn(photos,id))return '<div class="art"><img loading="lazy" src="./assets/photos/'+photos[id]+'.jpg" alt="'+labels[id]+'"></div>'
 const [i,label]=sprites[id]
 const step=100/(grid-1), x=i%grid, y=Math.floor(i/grid)%grid
 const sheet=Math.floor(i/(grid*grid))
 return '<div class="art tile t'+(i%5)+'"><span role="img" aria-label="'+label.replaceAll('"','&quot;')+'" style="background-size:'+grid*100+'% auto;background-image:url(./assets/emoji-'+sheet+'.webp);background-position:'+x*step+'% '+y*step+'%"></span></div>'
}
export function findArt(text,chosen){
 const query=text.trim().toLowerCase()
 let ids=labels.map((label,n)=>String(n)).filter(n=>[labels[n],photos[n]].join(' ').toLowerCase().includes(query))
 if(!query)ids.unshift(chosen,'1f4a1','1f4ac','1f9e0','1f680','1f4da','1f3af','2764','1f3a8','1f30d','1f604','1f91d','1f31f')
 else {
   if(keyword(query))ids.unshift(keyword(query))
   for(const [tag,id] of Object.entries(keywords))if(tag.includes(query))ids.push(id)
 }
 return [...new Set(ids)].filter(validArt).slice(0,30)
}
