// A group is defined by a game name or a city + country, never by its position in data.js.
function catalogGroups(rows,meta){
 const result={game:[],city:[]}
 for(const kind of ['game','city']){
  const groups=new Map(), metadata=new Map(meta[kind].map(t=>[t.key,t]))
  for(const p of rows){
   const key=kind==='game'?p.game:p.city+'|'+p.country
   if(!groups.has(key)){
    const info=metadata.get(key)||{}
    groups.set(key,{kind,key,name:p[kind],id:info.id||'auto-'+kind+'-'+p.id,info,rows:[]})
   }
   groups.get(key).rows.push(p)
  }
  for(const g of groups.values()){
   const p=g.rows[0]
   g.subtitle=kind==='game'?p.genre:p.country
   g.cover=g.info.cover||(kind==='city'?p.realPic:'')||p.pic
   g.text=g.info.text||(kind==='city'?p.realStory:'')||p.desc
   g.mods=g.rows.filter(x=>x.type==='Мод')
   g.games=new Set(g.rows.map(x=>x.game)).size
   g.cities=new Set(g.rows.map(x=>x.city+'|'+x.country)).size
   g.countries=new Set(g.rows.map(x=>x.country)).size
   result[kind].push(g)
  }
 }
 return result
}
function catalogHref(g){
 return typeof collectionIds!=='undefined'&&collectionIds.includes(g.kind+'-'+g.id)?g.kind+'-'+g.id+'.html':g.kind+'.html?id='+encodeURIComponent(g.id)
}
function groupFor(t,kind){return groupIndex[kind].get(t.id)}
const collections=catalogGroups(places,catalogMeta)
const groupIndex=Object.fromEntries(Object.entries(collections).map(([k,gs])=>[k,new Map(gs.flatMap(g=>g.rows.map(p=>[p.id,g])))]))
