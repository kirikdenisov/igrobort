import {mkdirSync,writeFileSync} from 'node:fs'
export const bucketSize=48
const fields=new Set('id title city country game pic lat lng type desc genre realPic url shortGame realName originalName shape aliases approx boundary areaText areaSource routes draft originalShape reviewHint realAuthor realSource licenseName licenseUrl realStory'.split(' '))
export function compactPlace(p,i){
 const row=Object.fromEntries(Object.entries(p).filter(([k])=>fields.has(k)))
 // Preserve complete searchable description and collection summaries.
 if(p.draft&&row.desc)row.desc=row.desc.slice(0,320)
 if(p.draft&&row.realStory)row.realStory=row.realStory.slice(0,200)
 return {...row,detailBucket:Math.floor(i/bucketSize)}
}
export function generateAtlas(dist,places,rounds,catalogMeta){
 const compact=places.map(compactPlace)
 mkdirSync(dist+'/details',{recursive:true})
 for(let i=0;i<places.length;i+=bucketSize)writeFileSync(dist+'/details/'+Math.floor(i/bucketSize)+'.json',JSON.stringify(places.slice(i,i+bucketSize)))
 writeFileSync(dist+'/atlas-data.js','const places='+JSON.stringify(compact)+';\nconst rounds='+JSON.stringify(rounds)+';\nconst catalogMeta='+JSON.stringify(catalogMeta)+';\n')
}
