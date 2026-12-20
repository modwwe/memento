// Build static image sprites from the extracted npm packages. Requires sharp.
const fs=require('node:fs'), path=require('node:path'), sharp=require('sharp')
const base=path.resolve(process.argv[2])
const emoji=lang=>require(path.join(base,'emojibase-data/package',lang,'data.json'))
const assets=path.join(base,'fluent-emoji-3d/package/assets')
const vi=new Map(emoji('vi').map(e=>[e.hexcode,e]))
const files=new Set(fs.readdirSync(assets))
const items=[]
for(const e of emoji('en')){
 const id=e.hexcode.toLowerCase().replace('-fe0f','')
 if(id.includes('-')||e.group>7)continue
 const name=[id,id+'-fe0f'].map(n=>n+'.webp').find(n=>files.has(n))
 if(!name)continue
 const v=vi.get(e.hexcode)
 items.push({id,name,en:e.label,vi:v?.label||e.label,tags:[...(e.tags||[]),...(v?.tags||[])]})
}
const map={},index={}
for(const [i,item] of items.entries()){
 const {id,en,vi}=item
 index[id]=[i,vi]
 for(const tag of item.tags)if(tag.length>2&&!(tag in map))map[tag]=id
}
for(const {id,en,vi} of items)for(const tag of [en,vi])map[tag.toLowerCase()]=id
async function build(){
 const n=12, size=128
 for(let a=0;a<items.length;a+=n*n){
  const tiles=[]
  for(const [j,item] of items.slice(a,a+n*n).entries()){
    const input=await sharp(path.join(assets,item.name)).resize(size,size,{fit:'contain',background:'#0000'}).png().toBuffer()
    tiles.push({input,left:(j%n)*size,top:Math.floor(j/n)*size})
  }
  await sharp({create:{width:size*n,height:size*n,channels:4,background:'#0000'}}).composite(tiles).webp({quality:84}).toFile('assets/emoji-'+a/(n*n)+'.webp')
 }
 fs.writeFileSync('data/images.mjs','export const grid='+n+'\nexport const sprites='+JSON.stringify(index)+'\nexport const keywords='+JSON.stringify(map)+'\n')
 console.log(items.length,Object.keys(map).length)
}
build()
