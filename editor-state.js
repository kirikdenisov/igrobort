/* Pure editor helpers. No filesystem writes or image deletion. */
function editorNormalize(value){
 return String(value??'').normalize('NFKC').toLocaleLowerCase('ru').replaceAll('ё','е').trim()
}
function editorMatches(row,query,filters={}){
 if(filters.game&&row.game!==filters.game||filters.country&&row.country!==filters.country||filters.city&&row.city!==filters.city)return false
 const hay=editorNormalize([row.title,row.realName,row.game,row.city,row.country,row.genre,row.type,row.id,row.aliases].join(' '))
 return editorNormalize(query).split(/\s+/).filter(Boolean).every(token=>hay.includes(token))
}
function editorImageIds(row){
 return [...new Set([row.pic,row.realPic,...String(row.gallery||'').split(',')].map(v=>String(v||'').trim()).filter(Boolean))]
}
function editorMediaReferences(rows,questions,meta,excludeId){
 const refs=new Map()
 const add=(id,label)=>{if(!id)return;const v=refs.get(id)||[];v.push(label);refs.set(id,v)}
 for(const p of rows)if(p.id!==excludeId)for(const id of editorImageIds(p))add(id,p.game+' · '+p.title)
 for(const q of questions)add(q[2],'Викторина: '+q[0])
 for(const kind of ['game','city'])for(const g of meta[kind])add(g.cover,'Обложка: '+g.key)
 add('vice-city','Главная страница')
 return refs
}
function editorRemovePlace(rows,id){
 if(rows.length<=1)throw Error('Нельзя удалить последнюю локацию: атлас должен содержать хотя бы одну запись.')
 const at=rows.findIndex(p=>p.id===id)
 if(at<0)throw Error('Локация уже удалена или не найдена.')
 return {at,row:rows.splice(at,1)[0]}
}
function editorRestorePlace(rows,entry){
 if(rows.some(p=>p.id===entry.row.id))throw Error('Локация с таким ID уже существует.')
 rows.splice(Math.min(entry.at,rows.length),0,entry.row)
}
