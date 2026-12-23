const $=s=>document.querySelector(s), panel=$('#panel'), side=$('aside'), G=$('#games'), small=()=>innerWidth<=700
const paths={atlas:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',quiz:'M13 2L4 14h7l-1 8 10-13h-8z',save:'M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4z',search:'M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0',home:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',center:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v4m0 14v4M1 12h4m14 0h4M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',pin:'M12 22S4 14 4 10a8 8 0 1 1 16 0q0 4-8 12M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',dice:'M4 4h16v16H4zM8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01',near:'M12 2v3m0 14v3M2 12h3m14 0h3M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z'}
function icon(k,n=20){return '<svg aria-hidden="true" width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'}
for(let id of ['quiz','atlas','home','center','fav'])$('#'+id).insertAdjacentHTML('afterbegin',icon(id=='fav'?'save':id))
function read(k,d){try{return JSON.parse(localStorage[k])??d}catch{return d}}
// Frozen order in v0.2.x. Never regenerate from the current data.js.
const oldPlaces=["omsi2-moscow-north", "ac-unity-notre-dame", "stalker-pripyat", "ac-syndicate-big-ben", "omsi2-spandau", "metro2033-vdnh", "beamng-red-square", "ac-brotherhood-colosseum", "ac-odyssey-acropolis", "assetto-paris", "cod-wwii-normandy", "arma3-lemnos", "ets2-rotterdam", "gta5-los-angeles", "gta4-manhattan", "fallout4-boston", "new-vegas-las-vegas", "ats-san-francisco"]
const oldQuizzes=["guess-city", "game-mechanics", "what-came-first"]
const storeKey='igrobort.progress.v3'
function warn(text){
 let el=$('#message')
 if(!el){
  el=document.createElement('div');el.id='message';el.setAttribute('role','status')
  document.body.append(el)
 }
 el.textContent=text;el.hidden=false
 clearTimeout(warn.timer);warn.timer=setTimeout(()=>el.hidden=true,4500)
}
const canonicalId=k=>k==='metro2033-vdnh'?'metro2033-ostankino':k
function normalize(data){
 const ids=list=>Array.from(new Set((Array.isArray(list)?list:[]).map(k=>Number.isInteger(k)?oldPlaces[k]:k).map(canonicalId).filter(k=>places.some(p=>p.id===k))))
 const records={}
 for(const [key,n] of Object.entries(data.best||{})){
  const id=oldQuizzes[key]||key
  const q=rounds.find(r=>r[4]===id)
  if(q&&Number.isInteger(n)&&n>=0&&n<=q[3].length)records[id]=n
 }
 return {saved:ids(data.saved),visited:ids(data.visited),best:records}
}
const previous=read(storeKey,null)
let {saved,visited,best}=normalize(previous||{saved:read('saved',[]),visited:read('visited',[]),best:read('best',{})})
function persist(){
 try{localStorage.setItem(storeKey,JSON.stringify({saved,visited,best}))}
 catch{warn('Браузер запретил сохранение. Скачай копию прогресса в избранном.')}
}
if(!previous||JSON.stringify(previous)!==JSON.stringify({saved,visited,best}))persist() // old keys stay untouched
function backup(){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify({app:'igrobort',saved,visited,best},null,2)],{type:'application/json'}))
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
  warn('Прогресс объединён');persist();atlasPage(true)
 }catch{warn('Не удалось прочитать файл прогресса Игроборта.')}
}

let filter='Все',genreFilter='Все жанры',gameFilter='Все игры',term='',only=false,selected=null,items=places,userLoc=null,nearActive=false
const genresList=['Все жанры','Симуляторы','Экшн','Шутеры','Гонки','RPG',...new Set(places.map(p=>p.genre).filter(g=>!['Симуляторы','Экшн','Шутеры','Гонки','RPG'].includes(g)))]
const gamesList=['Все игры',...new Set(places.map(p=>p.game))].sort((a,b)=>a=='Все игры'?-1:b=='Все игры'?1:a.localeCompare(b))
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
L.control.attribution({prefix:false}).addTo(map).addAttribution('Natural Earth · <a href="https://openfreemap.org/">OpenFreeMap</a> · Esri, HERE, OSM')
for(let [geo,color,fill,w] of [[land,'#26334d','#151d2e',1],[rivers,'#0f192b',null,.65],[lakes,'#0c1424','#0c1424',.5]])L.geoJSON(geo,{interactive:false,style:{color,weight:w,fill:!!fill,fillColor:fill,fillOpacity:1}}).addTo(map)
map.createPane('shade').style.cssText+=';z-index:403;mix-blend-mode:soft-light;pointer-events:none'
L.tileLayer('https://tiles.openfreemap.org/natural_earth/ne2sr/{z}/{x}/{y}.png',{pane:'shade',opacity:.28,maxNativeZoom:6,maxZoom:8,noWrap:true}).addTo(map)
map.createPane('street').style.zIndex=410
const street=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',{pane:'street',minZoom:7,maxZoom:17,noWrap:true}).addTo(map)
const notice=document.createElement('span')
notice.id='notice';notice.hidden=true;$('#map').append(notice)
street.on('loading',()=>{notice.textContent='Загружаем улицы…';notice.hidden=map.getZoom()<6.5})
street.on('load',()=>{notice.hidden=map.getZoom()<6.5||!!document.querySelector('.leaflet-street-pane img.leaflet-tile-loaded');notice.textContent='Улицы недоступны. Уменьшите масштаб.'})
map.on('zoomend',()=>{if(map.getZoom()<6.5)notice.hidden=true})
let pins=L.layerGroup().addTo(map),names=L.layerGroup().addTo(map)
function paint(){
 pins.clearLayers();names.clearLayers()
 let groups=[],z=map.getZoom(),bounds=map.getBounds().pad(.15)
 for(let p of (selected?[selected]:items)){
 if(!bounds.contains(p))continue
 let pt=map.latLngToContainerPoint(p),a=groups.find(g=>Math.abs(g.pt.x-pt.x)<85&&Math.abs(g.pt.y-pt.y)<82)
 if(a)a.list.push(p);else groups.push({pt,list:[p]})
 }
 let taken=[]
 if(z<6.75)for(let [y,x,t,r] of labels.slice().sort((a,b)=>a[3]-b[3])){
 if(!t||r>z-.45||!bounds.contains([y,x]))continue
 let v=map.latLngToContainerPoint([y,x]),w=t.length*4.2
 if(groups.some(g=>Math.abs(g.pt.x-v.x)<w+40&&Math.abs(g.pt.y-v.y-18)<53)||taken.some(g=>Math.abs(g.x-v.x)<w+g.w+10&&Math.abs(g.y-v.y)<25))continue
 taken.push({...v,w});L.marker([y,x],{interactive:false,keyboard:false,icon:L.divIcon({className:'country',html:t,iconSize:[220,20]})}).addTo(names)
 }
 for(let {list} of groups){
 let p=list[0],n=list.length,tip=n>1?list.map(i=>i.title).join(' · '):p.title+' · '+p.game
 let m=L.marker(p,{title:tip,icon:L.divIcon({className:'m'+p.id+(p===selected?' chosen':''),iconSize:[78,60],iconAnchor:[39,60],html:'<div class="pin"><img alt="" src="'+p.pic+'.jpg">'+(n>1?'<i>'+n+'</i>':'')+'</div><div class="city">'+(list.every(a=>a.city===p.city)?p.city:'')+'</div>'})}).addTo(pins)
 m.bindTooltip(tip,{direction:'top',offset:[0,-62]})
 m.on('click',()=>n>1?map.fitBounds(list.map(t=>[t.lat,t.lng]),{padding:[65,85],maxZoom:15,animate:false}):show(p))
 m.on('mouseover',()=>$('#r'+p.id)?.classList.add('over')).on('mouseout',()=>$('#r'+p.id)?.classList.remove('over'))
 }
}
map.on('moveend',paint)
$('#home').onclick=worldView
$('#center').onclick=start
$('#plus').onclick=()=>map.zoomIn()
$('#minus').onclick=()=>map.zoomOut()
function sheet(on){side.classList.toggle('up',on);$('#mobile').textContent=on?'Свернуть к карте':only?'Избранное ('+saved.length+')':'Поиск и локации ('+items.length+')'}
$('#mobile').onclick=()=>{
 sheet(!side.classList.contains('up'))
 if(selected){map.panTo(selected,{animate:false});positionPin()}
}
map.on('resize',()=>{if(selected&&G.hidden){map.panTo(selected,{animate:false});positionPin()}})
function bookmark(p){return '<button class="save '+(saved.includes(p.id)?'saved':'')+'" aria-label="Избранное — '+p.title+'" aria-pressed="'+saved.includes(p.id)+'" data-save="'+p.id+'">'+icon('save',19)+'</button>'}
function distKm(p){if(!userLoc)return null;const d=map.distance(userLoc,[p.lat,p.lng])/1000;return d<1?Math.round(d*1000)+' м':d<100?d.toFixed(1)+' км':Math.round(d)+' км'}
function loc(p){const d=nearActive&&userLoc?distKm(p):null;return '<span class="info">'+icon('pin',14)+p.city+', '+p.country+(d?' · <span class="dist-tag">'+d+'</span>':'')+'</span>'}
function kind(p){return '<span class="kind '+(p.type=='Мод'?'mod':'')+'">'+p.type+'</span>'+(p.genre?' <span class="genre-tag">· '+p.genre+'</span>':'')+(visited.includes(p.id)?'<span class="visited-dot" title="Изучено"></span>':'')}
function match(){
 items=places.filter(p=>(!only||saved.includes(p.id))&&(filter=='Все'||(filter=='Моды'?p.type=='Мод':p.type!='Мод'))&&(genreFilter=='Все жанры'||p.genre==genreFilter)&&(gameFilter=='Все игры'||p.game==gameFilter)&&[p.title,p.city,p.country,p.game,p.genre,p.desc].join(' ').toLowerCase().includes(term.trim().toLowerCase()))
 if(nearActive&&userLoc)items.sort((a,b)=>map.distance(userLoc,[a.lat,a.lng])-map.distance(userLoc,[b.lat,b.lng]))
}
function results(move){
 match();$('#rnd').disabled=!items.length;$('#total').textContent=items.length;$('#count').textContent=saved.length
 const eb=$('#explored');if(eb)eb.textContent='Изучено '+visited.length+'/'+places.length
 $('.scroll').innerHTML=items.map(p=>'<div class="row" id="r'+p.id+'"><button style="text-align:left;justify-content:flex-start;gap:14px;flex:1" data-place="'+p.id+'"><img src="'+p.pic+'.jpg" alt=""><span class="txt">'+kind(p)+'<strong>'+p.game+'</strong>'+loc(p)+'<small>'+p.title+'</small></span></button>'+bookmark(p)+'</div>').join('')||'<div class="empty">'+(only&&!saved.length?'Здесь появятся локации, которые вы отметите закладкой.':'Ничего не найдено. Попробуйте другое название или снимите фильтр.')+'<p><button id="reset">Все локации</button></p></div>'
 for(let p of items){let r=$('#r'+p.id);r.onmouseenter=()=>$('.m'+p.id)?.classList.add('chosen');r.onmouseleave=()=>$('.m'+p.id)?.classList.remove('chosen')}
 if(move&&items.length){
  if(nearActive&&userLoc){
   const nearSlice=items.slice(0,Math.min(4,items.length))
   map.fitBounds([userLoc,...nearSlice.map(p=>[p.lat,p.lng])],{maxZoom:11,padding:[60,80],animate:false})
  }else if(!term&&!only&&filter=='Все'&&genreFilter=='Все жанры'&&gameFilter=='Все игры')start()
  else map.fitBounds(items.map(p=>[p.lat,p.lng]),{maxZoom:12,padding:[60,80],animate:false})
 }
 paint()
}
function list(move=false){
 selected=null
 panel.innerHTML='<div class="padded"><div class="line"><h1>'+(only?'Избранное':'Локации')+' <b class="badge" id="total"></b></h1><span class="explored-badge" id="explored"></span>'+(only?'<button id="reset">Все места</button>':'')+'</div><div class="quick-actions"><button class="qbtn" id="rnd">'+icon('dice',16)+'Случайное место</button><button class="qbtn '+(nearActive?'on':'')+'" id="near">'+icon('near',16)+(nearActive?'Рядом: вкл':'Рядом со мной')+'</button></div><label class="search">'+icon('search')+'<input type="search" aria-label="Поиск" placeholder="Город, игра, жанр или мод"></label><div class="filter-row"><div class="tabs">'+['Все','Игры','Моды'].map(t=>'<button data-type="'+t+'" class="'+(filter==t?'on':'')+'">'+t+'</button>').join('')+'</div><select id="gameSel" class="game-select '+(gameFilter!='Все игры'?'on':'')+'" aria-label="Игра">'+gamesList.map(g=>'<option value="'+g+'"'+(gameFilter==g?' selected':'')+'>'+g+'</option>').join('')+'</select></div><div class="genres">'+genresList.map(g=>'<button data-genre="'+g+'" class="'+(genreFilter==g?'on':'')+'">'+g+'</button>').join('')+'</div></div><div class="scroll"></div>'
 if(only){
  $('.padded').insertAdjacentHTML('beforeend','<div class="progress-tools"><button id="backup">Скачать прогресс</button><button id="import">Загрузить прогресс</button><input hidden type="file" id="progress" accept=".json"></div>')
  $('#backup').onclick=backup
  $('#import').onclick=()=>$('#progress').click()
  $('#progress').onchange=e=>restore(e.target.files[0])
 }
 $('#panel').scrollTop=0
 $('input[type=search]').value=term;$('input[type=search]').oninput=e=>{term=e.target.value;results(true)}
 $('#gameSel').onchange=e=>{gameFilter=e.target.value;list(true)}
 results(move)
}
let beforeCard
function backToList(){
 setRoute(only?'favorites':'',true)
 const place=selected
 list(false)
 $('.scroll').scrollTop=beforeCard.scroll;panel.scrollTop=beforeCard.outer
 sheet(false)
 const {center,zoom,local}=beforeCard
 if(local && zoom>=10 && zoom<12){
   map.setView(center,zoom,{animate:false})
 }else{
   const nearby=items.filter(t=>t.city===place.city&&t.country===place.country&&map.distance(t,place)<30000)
   const size=map.getSize()
   map.fitBounds([place,...nearby],{padding:[Math.min(62,size.x/5),Math.min(90,size.y/4)],maxZoom:11.65,animate:false})
 }
 paint()
}
function initCompare(box){
 if(!box)return
 const layer=box.querySelector('.real-layer'),div=box.querySelector('.divider'),hdl=box.querySelector('.handle')
 let drag=false
 const setPos=x=>{
  const r=box.getBoundingClientRect()
  const pct=Math.max(0,Math.min(100,((x-r.left)/r.width)*100))
  layer.style.clipPath='inset(0 0 0 '+pct+'%)';box.setAttribute('aria-valuenow',Math.round(pct));div.style.left=pct+'%';hdl.style.left=pct+'%'
 }
 box.onpointerdown=e=>{drag=true;box.setPointerCapture(e.pointerId);setPos(e.clientX)}
 box.onpointermove=e=>{if(drag)setPos(e.clientX)}
 box.onpointerup=box.onpointercancel=box.onlostpointercapture=()=>{drag=false}
 box.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
  e.preventDefault()
  const r=box.getBoundingClientRect()
  if(e.key==='Home'||e.key==='End')return setPos(e.key==='Home'?r.left:r.right)
  setPos(r.left+r.width*(Number(box.getAttribute('aria-valuenow'))+(e.key==='ArrowLeft'?-5:5))/100)
 }
}
function positionPin(){
 if(!selected)return
 const size=map.getSize()
 const free=small()&&side.classList.contains('up')?side.getBoundingClientRect().top-$('#map').getBoundingClientRect().top:size.y
 const y=Math.min(free-12,free/2+25)
 map.panBy([0,Math.round(size.y/2-y)],{animate:false})
}
function photoPanel(p,pictures){
 const box=$('#photos')

 const modes=document.createElement('div')
 modes.className='photoModes'
 const stage=document.createElement('div'), label=document.createElement('div')
 label.className='photoLabel'
 const source=(target,name,url)=>{
  if(!url||!/^https:\/\//.test(url))return
  const a=document.createElement('a')
  a.href=url;a.textContent=name;a.target='_blank';a.rel='noopener noreferrer'
  target.append(' · ',a)
 }
 const photo=(id,alt)=>{
  const img=new Image()
  img.src=id+'.jpg';img.alt=alt;img.draggable=false
  return img
 }
 const available=p.realPic?['Игра','Реальность']:['Игра']
 if(p.realPic&&p.photoMode!=='Отдельно')available.push('Сравнить')
 const thumbs=document.createElement('div');thumbs.className='thumbs'
 let active=0
 function render(mode){
  if(mode===2)active=0
  stage.replaceChildren();label.replaceChildren()
  thumbs.hidden=mode===1||pictures.length<2
  Array.from(modes.children).forEach((el,i)=>el.setAttribute('aria-pressed',mode===i))
  Array.from(thumbs.children).forEach((el,i)=>el.classList.toggle('on',active===i))
  const game=photo(pictures[active],p.game+' • '+p.title)
  game.id='mainPic'
  const real=p.realPic?photo(p.realPic,p.realCaption||p.title):null
  if(mode===2){
   stage.innerHTML='<div class="compare-head"><span>В игре</span><span>В реальности</span></div><div class="compare" id="cmp" role="slider" tabindex="0" aria-label="Сравнить игру и реальность" aria-valuenow="50"><div class="real-layer"></div><div class="divider"></div><div class="handle">↔</div></div>'
   const cmp=stage.querySelector('#cmp')
   cmp.prepend(game);cmp.querySelector('.real-layer').append(real)
   if(p.align){cmp.style.width='min(100%, calc(var(--compare-height, 64vh) * '+p.align.ratio+'))';fitPair(cmp,game,real,p.align)}
   initCompare(cmp)
   if(p.contextPair||p.pairNote){
    const info=document.createElement('small')
    info.className='contextPair';info.textContent=p.pairNote||'Общий вид • разные ракурсы'
    stage.append(info)
   }
  }else{
   const img=mode===1?real:game
   img.className='main-pic'+(mode===1?' fullReal':'')
   stage.append(img)
  }
  if(mode!==1){
   label.append(active?'Галерея • '+p.game:(p.credit||(p.pic==='moscow'?'Изображение со страницы мода на 4Mods':'Иллюстрация из Steam · '+p.game)))
   if(!active)source(label,'Источник',p.gameSource)
  }
  if(mode!==0){
   const desc=document.createElement('div')
   desc.textContent=p.realCaption||p.title
   label.append(desc)
   label.append(p.realAuthor||'Фото')
   source(label,'Оригинал',p.realSource)
   source(label,p.licenseName||'Лицензия',p.licenseUrl)
   if(p.licenseName==='Public domain')label.append(' · Public domain')
  }
 }
 available.forEach((text,i)=>{
  const btn=document.createElement('button');btn.textContent=text
  btn.onclick=()=>render(i);modes.append(btn)
 })
 pictures.forEach((name,i)=>{
  const btn=document.createElement('button');btn.append(photo(name,'Кадр '+(i+1)))
  btn.onclick=()=>{active=i;render(0)};thumbs.append(btn)
 })
 if(p.realPic)box.append(modes)
 box.append(stage,thumbs,label)
 if(p.panorama){
  const link=document.createElement('a')
  link.className='panoLink';link.href=p.panorama;link.target='_blank';link.rel='noopener noreferrer'
  link.textContent='Панорама перекрёстка ↗';box.append(link)
 }
 render(p.realPic&&p.photoMode==='Шторка'?2:0)
}

function show(p){
 setRoute('place/'+p.id)
 if(!visited.includes(p.id)){visited.push(p.id);persist()}
 beforeCard={center:map.getCenter(),zoom:map.getZoom(),local:map.getBounds().pad(-.08).contains(p),outer:panel.scrollTop,scroll:$('.scroll')?.scrollTop||0}
 selected=p;sheet(true);panel.scrollTop=0
 const extraPics=p.gallery?p.gallery.split(',').map(s=>s.trim()).filter(Boolean):[]
 const allPics=[p.pic,...extraPics]
 const mediaHtml='<div id="photos"></div>'
 panel.innerHTML='<div class="detail"><div class="line"><button class="back" id="back">К списку</button><button class="share" id="sharePlace">Поделиться</button>'+bookmark(p)+'</div>'+mediaHtml+kind(p)+'<h1>'+p.title+'</h1><h3>'+p.game+'</h3>'+loc(p)+'<p>'+p.desc+'</p><a class="primary" target="_blank" rel="noopener" href="'+p.url+'">'+(p.type=='Мод'?'Открыть страницу мода':'Открыть игру в Steam')+'</a><p class="muted">Ориентир на реальной карте · '+p.lat.toFixed(3)+', '+p.lng.toFixed(3)+'</p><a class="muted" style="display:flex;justify-content:start" target="_blank" rel="noopener" href="https://www.openstreetmap.org/?mlat='+p.lat+'&mlon='+p.lng+'#map=14/'+p.lat+'/'+p.lng+'">Посмотреть в OpenStreetMap</a><button id="geo">Викторина по географии</button></div>'
 photoPanel(p,allPics)
 $('#sharePlace').onclick=()=>shareLink('place/'+p.id,p.title+' · '+p.game)
 if(!rounds.some(q=>q[4]==='guess-city'))$('#geo').hidden=true
 map.setView(p,Math.max(12,map.getZoom()),{animate:false});positionPin();paint()
}
function findNear(){
 if(nearActive){nearActive=false;list(true);return}
 if(!navigator.geolocation){alert('Геолокация не поддерживается вашим браузером.');return}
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
 if(b.id=='reset')return atlasPage(false)
 if(b.id=='back'){
  if(history.state?.returnTo===(only?'favorites':''))return history.back()
  return backToList()
 }
 if(b.id=='geo'){play(rounds.findIndex(q=>q[4]==='guess-city'));return}
 if(b.id=='rnd'){if(!items.length)return;const pool=items;const pick=pool[Math.floor(Math.random()*pool.length)];show(pick);return}
 if(b.id=='near'){findNear();return}
 let {save,place,type,genre}=b.dataset
 if(type){filter=type;list(true)}
 if(genre){genreFilter=genre;list(true)}
 if(place)show(places.find(p=>p.id===place))
 if(save){let id=save;saved=saved.includes(id)?saved.filter(x=>x!=id):saved.concat(id);persist();$('#count').textContent=saved.length;if(selected)b.outerHTML=bookmark(selected);else results(false)}
}
function switchPage(q){if(q&&$('#near')?.disabled){$('#near').disabled=false;$('#near').textContent='Рядом со мной'}G.hidden=!q;$('main').hidden=q;$('#atlas').classList.toggle('active',!q);$('#quiz').classList.toggle('active',q)}
function atlasPage(f){setRoute(f?"favorites":"");switchPage(false);only=f;filter='Все';genreFilter='Все жанры';gameFilter='Все игры';nearActive=false;term='';map.invalidateSize();list(true);sheet(f)}
$('#atlas').onclick=$('#logo').onclick=()=>atlasPage(false)
$('#fav').onclick=()=>atlasPage(true)
$('#quiz').onclick=()=>quizPage()
function quizPage(){
 setRoute('quizzes')
 switchPage(true);G.scrollTop=0
 G.innerHTML='<div class="wrap"><h1>Викторины</h1><div class="grid">'+rounds.map(([name,desc,pic,questions,id],i)=>
  '<article class="card"><img src="'+pic+'.jpg" alt=""><div><span class="badge">Вопросов • '+questions.length+'</span> '+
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
 setRoute(path);switchPage(true)
 let score=0,n=0,questions=shuffle([...original]),total=questions.length
 function next(){
  G.scrollTop=0;G.innerHTML='<div class="play"><div class="line"><button class="back">Все викторины</button><span class="badge">'+score+' из '+total+' верно</span></div></div>'
  const view=$('.play')
  view.querySelector('.back').onclick=quizPage
  if(n===total){
   best[id]=Math.max(best[id]||0,score);persist()
   view.insertAdjacentHTML('beforeend','<h2>'+title+'</h2><p>Результат — '+score+' из '+total+'. Личный рекорд — '+best[id]+' из '+total+'.</p><button class="primary" id="challenge">Бросить вызов другу</button><button class="share" id="again">Сыграть ещё раз</button>')
   $('#challenge').onclick=()=>shareLink(path,'Мой результат в «'+title+'» — '+score+' из '+total+'. Сможешь лучше?',true)
   $('#again').onclick=()=>play(i)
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
 const state=path.startsWith('place/')&&(from===''||from==='favorites')?{returnTo:from}:null
 try{history[replace?'replaceState':'pushState'](state,'',url.href)}
 catch{location.hash=path}
}
function route(){
 if(location.hash==='#place/metro2033-vdnh')setRoute('place/metro2033-ostankino',true)
 routing=true
 try{
  const path=location.hash.slice(1)
  if(path==='quizzes')return quizPage()
  if(path===''||path==='favorites'){
   if(G.hidden&&selected&&only===(path==='favorites'))return backToList()
   return atlasPage(path==='favorites')
  }
  const p=places.find(t=>path==='place/'+t.id)
  if(p){
   if(!G.hidden||!items.includes(p))atlasPage(false)
   return show(p)
  }
  const i=rounds.findIndex(r=>path==='quiz/'+r[4])
  if(i>=0)return play(i)
  if(path.startsWith('quiz/'))quizPage()
  else atlasPage(false)
  warn('Материал не найден. Выбери другой из списка.')
  setTimeout(()=>{if(location.hash.slice(1)===path)setRoute(G.hidden?'':'quizzes',true)},0)
 }finally{routing=false}
}
async function shareLink(path,text,challenge=false){
 const url=new URL(location.href)
 url.hash=path
 const local=url.protocol==='file:'
 const content=(challenge?text+'\n':'')+url.href
 if(!local&&navigator.share&&matchMedia('(pointer:coarse)').matches){
  try{await navigator.share({title:'Игроборт',text,url:url.href});return}
  catch(e){if(e.name==='AbortError')return}
 }
 try{
  await navigator.clipboard.writeText(content)
  warn(local?'Локальная ссылка скопирована. Работает только с этой папкой на этом компьютере.':challenge?'Вызов скопирован':'Ссылка скопирована')
 }catch{prompt(local?'Скопируй локальную ссылку для этого компьютера':'Скопируй ссылку',content)}
}
window.addEventListener('hashchange',route)
list();sheet(false)
if(location.hash)route()
