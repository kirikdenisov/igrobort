import assert from 'node:assert/strict'
import {readFileSync as read,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {generateAtlas} from './atlas-data.mjs'
import {realLicense,auditRights} from './rights-audit.mjs'
const p={id:'a',desc:'Описание',title:'Тест',lat:2,lng:3,game:'Euro Truck Simulator 2',pic:'g',realPic:'r',gallery:'more',align:{ratio:1.5},realAuthor:'Author',realSource:'https://commons.wikimedia.org/wiki/File:Foo.jpg',licenseName:'CC BY-SA 4.0',licenseUrl:'http://creativecommons.org/licenses/by-sa/4.0/'}
assert.equal(realLicense(p),'recorded-license')
assert.equal(realLicense({...p,licenseUrl:'https://example.com/'}),'license-mismatch')
assert.equal(realLicense({...p,licenseName:'Public domain',licenseUrl:''}),'manual-public-domain')
const report=auditRights([p],[],{game:[],city:[]})
assert.equal(report.realLicenseStatuses['recorded-license'],1)
assert.equal(report.gameRightsStatuses['publisher-policy-to-review'],1)
assert.equal(report.unresolved,1)
const dir=mkdtempSync(join(tmpdir(),'igrobort-atlas-'))
try{
 const original=Array.from({length:50},(_,i)=>({...p,id:'a'+i}))
 generateAtlas(dir,original,[],{game:[],city:[]})
 const rows=Function(read(dir+'/atlas-data.js','utf8')+';return places')()
 assert.equal(rows[49].detailBucket,1)
 assert.equal(rows[0].align,undefined)
 let requests=0
 const fetch=async url=>{requests++;return {ok:true,json:async()=>JSON.parse(read(dir+'/'+url.split('?')[0],'utf8'))}}
 const load=Function('places','CONFIG','document','fetch',read('details-loader.js','utf8')+';return IgrobortDetails')(rows,{version:'test'},{getElementById:()=>null},fetch)
 await Promise.all([load.load(rows[0]),load.load(rows[1])])
 assert.equal(requests,1);assert.deepEqual(rows[1].align,p.align)
 await load.load(rows[49]);assert.equal(requests,2)
 const embedded=Function('places','CONFIG','document','fetch',read('details-loader.js','utf8')+';return IgrobortDetails')(rows,{version:'test'},{getElementById:()=>({textContent:JSON.stringify(original[2])})},fetch)
 await embedded.load(rows[2]);assert.equal(requests,2);assert.equal(rows[2].gallery,'more')
}finally{rmSync(dir,{recursive:true,force:true})}
console.log('Atlas: chunks, lazy loading, request deduplication, embedded details, rights classification — OK')


// 0.4.3.2: normalization, diversified discovery, visibility and stable names.
const fixture=[
 {id:'a',game:'Game A',genre:'Экшн',draft:false},
 {id:'b',game:'Game A',genre:'Экшен',draft:false},
 {id:'c',game:'Game B',genre:'Экшн',draft:false},
 {id:'d',game:'Game C',genre:'RPG',draft:true},
 {id:'e',game:'Euro Truck Simulator 2',shortGame:'ETS 2',genre:'Симуляторы',draft:false}
].map(x=>({...x,title:x.id,city:'City',country:'Country'}))
const core=read('catalog-core.js','utf8')
const canonical=Function('places','catalogMeta',core+';return {canonicalGenre,collections}')(fixture,{game:[],city:[]})
assert(fixture.every(p=>p.genre!=='Экшн'))
assert.equal(canonical.canonicalGenre('Экшн'),'Экшен')
assert.equal(canonical.canonicalGenre('Экшен'),'Экшен')
const app=read('app.js','utf8'),start=app.indexOf('let filter='),end=app.indexOf('const map=L.map')
assert(start>=0&&end>start)
const atlas=Function('places','sessionStorage','geoEscape',app.slice(start,end)+';let showDrafts=false;return {orderedPlaces,gameOptions,mapPlaces,pick(p,all=false, drafts=false){selected=p;allMapGames=all;showDrafts=drafts},setDrafts(v){showDrafts=v}}')(fixture,{getItem:()=> 'test',setItem(){}},x=>x)
const ready=fixture.filter(p=>!p.draft),diverse=atlas.orderedPlaces(ready)
assert.equal(new Set(diverse.slice(0,3).map(p=>p.game)).size,3)
assert.deepEqual(atlas.orderedPlaces(ready),diverse)
assert.deepEqual(atlas.orderedPlaces(ready,'new').map(p=>p.id),['e','c','b','a'])
assert(!atlas.gameOptions().includes('Game C'))
atlas.setDrafts(true);assert(atlas.gameOptions().includes('Game C (0 + 1 черн.)'))
atlas.pick(fixture[0]);assert.deepEqual(atlas.mapPlaces().map(p=>p.id),['a','b'])
atlas.pick(fixture[0],true);assert.equal(atlas.mapPlaces().length,ready.length)
const icon=Function('L',read('geo.js','utf8')+';return geoIcon')({divIcon:x=>x})(fixture[4])
assert(icon.html.includes('Euro Truck Simulator 2'));assert(!icon.html.includes('ETS 2'))
console.log('0.4.3.2: canonical genre, diversified order, draft counts, map scope, canonical pin label — OK')
