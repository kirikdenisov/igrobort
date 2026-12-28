const content=$('#reader'),passport=document.body.dataset.page==='passport'
const current=canonicalId(document.body.dataset.place||new URLSearchParams(location.search).get('id'))
const p=places.find(t=>t.id===current)
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const mapLink=p=>'index.html#place/'+encodeURIComponent(p.id)
for(const name of ['atlas','quiz','fav'])$('#'+name).insertAdjacentHTML('afterbegin',icon(name==='fav'?'save':name))
const marks={played:'Играл',been:'Был здесь',wish:'Хочу посетить'}
let tab='all',bookLimit=48
function distance(a,b){
 const rad=Math.PI/180
 const h=Math.sin((a.lat-b.lat)*rad/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin((a.lng-b.lng)*rad/2)**2
 return 12742*Math.asin(Math.min(1,Math.sqrt(h)))
}
function tiles(rows,from){
 return '<div class="tileGrid">'+rows.map(t=>{
  const km=from?distance(from,t):0
  const badge=t.draft?'На проверке':from?(km<1?Math.round(km*1000)+' м':km.toLocaleString('ru',{maximumFractionDigits:1})+' км'):t.type
  return `<a class="placeTile" href="${pageLink(t.id)}"><div><img loading="lazy" decoding="async" src="${mediaSrc(t.pic,true)}" alt=""><b>${esc(badge)}</b></div><section><small>${esc(t.city)} · ${esc(t.game)}</small><h3>${esc(t.title)}</h3>${from?'':'<span>'+Object.entries(marks).filter(([k])=>journal[t.id]?.[k]).map(([,v])=>v).concat(journal[t.id]?.rating?[journal[t.id].rating+' / 5']:[]).join(' · ')+'</span>'}</section></a>`
 }).join('')+'</div>'
}
function related(){
 const others=places.filter(t=>t.id!==p.id&&!t.draft).sort((a,b)=>distance(a,p)-distance(b,p)||a.id.localeCompare(b.id))
 const near=others.filter(t=>distance(p,t)<=100)
 const gameRows=others.filter(t=>t.game===p.game),sameGame=gameRows.slice(0,3)
 const sameCity=others.filter(t=>t.city===p.city&&t.country===p.country&&t.game!==p.game).slice(0,3)
 const nearby=near.filter(t=>!sameCity.includes(t)&&!sameGame.includes(t)).slice(0,3)
 const extra=others.filter(t=>t.genre===p.genre&&!nearby.includes(t)&&!sameGame.includes(t)&&!sameCity.includes(t)).slice(0,3)
 return (sameGame.length?'<h2>Ещё в '+esc(p.game)+'</h2>'+tiles(sameGame,p)+'<a class="related-all" id="allGamePlaces" href="'+catalogHref(groupFor(p,'game'))+'">Все места из '+esc(p.game)+' ('+(gameRows.length+Number(!p.draft))+') →</a>':'')+
 (sameCity.length?'<h2>Этот город в других играх · '+esc(p.city)+'</h2>'+tiles(sameCity,p):'')+
 (nearby.length?'<h2>Места рядом</h2>'+tiles(nearby,p):'')+
 (!nearby.length&&!sameCity.length&&!sameGame.length&&extra.length?'<h2>Ещё в атласе · '+esc(p.genre)+'</h2>'+tiles(extra):'')

}
function actions(){
 const note=journal[p.id]||{}
 const chosen=saved.includes(p.id)
 $('#remember').innerHTML=icon('save',17)+(chosen?'В избранном':'В избранное')
 $('#remember').setAttribute('aria-pressed',chosen)
 $('#marks').innerHTML=Object.entries(marks).map(([key,title])=>`<button data-mark="${key}" aria-pressed="${!!note[key]}">${note[key]?'✓ ':''}${title}</button>`).join('')
 $('#rating').innerHTML=[1,2,3,4,5].map(i=>`<button data-rate="${i}" aria-label="Сходство ${i} из 5" aria-pressed="${i===note.rating}">${i}</button>`).join('')
 $('#myScore').textContent=note.rating?'Моя оценка • '+note.rating+' из 5':'Оцени сходство'
 $('#count').textContent=saved.length
}
function page(){
 if(!p){
  content.innerHTML='<h1>Локация не найдена</h1><a class="primary" href="index.html">Вернуться в атлас</a>'
  return
 }
 if(!visited.includes(p.id)){visited.push(p.id);persist()}
 document.title=p.title+' в '+p.game+' · Игроборт'
 const external=/^https:\/\//.test(p.url)?`<a class="outside" target="_blank" rel="noopener noreferrer" href="${esc(p.url)}">${p.draft?'Источник из каталога':p.type==='Мод'?'Страница мода':externalTitle(p.url)}</a>`:''
 const addon=p.shortGame?.includes(' · ')?p.shortGame.split(' · ').slice(1).join(' · '):''
 const osm='https://www.openstreetmap.org/?mlat='+p.lat+'&mlon='+p.lng+'#map=16/'+p.lat+'/'+p.lng
 content.innerHTML=`
 <div class="trail"><a href="${mapLink(p)}">← К карте</a><span>/</span>${esc(p.country)}<span>/</span><a href="${catalogHref(groupFor(p,"city"))}">${esc(p.city)} →</a></div>
 <div class="readerTitle"><div><div class="tagline"><a href="${catalogHref(groupFor(p,"game"))}">${esc(p.game)} →</a>${addon?' · '+esc(addon):''} <em>·</em> ${esc(p.type)} <em>·</em> ${esc(p.genre)}</div><h1>${esc(p.title)}</h1><div class="realLine">${p.originalName?esc(p.originalName)+'<br>':''}${p.type==='Прототип'?'Реальный прототип':'В реальности'} · <b>${esc(p.realName||p.title)}</b>, ${esc(p.country)}</div></div>
 <div class="actionRow"><button id="remember"></button><button id="send">Поделиться</button></div></div>
 ${p.draft?'<p class="draftNotice">На проверке · '+esc(p.reviewHint||'Требуется проверка')+'. Координаты ориентировочные. Исходная форма: '+esc(p.originalShape||'Точка')+'.</p>':''}
 <div class="feature"><section id="photos"></section>
 <div class="facts">${routePanel(p,true)}
 <section><h2>В игре</h2><p>${esc(p.desc)}</p>${external}${p.gameArticle?.startsWith('https://')?'<br><a class="outside" target="_blank" rel="noopener noreferrer" href="'+esc(p.gameArticle)+'">Страница игровой локации</a>':''}${p.findInGame?'<h2 style="margin-top:16px">Как найти в игре</h2><p>'+esc(p.findInGame)+'</p>':''}</section>
 <section><h2>В реальности</h2><p>${esc(p.realStory||p.realCaption||p.city+', '+p.country)}</p>
 ${p.infoSource?.startsWith('https://')?'<a class="outside" target="_blank" rel="noopener noreferrer" href="'+esc(p.infoSource)+'">Источник</a> · ':''}<a class="coords"  target="_blank" rel="noopener noreferrer" href="${osm}">${icon('pin',16)} ${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}</a>
 <div class="visit41"><a target="_blank" rel="noopener" href="https://yandex.ru/maps/?pt=${p.lng},${p.lat}&amp;z=15">Яндекс Карты →</a><a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&amp;query=${p.lat},${p.lng}">Google Maps →</a></div>${areaInfo(p)}</section>
 ${p.lookFor?'<section class="focusNote"><h2>На что обратить внимание</h2><p>'+esc(p.lookFor)+'</p></section>':''}
 <a class="primary" href="${mapLink(p)}">${icon('atlas')} Показать на карте</a></div></div>
 <div class="logBox"><section><a class="journalHeading" href="passport.html">Мой паспорт</a><div id="marks"></div></section><section><strong id="myScore"></strong><div id="rating"></div></section><small>Отметки и оценка хранятся в этом браузере. Повторное нажатие снимает выбор.</small></div>
 ${document.getElementById('importDetails')?.innerHTML||''}
 ${related()}
 <div class="quizBand"><div><h2>Узнаешь другие места по играм?</h2><p>Проверь себя в викторине «Игровая география».</p></div><a class="primary" href="index.html#quiz/guess-city">Начать викторину →</a></div>`
 photoPanel(p,[p.pic,...(p.gallery||'').split(',').map(x=>x.trim()).filter(Boolean)])
 const q=rounds.find(r=>r[4]===groupFor(p,'game').info.quiz)
 if(q){
  $('.quizBand a').href='index.html#quiz/'+q[4]
  $('.quizBand p').textContent='Проверь себя в викторине «'+q[0]+'».'
 }else if(!rounds.some(r=>r[4]==='guess-city'))$('.quizBand').hidden=true
 actions()
 $('#send').onclick=()=>{track('location_share',{id:p.id});shareLink('',document.title)}
 $('#remember').onclick=()=>{
  syncProgress()
  if(!saved.includes(p.id))track('location_favorite',{id:p.id})
  saved=saved.includes(p.id)?saved.filter(k=>k!==p.id):saved.concat(p.id)
  persist();actions()
 }
 $('.logBox').onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  syncProgress()
  const row=journal[p.id]||={},key=b.dataset.mark
  if(key)row[key]=!row[key]
  else row.rating=row.rating===+b.dataset.rate?0:+b.dataset.rate
  persist();actions()
  if(!key&&row.rating)track('location_rating',{id:p.id,rating:row.rating})
  $(key?'[data-mark="'+key+'"]':'[data-rate="'+b.dataset.rate+'"]').focus({preventScroll:true})
 }
}
function book(){
 $('.passportLink').classList.add('current')
 const groups={all:['Все места',places],saved:['Избранное',places.filter(t=>saved.includes(t.id))],viewed:['Изучено',places.filter(t=>visited.includes(t.id))]}
 for(const [k,v] of Object.entries(marks))groups[k]=[v,places.filter(t=>journal[t.id]?.[k])]
 groups.rated=['Оценено',places.filter(t=>journal[t.id]?.rating).sort((a,b)=>journal[b.id].rating-journal[a.id].rating)]
 const cities=new Set(groups.been[1].map(t=>t.city+t.country))
 content.innerHTML=`<div class="trail"><a href="index.html">← К карте</a></div><h1>Мой паспорт</h1>
 <p class="dim">Изучено мест — ${groups.viewed[1].length} из ${places.length}. Городов с отметкой «Был здесь» — ${cities.size}.</p>
 <div class="bookFilters">${Object.entries(groups).map(([k,[title,rows]])=>'<button data-tab="'+k+'" aria-pressed="'+(k===tab)+'">'+title+' · '+rows.length+'</button>').join('')}</div>
 ${groups[tab][1].length?tiles(groups[tab][1].slice(0,bookLimit)):'<p class="dim">Пока пусто. Открой страницу места и поставь отметку.</p>'}
 ${groups[tab][1].length>bookLimit?'<button id="bookMore">Показать ещё</button>':''}
 <p class="dim">Данные хранятся в браузере. Скачать или загрузить прогресс можно в разделе <a href="index.html#favorites">«Избранное»</a>.</p>`
 if($('#bookMore'))$('#bookMore').onclick=()=>{bookLimit+=48;book()}
 $('.bookFilters').onclick=e=>{if(e.target.dataset.tab){tab=e.target.dataset.tab;bookLimit=48;book()}}
}
function updateReader(){
 syncProgress()
 if(passport)book()
 else if(p)actions()
}
$('#count').textContent=saved.length
if(!document.body.dataset.kind){
if(passport){track('passport_open');book()}
else if(p&&!document.body.dataset.place&&pageIds.includes(p.id)){location.replace(pageLink(p.id))}
else {if(p)track('location_details',{id:p.id});page()}
window.addEventListener('pageshow',e=>{if(e.persisted)updateReader()})
window.addEventListener('storage',e=>{if(e.key===storeKey)updateReader()})


}

