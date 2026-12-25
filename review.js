(()=>{
 const root=document.getElementById('reviewRoot'),byId=new Map(places.map(p=>[p.id,p])),records=new Map(reviewRecords.map(r=>[r.id,r]))
 const e=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const status=r=>r.duplicateOf?'Совпадение':byId.has(r.id)?byId.get(r.id).draft?(byId.get(r.id).pic!=='pending-photo'&&byId.get(r.id).realPic?'Есть пара · сверка':byId.get(r.id).pic!=='pending-photo'?'Есть игровой кадр':byId.get(r.id).realPic?'Есть реальное фото':'Без изображений'):'Проверено':Number.isFinite(r.place.lat)?'Удалено из атласа':'Нет координат'
 const page=r=>'review.html?id='+encodeURIComponent(r.id)
 const details=(r)=>{
  const p=byId.get(r.id)||r.place
  root.innerHTML='<a href="review.html">← Все записи</a><h2>'+e(p.realName)+'</h2><p>'+e(p.game+(p.modName?' · '+p.modName:''))+' · '+e(p.city+', '+p.country)+'</p><p class="draftNotice">'+e(status(r))+' · '+e(r.catalog)+' · '+e(r.id)+'</p><div class="reviewActions">'+(byId.has(r.id)?'<a href="place-'+e(r.id)+'.html">Открыть карточку →</a><a href="index.html#place/'+e(r.id)+'">На карте →</a>':'')+(r.duplicateOf?'<a href="place-'+e(r.duplicateOf)+'.html">Существующая карточка →</a>':'<a href="Editor.html?candidate='+e(r.id)+'">'+(byId.has(r.id)?'Редактировать':'Добавить в Editor')+' →</a>')+'</div><div class="reviewDetails"><h3>Данные из таблицы</h3><dl>'+r.fields.map(f=>'<dt>'+e(f.label)+'</dt><dd>'+e(f.value)+(f.url&&/^https:\/\//.test(f.url)?' <a target="_blank" rel="noopener noreferrer" href="'+e(f.url)+'">Открыть ↗</a>':'')+'</dd>').join('')+'</dl></div>'
 }
 const id=new URLSearchParams(location.search).get('id')
 if(id){const r=records.get(id);if(r)details(r);else root.textContent='Запись не найдена';return}
 const options=(xs)=>[...new Set(xs)].filter(Boolean).sort((a,b)=>a.localeCompare(b,'ru')).map(x=>'<option>'+e(x)+'</option>').join('')
 root.innerHTML='<div class="reviewFilters"><label>Поиск<input id="reviewQuery" type="search" placeholder="Игра, город, код или место"></label><label>Каталог<select id="reviewSource"><option value="">Оба списка</option>'+options(reviewRecords.map(r=>r.catalog))+'</select></label><label>Статус<select id="reviewStatus"><option value="">Все</option>'+options(reviewRecords.map(status))+'</select></label><label>Жанр<select id="reviewGenre"><option value="">Все</option>'+options(reviewRecords.map(r=>r.genre))+'</select></label><label>Приоритет<select id="reviewPriority"><option value="">Все</option>'+options(reviewRecords.map(r=>r.place.priority))+'</select></label><label>Тип<select id="reviewType"><option value="">Все</option>'+options(reviewRecords.map(r=>r.place.type))+'</select></label></div><p id="reviewCount"></p><div id="reviewList" class="reviewGrid"></div><button id="reviewMore">Показать ещё</button>'
 const $=id=>document.getElementById(id)
 let limit=48
 const search=new Map(reviewRecords.map(r=>[r.id,[r.id,r.place.game,r.place.title,r.place.realName,r.place.city,r.place.country,r.place.modName,r.genre].join(' ').toLowerCase()]))
 function render(){
  const q=$('reviewQuery').value.toLowerCase().trim(),source=$('reviewSource').value,state=$('reviewStatus').value,genre=$('reviewGenre').value,priority=$('reviewPriority').value,type=$('reviewType').value
  const rows=reviewRecords.filter(r=>(!source||r.catalog===source)&&(!state||status(r)===state)&&(!genre||r.genre===genre)&&(!priority||r.place.priority===priority)&&(!type||r.place.type===type)&&search.get(r.id).includes(q))
  $('reviewCount').textContent='Найдено: '+rows.length+' из '+reviewRecords.length
  $('reviewList').innerHTML=rows.slice(0,limit).map(r=>'<a class="reviewCard" href="'+page(r)+'"><small>'+e(status(r))+' · '+e(r.place.priority)+' · '+e(r.id)+'</small><h3>'+e(r.place.realName)+'</h3><p>'+e(r.place.game+(r.place.modName?' · '+r.place.modName:''))+'</p><p>'+e(r.place.city+', '+r.place.country)+'</p></a>').join('')
  $('reviewMore').hidden=rows.length<=limit
 }
 for(const i of root.querySelectorAll('input,select'))i.addEventListener('input',()=>{limit=48;render()})
 $('reviewMore').onclick=()=>{limit+=48;render()}
 render()
})()
