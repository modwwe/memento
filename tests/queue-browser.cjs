// Synthetic deck only. No access to the learner's storage or Anki collection.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.argv[2]||'http://127.0.0.1:8926/'
async function run(){
 const {save}=await import('../study.mjs')
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  for(const width of [390,1440]){
   const page=await browser.newPage({timezoneId:'Asia/Ho_Chi_Minh',viewport:{width,height:width===390?844:920}})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   const at=Date.parse('2026-06-01T09:00:00+07:00')
   await page.clock.install({time:new Date(at)})
   await page.clock.pauseAt(new Date(at+5000))
   await page.goto(url+'#on-tap')
   const click=sel=>page.locator(sel).click()
   const change=async n=>{
    await click('#changeLimit')
    await page.fill('#newLimit',String(n))
    await click('#limits button')
    await page.locator('dialog').waitFor({state:'hidden'})
   }
   const rate=async n=>{
    await click('#flip')
    await click('[data-grade="'+n+'"]')
   }
   const counts=async (expected,word)=>{
    assert.deepEqual(await page.locator('.counter b').allTextContents(),expected.map(String))
    if(word)assert.equal(await page.locator('.session h2').textContent(),word)
    else assert.equal(await page.locator('.session').count(),0)
   }
   const snap=async label=>{
    if(process.env.PREVIEW_DIR)await page.screenshot({path:process.env.PREVIEW_DIR+'/'+label+width+'.png',fullPage:true})
   }
   let cards=[]
   for(let i=1;i<=23;i++)cards=save(cards,{word:'word'+i,pos:'noun',meaning:'nghĩa '+i,art:'0'},at+i)
   await click('#settings')
   await page.locator('#load').setInputFiles({name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:1,cards}))})
   await page.waitForSelector('#flip')
   await counts([20,0,0],'word1')
   await change(2)
   await rate(3)
   await counts([1,1,0],'word2')
   await rate(2)
   await counts([0,2,0],'word2')
   assert.match(await page.locator('#scheduleHint').innerText(),/Học sớm/)
   await page.reload()
   await page.waitForSelector('#flip')
   await counts([0,2,0],'word2')
   await rate(4)
   await counts([0,1,0],'word1')
   await rate(3)
   await counts([0,0,0])
   await snap('new-limit')
   await click('#undo')
   await counts([0,1,0],'word1')
   await rate(3)
   await change(3)
   await counts([1,0,0],'word3')
   await change(0)
   await counts([0,0,0])
   await change(3)
   await page.clock.setSystemTime(new Date('2026-06-02T03:56:00+07:00'))
   await rate(3)
   await counts([0,0,0])
   await page.clock.setSystemTime(new Date('2026-06-02T04:00:01+07:00'))
   await page.clock.fastForward(16000)
   await counts([3,1,1],'word4')
   await snap('mixed')
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
   await click('nav a[href="#bo-nho"]')
   await click('[data-group="today"]')
   assert.deepEqual(await page.locator('#list b').allTextContents(),['word4','word5','word6','word1','word3'])
   await click('nav a[href="#on-tap"]')
   await change(0)
   await counts([0,1,1],'word1')
   await rate(1)
   await counts([0,2,0],'word3')
   assert.match(await page.locator('.progressRow').innerText(),/Đã tạm dừng/)
   await change(1)
   assert.equal(await page.locator('.progressRow b').innerText(),'0/1')
   assert.deepEqual(errors,[])
   console.log(width,'OK · New limit, restore, time order, early study, undo, rollover and unlimited reviews')
   await page.close()
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
