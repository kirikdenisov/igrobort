// Run from the site folder with Node.js. Uses only this project's own trusted data.js.
import {readFileSync as read, writeFileSync as write, existsSync as exists, unlinkSync as remove, readdirSync as ls} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {legalFiles,legalFooter,generateLegal} from './legal-build.mjs'
const target=process.argv.indexOf('--root');if(target===-1)throw Error('Use node tools/build.mjs');process.chdir(resolve(process.argv[target+1]))
const CONFIG=Function(read('config.js','utf8')+';return CONFIG')()
const {siteUrl:base,version}=CONFIG
generateLegal(CONFIG)
const collections=Function(read('data.js','utf8')+'\n'+read('catalog-core.js','utf8')+';return collections')()
const keys=Object.values(collections).flat().map(x=>x.kind+'-'+x.id)
if(keys.some(k=>!/^[-a-z0-9_]+$/.test(k))||new Set(keys).size!==keys.length)throw Error('Проверь ID подборок')
const places=Function(read('data.js','utf8')+';return places')()
const records=new Map(Function(read('review-data.js','utf8')+';return reviewRecords')().map(r=>[r.id,r]))
const home=read('index.html','utf8').replace(/<!-- LEGAL-FOOTER-BEGIN -->[\s\S]*?<!-- LEGAL-FOOTER-END -->/,'<!-- LEGAL-FOOTER-BEGIN -->'+legalFooter(CONFIG,true)+'<!-- LEGAL-FOOTER-END -->').replace(/<!-- SEO-BEGIN -->[\s\S]*?<!-- SEO-END -->/,`<!-- SEO-BEGIN -->
<link rel="canonical" href="${base}">
<meta name="description" content="Игроборт — интерактивная карта реальных мест из игр. Сравни игровые кадры с фотографиями, найди моды и пройди викторины.">
<meta property="og:title" content="Игроборт — карта мест из видеоигр">
<meta property="og:type" content="website"><meta property="og:url" content="${base}">
<meta property="og:description" content="Открой локацию и сравни игру с реальным местом.">
<meta property="og:image" content="${base}assets/media/full/vice-city.webp">
<meta name="twitter:card" content="summary_large_image"><meta property="og:image:alt" content="Игроборт — карта локаций в играх">
<!-- SEO-END -->`)
write('index.html',home)
const styles=home.slice(home.indexOf('<link rel=stylesheet'),home.indexOf('<!-- SITE-CHECK'))
const head=home.slice(home.indexOf('<header>'),home.indexOf('</header>')+9)
.replace('<button id=logo>','<a id=logo href="index.html">').replace('Игроборт</button>','Игроборт</a>')
.replace('<button id=atlas class=active>Атлас</button>','<a id=atlas href="index.html">Атлас</a>')
.replace('<button id=quiz>Викторины</button>','<a id=quiz href="index.html#quizzes">Викторины</a>')
.replace('<button id=fav','<a href="index.html#favorites" id=fav').replace('</b></button>','</b></a>')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const jsonScript=p=>JSON.stringify(p).replaceAll("<","\\u003c")
const ids=places.map(p=>p.id)
if(ids.some(id=>!/^[-a-z0-9_]+$/.test(id))||new Set(ids).size!==ids.length)throw Error('Проверь ID мест')
if(exists('pages.js')){
 const previous=Function(read('pages.js','utf8')+';return [pageIds,collectionIds]')()
 for(const id of previous[0])if(/^[a-z0-9_-]+$/.test(id)&&!ids.includes(id)&&exists('place-'+id+'.html'))remove('place-'+id+'.html')
 for(const id of previous[1])if(/^(city|game)-[a-z0-9_-]+$/.test(id)&&!keys.includes(id)&&exists(id+'.html'))remove(id+'.html')
}
const expectedGenerated=new Set([...ids.map(id=>'place-'+id+'.html'),...keys.map(k=>k+'.html')])
for(const file of ls('.')){
 if(!/^(place|game|city)-[a-z0-9_-]+\.html$/.test(file)||expectedGenerated.has(file))continue
 const html=read(file,'utf8')
 if(/<body class="reader" data-(?:place|kind)="/.test(html))remove(file)
}
write('pages.js','const pageIds='+JSON.stringify(ids)+';\nconst collectionIds='+JSON.stringify(keys)+';\n')
for(const p of [...places,null,'passport']){
 const pass=p==='passport',fixed=p&&!pass
 const name=pass?'passport.html':fixed?'place-'+p.id+'.html':'place.html'
 const title=pass?'Мой паспорт':fixed?p.title+(p.realName&&p.realName!==p.title?' — '+p.realName:'')+' в '+p.game:'Место'
 const record=fixed?records.get(p.id):null
 const details=record&&p.draft?'<section class="importDetails"><h2>Исходные данные каталога</h2><p>'+esc(record.catalog+' · '+record.id)+'</p><dl>'+record.fields.map(f=>'<dt>'+esc(f.label)+'</dt><dd>'+esc(f.value)+(f.url&&/^https:\/\//.test(f.url)?' <a target="_blank" rel="noopener noreferrer" href="'+esc(f.url)+'">Открыть ↗</a>':'')+'</dd>').join('')+'</dl></section>':''
 const meta=fixed?`<link rel="canonical" href="${base+name}"><meta name="description" content="${esc(p.desc)}">
${p.draft?'<meta name="robots" content="noindex">':''}<meta property="og:type" content="article"><meta property="og:title" content="${esc(title)} · Игроборт"><meta property="og:description" content="${esc(p.desc)}"><meta property="og:url" content="${base+name}"><meta property="og:image" content="${base}assets/media/full/${esc(p.pic)}.webp">`:'<meta name="robots" content="noindex">'
 write(name,`<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)} · Игроборт</title>
${meta}
<link rel="icon" href="favicon.png" type="image/png" sizes="64x64"><link rel="stylesheet" href="style.css?v=${version}"><link rel="stylesheet" href="catalog.css?v=${version}"><link rel="stylesheet" href="geo.css?v=${version}"><link rel="stylesheet" href="legal.css?v=${version}"><meta name="referrer" content="no-referrer"></head><body class="reader" data-place="${fixed?p.id:''}" data-page="${pass?'passport':'place'}">
${head}
<div id="reader" role="main">${fixed?`<h1>${esc(title)}</h1><p>${esc(p.realName||p.title)} · ${esc(p.city)} · ${esc(p.country)}</p><p>${esc(p.desc)}</p><p>${esc(p.realStory||'')}</p><p>${esc(p.lookFor||'')}</p><a href="index.html#place/${p.id}">Показать на карте</a>`:'<p>Для просмотра включите JavaScript.</p>'}</div>
${legalFooter(CONFIG)}
${details?'<template id="importDetails">'+details+'</template>':''}<script src="media.js?v=${version}"></script>${fixed?'<script type="application/json" id="placeData">'+jsonScript(p)+'</script>':''}<script src="atlas-data.js?v=${version}"></script><script src="config.js?v=${version}-metrics1"></script><script src="details-loader.js?v=${version}"></script><script src="catalog-core.js?v=${version}"></script><script src="geo.js?v=${version}"></script><script src="privacy-settings.js?v=${version}-map1"></script><script src="metrics.js?v=${version}-metrics1"></script><script src="align.js?v=${version}"></script><script src="pages.js?v=${version}"></script><script src="shared.js?v=${version}"></script><script src="reader.js?v=${version}"></script></body></html>`)
}
const sections=[]
for(const kind of ['city','game']){
 const label=kind==='city'?'Города':'Игры'
 const groups=collections[kind]
 for(const g of [null,...groups,false]){
  const list=g===null, file=list?(kind==='city'?'cities':'games')+'.html':kind+(g?'-'+g.id:'')+'.html'
  const title=list?label:g?g.name+(kind==='city'?' в играх':' — карта мест'):label
  const desc=g?g.text:label+' в Игроборте. Сравни игровые локации с фотографиями реальных мест на карте.'
  const body=list?groups.filter(x=>x.rows.some(t=>!t.draft)).map(x=>'<p><a href="'+kind+'-'+x.id+'.html">'+esc(x.name)+'</a></p>').join(''):g?g.rows.filter(t=>!t.draft).map(t=>'<p><a href="place-'+t.id+'.html">'+esc(t.game+' • '+t.title)+'</a></p>').join(''):''
  if(list||g?.rows?.some(p=>!p.draft))sections.push(file)
  const meta=g||list?(g&&!g.rows.some(p=>!p.draft)?'<meta name="robots" content="noindex">':'')+'<link rel="canonical" href="'+base+file+'"><meta name="description" content="'+esc(desc)+'"><meta property="og:url" content="'+base+file+'"><meta property="og:title" content="'+esc(title)+' · Игроборт"><meta property="og:description" content="'+esc(desc)+'"><meta property="og:image" content="'+base+'assets/media/full/'+esc((g||groups[0]).cover)+'.webp">':'<meta name="robots" content="noindex">'
  write(file,'<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+' · Игроборт</title>'+meta+styles+'</head><body class="reader" data-kind="'+kind+'" data-id="'+(list?'':g?g.id:'?')+'">'+head+'<div id="reader" role="main"><h1>'+esc(title)+'</h1><p>'+esc(desc)+'</p>'+body+'</div>'+legalFooter(CONFIG,true)+home.slice(home.indexOf('<script src=leaflet')).replace(list?'<script src=leaflet.js></script><script src=world.js></script>':'__never__','').replace('<script src="app.js','<script src="reader.js?v='+version+'"></script><script src="catalog.js'))
 }
}

if(new URL(base).pathname==='/')write('robots.txt','User-agent: *\nAllow: /\nSitemap: '+base+'sitemap.xml\n')
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+['',...legalFiles,...sections,...places.filter(p=>!p.draft).map(p=>'place-'+p.id+'.html')].map(path=>'<url><loc>'+base+path+'</loc></url>').join('\n')+'\n</urlset>')


