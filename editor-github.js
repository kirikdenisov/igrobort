/* Temporary owner-only publishing for Igrobort. No credential persistence. */
const editorGitHub = (() => {
 const owner='kirikdenisov', repository='igrobort', api='https://api.github.com';
 const repo='/repos/'+owner+'/'+repository;
 let credential='', branch='', authenticated=false;
 const cleanToken=()=>{credential='';branch='';authenticated=false};
 const shaOk=s=>typeof s==='string'&&/^[a-f0-9]{40}$/i.test(s);
 function parseData(text){
  // Parse only the three JSON declarations written by the Editor. Never execute remote JS.
  const m=text.match(/^\s*const\s+places\s*=\s*([\s\S]*?);\s*const\s+rounds\s*=\s*([\s\S]*?);\s*const\s+catalogMeta\s*=\s*([\s\S]*?);\s*$/);
  if(!m)throw Error('Формат data.js в репозитории не совпадает с форматом редактора.');
  const p=JSON.parse(m[1]),r=JSON.parse(m[2]),meta=JSON.parse(m[3]);
  if(!Array.isArray(p)||!Array.isArray(r)||!Array.isArray(meta.game)||!Array.isArray(meta.city))throw Error('Неверная структура data.js.');
  return JSON.stringify([p,r,meta.game,meta.city]);
 }
 async function request(path,method='GET',body,raw=false){
  if(!credential)throw Error('Сначала подключи GitHub.');
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),90000);
  try{
   const res=await fetch(api+path,{method,headers:{'Authorization':'Bearer '+credential,'Accept':raw?'application/vnd.github.raw+json':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:controller.signal});
   if(!res.ok){
    if(res.status===401){cleanToken();throw Error('GitHub отклонил токен (401). Подключись заново.')}
    if(res.status===403||res.status===429)throw Error('GitHub отказал в доступе или ограничил запросы ('+res.status+'). Проверь права Contents: Read and write и лимиты.');
    if(res.status===409||res.status===422)throw Error('GitHub отклонил операцию ('+res.status+'). Возможно, ветка изменилась или защищена. Изменения не будут перезаписаны.');
    throw Error('Ошибка GitHub: HTTP '+res.status+'. Проверь доступ к репозиторию.');
   }
   return raw?await res.text():await res.json();
  }finally{clearTimeout(timer)}
 }
 async function ref(){
  const o=await request(repo+'/git/ref/heads/'+encodeURIComponent(branch));
  if(!shaOk(o.object?.sha))throw Error('Не удалось определить текущую версию ветки.');
  return o.object.sha;
 }
 async function head(){
  const sha=await ref(),commit=await request(repo+'/git/commits/'+sha);
  if(!shaOk(commit.tree?.sha))throw Error('Не удалось определить дерево файлов.');
  const tree=await request(repo+'/git/trees/'+commit.tree.sha+'?recursive=1');
  if(tree.truncated||!Array.isArray(tree.tree))throw Error('GitHub вернул неполный список файлов. Сохранение остановлено.');
  const entries=new Map(tree.tree.filter(t=>t.type==='blob').map(t=>[t.path,t.sha]));
  const data=entries.get('data.js');
  if(!shaOk(data))throw Error('В ветке отсутствует data.js.');
  const current=parseData(await request(repo+'/git/blobs/'+data,'GET',undefined,true));
  return {sha,tree:commit.tree.sha,entries,current};
 }
 async function connect(token,base){
  cleanToken();
  if(!/^github_pat_[A-Za-z0-9_]+$/.test(token))throw Error('Нужен fine-grained personal access token (github_pat_…).');
  credential=token;
  try{
   const user=await request('/user');
   if(String(user.login).toLowerCase()!==owner)throw Error('Этот редактор доступен только владельцу '+owner+'.');
   const r=await request(repo);
   if(String(r.full_name).toLowerCase()!==owner+'/'+repository||r.owner?.login?.toLowerCase()!==owner)throw Error('Неверный репозиторий.');
   if(r.permissions?.push===false)throw Error('У аккаунта нет права записи в репозиторий.');
   if(!['main','master'].includes(r.default_branch))throw Error('Неожиданная ветка публикации. Поддерживаются main и master.');
   branch=r.default_branch;
   const h=await head();
   if(h.current!==base)throw Error('Версия сайта отстаёт от GitHub. Дождись сборки, затем обнови страницу Editor (Ctrl+F5). Если есть правки — сначала скачай data.js как резервную копию.');
   authenticated=true;
   return {branch,login:user.login};
  }catch(e){cleanToken();throw e}
 }
 function imageIds(p,r,meta){
  const ids=new Set();
  const add=id=>{if(id)ids.add(String(id).trim())};
  for(const x of p){add(x.pic);add(x.realPic);for(const id of String(x.gallery||'').split(','))add(id.trim())}
  for(const q of r)add(q[2]);
  for(const kind of ['game','city'])for(const x of meta[kind])add(x.cover);
  ids.delete('');return ids;
 }
 async function base64(blob){
  const bytes=new Uint8Array(await blob.arrayBuffer());let binary='';
  for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768));
  return btoa(binary);
 }
 async function blob(content,encoding){
  const r=await request(repo+'/git/blobs','POST',{content,encoding});
  if(!shaOk(r.sha))throw Error('GitHub не подтвердил загрузку файла.');
  return r.sha;
 }
 async function publish({base,body,photos,ids,onProgress=()=>{}}){
  if(!authenticated)throw Error('Сначала подключи GitHub.');
  if(parseData(body)===base)throw Error('Нет изменений в карточках.');
  onProgress('Проверяю актуальность ветки…');
  const h=await head();
  if(h.current!==base)throw Error('После открытия редактора data.js изменён в GitHub. Сохранение остановлено, чтобы не потерять чужие или более свежие правки. Скачай резервную копию, затем обнови Editor.');
  const pending=[];
  for(const id of ids){
   if(!/^[a-zA-Z0-9_-]+$/.test(id))throw Error('Недопустимое имя фото: '+id);
   const full='assets/media/full/'+id+'.webp',thumb='assets/media/thumb/'+id+'.webp';
   if(photos.has(id)){
    if(h.entries.has(full)||h.entries.has(thumb))throw Error('Имя нового фото уже существует: '+id+'. Выбери фото повторно, чтобы создать уникальное имя.');
    const m=photos.get(id);
    if(m.full.type!=='image/webp'||m.thumb.type!=='image/webp'||!m.full.size||!m.thumb.size)throw Error('Некорректный WebP: '+id);
    pending.push({full,thumb,m});
   }else if(!h.entries.has(full)||!h.entries.has(thumb))throw Error('Файл не найден в репозитории: '+id+'. Загрузи фото через Editor или укажи существующее имя.');
  }
  const changes=[];
  let n=0;
  for(const p of pending){
   onProgress('Загружаю фото '+(++n)+' из '+pending.length+'…');
   for(const [path,file] of [[p.full,p.m.full],[p.thumb,p.m.thumb]])changes.push({path,mode:'100644',type:'blob',sha:await blob(await base64(file),'base64')});
  }
  onProgress('Подготавливаю data.js и коммит…');
  changes.push({path:'data.js',mode:'100644',type:'blob',sha:await blob(body,'utf-8')});
  const tree=await request(repo+'/git/trees','POST',{base_tree:h.tree,tree:changes});
  if(!shaOk(tree.sha))throw Error('GitHub не подтвердил дерево изменений.');
  const c=await request(repo+'/git/commits','POST',{message:'Igrobort Editor: update location data'+(pending.length?' and '+pending.length+' image(s)':''),tree:tree.sha,parents:[h.sha]});
  if(!shaOk(c.sha))throw Error('GitHub не подтвердил коммит.');
  if(await ref()!==h.sha)throw Error('Ветка изменилась в ходе сохранения. Коммит не опубликован. Скачай резервную копию и обнови страницу.');
  onProgress('Публикую коммит без принудительной перезаписи…');
  try{
   const updated=await request(repo+'/git/refs/heads/'+encodeURIComponent(branch),'PATCH',{sha:c.sha,force:false});
   if(updated.object?.sha!==c.sha)throw Error('GitHub не подтвердил обновление ветки.');
  }catch(e){
   // A response can be lost after a successful PATCH. Confirm; never blindly repeat a write.
   let observed;try{observed=await ref()}catch{}
   if(observed!==c.sha){
    if(!observed)throw Error('Не удалось подтвердить публикацию. Проверь историю коммитов GitHub перед повторным сохранением.');
    throw e;
   }
  }
  return {sha:c.sha,photoCount:pending.length,url:'https://github.com/'+owner+'/'+repository+'/commit/'+c.sha};
 }
 return {connect,publish,imageIds,parseData,disconnect:cleanToken,connected:()=>authenticated};
})();
