import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {voiceRate} from '../docs/narrator.js'
import {script,voices} from './script.mjs'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const mode=process.argv[2]??'estimate'
if (!['estimate','preview','generate','pack'].includes(mode)) throw Error('Choose estimate, preview, generate or pack')
const digest=value=>createHash('sha256').update(value).digest('hex').slice(0,20)
const folder='.qa/narration'
const format='mp3_44100_128'
const settings={stability:0.62,similarity_boost:0.75,speed:0.92}
const library=voices.map(({id,name,locale},index)=>{
  const {lines,sample}=script(index)
  const code=locale.slice(0,2)
  const clips=[...lines].map(([key,text])=>{
    const body={text,model_id:'eleven_flash_v2_5',language_code:code,voice_settings:settings}
    const hash=digest(JSON.stringify([id,format,body]))
    return {key,body,hash,id,name,code,file:folder+'/'+hash+'.mp3',sample:key===sample}
  })
  return {code,name,clips}
})
const all=library.flatMap(v=>v.clips)
const previews=all.filter(c=>c.sample)
const credits=clips=>clips.reduce((n,c)=>n+Math.ceil(c.body.text.length/2),0)
const characters=clips=>clips.reduce((n,c)=>n+c.body.text.length,0)
function valid(audio) {
  return audio.length>512 && (audio.toString('ascii',0,3)==='ID3' || (audio[0]===255 && (audio[1]&224)===224))
}
const cached=clip=>fs.existsSync(clip.file) && valid(fs.readFileSync(clip.file))
if (mode==='estimate' && process.argv[3]==='--json') {
  const remaining=all.filter(c=>!cached(c))
  console.log(JSON.stringify({total:all.length,remaining:remaining.length,credits:credits(remaining)}))
  process.exit(0)
}
for (const {name,clips} of library) console.log(name,clips.length,'clips /',characters(clips),'characters / ~'+credits(clips),'credits')
console.log('All:',all.length,'clips /',characters(all),'characters / ~'+credits(all),'credits')
console.log('Three previews: ~'+credits(previews),'credits, included in total. Custom voice rates may cost more.')
const pending=(mode==='preview'?previews:all).filter(c=>!cached(c))
console.log('Remaining at standard API rates: ~'+credits(pending)+' credits')
if (mode==='estimate') process.exit(0)
if (mode==='preview' && process.argv[3]==='--check') process.exit(pending.length ? 2 : 0)

async function record(clip,key) {
  const url='https://api.elevenlabs.io/v1/text-to-speech/'+clip.id+'?output_format='+format
  const res=await fetch(url,{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(60000),
    headers:{'xi-api-key':key,'Content-Type':'application/json',Accept:'audio/mpeg'},
    body:JSON.stringify(clip.body)
  })
  if (!res.ok) {
    const hint=({401:'Check key access and remaining credits.',403:'Check Text to Speech access and voice availability.',404:'Check this voice in My Voices.',429:'Try again later.'})[res.status]||'Check your ElevenLabs dashboard.'
    throw Error(clip.name+' returned HTTP '+res.status+'. '+hint)
  }
  const bytes=Buffer.from(await res.arrayBuffer())
  if (!valid(bytes)) throw Error('Unexpected audio format for '+clip.name)
  fs.writeFileSync(clip.file+'.part',bytes)
  fs.renameSync(clip.file+'.part',clip.file)
}

function writePreview() {
  const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;')
  const rows=previews.map(c=>'<section lang="'+c.code+'"><h2>'+c.name+' <small>'+c.code.toUpperCase()+'</small></h2><p>'+escape(c.body.text)+'</p><audio controls data-rate="'+voiceRate(c.code)+'" src="'+c.hash+'.mp3"></audio></section>')
  fs.writeFileSync(folder+'/preview.html','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Wonder Atlas · Earth</title><style>body{background:#f8f7f2;color:#193e41;font:18px/1.5 Georgia;max-width:680px;margin:4vh auto;padding:0 20px}section{border-top:1px solid #bec9c3;padding:10px 0 22px}audio{width:100%}small{font:13px system-ui;color:#926132}h2{margin-bottom:0}p{margin-top:5px}</style><h1>Wonder Atlas · Earth</h1>'+rows.join('')+'<script>for(const audio of document.querySelectorAll("audio")){audio.preservesPitch=true;audio.defaultPlaybackRate=audio.playbackRate=Number(audio.dataset.rate)}</script>')
}

function pack() {
  if (pending.length) throw Error('Generate missing clips before packaging.')
  const recordings={}
  for (const {code,clips} of library) {
    const chunks=[], offsets={}
    let cursor=0
    for (const c of clips) {
      const bytes=fs.readFileSync(c.file)
      offsets[c.key]=[cursor,cursor+bytes.length]
      chunks.push(bytes)
      cursor+=bytes.length
    }
    const bytes=Buffer.concat(chunks)
    const file='voice-'+code+'-'+digest(bytes)+'.bin'
    fs.writeFileSync('docs/'+file,bytes)
    recordings[code]={file,bytes:cursor,clips:offsets}
  }
  const data=JSON.stringify(recordings)
  fs.writeFileSync('docs/recordings.js','export const recordings = '+data+'\n')
  const worker=fs.readFileSync('docs/worker.js','utf8')
  const files=Object.values(recordings).map(r=>r.file)
  const updated=worker.replace(/const version = prefix\+'[^']+'/,"const version = prefix+'voice-"+digest(data)+"'")
    .replace(/const files = \[\s*(?:.*\/\/ audio bundles\s*)?/, 'const files = [\n  ...'+JSON.stringify(files)+', // audio bundles\n  ')
  if (!files.every(f=>updated.includes(f))) throw Error('Review offline worker before release')
  fs.writeFileSync('docs/worker.js',updated)
}

async function run() {
  if(mode==='pack') return pack()
  if(mode==='generate' && process.argv[3]!=='--confirm-full') throw Error('Full generation requires --confirm-full')
  if(mode==='preview' && (previews.length!==3 || credits(previews)>300)) throw Error('Unexpected preview size')
  const key=process.env.ELEVENLABS_API_KEY?.trim()
  if(pending.length && !key) throw Error('Use Preview voices.cmd or set ELEVENLABS_API_KEY locally.')
  fs.mkdirSync(folder,{recursive:true})
  for(const [index,clip] of pending.entries()) {
    console.log((index+1)+'/'+pending.length,clip.name)
    await record(clip,key)
  }
  if(mode==='preview') writePreview()
  console.log('Finished.')
}
run().catch(error=>{
  console.error(error instanceof TypeError ? 'Connection failed. Check your internet connection.' : error.message)
  process.exitCode=1
})
