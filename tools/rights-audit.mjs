import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {fileURLToPath} from 'node:url'
export const pictureIds=p=>[...new Set([p.pic,p.realPic,...(p.gallery||'').split(',')].map(x=>(x||'').trim()).filter(Boolean))].sort().join(', ')
const nonempty=x=>typeof x==='string'&&x.trim().length>0
const https=x=>typeof x==='string'&&/^https:\/\/[^\s"<>]+$/i.test(x)
export function auditRights(places,rounds,catalogMeta){
 const ready=places.filter(p=>!p.draft)
 const rows=ready.map(p=>{
  const missing=[]
  for(const k of ['gameSource','realSource','licenseUrl'])if(!https(p[k]))missing.push(k)
  for(const k of ['credit','realAuthor','licenseName','gameRightsBasis','gameRightsEvidence','realRightsBasis'])if(!nonempty(p[k]))missing.push(k)
  if(p.rightsMediaIds!==pictureIds(p))missing.push('rightsMediaIds (проверенные изображения не совпадают)')
  if(p.gallery?.trim()&&!nonempty(p.galleryRights))missing.push('galleryRights')
  return {id:p.id,title:p.title,game:p.game,images:pictureIds(p),missing}
 })
 const unresolved=rows.filter(r=>r.missing.length)
 const images=new Set(ready.flatMap(p=>pictureIds(p).split(', ')))
 const otherMedia=[...new Set([...rounds.map(r=>r[2]),...Object.values(catalogMeta).flat().map(g=>g.cover)].filter(Boolean))].filter(id=>!images.has(id))
 return {ready:ready.length,metadataComplete:ready.length-unresolved.length,unresolved:unresolved.length,missingByField:unresolved.flatMap(r=>r.missing).reduce((a,k)=>(a[k]=(a[k]||0)+1,a),{}),unresolvedCards:unresolved,extraMediaToReview:otherMedia,notice:'Проверка наличия сведений, не юридическая экспертиза. Источник или заполненное поле не подтверждают право использования.'}
}
export function launchErrors(config,report){
 const l=config.legal,errors=[]
 if(!nonempty(l.ownerName))errors.push('legal.ownerName')
 if(l.contactEmail&&!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(l.contactEmail))errors.push('legal.contactEmail: invalid email')
 if(!['testing','public'].includes(l.stage))errors.push('legal.stage')
 if(!/^\d{4}-\d{2}-\d{2}$/.test(l.policyRevision))errors.push('legal.policyRevision')
 if(l.ageRating&&!['0+','6+','12+','16+','18+'].includes(l.ageRating))errors.push('legal.ageRating')
 if(!https(l.hostingPrivacyUrl)||!nonempty(l.hosting))errors.push('legal.hosting')
 if(config.analytics.enabled&&(!l.analyticsReviewed||!l.privacyReviewed||!l.contactEmail||!Number.isSafeInteger(config.analytics.yandexMetrikaId)||config.analytics.yandexMetrikaId<=0))errors.push('До включения аналитики проверь обработку ПДн, уведомления, заполнение контакта и ID счётчика.')
 if(l.monetization&&(/github pages/i.test(l.hosting)||l.stage!=='public'))errors.push('Монетизация требует отдельной проверки и постоянного хостинга.')
 if(l.stage==='public'){
  // The static test bundle still contains draft records and assets. Do not treat it as a production distribution.
  errors.push('В этой версии публичный режим заблокирован: сначала отдели черновики и их медиа от публичной сборки и разверни защищённую админку.')
  if(!l.contactEmail||!nonempty(l.contactAddress)||!l.privacyReviewed)errors.push('До публичного запуска заполни контакты и проверь политику ПДн.')
  if(l.editorPublic)errors.push('До публичного запуска отключи временный редактор.')
  if(!l.rightsReviewed||report.unresolved>0)errors.push('До публичного запуска проверь права на все изображения, включая обложки и викторины.')
 }
 return errors
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const config=Function(read('config.js','utf8')+';return CONFIG')()
 const {places,rounds,catalogMeta}=Function(read('data.js','utf8')+';return {places,rounds,catalogMeta}')()
 const report=auditRights(places,rounds,catalogMeta)
 write('rights-report.json',JSON.stringify(report,null,2)+'\n')
 console.log('Права на изображения: готовых карточек',report.ready,'· с полным набором полей',report.metadataComplete,'· требуют проверки',report.unresolved,'· дополнительные обложки/викторины',report.extraMediaToReview.length)
 const errors=launchErrors(config,report)
 if(errors.length){console.error(errors.join('\n'));process.exitCode=1}
}
