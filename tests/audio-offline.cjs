// Uses locally saved Earth samples. No credentials or external connections.
const {chromium}=require('playwright-core')
const http=require('node:http'), fs=require('node:fs')
const assert=require('node:assert/strict')
const preview=fs.readFileSync('.qa/narration/preview.html','utf8')
const data={}, records={}
const server=http.createServer((req,res)=>{
 const file=req.url.slice(1)||'index.html'
 if (!/^(art\/)?[\w-]+\.\w+$/.test(file)) return res.writeHead(404).end()
 const body=data[file]??(fs.existsSync('docs/'+file)?fs.readFileSync('docs/'+file):null)
 if(!body)return res.writeHead(404).end()
 const type={js:'text/javascript',html:'text/html',css:'text/css',svg:'image/svg+xml',webp:'image/webp',woff2:'font/woff2'}[file.split('.').pop()]||'application/octet-stream'
 res.writeHead(200,{'Content-Type':type}).end(body)
})
;(async()=>{
 const {voices,script}=await import('../tools/script.mjs')
 for (const [i,v] of voices.entries()){
  const code=v.locale.slice(0,2)
  const file='voice-'+code+'.bin'
  const mp3=preview.split('lang="'+code+'"')[1].match(/src="(\w+\.mp3)"/)[1]
  const bytes=fs.readFileSync('.qa/narration/'+mp3)
  data[file]=bytes
  records[code]={file,bytes:bytes.length,clips:{[script(i).sample]:[0,bytes.length]}}
 }
 data['recordings.js']='export const recordings='+JSON.stringify(records)
 data['worker.js']=fs.readFileSync('docs/worker.js','utf8').replace('const files = [','const files = [...'+JSON.stringify(Object.keys(data).filter(f=>f.endsWith('.bin')))+',')
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 for(const forced of [false,true]){
  const engine=chromium
  const browser=await engine.launch({channel:'chrome'})
  try {
   const page=await browser.newPage()
   page.setDefaultTimeout(5500)
   await page.addInitScript(forced=>{
    window.events=[]
    if(forced){
      window.Audio=class {pause(){} async play(){throw Error('Unsupported media')}}
      const Base=window.AudioContext
      window.AudioContext=class extends Base{
        createBufferSource(){
          const source=super.createBufferSource()
          source.connect=()=>{}
          const play=source.start.bind(source)
          source.start=()=>{play();window.events.push([source.playbackRate.value,source.buffer.duration>5])}
          return source
        }
      }
    } else {
      const Native=window.Audio
      window.Audio=function(){
        const player=new Native()
        player.muted=true
        player.onplaying=()=>window.events.push([player.playbackRate,player.preservesPitch])
        return player
      }
    }
    localStorage.setItem('wonder-sound','false')
   },forced)
   await page.goto('http://127.0.0.1:'+server.address().port+'/#solar/earth')
   await page.waitForFunction(()=>navigator.serviceWorker.controller)
   await page.context().setOffline(true)
   await page.reload()
   for (const lang of [1,0,2]){
    await page.locator('select').selectOption(String(lang))
    await page.locator('[data-do="listen"]').first().click()
    await page.waitForFunction(()=>window.events.length)
    const [rate,valid]=await page.evaluate(()=>window.events.splice(0)[0])
    console.log(engine.name(),forced?'decoded':'native',lang,rate,valid)
    assert(Math.abs(rate-(lang===1?0.97/0.92:1))<0.0001 && valid)
   }
  }finally{await browser.close()}
 }
})().catch(err=>{console.error(err.message);process.exitCode=1}).finally(()=>server.close())
