(()=>{
 const {kind,id}=document.body.dataset,city=kind==='city'
 const includeDrafts=CONFIG.legal.editorPublic&&new URLSearchParams(location.search).get('drafts')==='1'
 const all=(includeDrafts?collections:catalogGroups(places.filter(p=>!p.draft),catalogMeta))[kind]
 function draftLink(){if(!CONFIG.legal.editorPublic)return '';const url=new URL(location.href);if(includeDrafts)url.searchParams.delete('drafts');else url.searchParams.set('drafts','1');return '<a class="muted" href="'+esc(url.pathname+url.search+url.hash)+'">'+(includeDrafts?'Скрыть черновики':'Показать черновики')+'</a>'}
 const label=city?'Города':'Игры',index=city?'cities.html':'games.html'
 const nav=$('nav a[href="'+index+'"]')
 nav.setAttribute('aria-current','page')
 const other=city?'game':'city'
 const region=g=>({lemnos:'Остров · ',normandy:'Регион · '}[g.id]||'')
 const link=g=>`<a href="${catalogHref(g)}">${esc(g.name)} →</a>`
 const summary=g=>city?`Игр — ${g.games}`:`Стран — ${g.countries} · Мест на карте — ${g.rows.length}`
 const stats=g=>`${g.rows.every(p=>p.draft)?'На проверке · ':''}${summary(g)}${city?' · Локаций — '+g.rows.length:''}${g.mods.length?' · Модов — '+g.mods.length:''}`
 function directory(){
  const options=[...new Set(all.map(g=>g.subtitle))].sort((a,b)=>a.localeCompare(b,'ru'))
  content.innerHTML=`<div class="trail"><a href="index.html">← К атласу</a></div>
  <h1>${city?'Города и регионы':'Игры'} <span class="badge" id="amount"></span></h1>
  <p class="dim">${city?'Выбери место и посмотри, как его воссоздали в разных играх.':'Найди знакомую игру и сравни её мир с реальными местами.'}</p>
  <div class="catTools"><input id="query" type="search" aria-label="Поиск" placeholder="${city?'Город, страна или игра':'Игра, город или разработчик'}">
  <select id="category" aria-label="${city?'Страна':'Жанр'}"><option value="">${city?'Все страны':'Все жанры'}</option>${options.map(v=>`<option>${esc(v)}</option>`).join('')}</select>
  <select id="order" aria-label="Сортировка"><option value="popular">Больше локаций</option><option value="name">По алфавиту</option>${city?'':'<option value="year">По году выпуска</option>'}</select>
  <button id="mods" aria-pressed="false">С модами</button></div>${draftLink()}<div id="cards" class="tileGrid"></div>`
  const searchIndex=new Map(all.map(g=>[g,[g.name,g.subtitle,g.info.developer,g.text,...g.rows.flatMap(t=>[t.city,t.country,t.game,t.title,routeText(t),t.realName,t.originalName,t.shortGame,t.aliases,t.desc])].join(' ').toLowerCase()]))
  let limit=48
  function render(){
   const term=$('#query').value.toLowerCase().trim(),sort=$('#order').value
   const rows=all.filter(g=>(!$('#category').value||$('#category').value===g.subtitle)&&($('#mods').ariaPressed!=='true'||g.mods.length)&&searchIndex.get(g).includes(term))
   rows.sort((a,b)=>(sort==='popular'?b.rows.length-a.rows.length:sort==='year'?(+b.info.year||0)-(+a.info.year||0):0)||a.name.localeCompare(b.name,'ru'))
   $('#amount').textContent=rows.length
   missing(term,rows.length)
   $('#cards').innerHTML=rows.slice(0,limit).map(g=>`<a class="placeTile" href="${catalogHref(g)}"><div><img loading="lazy" decoding="async" src="${mediaSrc(g.cover,true)}" alt=""><b>${esc(region(g)+g.subtitle)}</b></div><section><small>${esc(city?g.rows.map(t=>t.game).filter((v,i,a)=>a.indexOf(v)===i).join(' · '):[g.info.developer,g.info.year].filter(Boolean).join(' · '))}</small><h3>${esc(g.name)}</h3><span>${stats(g)}</span></section></a>`).join('')||'<div>Совпадений нет. <button id="clearCat">Сбросить фильтры</button></div>'
   if(rows.length>limit){const more=document.createElement('button');more.textContent='Показать ещё';more.onclick=()=>{limit+=48;render()};$('#cards').append(more)}
   if($('#clearCat'))$('#clearCat').onclick=directory
  }
  $('#query').oninput=$('#order').onchange=()=>{limit=48;render()}
  $('#category').onchange=e=>{if(!city)track('genre_filter',{genre:e.target.value||'all'});render()}
  $('#mods').onclick=e=>{e.currentTarget.ariaPressed=String(e.currentTarget.ariaPressed!=='true');render()}
  render()
 }
 if(!id)return directory()
 const g=all.find(g=>g.id===(id==='?'?new URLSearchParams(location.search).get('id'):id))
 if(!g){const known=collections[kind].find(t=>t.id===(id==='?'?new URLSearchParams(location.search).get('id'):id));if(known&&!includeDrafts){content.innerHTML='<h1>'+esc(known.name)+'</h1><p>Пока нет готовых карточек.</p>'+draftLink()+' <a href="'+index+'">← '+label+'</a>';return}content.innerHTML=`<h1>Подборка не найдена</h1><a href="${index}">← ${label}</a>`;return}
 track(kind+'_open',{id:g.id})
 document.title=g.name+(city?' в играх':' — карта мест')+' · Игроборт'
 let groupLimit=48
 const groupTiles=()=>tiles(g.rows.slice(0,groupLimit))+(g.rows.length>groupLimit?'<button id="groupMore">Показать ещё</button>':'')
 const {info,rows,mods}=g,quiz=rounds.find(r=>r[4]===info.quiz)||rounds.find(r=>r[4]==='guess-city')
 const external=(url,title)=>url?.startsWith('https://')?`<a class="outside" target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(title)} →</a>`:''
 const cross=[...new Set(rows.map(t=>groupFor(t,other)))]
 const credit=city?rows.find(t=>t.realPic===g.cover):null
 content.innerHTML=`<div class="trail"><a href="${index}">← ${label}</a><span>/</span>${esc(g.name)}</div>
 <div class="catHero"><img src="${mediaSrc(g.cover)}" decoding="async" alt=""><div>
 <div class="tagline">${esc([region(g)+g.subtitle,info.developer,info.year?info.year+(g.id==='beamng'?' · ранний доступ':''):''].filter(Boolean).join('  ·  '))}</div>
 <h1>${esc(g.name)}</h1><p>${esc(g.text)}</p>
 <strong>${stats(g)}</strong> ${draftLink()}
 <div class="actionRow"><a class="primary" href="index.html#${kind}/${g.id}">${icon('atlas')} Открыть в атласе</a><button id="shareGroup">Поделиться</button>${external(info.url,externalTitle(info.url))}</div>
 </div></div>
 ${credit?`<small class="photoLabel">Фото · ${external(credit.realSource,credit.realAuthor||'Источник')} ${external(licenseHref(credit.licenseUrl),credit.licenseName||'Лицензия')}</small>`:''}
 <div class="catLinks">${city?'Игры':'Города и регионы'} ${cross.map(link).join(' ')} ${city?'':esc([...new Set(rows.map(t=>t.country))].join(' · '))}</div>
 <div class="progressGroup" id="myProgress"></div>
 <h2>Локации на карте</h2><div id="mini" aria-label="Карта локаций"></div>
 <div id="groupTiles">${groupTiles()}</div>
 ${mods.length?'<h2>Моды</h2>'+mods.map(t=>`<div class="catLinks"><a href="${pageLink(t.id)}">${esc(t.game)} · ${esc(t.title)}</a> ${external(t.url,'На страницу мода')}</div>`).join(''):''}
 ${quiz?`<div class="quizBand"><div><h2>${esc(quiz[0])}</h2><p>${esc(quiz[1])}</p></div><a class="primary" href="index.html#quiz/${quiz[4]}">Начать викторину →</a></div>`:''}`
 $('#shareGroup').onclick=()=>shareLink('',document.title)
 function progress(){
  syncProgress()
  $('#count').textContent=saved.length
  $('#myProgress').innerHTML=`<a href="passport.html">Мой паспорт →</a>`+[['Изучено',t=>visited.includes(t.id)],['Играл',t=>journal[t.id]?.played],['Был здесь',t=>journal[t.id]?.been],['В избранном',t=>saved.includes(t.id)]].map(([k,f])=>`<span>${k} <strong>${rows.filter(f).length} / ${rows.length}</strong></span>`).join('')
  $('#groupTiles').innerHTML=groupTiles();if($('#groupMore'))$('#groupMore').onclick=()=>{groupLimit+=48;progress()}
 }
 progress()
 window.addEventListener('pageshow',progress)
 window.addEventListener('storage',progress)
 const map=L.map('mini',{scrollWheelZoom:false,attributionControl:false,maxZoom:17,minZoom:2})
 L.control.attribution({prefix:false}).addTo(map).addAttribution('Natural Earth · Esri, HERE, OSM')
 L.geoJSON(land,{interactive:false,style:{color:'#496282',fillColor:'#243754',fillOpacity:1,weight:1}}).addTo(map)
 map.createPane('streets').style.zIndex=410
 IgrobortPrivacy.bindLayers(map,L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',{pane:'streets',noWrap:true,referrerPolicy:'no-referrer'}))
 const groupPins=rows.map(t=>L.marker(t,{title:t.game+' · '+t.title,alt:t.title,icon:geoIcon(t),riseOnHover:true}).addTo(map).bindTooltip(esc(t.game+' · '+t.title)).on('click',()=>location.href=pageLink(t.id)))
 function arrange(){
  const pts=rows.map(t=>map.latLngToContainerPoint(t)),occupied=pts.map(pt=>[pt.x-19,pt.y-40,pt.x+19,pt.y])
  groupPins.forEach((m,i)=>m.setIcon(geoIcon(rows[i],[rows[i]],labelSide(pts[i],map.getSize(),occupied))))
 }
 map.on('moveend',arrange)
 const paths41=[]
 if(rows.length===1)for(const r of routesOf(rows[0])){
  paths41.push(...pathCoords(r));paintLine(map,L.layerGroup().addTo(map),r,i=>location.href='index.html#place/'+rows[0].id+'?line='+rows[0].routes.indexOf(r)+'&stop='+i)
 }
 map.fitBounds([...rows,...paths41],{padding:[46,60],maxZoom:12})
})()

