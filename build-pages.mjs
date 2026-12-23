// Run from the site folder with Node.js. Uses only this project's own trusted data.js.
import {readFileSync as read, writeFileSync as write} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const base=Function(read('config.js','utf8')+';return CONFIG.siteUrl')()
const collections=Function(read('data.js','utf8')+'\n'+read('catalog-core.js','utf8')+';return collections')()
const keys=Object.values(collections).flat().map(x=>x.kind+'-'+x.id)
if(keys.some(k=>!/^[-a-z0-9_]+$/.test(k))||new Set(keys).size!==keys.length)throw Error('Проверь ID подборок')
const places=Function(read('data.js','utf8')+';return places')()
const home=read('index.html','utf8')
const head=home.slice(home.indexOf('<header>'),home.indexOf('</header>')+9)
.replace('<button id=logo>','<a id=logo href="index.html">').replace('Игроборт</button>','Игроборт</a>')
.replace('<button id=atlas class=active>Атлас</button>','<a id=atlas href="index.html">Атлас</a>')
.replace('<button id=quiz>Викторины</button>','<a id=quiz href="index.html#quizzes">Викторины</a>')
.replace('<button id=fav','<a href="index.html#favorites" id=fav').replace('</b></button>','</b></a>')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const ids=places.map(p=>p.id)
if(ids.some(id=>!/^[-a-z0-9_]+$/.test(id))||new Set(ids).size!==ids.length)throw Error('Проверь ID мест')
write('pages.js','const pageIds='+JSON.stringify(ids)+';\nconst collectionIds='+JSON.stringify(keys)+';\n')
for(const p of [...places,null,'passport']){
 const pass=p==='passport',fixed=p&&!pass
 const name=pass?'passport.html':fixed?'place-'+p.id+'.html':'place.html'
 const title=pass?'Мой паспорт':fixed?p.title+' в '+p.game:'Место'
 const meta=fixed?`<link rel="canonical" href="${base+name}"><meta name="description" content="${esc(p.desc)}">
<meta property="og:type" content="article"><meta property="og:title" content="${esc(title)} · Игроборт"><meta property="og:description" content="${esc(p.desc)}"><meta property="og:url" content="${base+name}"><meta property="og:image" content="${base+esc(p.pic)}.jpg">`:'<meta name="robots" content="noindex">'
 write(name,`<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)} · Игроборт</title>
${meta}
<link rel="stylesheet" href="style.css?v=0.4.0f"><link rel="stylesheet" href="catalog.css?v=0.4.0f"></head><body class="reader" data-place="${fixed?p.id:''}" data-page="${pass?'passport':'place'}">
${head}
<div id="reader" role="main">${fixed?`<h1>${esc(title)}</h1><p>${esc(p.city)} · ${esc(p.country)}</p><p>${esc(p.desc)}</p><p>${esc(p.realStory||'')}</p><p>${esc(p.lookFor||'')}</p><a href="index.html#place/${p.id}">Показать на карте</a>`:'<p>Для просмотра включите JavaScript.</p>'}</div>
<script src="data.js?v=0.4.0f"></script><script src="config.js?v=0.4.0f"></script><script src="catalog-core.js?v=0.4.0f"></script><script src="metrics.js?v=0.4.0f"></script><script src="align.js?v=0.4.0f"></script><script src="pages.js?v=0.4.0f"></script><script src="shared.js?v=0.4.0f"></script><script src="reader.js?v=0.4.0f"></script></body></html>`)
}
const sections=[]
for(const kind of ['city','game']){
 const label=kind==='city'?'Города':'Игры'
 const groups=collections[kind]
 for(const g of [null,...groups,false]){
  const list=g===null, file=list?(kind==='city'?'cities':'games')+'.html':kind+(g?'-'+g.id:'')+'.html'
  const title=list?label:g?g.name+(kind==='city'?' в играх':' — карта мест'):label
  const desc=g?g.text:label+' в Игроборте. Сравни игровые локации с фотографиями реальных мест на карте.'
  const body=list?groups.map(x=>'<p><a href="'+kind+'-'+x.id+'.html">'+esc(x.name)+'</a></p>').join(''):g?g.rows.map(t=>'<p><a href="place-'+t.id+'.html">'+esc(t.game+' • '+t.title)+'</a></p>').join(''):''
  if(g||list)sections.push(file)
  const meta=g||list?'<link rel="canonical" href="'+base+file+'"><meta name="description" content="'+esc(desc)+'"><meta property="og:url" content="'+base+file+'"><meta property="og:title" content="'+esc(title)+' · Игроборт"><meta property="og:description" content="'+esc(desc)+'"><meta property="og:image" content="'+base+esc((g||groups[0]).cover)+'.jpg">':'<meta name="robots" content="noindex">'
  write(file,'<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+' · Игроборт</title>'+meta+home.slice(home.indexOf('<link rel=stylesheet'),home.indexOf('<body>'))+'</head><body class="reader" data-kind="'+kind+'" data-id="'+(list?'':g?g.id:'?')+'">'+head+'<div id="reader" role="main"><h1>'+esc(title)+'</h1><p>'+esc(desc)+'</p>'+body+'</div>'+home.slice(home.indexOf('<script src=leaflet')).replace('<script src="app.js','<script src="reader.js?v=0.4.0f"></script><script src="catalog.js'))
 }
}

write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+['',...sections,...ids.map(id=>'place-'+id+'.html')].map(path=>'<url><loc>'+base+path+'</loc></url>').join('\n')+'\n</urlset>')

