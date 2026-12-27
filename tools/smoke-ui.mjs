import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {readFileSync as read} from 'node:fs'
const p=Function(read('data.js','utf8')+';return places')().find(p=>!p.draft&&p.realPic&&p.photoMode==='Шторка')
assert(p,'A ready comparison card is required')
const moscow=Function(read('data.js','utf8')+';return places')().find(p=>!p.draft&&p.city==='Москва')
assert(moscow,'A ready Moscow card is required')
const base=process.env.SMOKE_URL||'http://127.0.0.1:8000/'
const browser=await chromium.launch({headless:true})
try{
 for(const viewport of [{width:1280,height:800},{width:390,height:844}]){
  const page=await browser.newPage({viewport})
  const errors=[],requests=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>requests.push(r.url()))
  // Mock external tile delivery to test the layer without depending on provider uptime.
  const tile=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0uUAAAAASUVORK5CYII=','base64')
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.request().url().startsWith('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/')?r.fulfill({contentType:'image/png',body:tile}):r.abort())
  await page.goto(base+'index.html#place/'+moscow.id)
  await page.waitForFunction(()=>IgrobortPrivacy.mapsEnabled()&&document.querySelector('.leaflet-street-pane img'))
  assert(requests.some(r=>r.startsWith('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/')),'Moscow street tiles are requested by default')
  await page.goto(base+'index.html#place/'+p.id)
  await page.locator('#photos #cmp').waitFor({state:'visible',timeout:30000})
  const details=await page.locator('#fullPage').getAttribute('href')
  assert.equal(details,'place-'+p.id+'.html')
  assert(requests.some(r=>r.includes('/details/')))
  assert(!requests.some(r=>/\/data\.js(?:\?|$)/.test(r)))
  await page.goto(base+details)
  await page.locator('#photos #cmp').waitFor({state:'visible'})
  await page.locator('#cmp').focus()
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.locator('#cmp').getAttribute('role'),'slider')
  await page.goto(base+'place.html?id='+p.id)
  await page.waitForURL('**/'+details)
  await page.locator('#photos #cmp').waitFor({state:'visible'})
  await page.goto(base+'Editor.html')
  await page.locator('[data-action="add"]').waitFor({state:'visible'})
  assert(await page.locator('[data-action="edit"]').isVisible())
  assert(await page.locator('[data-action="delete"]').isVisible())
  assert(await page.locator('#publishData').isDisabled())
  assert.deepEqual(errors,[])
  await page.close()
 }
}finally{await browser.close()}
console.log('Chromium desktop/mobile: atlas, comparison, direct page, legacy URL, editor — OK')
