import {readFileSync as read} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const {places,rounds,catalogMeta,editorMatches,editorImageIds,editorMediaReferences,editorRemovePlace,editorRestorePlace}=Function(read('data.js','utf8')+'\n'+read('editor-state.js','utf8')+'\n;return {places,rounds,catalogMeta,editorMatches,editorImageIds,editorMediaReferences,editorRemovePlace,editorRestorePlace}')()
const p=places[0]
assert(p,'Atlas needs at least one location')
const fixture=[structuredClone(p),{...structuredClone(p),id:'qa-test-second'},{...structuredClone(p),id:'qa-test-third'}]
const original=JSON.stringify(fixture)
for(const script of read('Editor.html','utf8').matchAll(/<script>([\s\S]*?)<\/script>/g))Function(script[1])
assert(editorMatches(p,p.game+' '+p.city,{country:p.country}))
assert(!editorMatches(p,'___нет такого места___'))
assert(!editorMatches(p,'',{country:'___'}))
const clone={...p,id:'test-shared-photo'}
const refs=editorMediaReferences([...places,clone],rounds,catalogMeta,p.id)
for(const id of editorImageIds(p))assert(refs.get(id)?.some(label=>label.includes(p.title)))
const first=editorRemovePlace(fixture,p.id),second=editorRemovePlace(fixture,fixture[0].id)
assert(!fixture.some(row=>row.id===p.id))
editorRestorePlace(fixture,second);editorRestorePlace(fixture,first)
assert.equal(JSON.stringify(fixture),original)
assert.throws(()=>editorRemovePlace([p],p.id))
assert.throws(()=>editorRestorePlace(fixture,first))
console.log('Editor: search, shared media, multiple delete/undo, last-pin guard — OK')
