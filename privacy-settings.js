/* Local settings; no network requests. */
const IgrobortPrivacy = (()=>{
 const revision=CONFIG.legal.policyRevision
 const mapKey='igrobort.maps.v1.'+revision
 const metricKey='igrobort.metrics.v2.'+revision+'.'+CONFIG.analytics.yandexMetrikaId
 const get=k=>{try{return localStorage.getItem(k)}catch{return null}}
 const put=(k,v)=>{try{localStorage.setItem(k,v)}catch{}}
 const mapPreference=()=>get(mapKey)!=='no' // Detailed map is the standard; explicit opt-out is retained.
 let maps=mapPreference()
 const listeners=new Set()
 function refresh(){
  for(const fn of listeners)fn(maps)
  for(const b of document.querySelectorAll('[data-map-setting]')){
   b.textContent=maps?'Отключить подробную карту':'Включить подробную карту'
   b.setAttribute('aria-pressed',String(maps))
  }
  for(const el of document.querySelectorAll('[data-map-status]'))el.textContent=maps?'Включена':'Выключена'
 }
 function setMaps(yes){maps=!!yes;put(mapKey,maps?'yes':'no');refresh()}
 function bindLayers(map,...layers){
  const update=yes=>{for(const layer of layers){if(yes&&!map.hasLayer(layer))layer.addTo(map);if(!yes&&map.hasLayer(layer))map.removeLayer(layer)}}
  listeners.add(update);update(maps)
  map.on('unload',()=>listeners.delete(update))
 }
 document.addEventListener('click',e=>{
  if(e.target.closest('[data-map-setting]')){
   if(maps)setMaps(false)
   else if(confirm('Подробная карта загружает изображения с OpenFreeMap и Esri. Сервисы могут получать IP-адрес, технические сведения и область просмотра. Включить?'))setMaps(true)
  }
  if(e.target.closest('[data-reset-progress]')){
   if(!confirm('Сбросить избранное, посещения, достижения и записи паспорта в этом браузере? Это нельзя отменить без резервной копии.'))return
   try{
    localStorage.setItem('igrobort.progress.v3',JSON.stringify({saved:[],visited:[],best:{},journal:{}}))
    sessionStorage.removeItem('igrobort.map')
    document.querySelector('[data-reset-status]').textContent='Прогресс сброшен. Старые ключи предыдущих версий не используются.'
   }catch{document.querySelector('[data-reset-status]').textContent='Браузер заблокировал изменение хранилища.'}
  }
 })
 window.addEventListener('storage',e=>{if(e.key===mapKey||e.key===null){maps=mapPreference();refresh()}})
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',refresh);else refresh()
 return {mapsEnabled:()=>maps,bindLayers,metricKey}
})()
