const $=s=>document.querySelector(s), panel=$('#panel'), side=$('aside'), G=$('#games'), small=()=>innerWidth<=700
const paths={atlas:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',quiz:'M13 2L4 14h7l-1 8 10-13h-8z',save:'M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4z',search:'M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0',home:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',center:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v4m0 14v4M1 12h4m14 0h4M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',pin:'M12 22S4 14 4 10a8 8 0 1 1 16 0q0 4-8 12M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',dice:'M4 4h16v16H4zM8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01',near:'M12 2v3m0 14v3M2 12h3m14 0h3M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z'}
function icon(k,n=20){return '<svg aria-hidden="true" width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'}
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
 return {journal:cleanJournal(data.journal),saved:ids(data.saved),visited:ids(data.visited),best:records}
}
function cleanJournal(raw){
 const result={}
 for(const p of places){
  const row=raw?.[p.id]
  if(!row)continue
  result[p.id]={played:!!row.played,been:!!row.been,wish:!!row.wish,rating:[1,2,3,4,5].includes(row.rating)?row.rating:0}
 }
 return result
}
function pageLink(id){
 return pageIds.includes(id)?'place-'+id+'.html':'place.html?id='+encodeURIComponent(id)
}
function syncProgress(){
 const data=read(storeKey,null)
 if(!data)return
 ;({saved,visited,best,journal}=normalize(data))
 $('#count').textContent=saved.length
}
const previous=read(storeKey,null)
let {saved,visited,best,journal}=normalize(previous||{saved:read('saved',[]),visited:read('visited',[]),best:read('best',{})})
function persist(){
 try{localStorage.setItem(storeKey,JSON.stringify({saved,visited,best,journal}))}
 catch{warn('Браузер запретил сохранение. Скачай копию прогресса в избранном.')}
}
if(!previous||JSON.stringify(previous)!==JSON.stringify({saved,visited,best,journal}))persist() // old keys stay untouched
function initCompare(box,id){
 if(!box)return
 const layer=box.querySelector('.real-layer'),div=box.querySelector('.divider'),hdl=box.querySelector('.handle')
 let drag=false,used=false
 const setPos=x=>{
  if(!used){used=true;track('comparison_use',{id})}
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
function licenseHref(url){
 return /^http:\/\/(creativecommons\.org|artlibre\.org)\//i.test(url||'')?'https://'+url.slice(7):url
}
function photoPanel(p,pictures){
 const box=$('#photos')
 if(p.pic==='pending-photo'){
  const img=new Image();img.className='main-pic';img.src=mediaSrc(p.realPic||p.pic);img.alt=p.realPic?'Реальная фотография':'Фото пока нет'
  const note=document.createElement('div');note.className='photoLabel';note.textContent=p.realPic?'Реальная фотография; игровой кадр пока отсутствует.':'Игровой кадр и фотография пока не добавлены.'
  if(p.realPic){note.append(document.createElement('br'),p.realAuthor||'');for(const [title,url] of [['Оригинал',p.realSource],[p.licenseName||'Лицензия',licenseHref(p.licenseUrl)]])if(/^https:\/\//.test(url||'')){const a=document.createElement('a');a.textContent=title;a.href=url;a.target='_blank';a.rel='noopener noreferrer';note.append(' · ',a)}}
  box.replaceChildren(img,note);return
 }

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
 const photo=(id,alt,small=false)=>{
  const img=new Image()
  img.src=mediaSrc(id,small);img.alt=alt;img.draggable=false;img.decoding='async';if(small)img.loading='lazy'
  return img
 }
 const available=p.realPic?['Игра','Реальность']:['Игра']
 if(p.realPic&&p.photoMode!=='Отдельно')available.push('Сравнить')
 const thumbs=document.createElement('div');thumbs.className='thumbs'
 let active=0
 function render(mode){
  if(mode===1)track("real_photo_open",{id:p.id})
  if(mode===2)active=0
  stage.replaceChildren();label.replaceChildren()
  thumbs.hidden=mode===1||pictures.length<2
  Array.from(modes.children).forEach((el,i)=>el.setAttribute('aria-pressed',mode===i))
  Array.from(thumbs.children).forEach((el,i)=>el.classList.toggle('on',active===i))
  const game=mode!==1?photo(pictures[active],p.game+' • '+p.title):null
  if(game)game.id='mainPic'
  const real=mode!==0&&p.realPic?photo(p.realPic,p.realCaption||p.title):null
  if(mode===2){
   stage.innerHTML='<div class="compare-head"><span>В игре</span><span>В реальности</span></div><div class="compare" id="cmp" role="slider" tabindex="0" aria-label="Сравнить игру и реальность" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50"><div class="real-layer"></div><div class="divider"></div><div class="handle">↔</div></div>'
   const cmp=stage.querySelector('#cmp')
   cmp.prepend(game);cmp.querySelector('.real-layer').append(real)
   if(p.align){cmp.style.width='min(100%, calc(var(--compare-height, 64vh) * '+p.align.ratio+'))';fitPair(cmp,game,real,p.align)}
   initCompare(cmp,p.id)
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
   label.append(active?'Галерея • '+p.game:(p.credit||(p.pic==='moscow'?'Изображение со страницы мода на 4Mods':'Игровой кадр · '+p.game)))
   if(!active)source(label,'Источник',p.gameSource)
  }
  if(mode===0&&!p.realPic&&p.draft){label.append(' · Реальная фотография пока не добавлена.')}
  if(mode!==0){
   const desc=document.createElement('div')
   desc.textContent=p.realCaption||p.title
   label.append(desc)
   label.append(p.realAuthor||'Фото')
   source(label,'Оригинал',p.realSource)
   source(label,p.licenseName||'Лицензия',licenseHref(p.licenseUrl))
   if(p.realPic)label.append(' · Версия для сайта (WebP, возможное масштабирование).')
   if(p.licenseName==='Public domain')label.append(' · Public domain')
  }
 }
 available.forEach((text,i)=>{
  const btn=document.createElement('button');btn.textContent=text
  btn.onclick=()=>render(i);modes.append(btn)
 })
 pictures.forEach((name,i)=>{
  const btn=document.createElement('button');btn.append(photo(name,'Кадр '+(i+1),true))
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

async function shareLink(path,text,challenge=false){
 const current=new URL(location.href)
 const file=current.pathname.split('/').pop()||'index.html'
 const url=new URL(path?'index.html':file,CONFIG.siteUrl)
 if(!path)url.search=current.search
 url.hash=path
 const local=false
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

function areaInfo(p){
 if(!hasArea(p))return ''
 return `<div class="areaNote ${p.approx?'approx':''}"><strong>${areaName(p)} · ${p.approx?'пунктир':'сплошная линия'}</strong>${geoEscape(p.areaText)} ${p.areaSource?.startsWith('https://')?`<a href="${geoEscape(p.areaSource)}" target="_blank" rel="noopener">Источник →</a>`:''}</div>`
}
