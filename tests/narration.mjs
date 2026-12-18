// No external requests or credentials. All generated files go into a disposable project.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {script,voices} from '../tools/script.mjs'

const root=fileURLToPath(new URL('../', import.meta.url))
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'wonder-atlas-'))
const total=voices.reduce((n,_,i)=>n+script(i).lines.size,0)
try {
  for(const name of ['tools','docs']) {
    fs.mkdirSync(path.join(temp,name))
    for (const file of fs.readdirSync(path.join(root,name))) if (/\.m?js$/.test(file))
      fs.copyFileSync(path.join(root,name,file),path.join(temp,name,file))
  }
  fs.writeFileSync(path.join(temp,'fake.mjs'),`
    import assert from 'node:assert/strict'
    let count=0
    globalThis.fetch=async (url,options)=>{
      assert(url.startsWith('https://api.elevenlabs.io/v1/text-to-speech/'))
      assert.equal(options.headers['xi-api-key'],'mock')
      const body=JSON.parse(options.body)
      assert(['en','fr','sv'].includes(body.language_code))
      assert.equal(body.model_id,'eleven_flash_v2_5')
      count++
      return new Response('ID3'+'x'.repeat(1021))
    }
    process.on('exit',()=>console.log('requests',count))
  `)
  function run(mode,expected,...args) {
    const result=spawnSync(process.execPath,['--import','./fake.mjs','tools/narrate.mjs',mode,...args],{
      cwd:temp,encoding:'utf8',env:{...process.env,ELEVENLABS_API_KEY:'mock'}
    })
    assert.equal(result.status,0,result.stderr)
    assert(result.stdout.trim().endsWith('requests '+expected),result.stdout.slice(-100))
  }
  run('estimate',0)
  run('preview',3)
  run('preview',0)
  run('generate',total-3,'--confirm-full')
  run('pack',0)
  run('pack',0)
  const {recordings}=await import(pathToFileURL(path.join(temp,'docs/recordings.js')))
  const worker=fs.readFileSync(path.join(temp,'docs/worker.js'),'utf8')
  for(const [i,voice] of voices.entries()) {
    const pack=recordings[voice.locale.slice(0,2)]
    const {lines,sample}=script(i)
    assert.equal(Object.keys(pack.clips).length,lines.size)
    assert.equal(pack.bytes,lines.size*1024)
    assert.equal(pack.clips[sample][1]-pack.clips[sample][0],1024)
    assert.equal(worker.split(pack.file).length,2)
  }
  globalThis.fetch=async file=>new Response(fs.readFileSync(path.join(temp,'docs',file)))
  const rates=[]
  let plays=0,fallbacks=0
  globalThis.window=globalThis
  globalThis.Audio=class { pause() {} async play() {assert(this.preservesPitch); rates.push(this.playbackRate);plays++;queueMicrotask(()=>this.onended?.())} }
  const {playClip,stopClip}=await import(pathToFileURL(path.join(temp,'docs/narrator.js')))
  const fallback=()=>fallbacks++
  const pending=playClip('en',script(0).sample,fallback)
  stopClip()
  await pending
  assert.equal(plays,0)
  for(const [i,voice] of voices.entries()) {
    await playClip(voice.locale.slice(0,2),script(i).sample,fallback)
    await new Promise(resolve=>setImmediate(resolve))
  }
  await playClip('sv',['Rätt!',script(2).sample],fallback)
  await new Promise(resolve=>setImmediate(resolve))
  await playClip('en','missing',fallback)
  assert.equal(plays,5)
  assert.deepEqual(rates,[1,0.97/0.92,1,1,1])
  assert.equal(fallbacks,1)
  console.log('Verified preview, reuse, '+total+' mock clips, packing, playback, cancellation and fallback')
} finally {
  if(path.dirname(temp)===path.resolve(os.tmpdir()) && path.basename(temp).startsWith('wonder-atlas-'))
    fs.rmSync(temp,{recursive:true,force:true})
}
