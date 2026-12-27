import assert from 'node:assert/strict'
import {readFileSync as read,mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {legalFiles,generateLegal,legalFooter} from '../legal-build.mjs'
import {auditRights,launchErrors,pictureIds} from './rights-audit.mjs'
const cfg=Function(read('config.js','utf8')+';return CONFIG')()
const test={...cfg,legal:{...cfg.legal,stage:'testing',ownerName:'Test <Owner>',contactEmail:'',contactAddress:'',editorPublic:true,monetization:false,analyticsReviewed:false,privacyReviewed:false,rightsReviewed:false},analytics:{...cfg.analytics,enabled:false}}
const p={id:'fixture',title:'Fixture',game:'Game',pic:'z',realPic:'a',gallery:'x,z'}
assert.equal(pictureIds(p),'a, x, z')
const missing=auditRights([p,{...p,id:'draft',draft:true}],[],{game:[],city:[]})
assert.equal(missing.ready,1);assert.equal(missing.unresolved,1)
assert.deepEqual(launchErrors(test,missing),[])
assert(launchErrors({...test,analytics:{enabled:true,yandexMetrikaId:1}},missing).length)
assert(launchErrors({...test,legal:{...test.legal,stage:'public'}},missing).length)
assert(legalFooter(test,true).includes('data-map-setting'))
const cwd=process.cwd(),dir=mkdtempSync(join(tmpdir(),'igrobort-legal-'))
try{
 process.chdir(dir);generateLegal(test)
 for(const file of legalFiles){
  const html=read(file,'utf8')
  assert(html.includes('privacy.html')&&html.includes('rights.html')&&html.includes('data-settings.html'),file)
  assert(html.includes('rel="canonical" href="'+test.siteUrl+file+'"'),file)
  assert(!html.includes('mailto:')&& !html.includes('Test <Owner>'),file)
  assert(html.includes('Тестовая версия'),file)
 }
 assert(read('privacy.html','utf8').includes('Test &lt;Owner&gt;'))
 assert(read('privacy.html','utf8').includes('Метрика сейчас отключена'))
 generateLegal({...test,legal:{...test.legal,contactEmail:'qa@example.com'}})
 assert(read('rights.html','utf8').includes('mailto:qa@example.com'))
 const active={...test,legal:{...test.legal,contactEmail:'qa@example.com',analyticsReviewed:true,privacyReviewed:true},analytics:{...test.analytics,enabled:true,yandexMetrikaId:115953168}}
 assert.deepEqual(launchErrors(active,missing),[])
 generateLegal(active)
 assert(read('privacy.html','utf8').includes('счётчик 115953168'))
 assert(read('about.html','utf8').includes('mailto:qa@example.com'))
 assert(read('rights.html','utf8').includes('mailto:qa@example.com'))
}finally{process.chdir(cwd);rmSync(dir,{recursive:true,force:true})}
console.log('Legal: metadata audit, launch guards, generated pages, escaped settings, missing contact, map controls — OK')
const state=new Map(),eventHandlers={},windowHandlers={}
const doc={readyState:'complete',querySelectorAll:()=>[],addEventListener:(event,handler)=>eventHandlers[event]=handler}
const win={addEventListener:(event,handler)=>windowHandlers[event]=handler}
const storage={getItem:k=>state.get(k)??null,setItem:(k,v)=>state.set(k,v)}
const privacy=Function('CONFIG','document','window','localStorage','confirm',read('privacy-settings.js','utf8')+';return IgrobortPrivacy')(test,doc,win,storage,()=>true)
const active=new Set(),map={hasLayer:layer=>active.has(layer),removeLayer:layer=>active.delete(layer),on:()=>{}}
const layer={addTo:target=>{assert.equal(target,map);active.add(layer)}}
privacy.bindLayers(map,layer)
assert.equal(active.size,1,'External map enabled by default')
eventHandlers.click({target:{closest:s=>s==='[data-map-setting]'?{}:null}})
assert.equal(active.size,0,'Explicit opt-out removes layers')
const reloaded=Function('CONFIG','document','window','localStorage','confirm',read('privacy-settings.js','utf8')+';return IgrobortPrivacy')(test,doc,win,storage,()=>true)
assert.equal(reloaded.mapsEnabled(),false,'Explicit opt-out persists after reload')
reloaded.bindLayers(map,layer)
assert.equal(active.size,0)
eventHandlers.click({target:{closest:s=>s==='[data-map-setting]'?{}:null}})
assert.equal(active.size,1,'Manual re-enable restores layers')
console.log('Map controls: defaults on, opt-out persists, re-enable restores layers — OK')
