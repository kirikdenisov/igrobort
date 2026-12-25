// Stored coordinates use Leaflet's [latitude, longitude] order.
function zoneError(p){
 const err=routeError(p);if(err)return err
 if(p.shape!=='area')return ''
 const a=p.boundary||[],n=a.length
 if(n<3)return 'Для территории поставь минимум три вершины.'
 if(a.some(t=>!Array.isArray(t)||t.length!==2||!t.every(Number.isFinite)||Math.abs(t[0])>85||Math.abs(t[1])>180))return 'Проверь координаты вершин.'
 if(new Set(a.map(t=>t.join(','))).size!==n)return 'Вершины совпадают. Контур замыкается автоматически.'
 const cross=([x,y],[u,v],[s,t])=>(u-x)*(t-y)-(v-y)*(s-x)
 const on=(x,y,z)=>Math.abs(cross(x,y,z))<1e-14&&z.every((v,k)=>(v-x[k])*(v-y[k])<=0)
 const pin=[p.lat,p.lng]
 let inside=false,border=false
 for(let i=0;i<n;i++){
  const x=a[i],y=a[(i+1)%n],prev=a[(i+n-1)%n]
  if(on(prev,x,y)||on(x,y,prev))return 'Стороны контура накладываются.'
  if(on(x,y,pin))border=true
  if((x[0]>pin[0])!==(y[0]>pin[0])&&pin[1]<x[1]+(y[1]-x[1])*(pin[0]-x[0])/(y[0]-x[0]))inside=!inside
  for(let j=i+2;j<n;j++){
   if(!i&&j===n-1)continue
   const u=a[j],v=a[(j+1)%n]
   if(on(x,y,u)||on(x,y,v)||on(u,v,x)||on(u,v,y)||(cross(x,y,u)*cross(x,y,v)<0&&cross(u,v,x)*cross(u,v,y)<0))return 'Стороны пересекаются. Передвинь вершины.'
  }
 }
 return inside||border?'':'Помести пин внутрь территории.'
}
function hasArea(p){return p?.shape==='area'&&p.boundary?.length>=3}
function areaLayer(map,p,interactive=false){
 if(!map.getPane('area'))map.createPane('area').style.zIndex=430
 return L.polygon(p.boundary,{pane:'area',interactive,weight:3,color:p.approx?'#ffc665':'#8771ff',dashArray:p.approx?'8 6':null,fillOpacity:.18}).addTo(map)
}
function areaName(p){return p.approx?'Примерный охват':'Граница территории'}
function geoEscape(s){return String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')}
function geoIcon(p,list=[p],side='below'){
 const many=list.length>1,game=p.shortGame||p.game
 const title=many?(list.every(x=>x.city===p.city)?p.city:'Локации рядом'):p.title
 const path=p.id==='subtransit-kalininskaya'?'M5 6Q5 3 12 3T19 6v10l-2 2H7l-2-2zM5 11h14m-7-7v7m-4 3h1m6 0h1M9 18l-3 3m9-3 3 3':p.genre==='Симуляторы'?'M5 17V6Q5 3 12 3T19 6V17H5ZM5 11H19M8 14h1m6 0h1M7 17v3m10-3v3':p.genre==='Шутеры'?'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v6m0 10v6M1 12h6m10 0h6M12 12h.1':p.genre==='Гонки'?'M4 13l3-7h10l3 7v5H4zM4 12h16M7 15h1m8 0h1M6 18v2m12-2v2':'M3 9Q4 4 9 6h6q5-2 6 3l1 7q0 5-6 0H8q-6 5-6 0zM6 11h4m-2-2v4m7-1h.1m2-2h.1'
 const symbol=many?list.length:`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`
 const sub=many?[...new Set(list.map(t=>t.shortGame||t.game))].slice(0,3).join(' · '):game
 return L.divIcon({className:'spot m'+p.id+ ' '+side+(many?' cluster':'')+(list.every(t=>t.draft)?' draftPin':''),iconSize:[36,40],iconAnchor:[18,39],html:`<div class="dot41">${symbol}</div><div class="caption41"><b>${geoEscape(title)}</b><span>${geoEscape(sub)}</span></div>`})
}
function labelSide(pt,size,occupied){
 const x=pt.x,y=pt.y
 for(const [side,l,t] of [['below',x-72,y+3],['above',x-72,y-85],['right',x+21,y-40],['left',x-165,y-40]]){
  if(l<1||l+144>size.x||t<0||t+43>size.y)continue
  if(occupied.some(([a,b,c,d])=>l<c&&t<d&&l+144>a&&t+43>b))continue
  occupied.push([l,t,l+144,t+43]);return side
 }
 return 'compact'
}

function routesOf(p){return ['route','area'].includes(p?.shape)?p.routes||[]:[]}
function routeError(p){
 const routes=routesOf(p)
 if(p.shape==='route'&&!routes.length)return 'Добавь маршрут или выбери точку.'
 for(const [i,r] of routes.entries()){
  const label='Маршрут '+(i+1)+' · '
  if(!r.name?.trim()||!/^#[0-9a-f]{6}$/i.test(r.color))return label+'укажи название и цвет.'
  const a=r.points
  if(!a||new Set(a.map(t=>t.slice(0,2).join(','))).size<(r.closed?3:2))return label+(r.closed?'нужны три разные вершины.':'нужны две разные вершины.')
  if(a.some(t=>!Number.isFinite(t[0])||!Number.isFinite(t[1])||Math.abs(t[0])>85||Math.abs(t[1])>180))return label+'проверь координаты.'
  if(a.some((t,k)=>{const prev=a[k-1]||(r.closed?a.at(-1):null);return prev&&prev[0]===t[0]&&prev[1]===t[1]}))return label+'соседние вершины совпадают. Кольцо замыкается автоматически.'
 }
 return ''
}
function pathCoords(r){
 const a=r.points.map(t=>t.slice(0,2))
 if(r.closed&&a.length>2)a.push(a[0])
 return a
}
function linePane(m){
 if(!m.getPane('rail'))m.createPane('rail').style.zIndex=450
}
function paintLine(m,layers,r,stopAction){
 linePane(m)
 const coords=pathCoords(r)
 for(const [weight,color] of [[10,'#141729'],[6,r.color]])L.polyline(coords,{pane:'rail',weight,color,interactive:false,smoothFactor:0}).addTo(layers)
 const markers=[]
 r.points.forEach(([lat,lng,name],i)=>{
  if(!name)return
  const mark=L.marker([lat,lng],{icon:L.divIcon({className:'stationDot',html:`<span style="--rail:${r.color}"></span>`,iconSize:[24,24]}),title:name,alt:name,riseOnHover:true,zIndexOffset:800})
   .addTo(layers).bindTooltip(geoEscape(name),{permanent:!!stopAction&&m.getContainer().id==="map"&&r.points.length<=10&&(m.getSize().x>=790||i===0||i===r.points.length-1),direction:i%2?'top':'bottom',offset:[0,i%2?-6:6],className:'stationTip'})
  const label=()=>mark.getElement()?.setAttribute('aria-label',name);mark.on('add',label);label()
  if(stopAction)mark.on('click',()=>stopAction(i))
  markers[i]=mark
 })
 return markers
}
function routeText(p){return routesOf(p).map(r=>[r.name,...r.points.map(t=>t[2])].join(' ')).join(' ')}
function routePanel(p,reader=false){
 const rows=routesOf(p)
 if(!rows.length)return ''
 const e=geoEscape
 const pick=rows.length>1?`<select aria-label="Маршрут" id="routeChoice">${rows.map((r,i)=>`<option value="${i}">${e(r.name)}</option>`).join('')}</select>`:''
 return `<section class="railPanel">${reader?'':pick}${rows.map((r,i)=>{
  const stops=r.points.map((t,j)=>({name:t[2],j})).filter(t=>t.name)
  const base='index.html#place/'+p.id+'?line='+i
  const list=stops.map(({name,j})=>reader?`<a href="${base}&amp;stop=${j}">${e(name)}</a>`:`<button data-station="${j}">${e(name)}</button>`).join('')
  return `<div data-rail="${i}" style="--rail:${r.color}" ${!reader&&i?'hidden':''}>
   <strong>${e(r.name)}</strong>
   ${stops.length?`<details ${reader?'open':''}><summary>${e(stops[0].name)} → ${e(stops.at(-1).name)} · ${stops.length}</summary><div class="stops">${list}</div></details>`:''}
   <small>${e(r.note||'')}</small>
   ${reader?`<a href="${base}">Открыть маршрут →</a>`:'<button data-fitline>Весь маршрут</button>'}
   </div>`
 }).join('')}${!reader&&hasArea(p)?'<button data-fitarea>Вся территория</button>':''}</section>`
}
