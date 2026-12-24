let editMap=null
function drawArea(p,lat,lng){
 const host=document.createElement('section')
 host.className='draw41'
 host.innerHTML=`<h3>Отображение на карте</h3>
 <select id="shape" aria-label="Вид локации"><option value="point">Точка</option><option value="area">Территория и маршруты</option><option value="route">Маршрут</option></select>
 <button type="button" id="locate41">К пину</button>
 <div id="tools41"><button type="button" id="pinMode">Поставить пин</button> <button type="button" id="vertexMode">Рисовать границу</button>
 <button type="button" id="undo41">Отменить шаг</button> <button type="button" id="clear41">Очистить контур</button></div>
 <p id="drawHint"></p><div id="canvas41"></div><p id="status41" aria-live="polite"></p>
 <div id="zoneMeta"><label><input id="approx41" type="checkbox"> Приблизительный охват (пунктир)</label>
 <label>Что именно обведено<textarea rows="2" id="explain41"></textarea></label>
 <label>Ссылка на источник границ<input type="url" pattern="https://.+" id="source41"></label>
 <small>Клик по отрезку добавляет вершину. Перетаскивай кружки для правки. Нажми на кружок, чтобы удалить его. Замыкать контур вручную не нужно.</small></div>`
 F.append(host)
 const q=id=>host.querySelector('#'+id)
 const map=editMap=L.map(q('canvas41'),{maxZoom:18,minZoom:2,scrollWheelZoom:false,doubleClickZoom:false,attributionControl:false})
 L.control.attribution({prefix:false}).addTo(map).addAttribution('Esri, HERE, <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>')
 L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',{noWrap:true}).addTo(map)
 const layer=L.layerGroup().addTo(map),undo=[]
 let pen=p.shape==='area',outline
 const coords=v=>[+v.lat.toFixed(7),+v.lng.toFixed(7)]
 const validPoint=()=>Number.isFinite(p.lat)&&Number.isFinite(p.lng)&&Math.abs(p.lat)<=85&&Math.abs(p.lng)<=180
 let active=0,modeLine=false
 const tools=document.createElement('div')
 tools.id='routeTools'
 tools.innerHTML=`<h3>Маршруты</h3><select id="lines" aria-label="Выбрать линию"></select>
 <button type="button" id="newLine">+ Маршрут</button>
 <div id="lineFields"><label>Название маршрута<input id="lineTitle" maxlength="100"></label>
 <label>Цвет <input type="color" id="lineColor"></label>
 <label><input type="checkbox" id="closedLine"> Кольцевой маршрут</label>
 <label>Описание схемы<input id="lineNote"></label>
 <button type="button" id="lineMode">Рисовать маршрут</button>
 <button type="button" id="fitPath">К маршруту</button>
 <button type="button" id="removeLine">Удалить маршрут</button></div>`
 q('tools41').before(tools)
 const stops=document.createElement('div')
 stops.id='editStops'
 q('status41').after(stops)
 function current(){return p.routes?.[active]}
 function addLine(){
  snapshot()
  p.routes??=[]
  active=p.routes.length
  p.routes.push({name:'Маршрут '+(active+1),color:'#ffcd1c',closed:false,note:'',points:[]})
  modeLine=true;pen=false;mark();render()
 }
 function redraw(fn){snapshot();fn(current().points);mark();render()}
 function fitPath(){
  const a=current()?.points
  if(a?.length)map.fitBounds(pathCoords(current()),{padding:[24,24],maxZoom:16})
  else focus()
 }
 q('newLine').onclick=addLine
 q('lines').onchange=e=>{active=Number(e.target.value);modeLine=true;pen=false;render();fitPath()}
 q('lineMode').onclick=()=>{modeLine=true;pen=false;render()}
 q('fitPath').onclick=fitPath
 q('removeLine').onclick=()=>{
  if(!confirm('Удалить выбранный маршрут со всеми остановками?'))return
  snapshot();p.routes.splice(active,1);active=Math.max(0,active-1);modeLine=!!current();mark();render()
 }
 for(const [id,key] of [['lineTitle','name'],['lineColor','color'],['lineNote','note'],['closedLine','closed']]){
  q(id).oninput=e=>{current()[key]=key==='closed'?e.target.checked:e.target.value;mark()}
  q(id).onchange=()=>render()
 }
 function renderRoutes(){
  tools.hidden=p.shape==='point'
  stops.replaceChildren()
  const r=current()
  q('lineFields').hidden=q('lines').hidden=!r
  q('lines').replaceChildren(...(p.routes||[]).map((t,j)=>new Option(t.name,j)))
  q('lines').value=String(active)
  if(tools.hidden||!r)return
  q('lineTitle').value=r.name;q('lineColor').value=r.color;q('lineNote').value=r.note||''
  q('closedLine').checked=!!r.closed
  q('lineMode').setAttribute('aria-pressed',modeLine)
  if(r.points.length>1){
   const line=L.polyline(pathCoords(r),{pane:'rail',color:r.color,weight:6,bubblingMouseEvents:false,interactive:modeLine}).addTo(layer)
   line.on('click',e=>{
    let best=Infinity,at=0
    const a=pathCoords(r)
    for(let i=1;i<a.length;i++){
     const d=L.LineUtil.pointToSegmentDistance(e.layerPoint,map.latLngToLayerPoint(a[i-1]),map.latLngToLayerPoint(a[i]))
     if(d<best){best=d;at=i}
    }
    redraw(arr=>arr.splice(at,0,[...coords(e.latlng),'']))
   })
  }
  if(!modeLine)return
  const hint=document.createElement('small')
  hint.textContent='Укажи название для остановки. Оставь пустым для поворота. Клик по линии вставляет вершину. Белые точки можно перетаскивать.'
  stops.append(hint)
  r.points.forEach((v,i)=>{
   const m=L.marker(v.slice(0,2),{draggable:true,zIndexOffset:500,icon:L.divIcon({className:'drawDot lineHandle',html:String(i+1),iconSize:[22,22]})}).addTo(layer)
   m.on('dragend',e=>redraw(a=>a[i]=[...coords(e.target.getLatLng()),v[2]]))
   const row=document.createElement('div')
   const input=document.createElement('input')
   input.value=v[2]||'';input.placeholder='Поворот или название остановки';input.setAttribute('aria-label','Остановка '+(i+1))
   input.oninput=()=>{v[2]=input.value;mark()}
   m.on('click',()=>input.focus())
   function button(label,fn){
    const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;row.append(b);return b
   }
   button(String(i+1),()=>map.panTo(v.slice(0,2)));row.append(input)
   button('↑',()=>redraw(a=>a.splice(i-1,0,a.splice(i,1)[0]))).disabled=i===0
   button('↓',()=>redraw(a=>a.splice(i+1,0,a.splice(i,1)[0]))).disabled=i===r.points.length-1
   button('×',()=>redraw(a=>a.splice(i,1)))
   stops.append(row)
  })
 }
 linePane(map)
 modeLine=p.shape==='route'&&!!current()


 function focus(){
  if(p.shape==='route'&&current()?.points.length){fitPath();return}

  if(hasArea(p))map.fitBounds(p.boundary,{padding:[28,28],maxZoom:16})
  else if(validPoint())map.setView(p,14)
  else map.setView([55.75,37.62],9)
 }
 function snapshot(){undo.push(structuredClone({lat:p.lat,lng:p.lng,boundary:p.boundary||[],routes:p.routes||[]}));if(undo.length>80)undo.shift()}
 function put(v){
  snapshot()
  ;[p.lat,p.lng]=coords(v)
  lat.value=p.lat;lng.value=p.lng;mark();render()
 }
 function change(fn){snapshot();p.boundary??=[];fn(p.boundary);mark();render()}
 function render(){
  const area=p.shape==='area',a=p.boundary||[]
  q('shape').value=p.shape||'point'
  q('tools41').hidden=p.shape==='point'
  q('zoneMeta').hidden=q('vertexMode').hidden=q('clear41').hidden=!area
  q('source41').disabled=!area
  q('vertexMode').setAttribute('aria-pressed',pen)
  q('pinMode').setAttribute('aria-pressed',!pen&&!modeLine)
  q('undo41').disabled=!undo.length
  q('drawHint').textContent=modeLine?'Клик по карте продолжает линию. Названия остановок укажи под картой.':area&&pen?'Нажимай по карте вдоль границы. Пин должен быть внутри.':'Нажми на карту или перетащи фиолетовый пин. Для перемещения карты тяни за фон.'
  const error=zoneError(p)
  q('status41').textContent=(area?'Вершин — '+a.length+' · ':'')+(error||(validPoint()?p.lat+', '+p.lng:'Укажи место на карте'))
  q('status41').style.color=error?'#a0251e':'#254779'
  layer.clearLayers()
  if(outline){outline.remove();outline=null}
  if(validPoint())L.marker(p,{draggable:true,zIndexOffset:200,title:'Переместить пин',icon:L.divIcon({className:'drawPin',iconSize:[24,24],iconAnchor:[12,23]})}).addTo(layer).on('dragend',e=>put(e.target.getLatLng()))
  renderRoutes()
  if(!area)return
  if(a.length>=2){
   outline=a.length>2?areaLayer(map,p,!modeLine):L.polyline(a,{interactive:!modeLine}).addTo(map)
   if(error)outline.setStyle({color:'#e84a45'})
   outline.options.bubblingMouseEvents=false
   outline.on('click',e=>{
    if(!pen)return put(e.latlng)
    const v=e.layerPoint
    let dist=Infinity,index=0
    a.forEach((t,i)=>{
     const d=L.LineUtil.pointToSegmentDistance(v,map.latLngToLayerPoint(t),map.latLngToLayerPoint(a[(i+1)%a.length]))
     if(d<dist){dist=d;index=i+1}
    })
    change(arr=>dist<10?arr.splice(index,0,coords(e.latlng)):arr.push(coords(e.latlng)))
   })
  }
  if(modeLine)return
  a.forEach((v,i)=>L.marker(v,{draggable:true,title:'Вершина '+(i+1),icon:L.divIcon({className:'drawDot',iconSize:[16,16]})}).addTo(layer)
   .on('click',()=>change(arr=>arr.splice(i,1))).on('dragend',e=>change(arr=>arr[i]=coords(e.target.getLatLng()))))
 }
 q('shape').onchange=e=>{p.shape=e.target.value;pen=p.shape==='area';modeLine=p.shape==='route';if(modeLine&&!current())addLine();mark();render();map.invalidateSize()}
 q('locate41').onclick=focus
 q('pinMode').onclick=()=>{modeLine=false;pen=false;render()}
 q('vertexMode').onclick=()=>{modeLine=false;pen=true;render()}
 q('undo41').onclick=()=>{if(!undo.length)return;Object.assign(p,undo.pop());active=Math.min(active,Math.max(0,p.routes.length-1));if(!current())modeLine=false;lat.value=p.lat??'';lng.value=p.lng??'';mark();render()}
 q('clear41').onclick=()=>change(a=>a.length=0)
 q('approx41').checked=!!p.approx;q('approx41').onchange=e=>{p.approx=e.target.checked;mark();render()}
 for(const [id,key] of [['explain41','areaText'],['source41','areaSource']]){
  q(id).value=p[key]||'';q(id).oninput=e=>{p[key]=e.target.value;mark()}
 }
 for(const x of [lat,lng])x.addEventListener('change',()=>{if(validPoint())map.panTo(p);render()})
 map.on('click',e=>{if(modeLine&&current())redraw(a=>a.push([...coords(e.latlng),'']));else if(p.shape==='area'&&pen)change(a=>a.push(coords(e.latlng)));else put(e.latlng)})
 focus();render()
}
