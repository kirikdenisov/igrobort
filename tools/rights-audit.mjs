import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {publisherPolicy} from './rights-policies.mjs'
import {fileURLToPath} from 'node:url'
export const pictureIds=p=>[...new Set([p.pic,p.realPic,...(p.gallery||'').split(',')].map(x=>(x||'').trim()).filter(Boolean))].sort().join(', ')
const nonempty=x=>typeof x==='string'&&x.trim().length>0
const https=x=>typeof x==='string'&&/^https:\/\/[^\s"<>]+$/i.test(x)
export function licenseLink(url){
 if(/^http:\/\/(creativecommons\.org|artlibre\.org)\//i.test(url||''))return 'https://'+url.slice(7)
 return url||''
}
export function realLicense(p){
 const name=(p.licenseName||'').trim(),url=licenseLink(p.licenseUrl).replace(/\/deed\.[a-z-]+\/?$/i,'').replace(/\/$/,'')
 if(!p.realPic||!https(p.realSource)||!nonempty(p.realAuthor)||!name)return 'metadata-missing'
 const cc=name.match(/^CC (BY(?:-SA)?)[ ](\d\.\d)(?: (\w+))?$/i)
 if(cc){
  const prefix='https://creativecommons.org/licenses/'+cc[1].toLowerCase()+'/'+cc[2]
  return url===prefix+(cc[3]?'/'+cc[3].toLowerCase():'')?'recorded-license':'license-mismatch'
 }
 if(/^(CC0|CC0 1\.0)$/i.test(name))return /^https:\/\/creativecommons\.org\/publicdomain\/zero\/1\.0$/.test(url)?'recorded-license':'license-mismatch'
 if(/^public domain$/i.test(name))return url==='https://creativecommons.org/publicdomain/mark/1.0'?'recorded-public-domain':'manual-public-domain'
 if(/^(FAL|Free Art License)$/i.test(name))return /^https:\/\/artlibre\.org\/licence\/lal(?:\/en)?$/.test(url)?'recorded-license':'license-mismatch'
 return 'unknown-license'
}
export function auditRights(places,rounds,catalogMeta){
 const ready=places.filter(p=>!p.draft),games=new Map(),assets=new Map()
 const add=(id,kind,card,source,status)=>{
  if(!id)return
  const row=assets.get(id)||{id,uses:[],sources:[],statuses:[]}
  row.uses.push({kind,card});if(source&&!row.sources.includes(source))row.sources.push(source)
  if(!row.statuses.includes(status))row.statuses.push(status)
  assets.set(id,row)
 }
 const rows=ready.map(p=>{
  const missing=[],real=realLicense(p),policy=publisherPolicy(p.game)
  const exact=p.rightsMediaIds===pictureIds(p)
  const manualGame=exact&&nonempty(p.gameRightsBasis)&&nonempty(p.gameRightsEvidence)
  const manualReal=exact&&nonempty(p.realRightsBasis)
  const galleryOk=!p.gallery?.trim()||(exact&&nonempty(p.galleryRights))
  if(!https(p.gameSource))missing.push('gameSource')
  if(!nonempty(p.credit))missing.push('credit')
  if(!manualGame)missing.push('game-rights-review')
  if(!manualReal&&!real.startsWith('recorded-'))missing.push('real-photo: '+real)
  if(!galleryOk)missing.push('gallery-review')
  if(!exact)missing.push('media-review-not-recorded')
  const gameStatus=manualGame?'manual-evidence-recorded':policy?'publisher-policy-to-review':'publisher-policy-unknown'
  const group=games.get(p.game)||{game:p.game,cards:0,publisher:policy?.publisher||null,policyUrl:policy?.url||null,scope:policy?.scope||null,gameReviewRequired:0}
  group.cards++;if(!manualGame)group.gameReviewRequired++;games.set(p.game,group)
  add(p.pic,'game',p.id,p.gameSource,gameStatus);add(p.realPic,'real',p.id,p.realSource,manualReal?'manual-evidence-recorded':real)
  for(const id of (p.gallery||'').split(',').map(s=>s.trim()).filter(Boolean))add(id,'gallery',p.id,null,galleryOk?'manual-evidence-recorded':'gallery-review')
  return {id:p.id,title:p.title,game:p.game,images:pictureIds(p),realStatus:real,gameStatus,manualReviewRecorded:exact,missing}
 })
 const unresolved=rows.filter(r=>r.missing.length)
 const images=new Set(assets.keys())
 const otherMedia=[...new Set([...rounds.map(r=>r[2]),...Object.values(catalogMeta).flat().map(g=>g.cover)].filter(Boolean))].filter(id=>!images.has(id))
 for(const r of rounds)add(r[2],'quiz',r[4],null,'context-review')
 for(const g of Object.values(catalogMeta).flat())add(g.cover,'cover',g.id,null,'context-review')
 const count=(rows,key)=>rows.reduce((a,r)=>(a[r[key]]=(a[r[key]]||0)+1,a),{})
 return {ready:ready.length,metadataComplete:ready.length-unresolved.length,unresolved:unresolved.length,realLicenseStatuses:count(rows,'realStatus'),gameRightsStatuses:count(rows,'gameStatus'),missingByField:unresolved.flatMap(r=>r.missing).reduce((a,k)=>(a[k]=(a[k]||0)+1,a),{}),unresolvedCards:unresolved,games:[...games.values()].sort((a,b)=>b.cards-a.cards),media:[...assets.values()],extraMediaToReview:otherMedia,notice:'Recorded license metadata is not independently verified. Publisher policy links are review leads, not permissions. Covers and quizzes require separate context review.'}
}
export function launchErrors(config,report){
 const l=config.legal,errors=[]
 if(!nonempty(l.ownerName))errors.push('legal.ownerName')
 if(l.contactEmail&&!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(l.contactEmail))errors.push('legal.contactEmail: invalid email')
 if(!['testing','public'].includes(l.stage))errors.push('legal.stage')
 if(!/^\d{4}-\d{2}-\d{2}$/.test(l.policyRevision))errors.push('legal.policyRevision')
 if(l.ageRating&&!['0+','6+','12+','16+','18+'].includes(l.ageRating))errors.push('legal.ageRating')
 if(!https(l.hostingPrivacyUrl)||!nonempty(l.hosting))errors.push('legal.hosting')
 if(config.analytics.enabled&&(!l.analyticsReviewed||!l.privacyReviewed||!l.contactEmail||!Number.isSafeInteger(config.analytics.yandexMetrikaId)||config.analytics.yandexMetrikaId<=0))errors.push('До включения аналитики проверь техническую реализацию согласия, политику ПДн, контакт и ID счётчика.')
 if(l.monetization&&(/github pages/i.test(l.hosting)||l.stage!=='public'))errors.push('Монетизация требует отдельной проверки и постоянного хостинга.')
 if(l.stage==='public'){
  // The static test bundle still contains draft records and assets. Do not treat it as a production distribution.
  errors.push('В этой версии публичный режим заблокирован: сначала отдели черновики и их медиа от публичной сборки и разверни защищённую админку.')
  if(!l.contactEmail||!nonempty(l.contactAddress)||!l.privacyReviewed)errors.push('До публичного запуска заполни контакты и проверь политику ПДн.')
  if(!l.regulatoryReviewed)errors.push('До публичного запуска проверь требования к обработке ПДн, уведомлениям и передаче данных.')
  if(l.editorPublic)errors.push('До публичного запуска отключи временный редактор.')
  if(!l.rightsReviewed||report.unresolved>0||report.extraMediaToReview.length>0)errors.push('До публичного запуска проверь права на все изображения, включая обложки и викторины.')
 }
 return errors
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const config=Function(read('config.js','utf8')+';return CONFIG')()
 const {places,rounds,catalogMeta}=Function(read('data.js','utf8')+';return {places,rounds,catalogMeta}')()
 const report=auditRights(places,rounds,catalogMeta)
 write('rights-report.json',JSON.stringify(report,null,2)+'\n')
 console.log('Права на изображения: готовых карточек',report.ready,'· с завершённым документированием',report.metadataComplete,'· лицензии фото',report.realLicenseStatuses,'· требуют проверки',report.unresolved,'· дополнительные обложки/викторины',report.extraMediaToReview.length)
 const errors=launchErrors(config,report)
 if(errors.length){console.error(errors.join('\n'));process.exitCode=1}
}
