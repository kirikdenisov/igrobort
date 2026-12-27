// Details are loaded only when selected. The full editor continues to use data.js.
const IgrobortDetails=(()=>{
 const cache=new Map(),loaded=new WeakSet()
 const embedded=document.getElementById('placeData')
 if(embedded){
  const row=JSON.parse(embedded.textContent),p=places.find(t=>t.id===row.id)
  if(p){Object.assign(p,row);loaded.add(p)}
 }
 async function load(p){
  if(loaded.has(p)||!Number.isInteger(p.detailBucket))return p
  const bucket=p.detailBucket
  if(!cache.has(bucket)){
   const pending=fetch('details/'+bucket+'.json?v='+encodeURIComponent(CONFIG.version)).then(r=>{
    if(!r.ok)throw Error('HTTP '+r.status)
    return r.json()
   }).then(rows=>{if(!Array.isArray(rows))throw Error('Invalid details');return rows})
   cache.set(bucket,pending)
   pending.catch(()=>{if(cache.get(bucket)===pending)cache.delete(bucket)})
  }
  const row=(await cache.get(bucket)).find(r=>r.id===p.id)
  if(!row)throw Error('Missing location details')
  Object.assign(p,row);loaded.add(p);return p
 }
 return {load}
})()
