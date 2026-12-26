function externalTitle(url=''){return url.startsWith('https://store.steampowered.com/')?'Игра в Steam':'Сайт игры'}
const analyticsConfig=CONFIG.analytics
let reportGoal=null,emptyTimer
function track(name,params={}){
 if(analyticsConfig.debug)console.debug('[Игроборт]',name,params)
 try{reportGoal?.(name,params)}catch{}
}
function missing(term,count){
 clearTimeout(emptyTimer)
 if(!count&&term.trim())emptyTimer=setTimeout(()=>{
  const key=term.trim().toLowerCase(),dict=analyticsConfig.demand
  track('search_empty',{topic:Object.hasOwn(dict,key)?dict[key]:'other'})
 },750)
}
document.addEventListener('click',e=>{
 if(typeof places==='undefined'||typeof collections==='undefined')return
 const a=e.target.closest('a[href]')
 if(!a)return
 const mod=places.find(t=>t.type==='Мод'&&t.url===a.href)
 if(mod)track('mod_click',{id:mod.id})
 else if(a.hostname==='store.steampowered.com')track('steam_click',{game:collections.game.find(g=>g.info.url===a.href||g.rows.some(t=>t.url===a.href))?.id||'other'})
},true)
;(()=>{
 const {enabled,yandexMetrikaId:id}=analyticsConfig
 if(!enabled||!CONFIG.legal.analyticsReviewed||!CONFIG.legal.privacyReviewed||!Number.isSafeInteger(id)||id<=0||!/^https?:$/.test(location.protocol))return
 const key=IgrobortPrivacy.metricKey
 let answer=null,loaded=false
 try{answer=localStorage.getItem(key)}catch{}
 function start(){
  if(loaded)return
  loaded=true
  window.ym=window.ym||function(){(window.ym.a=window.ym.a||[]).push(arguments)}
  window.ym.l=Date.now()
  const tag=document.createElement('script')
  tag.async=true;tag.src='https://mc.yandex.ru/metrika/tag.js'
  document.head.append(tag)
  window.ym(id,'init',{clickmap:false,trackLinks:false,webvisor:false,accurateTrackBounce:true,sendTitle:false})
  reportGoal=(name,params)=>window.ym(id,'reachGoal',name,params)
 }
 const card=document.createElement('div')
 card.className='metricBox'
 card.setAttribute('role','dialog')
 card.setAttribute('aria-label','Разрешение на аналитику')
 card.innerHTML='<p>Разрешить Яндекс Метрике собирать статистику посещений и действий на сайте? Сервис может использовать файлы cookie и технические данные устройства. <a href="privacy.html">Политика конфиденциальности</a>. Отказ не ограничивает работу сайта.</p><button type="button">Разрешить</button> <button type="button">Отказаться</button>'
 const settings=document.createElement('button')
 settings.type='button';settings.className='metricToggle';settings.textContent='Статистика'
 document.body.append(settings,card)
 function view(open){card.hidden=!open;settings.hidden=open}
 function status(){
  for(const el of document.querySelectorAll('[data-metrics-status]'))el.textContent=answer==='yes'?'Аналитика разрешена':answer==='no'?'Аналитика отключена по вашему выбору':'Выбор ещё не сделан'
 }
 settings.onclick=()=>view(true)
 document.querySelectorAll('[data-metrics-settings]').forEach(b=>b.onclick=()=>view(true))
 function choose(value){
  answer=value
  try{localStorage.setItem(key,value)}catch{}
  view(false);status()
  if(value==='yes')start()
  else if(loaded){reportGoal=null;try{window.ym(id,'destruct')}catch{};location.reload()}
 }
 card.querySelector('button').onclick=()=>choose('yes')
 card.lastElementChild.onclick=()=>choose('no')
 window.addEventListener('storage',e=>{if(loaded&&(!e.key||e.key===key)&&e.newValue!=='yes'){reportGoal=null;try{window.ym(id,'destruct')}catch{};location.reload()}})
 view(!answer);status()
 if(answer==='yes')start()
})()
