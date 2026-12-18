const prefix = 'wonder-atlas-' + self.registration.scope + '-'
const version = prefix+'voice-d1b482f0755d17c9f209'
const files = [
  ...["voice-en-ccb387cae14387f49a7a.bin","voice-fr-da48046dac816953bd7c.bin","voice-sv-21c5a55d8b4d16fe6189.bin"], // audio bundles
  './','index.html','manifest.webmanifest','style.css','main.js','elements.js','topics.js','icons.js','lava.js',
  'guide.js','guide.css','field-notes.js','lake.js','credits.js','words.js','narrator.js','recordings.js',
  ...('sun mercury venus earth mars jupiter saturn uranus neptune moon '+
      'cloud rain storm snow fog rainbow tornado lake '+
      'egg caterpillar chrysalis emerge monarch spawn tadpole legs froglet frog '+
      'nest hatch chicks hen seed seedling bud flower seeds').split(' ').map(id=>'art/'+id+'.webp'),
  ...['planet.svg','icon180.png','icon192.png','icon512.png','source-serif-4.woff2','source-sans-3.woff2','cutaway.svg',
    'elements.webp','volcano.webp','dinos.webp',...(
      'balloons pencils diver neon salt foil chip sulfur chain wire bananas milk ring spoon filament bismuth '+
      'rex triceratops stegosaurus brachiosaurus velociraptor ankylosaurus spinosaurus parasaurolophus diplodocus '+
      'bones0 bones1 bones2 bones3 bones4 bones5 bones6 bones7 bones8 cone crater strata channel coast plume'
    ).split(' ').map(id=>id+'.webp')].map(file=>'art/'+file)
]
self.addEventListener('install',event=>event.waitUntil(
  caches.open(version).then(cache=>cache.addAll(files.map(file=>new Request(file,{cache:'reload'}))))
))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for (const key of await caches.keys()) if (key.startsWith(prefix) && key!==version) await caches.delete(key)
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  const req=event.request
  if (req.method==='GET' && req.url.startsWith(self.registration.scope))
    event.respondWith(caches.open(version).then(async cache=>(await cache.match(req,{ignoreSearch:true})) || fetch(req)))
})
