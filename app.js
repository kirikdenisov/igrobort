const $=s=>document.querySelector(s), panel=$('#panel'), side=$('aside'), G=$('#games'), small=()=>innerWidth<=700
const paths={atlas:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',quiz:'M13 2L4 14h7l-1 8 10-13h-8z',save:'M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4z',search:'M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0',home:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',center:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v4m0 14v4M1 12h4m14 0h4M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',pin:'M12 22S4 14 4 10a8 8 0 1 1 16 0q0 4-8 12M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0'}
function icon(k,n=20){return '<svg aria-hidden="true" width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'}
for(let id of ['quiz','atlas','home','center','fav'])$('#'+id).insertAdjacentHTML('afterbegin',icon(id=='fav'?'save':id))
function read(k,d){try{return JSON.parse(localStorage[k])??d}catch{return d}}
function write(k,v){try{localStorage[k]=JSON.stringify(v)}catch{}}
let saved=read('saved',[]),best=read('best',{}),filter='Все',genreFilter='Все жанры',term='',only=false,selected=null,items=places
const genresList=['Все жанры','Симуляторы','Экшн','Шутеры','Гонки','RPG']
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
L.control.attribution({prefix:false}).addTo(map).addAttribution('Natural Earth · <a href="https://openfreemap.org/">OpenFreeMap</a> · <a href="https://carto.com/">CARTO</a>, OSM')
for(let [geo,color,fill,w] of [[land,'#26334d','#151d2e',1],[rivers,'#0f192b',null,.65],[lakes,'#0c1424','#0c1424',.5]])L.geoJSON(geo,{interactive:false,style:{color,weight:w,fill:!!fill,fillColor:fill,fillOpacity:1}}).addTo(map)
map.createPane('shade').style.cssText+=';z-index:403;mix-blend-mode:soft-light;pointer-events:none'
L.tileLayer('https://tiles.openfreemap.org/natural_earth/ne2sr/{z}/{x}/{y}.png',{pane:'shade',opacity:.28,maxNativeZoom:6,maxZoom:8,noWrap:true}).addTo(map)
map.createPane('street').style.zIndex=410
const street=L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',{pane:'street',subdomains:'abcd',minZoom:7,maxZoom:17,noWrap:true}).addTo(map)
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
$('#mobile').onclick=()=>sheet(!side.classList.contains('up'))
function bookmark(p){return '<button class="save '+(saved.includes(p.id)?'saved':'')+'" aria-label="Избранное — '+p.title+'" aria-pressed="'+saved.includes(p.id)+'" data-save="'+p.id+'">'+icon('save',19)+'</button>'}
function loc(p){return '<span class="info">'+icon('pin',14)+p.city+', '+p.country+'</span>'}
function kind(p){return '<span class="kind '+(p.type=='Мод'?'mod':'')+'">'+p.type+'</span>'+(p.genre?' <span class="genre-tag">· '+p.genre+'</span>':'')}
function match(){items=places.filter(p=>(!only||saved.includes(p.id))&&(filter=='Все'||(filter=='Моды'?p.type=='Мод':p.type!='Мод'))&&(genreFilter=='Все жанры'||p.genre==genreFilter)&&[p.title,p.city,p.country,p.game,p.genre,p.desc].join(' ').toLowerCase().includes(term.trim().toLowerCase()))}
function results(move){
 match();$('#total').textContent=items.length;$('#count').textContent=saved.length
 $('.scroll').innerHTML=items.map(p=>'<div class="row" id="r'+p.id+'"><button style="text-align:left;justify-content:flex-start;gap:14px;flex:1" data-place="'+p.id+'"><img src="'+p.pic+'.jpg" alt=""><span class="txt">'+kind(p)+'<strong>'+p.game+'</strong>'+loc(p)+'<small>'+p.title+'</small></span></button>'+bookmark(p)+'</div>').join('')||'<div class="empty">'+(only&&!saved.length?'Здесь появятся локации, которые вы отметите закладкой.':'Ничего не найдено. Попробуйте другое название или снимите фильтр.')+'<p><button id="reset">Все локации</button></p></div>'
 for(let p of items){let r=$('#r'+p.id);r.onmouseenter=()=>$('.m'+p.id)?.classList.add('chosen');r.onmouseleave=()=>$('.m'+p.id)?.classList.remove('chosen')}
 if(move&&items.length){if(!term&&!only&&filter=='Все'&&genreFilter=='Все жанры')start();else map.fitBounds(items.map(p=>[p.lat,p.lng]),{maxZoom:12,padding:[60,80],animate:false})}paint()
}
function list(move=false){
 selected=null
 panel.innerHTML='<div class="padded"><div class="line"><h1>'+(only?'Избранное':'Локации')+' <b class="badge" id="total"></b></h1>'+(only?'<button id="reset">Все места</button>':'')+'</div><label class="search">'+icon('search')+'<input type="search" aria-label="Поиск" placeholder="Город, игра, жанр или мод"></label><div class="tabs">'+['Все','Игры','Моды'].map(t=>'<button data-type="'+t+'" class="'+(filter==t?'on':'')+'">'+t+'</button>').join('')+'</div><div class="genres">'+genresList.map(g=>'<button data-genre="'+g+'" class="'+(genreFilter==g?'on':'')+'">'+g+'</button>').join('')+'</div></div><div class="scroll"></div>'
 $('input').value=term;$('input').oninput=e=>{term=e.target.value;results(true)}
 results(move)
}
let beforeCard
function backToList(){
 const place=selected
 list(false)
 $('.scroll').scrollTop=beforeCard.scroll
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
function show(p){
 beforeCard={center:map.getCenter(),zoom:map.getZoom(),local:map.getBounds().pad(-.08).contains(p),scroll:$('.scroll').scrollTop}
 selected=p;sheet(true)
 panel.innerHTML='<div class="detail"><div class="line"><button class="back" id="back">К списку</button>'+bookmark(p)+'</div><img src="'+p.pic+'.jpg" alt="'+p.game+'"><div class="muted">'+(p.credit|| (p.pic=='moscow'?'Изображение со страницы мода на 4Mods':'Иллюстрация из Steam · '+p.game))+'</div>'+kind(p)+'<h1>'+p.title+'</h1><h3>'+p.game+'</h3>'+loc(p)+'<p>'+p.desc+'</p><a class="primary" target="_blank" rel="noopener" href="'+p.url+'">'+(p.type=='Мод'?'Открыть страницу мода':'Открыть игру в Steam')+'</a><p class="muted">Ориентир на реальной карте · '+p.lat.toFixed(3)+', '+p.lng.toFixed(3)+'</p><a class="muted" style="display:flex;justify-content:start" target="_blank" rel="noopener" href="https://www.openstreetmap.org/?mlat='+p.lat+'&mlon='+p.lng+'#map=14/'+p.lat+'/'+p.lng+'">Посмотреть в OpenStreetMap</a><button id="geo">Викторина по географии</button></div>'
 map.setView(p,Math.max(12,map.getZoom()),{animate:false});if(small())map.panBy([0,map.getSize().y*.27],{animate:false});paint()
}
panel.onclick=e=>{
 let b=e.target.closest('button');if(!b)return
 if(b.id=='reset')return atlasPage(false)
 if(b.id=='back')return backToList()
 if(b.id=='geo'){quizPage();play(0);return}
 let {save,place,type,genre}=b.dataset
 if(type){filter=type;list(true)}
 if(genre){genreFilter=genre;list(true)}
 if(place)show(places[place])
 if(save){let id=+save;saved=saved.includes(id)?saved.filter(x=>x!=id):saved.concat(id);write('saved',saved);$('#count').textContent=saved.length;if(selected)b.outerHTML=bookmark(selected);else results(false)}
}
function switchPage(q){G.hidden=!q;$('main').hidden=q;$('#atlas').classList.toggle('active',!q);$('#quiz').classList.toggle('active',q)}
function atlasPage(f){switchPage(false);only=f;filter='Все';genreFilter='Все жанры';term='';map.invalidateSize();list(true);sheet(f)}
$('#atlas').onclick=$('#logo').onclick=()=>atlasPage(false)
$('#fav').onclick=()=>atlasPage(true)
$('#quiz').onclick=quizPage
function quizPage(){
 switchPage(true);G.scrollTop=0;G.innerHTML='<div class="wrap"><h1>Викторины</h1><div class="grid">'+rounds.map(([name,desc,pic,questions],i)=>'<article class="card"><img src="'+pic+'.jpg" alt=""><div><span class="badge">5 вопросов</span> '+(best[i]!=null?'<small>Рекорд '+best[i]+'/5</small>':'')+'<h2>'+name+'</h2><p>'+desc+'</p><button class="primary" data-round="'+i+'">Начать</button></div></article>').join('')+'</div></div>'
 G.querySelectorAll('button').forEach(b=>b.onclick=()=>play(+b.dataset.round))
}
function shuffle(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function play(i){
 let score=0,n=0,questions=shuffle([...rounds[i][3]])
 function next(){
 G.scrollTop=0;G.innerHTML='<div class="play"><div class="line"><button class="back">Все викторины</button><span class="badge">'+score+' из 5 верно</span></div></div>'
 let view=$('.play')
 if(n==5){best[i]=Math.max(best[i]||0,score);write('best',best);view.insertAdjacentHTML('beforeend','<h2>'+rounds[i][0]+'</h2><p>Результат — '+score+' из 5. Личный рекорд — '+best[i]+' из 5.</p><button class="primary">Сыграть ещё раз</button>');view.querySelector('.primary').onclick=()=>play(i)}
 else{
 let [q,...a]=questions[n],extra=i==2?a.pop():'',right=a[0]
 view.insertAdjacentHTML('beforeend','<progress max="5" value="'+(n+1)+'"></progress><p class="muted">'+rounds[i][0]+' · '+(n+1)+' / 5</p><h2>'+q+'</h2>'+shuffle(a).map(t=>'<button class="choice">'+t+'</button>').join(''))
 view.querySelectorAll('.choice').forEach(b=>b.onclick=()=>{
 let ok=b.textContent==right;if(ok)score++;else b.classList.add('bad')
 view.querySelectorAll('.choice').forEach(t=>{t.disabled=true;if(t.textContent==right)t.classList.add('good')});n++;view.querySelector('.badge').textContent=score+' из 5 верно'
 view.insertAdjacentHTML('beforeend','<p role="status">'+(ok?'Верно!':'Правильный ответ — '+right+'.')+' '+extra+'</p><button class="primary">'+(n==5?'Мой результат':'Дальше')+'</button>');view.querySelector('.primary').onclick=next
 })
 }
 view.querySelector('.back').onclick=quizPage
 }next()
}
list();sheet(false)
