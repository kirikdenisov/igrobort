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
