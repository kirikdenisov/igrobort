// Explicit online audit. Does not change source data, issue permissions or download pictures.
import {readFileSync as read,writeFileSync as write} from 'node:fs'
const places=Function(read('data.js','utf8')+';return places')()
const entries=new Map()
for(const p of places.filter(p=>!p.draft)){
 try{
  const url=new URL(p.realSource)
  if(url.hostname!=='commons.wikimedia.org'||!url.pathname.startsWith('/wiki/File:'))continue
  const title=decodeURIComponent(url.pathname.slice(6)).replaceAll('_',' ')
  const row=entries.get(title)||{title,records:[]}
  row.records.push({id:p.id,author:p.realAuthor,license:p.licenseName,url:p.licenseUrl});entries.set(title,row)
 }catch{}
}
const list=[...entries.values()],results=[]
const plain=v=>String(v||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim()
for(let i=0;i<list.length;i+=20){
 const batch=list.slice(i,i+20)
 const url=new URL('https://commons.wikimedia.org/w/api.php')
 url.search=new URLSearchParams({action:'query',prop:'imageinfo',iiprop:'extmetadata',iiextmetadatafilter:'Artist|LicenseShortName|LicenseUrl|Copyrighted|AttributionRequired',titles:batch.map(r=>r.title).join('|'),redirects:'1',format:'json',formatversion:'2',maxlag:'5'}).toString()
 try{
  const res=await fetch(url,{headers:{'User-Agent':'IgrobortRightsAudit/0.4.3.1 (https://github.com/kirikdenisov/igrobort)'},signal:AbortSignal.timeout(30000)})
  if(!res.ok)throw Error('HTTP '+res.status)
  const data=await res.json();if(data.error)throw Error(data.error.code)
  const query=data.query||{},aliases=new Map([...(query.normalized||[]),...(query.redirects||[])].map(r=>[r.from,r.to]))
  for(const row of batch){
   let title=row.title;for(let j=0;j<5&&aliases.has(title);j++)title=aliases.get(title)
   const page=query.pages?.find(p=>p.title===title)
   const meta=page?.imageinfo?.[0]?.extmetadata
   const license=plain(meta?.LicenseShortName?.value),licenseUrl=plain(meta?.LicenseUrl?.value),artist=plain(meta?.Artist?.value)
   results.push({...row,remoteTitle:title,status:meta?'metadata-retrieved':'missing-or-no-metadata',remote:{license,licenseUrl,artist},licenseNameMatches:meta?row.records.every(r=>r.license===license):false})
  }
 }catch(e){for(const row of batch)results.push({...row,status:'request-failed',error:e.message})}
 await new Promise(r=>setTimeout(r,1000))
}
write('commons-verification.json',JSON.stringify({checkedAt:new Date().toISOString(),files:list.length,results,notice:'Remote metadata is evidence to review, not legal clearance; compare author, license, source, and the actual image.'},null,2)+'\n')
console.log('Commons files',list.length,'retrieved',results.filter(r=>r.status==='metadata-retrieved').length)
if(results.some(r=>r.status==='request-failed'))process.exitCode=1
