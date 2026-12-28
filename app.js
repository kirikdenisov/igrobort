for(let id of ['quiz','atlas','home','center','fav'])$('#'+id).insertAdjacentHTML('afterbegin',icon(id=='fav'?'save':id))
function backup(){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify({app:'igrobort',saved,visited,best,journal},null,2)],{type:'application/json'}))
 a.download='igrobort-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
async function restore(file){
 if(!file)return
 try{
  if(file.size>1000000)throw Error()
  const data=JSON.parse(await file.text())
  if(data.app!=='igrobort'||!Array.isArray(data.saved)||!Array.isArray(data.visited)||!data.best)throw Error()
  const other=normalize(data)
  saved=[...new Set([...saved,...other.saved])]
  visited=[...new Set([...visited,...other.visited])]
  for(const [k,n] of Object.entries(other.best))best[k]=Math.max(n,best[k]||0)
  for(const [id,b] of Object.entries(other.journal)){
   const a=journal[id]||{}
   journal[id]={played:a.played||b.played,wish:a.wish||b.wish,been:a.been||b.been,rating:a.rating||b.rating}
  }
  warn('Прогресс объединён');persist();atlasPage(true)
 }catch{warn('Не удалось прочитать файл прогресса Игроборта.')}
}

let filter='Все',genreFilter='Все жанры',gameFilter='Все игры',term='',only=false,selected=null,items=places.filter(p=>!p.draft),userLoc=null,nearActive=false
const genresList=['Все жанры',...new Set(['Симуляторы','Экшен','Шутеры','Гонки','RPG',...places.map(p=>p.genre).filter(Boolean)])]
let sortMode='diverse',allMapGames=false
let discoverySeed
try{discoverySeed=sessionStorage.getItem('igrobort.discovery');if(!discoverySeed){discoverySeed=String(Math.random());sessionStorage.setItem('igrobort.discovery',discoverySeed)}}catch{discoverySeed=String(Math.random())}
const compareName=(a,b)=>a.localeCompare(b,'ru',{numeric:true})
const sourceIndex=new Map(places.map((p,i)=>[p.id,i]))
const readyGames=new Map(),allGameCounts=new Map()
for(const p of places){allGameCounts.set(p.game,(allGameCounts.get(p.game)||0)+1);if(!p.draft)readyGames.set(p.game,(readyGames.get(p.game)||0)+1)}
function rank(s){let h=2166136261;for(const c of discoverySeed+'|'+s)h=Math.imul(h^c.codePointAt(0),16777619)>>>0;return h}
function orderedPlaces(rows,mode=sortMode){
 if(mode==='name')return [...rows].sort((a,b)=>compareName(a.game,b.game)||compareName(a.title,b.title)||compareName(a.id,b.id))
 if(mode==='new')return [...rows].sort((a,b)=>sourceIndex.get(b.id)-sourceIndex.get(a.id))
 const groups=new Map()
 for(const p of rows){if(!groups.has(p.game))groups.set(p.game,[]);groups.get(p.game).push(p)}
 const buckets=[...groups].sort(([a],[b])=>rank(a)-rank(b)||compareName(a,b)).map(([,rows])=>rows.sort((a,b)=>Number(!!a.draft)-Number(!!b.draft)||rank(a.id)-rank(b.id)||compareName(a.id,b.id)))
 const out=[]
 for(let i=0;i<Math.max(0,...buckets.map(b=>b.length));i++)for(const b of buckets)if(b[i])out.push(b[i])
 return out
}
function mapPlaces(){
 if(!selected)return items
 return [selected,...places.filter(p=>(showDrafts||!p.draft)&&(allMapGames||p.game===selected.game)&&p.id!==selected.id)]
}
function gameOptions(){
 const counts=showDrafts?allGameCounts:readyGames
 if(gameFilter!=='Все игры'&&!counts.has(gameFilter))gameFilter='Все игры'
 const names=[...counts.keys()].sort(compareName)
 return '<option value="Все игры">Все игры</option>'+names.map(g=>'<option value="'+geoEscape(g)+'"'+(gameFilter===g?' selected':'')+'>'+geoEscape(g)+' ('+(readyGames.get(g)||0)+(showDrafts&&counts.get(g)>(readyGames.get(g)||0)?' + '+(counts.get(g)-(readyGames.get(g)||0))+' черн.':'')+')</option>').join('')
}
const map=L.map('map',{zoomAnimation:false,zoomControl:false,zoomSnap:0,minZoom:0,bounceAtZoomLimits:false,maxZoom:17,preferCanvas:true,maxBounds:[[-85.05112878,-180],[85.05112878,180]],maxBoundsViscosity:1,attributionControl:false})
function worldView(){
 const size=map.getSize()
 map.setView([size.x>size.y?22:0,0],map.getMinZoom(),{animate:false})
}
function updateLimit(){
 const {x,y}=map.getSize()
 if(!x||!y)return
 const atLimit=map.getZoom()<=map.getMinZoom()+1e-7
 map.setMinZoom(Math.log2((Math.max(x,y)+2)/256))
 if(atLimit)worldView()
 else if(map.getZoom()!==undefined)map.panInsideBounds(map.options.maxBounds,{animate:false})
 syncZoom()
}
function syncZoom(){
 $('#minus').disabled=map.getZoom()<=map.getMinZoom()+1e-7
 $('#plus').disabled=map.getZoom()>=map.getMaxZoom()
}
map.on('resize',updateLimit).on('zoomend',syncZoom)
updateLimit()
function start(){map.setView([50,17],Math.max(3,Math.min(5,Math.log2(map.getSize().x/37))),{animate:false})}
start()
L.control.attribution({prefix:false}).addTo(map).addAttribution('Natural Earth · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a> · <a href="https://openfreemap.org/">OpenFreeMap</a> · Esri, HERE, OSM')
for(let [geo,color,fill,w] of [[land,'#26334d','#151d2e',1],[rivers,'#0f192b',null,.65],[lakes,'#0c1424','#0c1424',.5]])L.geoJSON(geo,{interactive:false,style:{color,weight:w,fill:!!fill,fillColor:fill,fillOpacity:1}}).addTo(map)
map.createPane('shade').style.cssText+=';z-index:403;mix-blend-mode:soft-light;pointer-events:none'
const shade=L.tileLayer('https://tiles.openfreemap.org/natural_earth/ne2sr/{z}/{x}/{y}.png',{pane:'shade',opacity:.28,maxNativeZoom:6,maxZoom:8,noWrap:true,referrerPolicy:'no-referrer'})
map.createPane('street').style.zIndex=410
const street=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',{pane:'street',minZoom:7,maxZoom:17,noWrap:true,referrerPolicy:'no-referrer'})
const notice=document.createElement('span')
notice.id='notice';notice.hidden=true;$('#map').append(notice)
street.on('loading',()=>{notice.textContent='Загружаем улицы…';notice.hidden=map.getZoom()<6.5})
street.on('remove',()=>{notice.textContent='Подробная карта выключена. Включить можно внизу страницы.';notice.hidden=map.getZoom()<6.5})
street.on('load',()=>{notice.hidden=map.getZoom()<6.5||!!document.querySelector('.leaflet-street-pane img.leaflet-tile-loaded');notice.textContent='Улицы недоступны. Уменьшите масштаб.'})
IgrobortPrivacy.bindLayers(map,shade,street)
map.on('zoomend',()=>{if(map.getZoom()<6.5)notice.hidden=true;else if(!IgrobortPrivacy.mapsEnabled()){notice.textContent='Подробная карта выключена. Включить можно внизу страницы.';notice.hidden=false}})
const trainLayers=L.layerGroup().addTo(map)
let lineIndex=0,stopIndex=-1,stationMarks=[]
function currentLine(){return routesOf(selected)[lineIndex]}
function linePath(){
 return 'place/'+selected.id+(currentLine()?'?line='+lineIndex+(stopIndex>=0?'&stop='+stopIndex:''):'')
}
function highlightStation(idx){
 for(const b of document.querySelectorAll('[data-station]'))b.setAttribute('aria-pressed',+b.dataset.station===idx&&+b.closest('[data-rail]').dataset.rail===lineIndex)
 for(const [i,m] of stationMarks.entries())if(m){
  m.getElement()?.classList.toggle('picked',i===idx)
  if(i===idx)m.openTooltip()
  else if(!m.getTooltip().options.permanent)m.closeTooltip()
 }
}
function goStation(idx){
 const mark=stationMarks[idx]
 if(!mark)return
 stopIndex=idx
 map.setView(mark.getLatLng(),Math.max(14,map.getZoom()),{animate:false})
 if(small()&&side.classList.contains('up')){
  const free=side.getBoundingClientRect().top-$('#map').getBoundingClientRect().top
  map.panBy([0,Math.round((map.getSize().y-free)/2)],{animate:false})
 }
 highlightStation(idx)
 setRoute(linePath(),true)
}
function switchLine(i,focus=true){
 trainLayers.clearLayers();lineIndex=i;stopIndex=-1
 const r=currentLine()
 if(!r)return
 document.querySelectorAll('[data-rail]').forEach(t=>t.hidden=+t.dataset.rail!==i)
 if($('#routeChoice'))$('#routeChoice').value=String(i)
 stationMarks=paintLine(map,trainLayers,r,goStation)
 highlightStation(-1)
 if(focus){positionPin(true);setRoute(linePath(),true)}
}
function openLines(p,params){
 const lines=routesOf(p)
 if(!lines.length)return
 const i=Number(params.get('line'))
 switchLine(Number.isInteger(i)&&i>=0&&i<lines.length?i:0,false)
 if($('#routeChoice'))$('#routeChoice').onchange=e=>switchLine(+e.target.value)
 $('.railPanel').onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.hasAttribute('data-station'))goStation(+b.dataset.station)
  else if(b.hasAttribute('data-fitline'))switchLine(lineIndex)
  else if(b.hasAttribute('data-fitarea')){stopIndex=-1;highlightStation(-1);positionPin(false);setRoute('place/'+p.id,true)}
 }
 if(params.has('line'))positionPin(true)
 if(params.has('stop'))goStation(+params.get('stop'))
}

let activeZone=null
let pins=L.layerGroup().addTo(map),names=L.layerGroup().addTo(map)
const sortedLabels=labels.slice().sort((a,b)=>a[3]-b[3])
function paint(){
 pins.clearLayers();names.clearLayers()
 if(activeZone){activeZone.remove();activeZone=null}
 if(hasArea(selected))activeZone=areaLayer(map,selected)
 let groups=[],grid=new Map(),z=map.getZoom(),bounds=map.getBounds().pad(.15)
 for(let p of mapPlaces()){
 if(!bounds.contains(p)||p===selected&&routesOf(p).length&&!hasArea(p))continue
 let pt=map.latLngToContainerPoint(p),cx=Math.floor(pt.x/50),cy=Math.floor(pt.y/55),a=null
 for(let x=cx-1;x<=cx+1;x++)for(let y=cy-1;y<=cy+1;y++)for(const g of grid.get(x+','+y)||[])if(Math.abs(g.pt.x-pt.x)<50&&Math.abs(g.pt.y-pt.y)<55&&(!a||g.order<a.order))a=g
 if(a)a.list.push(p);else{const g={pt,list:[p],order:groups.length},key=cx+','+cy;groups.push(g);if(!grid.has(key))grid.set(key,[]);grid.get(key).push(g)}
 }
 let taken=[]
 if(z<6.75)for(let [y,x,t,r] of sortedLabels){
 if(!t||r>z-.45||!bounds.contains([y,x]))continue
 let v=map.latLngToContainerPoint([y,x]),w=t.length*4.2
 if(groups.some(g=>Math.abs(g.pt.x-v.x)<w+40&&Math.abs(g.pt.y-v.y-18)<53)||taken.some(g=>Math.abs(g.x-v.x)<w+g.w+10&&Math.abs(g.y-v.y)<25))continue
 taken.push({...v,w});L.marker([y,x],{interactive:false,keyboard:false,icon:L.divIcon({className:'country',html:t,iconSize:[220,20]})}).addTo(names)
 }
 const occupied=groups.map(({pt})=>[pt.x-20,pt.y-40,pt.x+20,pt.y])
 for(let {list,pt} of groups){
 const p=list[0],n=list.length,tip=list.slice(0,6).map(t=>t.game+' · '+t.title).join(' / ')+(n>6?' … +'+(n-6):'')
 const markerIcon=geoIcon(p,list,labelSide(pt,map.getSize(),occupied))
 const m=L.marker(p,{title:tip,alt:tip,icon:markerIcon,riseOnHover:true}).addTo(pins)
 const element=m.getElement()
 element.setAttribute('aria-label',tip)
 element.dataset.placeIds=list.map(t=>t.id).join(' ')
 if(selected&&list.some(t=>t.id===selected.id)){element.classList.add('selected-pin');m.setZIndexOffset(1000)}
 m.bindTooltip(geoEscape(tip),{className:'placeTip',direction:'top',offset:[0,-43]})
 m.on('click',()=>{
  if(n===1){if(selected?.id!==p.id)show(p);else {sheet(true);map.panTo(p,{animate:false});positionPin()};return}
  if(z>=15||list.every(x=>x.lat===p.lat&&x.lng===p.lng)){
   L.popup().setLatLng(p).setContent(list.map(t=>`<button data-pick="${t.id}">${geoEscape(t.game+' · '+t.title)}</button>`).join('<br>')).openOn(map)
   document.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{map.closePopup();show(list.find(x=>x.id===b.dataset.pick))})
  }else map.fitBounds(list.map(t=>[t.lat,t.lng]),{padding:[65,85],maxZoom:15,animate:false})
 })
 m.on('mouseover',()=>$('#r'+p.id)?.classList.add('over')).on('mouseout',()=>$('#r'+p.id)?.classList.remove('over'))
 }
}
map.on('moveend',paint)
$('#home').onclick=worldView
$('#center').onclick=start
$('#plus').onclick=()=>map.zoomIn()
$('#minus').onclick=()=>map.zoomOut()
function sheet(on){side.classList.toggle('up',on);$('#mobile').textContent=on?'Свернуть к карте':only?'Избранное ('+items.length+')':'Поиск и локации ('+items.length+')'}
$('#mobile').onclick=()=>{
 sheet(!side.classList.contains('up'))
 if(selected){map.panTo(selected,{animate:false});positionPin()}
}
map.on('resize',()=>{if(selected&&G.hidden){map.panTo(selected,{animate:false});positionPin()}})
function bookmark(p){return '<button class="save '+(saved.includes(p.id)?'saved':'')+'" aria-label="Избранное — '+geoEscape(p.title)+'" aria-pressed="'+saved.includes(p.id)+'" data-save="'+p.id+'">'+icon('save',19)+'</button>'}
function distKm(p){if(!userLoc)return null;const d=map.distance(userLoc,[p.lat,p.lng])/1000;return d<1?Math.round(d*1000)+' м':d<100?d.toFixed(1)+' км':Math.round(d)+' км'}
function loc(p){const d=nearActive&&userLoc?distKm(p):null;return '<span class="info">'+icon('pin',14)+geoEscape(p.city)+', '+geoEscape(p.country)+(d?' · <span class="dist-tag">'+d+'</span>':'')+'</span>'}
function kind(p){return '<span class="kind '+(p.type=='Мод'?'mod':'')+'">'+geoEscape(p.type)+'</span>'+(p.genre?' <span class="genre-tag">· '+geoEscape(p.genre)+'</span>':'')+(p.draft?'<span class="draftTag">На проверке</span>':'')+(visited.includes(p.id)?'<span class="visited-dot" title="Изучено"></span>':'')}
let scope=null
function listPath(){return scope?scope.kind+'/'+scope.id:only?'favorites':''}
const searchIndex=new Map(places.map(p=>[p.id,[p.title,p.city,p.country,p.game,p.genre,p.desc,p.aliases,p.realName,p.originalName,p.shortGame,routeText(p)].join(' ').toLowerCase()]))
let listLimit=48,showDrafts=false
function match(){
 const query=term.trim().toLowerCase(),scopeIds=scope?new Set(scope.rows.map(p=>p.id)):null,savedIds=new Set(saved)
 items=places.filter(p=>(showDrafts||!p.draft)&&(!scopeIds||scopeIds.has(p.id))&&(!only||savedIds.has(p.id))&&(filter=='Все'||(filter=='Моды'?p.type=='Мод':p.type!='Мод'))&&(genreFilter=='Все жанры'||p.genre==genreFilter)&&(gameFilter=='Все игры'||p.game==gameFilter)&&searchIndex.get(p.id).includes(query))
 if(nearActive&&userLoc)items.sort((a,b)=>map.distance(userLoc,[a.lat,a.lng])-map.distance(userLoc,[b.lat,b.lng]))
 else items=orderedPlaces(items)
}
function results(move){
 match();$('#rnd').disabled=!items.length;$('#total').textContent=items.length;$('#count').textContent=saved.length
 if(!side.classList.contains('up'))$('#mobile').textContent=(only?'Избранное':'Поиск и локации')+' ('+items.length+')'
 const eb=$('#explored');if(eb)eb.textContent='Изучено '+places.filter(p=>(showDrafts||!p.draft)&&visited.includes(p.id)).length+'/'+places.filter(p=>showDrafts||!p.draft).length
 const clear=$('#clearFilters');if(clear)clear.disabled=!scope&&!only&&!nearActive&&!term&&filter==='Все'&&genreFilter==='Все жанры'&&gameFilter==='Все игры'&&!showDrafts&&sortMode==='diverse'
 const sel=$('#gameSel');if(sel){sel.value=gameFilter;sel.classList.toggle('on',gameFilter!=='Все игры')}
 $('.scroll').innerHTML=items.slice(0,listLimit).map(p=>'<div class="row" id="r'+p.id+'"><button style="text-align:left;justify-content:flex-start;gap:14px;flex:1" data-place="'+p.id+'"><img loading="lazy" decoding="async" src="'+mediaSrc(p.pic==='pending-photo'&&p.realPic?p.realPic:p.pic,true)+'" alt=""><span class="txt">'+kind(p)+'<strong>'+geoEscape(p.game)+'</strong>'+loc(p)+'<small>'+geoEscape(p.title)+'</small></span></button>'+bookmark(p)+'</div>').join('')||'<div class="empty">'+(only&&!saved.length?'Здесь появятся локации, которые вы отметите закладкой.':'Ничего не найдено. Попробуйте другое название или снимите фильтр.')+'<p><button id="reset">Все локации</button></p></div>'
 if(items.length>listLimit){const b=document.createElement('button');b.id='morePlaces';b.textContent='Показать ещё ('+(items.length-listLimit)+')';$('.scroll').append(b)}
 for(let p of items.slice(0,listLimit)){let r=$('#r'+p.id);r.onmouseenter=()=>$('.m'+p.id)?.classList.add('chosen');r.onmouseleave=()=>$('.m'+p.id)?.classList.remove('chosen')}
 if(move&&items.length){
  if(nearActive&&userLoc){
   const nearSlice=items.slice(0,Math.min(4,items.length))
   map.fitBounds([userLoc,...nearSlice.map(p=>[p.lat,p.lng])],{maxZoom:11,padding:[60,80],animate:false})
  }else if(!scope&&!term&&!only&&filter=='Все'&&genreFilter=='Все жанры'&&gameFilter=='Все игры')start()
  else map.fitBounds(items.map(p=>[p.lat,p.lng]),{maxZoom:12,padding:[60,80],animate:false})
 }
 paint()
}
function list(move=false){
 listLimit=48
 selected=null;allMapGames=false;trainLayers.clearLayers();stationMarks=[];lineIndex=0;stopIndex=-1
 panel.innerHTML='<div class="padded"><div class="line"><h1>'+(only?'Избранное':'Локации')+' <b class="badge" id="total"></b></h1><span class="explored-badge" id="explored"></span>'+(only?'<button id="reset">Все места</button>':'')+'</div><div class="quick-actions"><button class="qbtn" id="rnd">'+icon('dice',16)+'Случайное место</button><button class="qbtn '+(nearActive?'on':'')+'" id="near">'+icon('near',16)+(nearActive?'Рядом: вкл':'Рядом со мной')+'</button></div><label class="search">'+icon('search')+'<input type="search" aria-label="Поиск" placeholder="Город, игра, жанр или мод"></label><div class="filter-row"><div class="tabs">'+['Все','Игры','Моды'].map(t=>'<button data-type="'+t+'" class="'+(filter==t?'on':'')+'">'+t+'</button>').join('')+'</div><select id="gameSel" class="game-select '+(gameFilter!='Все игры'?'on':'')+'" aria-label="Игра">'+gameOptions()+'</select></div><div class="genres">'+genresList.map(g=>'<button data-genre="'+g+'" class="'+(genreFilter==g?'on':'')+'">'+g+'</button>').join('')+'</div><div class="list-tools"><label for="sortSel">Сортировка</label><select id="sortSel" aria-label="Сортировка"><option value="diverse">Разные игры</option><option value="name">По алфавиту</option><option value="new" title="По порядку добавления записей в каталог">Недавно добавленные</option></select><button id="clearFilters" type="button">Сбросить</button></div></div><div class="scroll"></div>'
 if(CONFIG.legal.editorPublic) $('.padded').insertAdjacentHTML('beforeend','<div class="reviewBar"><label><input id="showDrafts" type="checkbox" '+(showDrafts?'checked':'')+'> Показать черновики</label><a href="Editor.html">Редактор</a></div>')
 if($('#showDrafts')) $('#showDrafts').onchange=e=>{showDrafts=e.target.checked;$('#gameSel').innerHTML=gameOptions();listLimit=48;results(false)}
 $('#sortSel').value=sortMode
 $('#sortSel').onchange=e=>{sortMode=e.target.value;nearActive=false;userLoc=null;list(false)}
 $('#clearFilters').onclick=()=>{showDrafts=false;sortMode='diverse';atlasPage(false)}
 if(scope){
  $('.padded').insertAdjacentHTML('afterbegin','<button id="unscope" class="scope">'+geoEscape(scope.name)+' ×</button>')
  $('#unscope').onclick=()=>atlasPage(false)
 }
 if(only){
  $('.padded').insertAdjacentHTML('beforeend','<div class="progress-tools"><button id="backup">Скачать прогресс</button><button id="import">Загрузить прогресс</button><input hidden type="file" id="progress" accept=".json"></div>')
  $('#backup').onclick=backup
  $('#import').onclick=()=>$('#progress').click()
  $('#progress').onchange=e=>restore(e.target.files[0])
 }
 $('#panel').scrollTop=0
 $('input[type=search]').value=term;$('input[type=search]').oninput=e=>{term=e.target.value;listLimit=48;results(true);missing(term,items.length)}
 $('#gameSel').onchange=e=>{gameFilter=e.target.value;track("game_filter",{game:collections.game.find(g=>g.name===gameFilter)?.id||"all"});list(true)}
 results(move)
}
let beforeCard
function backToList(){
 setRoute(listPath(),true)
 const place=selected,snapshot=beforeCard
 list(false)
 if(snapshot){
  listLimit=snapshot.limit||48;results(false)
  sheet(!!snapshot.sheet)
  $('.scroll').scrollTop=snapshot.scroll||0;panel.scrollTop=snapshot.outer||0
  if(snapshot.fromList){map.setView(snapshot.center,snapshot.zoom,{animate:false})}
  else if(place){const nearby=items.filter(t=>t.city===place.city&&t.country===place.country&&map.distance(t,place)<30000)
   const size=map.getSize();map.fitBounds([place,...nearby],{padding:[Math.min(62,size.x/5),Math.min(90,size.y/4)],maxZoom:11.65,animate:false})}
 }else sheet(false)
 beforeCard=null
 paint()
}
function positionPin(fitRoute=false){
 if(!selected)return
 const size=map.getSize()
 const free=small()&&side.classList.contains('up')?side.getBoundingClientRect().top-$('#map').getBoundingClientRect().top:size.y
 if(hasArea(selected)||currentLine()){
  const pad=Math.min(48,Math.floor(free/4))
  const fitLine=!hasArea(selected)||fitRoute&&currentLine()
  const edge=fitLine?Math.min(75,Math.floor(size.x*.19)):32
  map.fitBounds(fitLine?pathCoords(currentLine()):selected.boundary,{paddingTopLeft:[edge,pad],paddingBottomRight:[edge+12,size.y-free+pad],maxZoom:16,animate:false})
  return
 }
 const y=Math.min(free-12,free/2+15)
 map.panBy([0,Math.round(size.y/2-y)],{animate:false})
}
function show(p,restore=false,params=new URLSearchParams()){
 lineIndex=0;stopIndex=-1;trainLayers.clearLayers()
 if(!restore)track('location_open',{id:p.id})
 const switching=!!selected
 setRoute('place/'+p.id,switching)
 if(!visited.includes(p.id)){visited.push(p.id);persist()}
 if(!switching)beforeCard={limit:listLimit,center:map.getCenter(),zoom:map.getZoom(),fromList:!routing,sheet:side.classList.contains('up'),outer:panel.scrollTop,scroll:$('.scroll')?.scrollTop||0}
 selected=p;sheet(true);panel.scrollTop=0
 const mediaHtml='<a id="fullPage" class="open41" href="'+pageLink(p.id)+'">Подробнее о локации <span>→</span></a><div id="photos" aria-live="polite">Загрузка фотографий…</div>'
 const e=geoEscape,addon=p.shortGame?.includes(' · ')?p.shortGame.split(' · ').slice(1).join(' · '):''
 panel.innerHTML=`<div class="detail"><div class="line"><button class="back" id="back">К списку</button><button class="share" id="sharePlace">Поделиться</button>${bookmark(p)}</div>
 <div class="map-scope"><span id="mapScopeLabel"></span><button type="button" id="toggleMapGames"></button></div>
 <h1 class="pinTitle"><a class="open41" href="${pageLink(p.id)}">${e(p.title)} →</a></h1>
 <div class="pinSub"><a href="${catalogHref(groupFor(p,'game'))}">${e(p.game)}</a>${addon?' · '+e(addon):''} · <a href="${catalogHref(groupFor(p,'city'))}">${e(p.city)}</a><br>${p.type==='Прототип'?'Прототип':'В реальности'} · ${e(p.realName||p.title)}</div>
 ${p.draft?'<p class="draftNotice">Черновик · '+e(p.reviewHint||'Требуется проверка')+'. Координаты ориентировочные; форма: '+e(p.originalShape||'Точка')+'.</p>':''}${routePanel(p)}${mediaHtml}${areaInfo(p)}${kind(p)}<p id="placeDescription">${e(p.desc)}</p>
 <a class="outside" target="_blank" rel="noopener" href="${e(p.url)}">${p.type==='Мод'&&!p.draft?'Открыть страницу мода':p.draft?'Источник из каталога':externalTitle(p.url)} →</a>
 <p class="muted">Метка · ${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}</p>
 <a class="muted" target="_blank" rel="noopener" href="https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lng}#map=14/${p.lat}/${p.lng}">Посмотреть в OpenStreetMap</a><button id="geo"></button></div>`
 const toggleMap=$('#toggleMapGames')
 function syncMapScope(){
  $('#mapScopeLabel').textContent='На карте: '+(allMapGames?'все игры':p.game)
  toggleMap.textContent=allMapGames?'Только эта игра':'Все игры'
  toggleMap.setAttribute('aria-pressed',String(allMapGames))
 }
 syncMapScope()
 toggleMap.onclick=()=>{allMapGames=!allMapGames;syncMapScope();paint()}
 const photoBox=$('#photos')
 function loadDetails(){
  IgrobortDetails.load(p).then(()=>{
   if(selected!==p||!photoBox.isConnected)return
   photoBox.replaceChildren()
   photoPanel(p,[p.pic,...(p.gallery||'').split(',').map(s=>s.trim()).filter(Boolean)])
   $('#placeDescription').textContent=p.desc
  }).catch(()=>{
   if(selected!==p||!photoBox.isConnected)return
   const retry=document.createElement('button');retry.type='button';retry.textContent='Повторить загрузку фотографий'
   retry.onclick=loadDetails;photoBox.replaceChildren(retry)
  })
 }
 loadDetails()
 for(const link of document.querySelectorAll('.open41'))link.addEventListener('click',()=>{
  try{
   const {lat,lng}=map.getCenter()
   const state={line:lineIndex,stop:stopIndex,scope:listPath(),id:p.id,lat,lng,zoom:map.getZoom(),term,filter,gameFilter,genreFilter,only,showDrafts,sortMode,allMapGames,beforeCard,scroll:$('.detail').scrollTop,at:Date.now()}
   sessionStorage.setItem('igrobort.map',JSON.stringify(state))
  }catch{}
 })
 $('#sharePlace').onclick=()=>{track('location_share',{id:p.id});shareLink(linePath(),p.title+' · '+p.game)}
 const relatedQuiz=rounds.find(r=>r[4]===groupFor(p,'game').info.quiz)||rounds.find(r=>r[4]==='guess-city')
 if(relatedQuiz){
  $('#geo').dataset.round=rounds.indexOf(relatedQuiz)
  $('#geo').textContent='Викторина «'+relatedQuiz[0]+'»'
 }else $('#geo').hidden=true
 if(!hasArea(p)&&!routesOf(p).length)map.setView(p,Math.max(12,map.getZoom()),{animate:false})
 positionPin();openLines(p,params);paint()
}
function findNear(){
 if(nearActive){nearActive=false;userLoc=null;list(true);return}
 if(!navigator.geolocation){alert('Геолокация не поддерживается вашим браузером.');return}
 if(!confirm('Сайт запросит местоположение для сортировки ближайших локаций. Координаты используются в памяти страницы; если включена подробная карта, внешние сервисы могут получить область просмотра. Продолжить?'))return
 const btn=$('#near');btn.disabled=true;btn.textContent='Определяем…'
 navigator.geolocation.getCurrentPosition(pos=>{
  if(!btn.isConnected||!G.hidden)return
  userLoc=[pos.coords.latitude,pos.coords.longitude]
  nearActive=true;list(true)
 },()=>{
  if(!btn.isConnected||!G.hidden)return
  alert('Не удалось получить геолокацию. Разрешите доступ к местоположению в настройках браузера.')
  list(false)
 },{timeout:8000})
}
panel.onclick=e=>{
 let b=e.target.closest('button');if(!b)return
 if(b.id==='morePlaces'){const y=$('.scroll').scrollTop;listLimit+=48;results(false);$('.scroll').scrollTop=y;return}
 if(b.id=='reset')return atlasPage(false)
 if(b.id=='back'){
  if(history.state?.returnTo===listPath())return history.back()
  return backToList()
 }
 if(b.id=='geo'){play(+b.dataset.round);return}
 if(b.id=='rnd'){if(!items.length)return;track("random_location");const pool=items;const pick=pool[Math.floor(Math.random()*pool.length)];show(pick);return}
 if(b.id=='near'){track("nearby_search");findNear();return}
 let {save,place,type,genre}=b.dataset
 if(type){filter=type;list(true)}
 if(genre){genreFilter=genre;track("genre_filter",{genre});list(true)}
 if(place)show(places.find(p=>p.id===place))
 if(save){let id=save;if(!saved.includes(id))track("location_favorite",{id});saved=saved.includes(id)?saved.filter(x=>x!=id):saved.concat(id);persist();$('#count').textContent=saved.length;if(selected)b.outerHTML=bookmark(selected);else results(false)}
}
function switchPage(q){if(q&&$('#near')?.disabled){$('#near').disabled=false;$('#near').textContent='Рядом со мной'}G.hidden=!q;$('main').hidden=q;$('#atlas').classList.toggle('active',!q);$('#quiz').classList.toggle('active',q)}
function atlasPage(f,g=null){scope=g;only=f;setRoute(listPath());switchPage(false);only=f;filter='Все';genreFilter='Все жанры';gameFilter='Все игры';nearActive=false;term='';map.invalidateSize();list(true);sheet(f)}
$('#atlas').onclick=$('#logo').onclick=()=>atlasPage(false)
$('#fav').onclick=()=>atlasPage(true)
$('#quiz').onclick=()=>quizPage()
function quizPage(){
 setRoute('quizzes')
 switchPage(true);G.scrollTop=0
 G.innerHTML='<div class="wrap"><h1>Викторины</h1><div class="grid">'+rounds.map(([name,desc,pic,questions,id],i)=>
  '<article class="card"><img loading="lazy" decoding="async" src="'+mediaSrc(pic,true)+'" alt=""><div><span class="badge">Вопросов • '+questions.length+'</span> '+
  (best[id]!=null?'<small>Рекорд '+best[id]+'/'+questions.length+'</small>':'')+
  '<h2>'+name+'</h2><p>'+desc+'</p><button class="primary" data-round="'+i+'">Начать</button> <button class="share" data-send="'+i+'">Поделиться</button></div></article>'
 ).join('')+'</div></div>'
 G.querySelectorAll('[data-round]').forEach(b=>b.onclick=()=>play(+b.dataset.round))
 G.querySelectorAll('[data-send]').forEach(b=>b.onclick=()=>{
  const q=rounds[b.dataset.send];shareLink('quiz/'+q[4],q[0])
 })
}
function shuffle(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function play(i){
 const [title,,,original,id,mode]=rounds[i],path='quiz/'+id
 track('quiz_start',{id});setRoute(path);switchPage(true)
 let score=0,n=0,questions=shuffle([...original]),total=questions.length
 function next(){
  G.scrollTop=0;G.innerHTML='<div class="play"><div class="line"><button class="back">Все викторины</button><span class="badge">'+score+' из '+total+' верно</span></div></div>'
  const view=$('.play')
  view.querySelector('.back').onclick=quizPage
  if(n===total){
   track("quiz_finish",{id,score,total});best[id]=Math.max(best[id]||0,score);persist()
   view.insertAdjacentHTML('beforeend','<h2>'+title+'</h2><p>Результат — '+score+' из '+total+'. Личный рекорд — '+best[id]+' из '+total+'.</p><button class="primary" id="challenge">Бросить вызов другу</button><button class="share" id="again">Сыграть ещё раз</button>')
   $('#challenge').onclick=()=>shareLink(path,'Мой результат в «'+title+'» — '+score+' из '+total+'. Сможешь лучше?',true)
   $('#again').onclick=()=>{track('quiz_restart',{id});play(i)}
   $('#challenge').addEventListener('click',()=>track('quiz_challenge',{id}))
   return
  }
  let [q,...a]=questions[n],extra=mode==='pair'?a.pop():'',right=a[0],answered=false
  view.insertAdjacentHTML('beforeend','<progress max="'+total+'" value="'+(n+1)+'"></progress><p class="muted">'+title+' · '+(n+1)+' / '+total+'</p><h2>'+q+'</h2>'+shuffle(a).map(t=>'<button class="choice">'+t+'</button>').join(''))
  view.querySelectorAll('.choice').forEach(b=>b.onclick=()=>{
   if(answered)return
   answered=true
   let ok=b.textContent===right;if(ok)score++;else b.classList.add('bad')
   view.querySelectorAll('.choice').forEach(t=>{t.disabled=true;if(t.textContent===right)t.classList.add('good')})
   n++;view.querySelector('.badge').textContent=score+' из '+total+' верно'
   view.insertAdjacentHTML('beforeend','<p role="status">'+(ok?'Верно!':'Правильный ответ — '+right+'.')+' '+extra+'</p><button class="primary">'+(n===total?'Мой результат':'Дальше')+'</button>')
   const button=view.querySelector('.primary')
   button.onclick=next;button.scrollIntoView({block:'nearest'})
  })
 }
 next()
}

let routing=false
function setRoute(path,replace=false){
 if(routing)return
 const url=new URL(location.href)
 url.hash=path
 if(url.href===location.href)return
 const from=location.hash.slice(1)
 const state=path.startsWith('place/')?(replace&&history.state?.returnTo!==undefined?{returnTo:history.state.returnTo}:(from===''||from==='favorites'||from===listPath())?{returnTo:from}:null):null
 try{history[replace?'replaceState':'pushState'](state,'',url.href)}
 catch{location.hash=path}
}
function route(){
 if(location.hash==='#place/metro2033-vdnh')setRoute('place/metro2033-ostankino',true)
 routing=true
 try{
  const path=location.hash.slice(1)
  const group=[...collections.city,...collections.game].find(x=>path===x.kind+'/'+x.id)
  if(group)return selected&&scope===group?backToList():atlasPage(false,group)
  if(path==='quizzes')return quizPage()
  if(path===''||path==='favorites'){
   if(!scope&&G.hidden&&selected&&only===(path==='favorites'))return backToList()
   return atlasPage(path==='favorites')
  }
  const [basePath,query]=path.split('?')
  const p=places.find(t=>basePath==='place/'+t.id)
  if(p){
   if(p.draft)showDrafts=true
   if(!G.hidden||(!selected&&!items.includes(p)))atlasPage(false)
   return show(p,false,new URLSearchParams(query))
  }
  const i=rounds.findIndex(r=>path==='quiz/'+r[4])
  if(i>=0)return play(i)
  if(path.startsWith('quiz/'))quizPage()
  else atlasPage(false)
  warn('Материал не найден. Выбери другой из списка.')
  setTimeout(()=>{if(location.hash.slice(1)===path)setRoute(G.hidden?'':'quizzes',true)},0)
 }finally{routing=false}
}
window.addEventListener('hashchange',route)
list();sheet(false)
if(location.hash)route()
function refreshAtlas(){
 syncProgress()
 if(selected&&G.hidden){
  const b=$('.detail .save')
  if(b)b.outerHTML=bookmark(selected)
 }else if(G.hidden){const sc=$('.scroll'),y=sc?.scrollTop||0,outer=panel.scrollTop;results(false);if(sc)sc.scrollTop=y;panel.scrollTop=outer}
}
window.addEventListener('pageshow',e=>{if(e.persisted)refreshAtlas()})
window.addEventListener('storage',e=>{if(e.key===storeKey)refreshAtlas()})
try{
 const s=JSON.parse(sessionStorage.getItem('igrobort.map'))
 if(!location.hash.includes("?")&&selected&&s?.id===selected.id&&Date.now()-s.at<3600000){
  sessionStorage.removeItem('igrobort.map')
  const target=selected
  scope=[...collections.city,...collections.game].find(g=>g.kind+'/'+g.id===s.scope)||null
  ;({term,filter,gameFilter,genreFilter,only}=s)
  genreFilter=canonicalGenre(genreFilter);showDrafts=!!s.showDrafts||!!target.draft
  sortMode=['diverse','name','new'].includes(s.sortMode)?s.sortMode:'diverse'
  list(false)
  show(target,true,new URLSearchParams({line:s.line||0,stop:s.stop??-1}))
  if(s.beforeCard&&Number.isFinite(s.beforeCard.zoom)&&Number.isFinite(s.beforeCard.center?.lat)&&Number.isFinite(s.beforeCard.center?.lng))beforeCard=s.beforeCard
  if(s.allMapGames&&!allMapGames)$('#toggleMapGames').click()
  map.setView([s.lat,s.lng],s.zoom,{animate:false})
  $('.detail').scrollTop=s.scroll
 }
}catch{}

