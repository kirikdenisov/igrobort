// Проверка локальных данных и опубликованных адресов. Нужен Node.js 20+.
import {readFileSync as read,existsSync as exists,readdirSync as ls} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {legalFiles} from './legal-build.mjs'
const target=process.argv.indexOf('--root');process.chdir(target!==-1?resolve(process.argv[target+1]):fileURLToPath(new URL('./dist',import.meta.url)))
const txt=f=>read(f,'utf8')
const imageOk=id=>/^[a-zA-Z0-9_-]+$/.test(id)&&['full','thumb'].every(kind=>exists('assets/media/'+kind+'/'+id+'.webp'))
const {places,rounds,collections,zoneError,CONFIG,pageIds,collectionIds}=Function(['config.js','data.js','catalog-core.js','geo.js','pages.js'].map(txt).join('\n;\n')+';return {places,rounds,collections,zoneError,CONFIG,pageIds,collectionIds}')()
let failed=0
function check(ok,msg){if(!ok){failed++;console.error('Ошибка · '+msg)}}
const ids=places.map(t=>t.id)
const atlas=Function(txt('atlas-data.js')+';return places')();check(atlas.length===places.length&&atlas.every((p,i)=>p.id===places[i].id&&p.lat===places[i].lat&&p.lng===places[i].lng&&p.draft===places[i].draft),'Компактный атлас соответствует исходным точкам')
const chunks=new Map()
for(const [i,p] of places.entries()){
 const bucket=atlas[i].detailBucket
 check(Number.isInteger(bucket),p.id+' · detail bucket')
 if(!chunks.has(bucket))chunks.set(bucket,JSON.parse(txt('details/'+bucket+'.json')))
 check(JSON.stringify(chunks.get(bucket).find(q=>q.id===p.id))===JSON.stringify(p),p.id+' · полные данные')
}
check(chunks.size===ls('details').length,'Количество файлов деталей')
check(!exists('robots.txt')||new URL(CONFIG.siteUrl).pathname==='/','robots.txt только в корне домена')
check(exists('favicon.png'),'favicon.png')
const groups=Object.values(collections).flat()
const keys=groups.map(g=>g.kind+'-'+g.id)
const expected=['',...legalFiles,'cities.html','games.html',...ids.map(id=>'place-'+id+'.html'),...keys.map(k=>k+'.html')]
const base=CONFIG.siteUrl
const indexed=new Set(['',...legalFiles,'cities.html','games.html',...places.filter(p=>!p.draft).map(p=>'place-'+p.id+'.html'),...groups.filter(g=>g.rows.some(p=>!p.draft)).map(g=>g.kind+'-'+g.id+'.html')])
for(const f of ls('.').filter(n=>n.endsWith('.js'))){const r=spawnSync(process.execPath,['--check',f],{encoding:'utf8'});check(r.status===0,f+' · '+(r.stderr||'синтаксис'))}
const geo=Function(txt('world.js')+';return [land,lakes,rivers,labels]')();check(geo.every(g=>Array.isArray(g)&&g.length>0),'география мира')
check(base.startsWith('https://')&&base.endsWith('/'),'siteUrl')
const urls=[...txt('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1])
check(urls.length===indexed.size&&new Set(urls).size===indexed.size,'Количество адресов sitemap')
check(pageIds.length===ids.length&&ids.every(id=>pageIds.includes(id))&&collectionIds.length===keys.length&&keys.every(k=>collectionIds.includes(k)),'Пересобери pages.js')
for(const a of [ids,keys,rounds.map(r=>r[4])])check(new Set(a).size===a.length&&a.every(k=>/^[a-z0-9_-]+$/.test(k)),'Проверь идентификаторы')
for(const p of places){
 check(Number.isFinite(p.lat)&&Math.abs(p.lat)<=85&&Number.isFinite(p.lng)&&Math.abs(p.lng)<=180,p.id+' · координаты')
 check(p.pic&&p.title&&p.realName&&p.game&&p.city&&p.country&&['point','area','route'].includes(p.shape),p.id+' · названия или тип')
 check(p.draft||(p.pic!=='pending-photo'&&(!p.originalShape||p.realPic)),p.id+' · проверенная карточка без фото');
 check(/^https:\/\/[^\s"<>]+$/i.test(p.url),p.id+' · ссылка');
 if(!p.draft&&p.originalShape){
  check(['desc','realStory','findInGame','lookFor','gameSource','realSource','realAuthor','licenseName','licenseUrl','infoSource'].every(k=>typeof p[k]==='string'&&p[k].trim()),p.id+' · неполная редакционная карточка')
  check(!/Локация из рабочего каталога|ещё проверяется|кадр пока отсутствует|кадр ещё подбирается/i.test(p.desc),p.id+' · черновое описание')
 }

 const error=zoneError(p);check(!error,p.id+' · '+error)
 for(const image of [p.pic,p.realPic,...(p.gallery||'').split(',')].filter(Boolean))check(imageOk(image.trim()),image)
}
for(const g of groups){
 check(imageOk(g.cover),g.cover)
 if(g.info.quiz)check(rounds.some(r=>r[4]===g.info.quiz),g.name+' · викторина')
}
for(const r of rounds)check(imageOk(r[2]),r[0])
const {reviewRecords}=Function(txt('review-data.js')+';return {reviewRecords}')()
check(new Set(reviewRecords.map(r=>r.id)).size===reviewRecords.length,'Уникальность кодов каталога')
for(const r of reviewRecords){check(r.fields.length>0&&r.place.id===r.id,'Каталог '+r.id);if(r.duplicateOf)check(ids.includes(r.duplicateOf),'Дубликат '+r.id)}
for(const f of ls('.').filter(n=>n.endsWith('.html'))){
 if(/^(place|city|game)-[a-z0-9_-]+\.html$/.test(f)&&/<body class="reader" data-(?:place|kind)="/.test(txt(f)))check(expected.includes(f),f+' · устаревшая сгенерированная страница')
 for(const m of txt(f).matchAll(/(?:src|href)=["']?([a-z0-9_./-]+\.(?:js|css|html|jpg|webp))(?=["'?# >])/gi))check(exists(m[1]),f+' → '+m[1])
}
for(const f of expected){
 const file=f||'index.html'
 check(urls.includes(base+f)===indexed.has(f),'sitemap '+f)
 if(!exists(file)){check(false,file);continue}
 const s=txt(file)
 check(s.includes('privacy.html')&&s.includes('rights.html')&&s.includes('data-settings.html'),file+' · правовые ссылки')
 check(s.includes('favicon.png'),file+' · favicon')
 check(!/<script[^>]+src="data\.js(?:[?"])/.test(s),file+' · не должен загружать полный каталог')
 if(file.startsWith('place-')){
  const raw=s.match(/<script type="application\/json" id="placeData">([\s\S]*?)<\/script>/)
  check(raw&&JSON.stringify(JSON.parse(raw[1]))===JSON.stringify(places.find(p=>'place-'+p.id+'.html'===file)),file+' · встроенные данные')
 }
 const og=s.match(/property="og:image" content="([^"]+)"/);check(og&&og[1].startsWith(base)&&exists(og[1].slice(base.length)),file+' · og:image файл')
 check(s.includes('rel="canonical" href="'+base+f+'"')&&s.includes('noindex')!==indexed.has(f)&&s.includes('og:image')&&s.includes('og:title'),file+' · метатеги')
}
console.log('Локаций',ids.length,'· территорий',places.filter(t=>t.shape==='area').length,'· адресов',urls.length,'· версия',CONFIG.version)
if(process.argv.includes('--live')){
 for(const f of [...expected,'sitemap.xml','config.js','data.js','app.js','geo.js','geo.css','assets/media/full/vice-city.webp']){
  try{
   const res=await fetch(base+f,{signal:AbortSignal.timeout(12000)})
   check(res.ok,base+f+' HTTP '+res.status)
   if(res.ok&&(!f||f.endsWith('.html'))){
    const s=await res.text()
    check((legalFiles.includes(f)?s.includes('privacy-settings.js?v='+CONFIG.version):s.includes('geo.js?v='+CONFIG.version))&&s.includes('rel="canonical" href="'+base+f+'"'),base+f+' · версия или canonical')
   }else if(res.ok&&f.endsWith('.xml')){const readUrls=await res.text();check(urls.every(u=>readUrls.includes(u)),f)}
   else await res.body?.cancel()
  }catch(e){check(false,base+f+' · '+e.message)}
 }
}
console.log(failed?'Ошибок — '+failed:'Проверки пройдены')
process.exitCode=failed?1:0
