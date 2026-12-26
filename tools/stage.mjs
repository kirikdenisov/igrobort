import {cpSync,mkdirSync,readdirSync,rmSync,statSync,writeFileSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const CONFIG=Function(readFileSync('config.js','utf8')+';return CONFIG')()
const dist='dist';rmSync(dist,{recursive:true,force:true});mkdirSync(dist)
for(const name of readdirSync('.')){
 if(!CONFIG.legal.editorPublic&&(/^(?:Editor\.html|editor-[\w-]+\.js|review\.(?:html|js|css))$/.test(name)))continue
 if(/\.(html|js|css|xml|txt|ttf|woff2?|svg|ico)$/i.test(name)&&!['START.txt','pages.js','sitemap.xml','atlas-data.js','place.html','game.html','city.html','games.html','cities.html','passport.html'].includes(name)&&!/^(?:place|game|city)-[a-z0-9_-]+\.html$/.test(name))cpSync(name,join(dist,name))
}
for(const kind of ['full','thumb'])cpSync('assets/media/'+kind,dist+'/assets/media/'+kind,{recursive:true})
writeFileSync(dist+'/.nojekyll','')
const {places,rounds,catalogMeta}=Function(readFileSync('data.js','utf8')+';return {places,rounds,catalogMeta}')()
const {reviewRecords}=Function(readFileSync('review-data.js','utf8')+';return {reviewRecords}')()
const compact=places.map(p=>p.draft?Object.fromEntries(Object.entries(p).filter(([k])=>!['findInGame','lookFor','infoSource','realStory','originalName','credit','description'].includes(k)).map(([k,v])=>[k,k==='desc'?v.slice(0,320):v])):p)
writeFileSync(dist+'/atlas-data.js','const places='+JSON.stringify(compact)+';\nconst rounds='+JSON.stringify(rounds)+';\nconst catalogMeta='+JSON.stringify(catalogMeta)+';\n')
for(const script of ['build-pages.mjs','check-site.mjs']){
 const r=spawnSync(process.execPath,[script,'--root',dist],{stdio:'inherit'});if(r.error||r.status!==0)process.exit(r.status||1)
}
const walk=p=>readdirSync(p,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(p,e.name)):[join(p,e.name)])
const files=walk(dist),size=files.reduce((n,f)=>n+statSync(f).size,0)
const ids=new Set(places.map(p=>p.id))
const report={version:CONFIG.version,locations:places.length,verified:places.filter(p=>!p.draft).length,unverifiedMapped:places.filter(p=>p.draft).length,catalogRecords:reviewRecords.length,unmapped:reviewRecords.filter(r=>!ids.has(r.id)&&!r.duplicateOf&&!Number.isFinite(r.place.lat)).length,duplicates:reviewRecords.filter(r=>r.duplicateOf).length,quizzes:rounds.length,pages:files.filter(f=>f.endsWith('.html')).length,files:files.length,bytes:size,images:files.filter(f=>f.endsWith('.webp')).length,atlasDataBytes:statSync(dist+'/atlas-data.js').size,worldBytes:statSync(dist+'/world.js').size,rights:JSON.parse(readFileSync('rights-report.json','utf8')).missingByField}
writeFileSync('build-report.json',JSON.stringify(report,null,2)+'\n');console.log(report)
