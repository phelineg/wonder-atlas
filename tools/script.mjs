import {words} from '../docs/words.js'
import {elements} from '../docs/elements.js'
import {dinosaurs,layers,eruption,volcanoPhotos,discoveries} from '../docs/topics.js'
import {space,sky,water,cycles} from '../docs/field-notes.js'

export const voices = [
  {locale:'en-GB', name:'Gideon', id:'q1h5HGdnfVxp4TXTJRNN'},
  {locale:'fr-FR', name:'Justin Dore', id:'3BZLNrQEzQVYs6kPOW4S'},
  {locale:'sv-SE', name:'Bengt', id:'JhAQDwsLijg4qbxGNQGH'}
]

// Keys are the exact phrases used by the app. Expand symbols for the spoken version.
export function script(lang) {
  const {locale}=voices[lang]
  const t=s=>(words[s]||s).split('|')[lang]||s
  const lines=new Map()
  function add(text,spoken=text) {
    const clean=spoken.replaceAll(' · ', ', ').replace(/[!?.]\. /g,s=>s[0]+' ')
      .replaceAll(' & ',' and ').replace(/\s+/g,' ').trim()
    if (!clean || /undefined|\||≈/.test(clean)) throw Error('Invalid text '+clean)
    lines.set(text,clean)
  }
  for(const key of ['title','favourites','elements','table','explain','volcano','dinos','solar','weather','life','again','rightAnswer']) add(t(key))
  for(const discovery of discoveries) add(t(discovery))
  for(const e of elements) add([e.names[lang],...e.traits.map(t),e.facts[lang]].join('. '))
  for(const [name,length,diet,place,period,...info] of dinosaurs) {
    const text=[name,t(diet),t(place),length.toLocaleString(locale)+' m',t(period),info[lang]].join('. ')
    const size=({12:['twelve','douze','tolv'],9:['nine','neuf','nio'],22:['twenty-two','vingt-deux','tjugotvå'],1.8:['one point eight','un virgule huit','en komma åtta'],8:['eight','huit','åtta'],14:['fourteen','quatorze','fjorton'],26:['twenty-six','vingt-six','tjugosex']})[length]?.[lang]??length.toLocaleString(locale)
    add(text,text.replace(length.toLocaleString(locale)+' m.',size+[' metres.',' mètres.',' meter.'][lang]))
  }
  for(const row of [...layers.map(x=>x.slice(2)),...eruption,...volcanoPhotos.map(x=>x.slice(1))]) add(row.map(t).join('. '))
  for(const [,name,info] of [...space,...sky,...cycles.flatMap(([,rows])=>rows)]) add(t(name)+'. '+t(info))
  for(const [name,info] of water) add(t(name)+'. '+t(info))
  for(const [,rows] of cycles) for(const [,name] of rows) add(t(name)+'. '+t('nextPhoto'))
  for(const [i,planet] of space.entries()) {
    const [big,small]=[planet,space[i===3?9:3]].sort((a,b)=>b[3]-a[3])
    const ratio=big[3]/small[3]
    if(ratio<1.1) {add(t('same'));continue}
    const value=Number(ratio.toPrecision(3)).toLocaleString(locale)
    const text=t(big[1])+' ≈ '+value+' '+t('times')+' '+t(small[1]).replace(/^(Terre|Lune)$/,'la $1')
    let spoken=text.replace('≈',['is about','mesure environ','är ungefär'][lang])
    if(lang===0) spoken=spoken.replace(/^Sun /,'The Sun ').replace(/as Moon$/,'as the Moon')
    if(lang===1) spoken=spoken.replace(/^Soleil /,'Le Soleil ').replace(/^Terre /,'La Terre ')
    add(text,spoken+'.')
  }
  const sample=space[3].slice(1,3).map(t).join('. ')
  return {lines,sample}
}
