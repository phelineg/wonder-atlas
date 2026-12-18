// Check the actual release (or a Pages URL passed as the first argument).
// No ElevenLabs key or local recording cache is required.
const {chromium}=require('playwright-core')
const http=require('node:http')
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const docs=path.resolve(__dirname,'../docs')
const types={js:'text/javascript',html:'text/html',css:'text/css',svg:'image/svg+xml',webp:'image/webp',woff2:'font/woff2'}
const server=http.createServer((req,res)=>{
  const file=req.url.slice(1)||'index.html'
  if (!/^(art\/)?[\w-]+\.\w+$/.test(file)) return res.writeHead(404).end()
  const stream=fs.createReadStream(path.join(docs,file))
  res.setHeader('Content-Type',types[file.split('.').pop()]||'application/octet-stream')
  stream.on('error',()=>res.writeHead(404).end()).pipe(res)
})
async function run(){
  const {recordings}=await import('../docs/recordings.js')
  const {script}=await import('../tools/script.mjs')
  for(const [i,lang] of ['en','fr','sv'].entries()){
    assert.deepEqual(Object.keys(recordings[lang].clips),[...script(i).lines.keys()])
  }
  if(!process.argv[2]) await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const base=process.argv[2]||'http://127.0.0.1:'+server.address().port+'/'
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true})
    await page.addInitScript(()=>{
      window.started=[]
      const Native=window.Audio
      window.Audio=function(){
        const player=new Native()
        player.muted=true
        player.onplaying=()=>window.started.push([player.playbackRate,player.preservesPitch])
        return player
      }
      localStorage.setItem('wonder-sound','false')
    })
    await page.goto(base+'#solar/earth')
    await page.waitForFunction(()=>navigator.serviceWorker.controller,null,{timeout:150000})
    await page.context().setOffline(true)
    await page.reload()
    const result=await page.evaluate(async()=>{
      const {recordings}=await import('./recordings.js')
      const context=new AudioContext({sampleRate:24000})
      const reports=[]
      for(const [language,voice] of Object.entries(recordings)){
        const bytes=await (await fetch(voice.file)).arrayBuffer()
        const hash=await crypto.subtle.digest('SHA-256',bytes)
        const hex=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')
        if(!voice.file.includes(hex.slice(0,20))||bytes.byteLength!==voice.bytes) throw Error('Bad bundle '+language)
        let offset=0,seconds=0
        for(const [text,[start,end]] of Object.entries(voice.clips)){
          if(start!==offset||end<=start) throw Error('Bad offset '+text)
          const clip=await context.decodeAudioData(bytes.slice(start,end))
          const samples=clip.getChannelData(0)
          if(clip.duration<0.15||!samples.some(s=>Math.abs(s)>0.01)) throw Error('Check clip '+text)
          offset=end
          seconds+=clip.duration
        }
        if(offset!==bytes.byteLength) throw Error('Unused bytes '+language)
        reports.push({language,file:voice.file,count:Object.keys(voice.clips).length,seconds:Math.round(seconds)})
      }
      await context.close()
      return reports
    })
    for(const report of result){
      assert.equal(report.file,recordings[report.language].file)
      console.log(report.language,report.count,'decoded clips,',report.seconds,'seconds')
    }
    for(const lang of [1,0,2]){
      await page.locator('select').selectOption(String(lang))
      await page.locator('[data-do="listen"]').first().tap()
      await page.waitForFunction(()=>window.started.length,null,{timeout:8000})
      const [rate,pitch]=await page.evaluate(()=>window.started.splice(0)[0])
      assert(Math.abs(rate-(lang===1?0.97/0.92:1))<0.0001 && pitch)
    }
    console.log('Offline playback passed',base)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close())
