// Проверка локальных данных и опубликованных адресов. Нужен Node.js 20+.
import {readFileSync as read,existsSync as exists,readdirSync as ls} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const txt=f=>read(f,'utf8')
const imageOk=id=>/^[a-zA-Z0-9_-]+$/.test(id)&&['full','thumb'].every(kind=>exists('assets/media/'+kind+'/'+id+'.webp'))
const {places,rounds,collections,zoneError,CONFIG,pageIds,collectionIds}=Function(['config.js','data.js','catalog-core.js','geo.js','pages.js'].map(txt).join('\n;\n')+';return {places,rounds,collections,zoneError,CONFIG,pageIds,collectionIds}')()
let failed=0
function check(ok,msg){if(!ok){failed++;console.error('Ошибка · '+msg)}}
const ids=places.map(t=>t.id)
const groups=Object.values(collections).flat()
const keys=groups.map(g=>g.kind+'-'+g.id)
const expected=['','cities.html','games.html',...ids.map(id=>'place-'+id+'.html'),...keys.map(k=>k+'.html')]
const base=CONFIG.siteUrl
for(const f of ls('.').filter(n=>n.endsWith('.js'))){const r=spawnSync(process.execPath,['--check',f],{encoding:'utf8'});check(r.status===0,f+' · '+(r.stderr||'синтаксис'))}
const geo=Function(txt('world.js')+';return [land,lakes,rivers,labels]')();check(geo.every(g=>Array.isArray(g)&&g.length>0),'география мира')
check(base.startsWith('https://')&&base.endsWith('/'),'siteUrl')
const urls=[...txt('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1])
check(urls.length===expected.length&&new Set(urls).size===expected.length,'Количество адресов sitemap')
check(pageIds.length===ids.length&&ids.every(id=>pageIds.includes(id))&&collectionIds.length===keys.length&&keys.every(k=>collectionIds.includes(k)),'Пересобери pages.js')
for(const a of [ids,keys,rounds.map(r=>r[4])])check(new Set(a).size===a.length&&a.every(k=>/^[a-z0-9_-]+$/.test(k)),'Проверь идентификаторы')
for(const p of places){
 check(Number.isFinite(p.lat)&&Math.abs(p.lat)<=85&&Number.isFinite(p.lng)&&Math.abs(p.lng)<=180,p.id+' · координаты')
 check(p.pic&&p.title&&p.realName&&['point','area','route'].includes(p.shape),p.id+' · названия или тип')
 const error=zoneError(p);check(!error,p.id+' · '+error)
 for(const image of [p.pic,p.realPic,...(p.gallery||'').split(',')].filter(Boolean))check(imageOk(image.trim()),image)
}
for(const g of groups){
 check(imageOk(g.cover),g.cover)
 if(g.info.quiz)check(rounds.some(r=>r[4]===g.info.quiz),g.name+' · викторина')
}
for(const r of rounds)check(imageOk(r[2]),r[0])
for(const f of ls('.').filter(n=>n.endsWith('.html'))){
 if(/^(place|city|game)-[a-z0-9_-]+\.html$/.test(f)&&/<body class="reader" data-(?:place|kind)="/.test(txt(f)))check(expected.includes(f),f+' · устаревшая сгенерированная страница')
 for(const m of txt(f).matchAll(/(?:src|href)=["']?([a-z0-9_./-]+\.(?:js|css|html|jpg|webp))(?=["'?# >])/gi))check(exists(m[1]),f+' → '+m[1])
}
for(const f of expected){
 const file=f||'index.html'
 check(urls.includes(base+f),'sitemap '+f)
 if(!exists(file)){check(false,file);continue}
 const s=txt(file)
 const og=s.match(/property="og:image" content="([^"]+)"/);check(og&&og[1].startsWith(base)&&exists(og[1].slice(base.length)),file+' · og:image файл')
 check(s.includes('rel="canonical" href="'+base+f+'"')&&!s.includes('noindex')&&s.includes('og:image')&&s.includes('og:title'),file+' · метатеги')
}
console.log('Локаций',ids.length,'· территорий',places.filter(t=>t.shape==='area').length,'· адресов',urls.length,'· версия',CONFIG.version)
if(process.argv.includes('--live')){
 for(const f of [...expected,'sitemap.xml','config.js','data.js','app.js','geo.js','geo.css','assets/media/full/vice-city.webp']){
  try{
   const res=await fetch(base+f,{signal:AbortSignal.timeout(12000)})
   check(res.ok,base+f+' HTTP '+res.status)
   if(res.ok&&(!f||f.endsWith('.html'))){
    const s=await res.text()
    check(s.includes('geo.js?v='+CONFIG.version)&&s.includes('rel="canonical" href="'+base+f+'"'),base+f+' · версия или canonical')
   }else if(res.ok&&f.endsWith('.xml')){const readUrls=await res.text();check(urls.every(u=>readUrls.includes(u)),f)}
   else await res.body?.cancel()
  }catch(e){check(false,base+f+' · '+e.message)}
 }
}
console.log(failed?'Ошибок — '+failed:'Проверки пройдены')
process.exitCode=failed?1:0
