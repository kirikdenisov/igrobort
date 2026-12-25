const editorPhotos=new Map(), editorPublishedPhotos=new Map()
let editorPhotoBusy=0
function editorPhoto(id){return editorPhotos.get(id)?.url||editorPublishedPhotos.get(id)?.url||mediaSrc(id)}
function imageBlob(canvas,quality){return new Promise((resolve,reject)=>canvas.toBlob(b=>b&&b.type==='image/webp'?resolve(b):reject(Error('Браузер не поддерживает WebP')), 'image/webp',quality))}
async function editorEncode(file,max=1920,quality=.84){
 const bitmap=await createImageBitmap(file,{imageOrientation:'from-image'})
 try{
  const c=document.createElement('canvas'),s=Math.min(1,max/Math.max(bitmap.width,bitmap.height))
  c.width=Math.max(1,Math.round(bitmap.width*s));c.height=Math.max(1,Math.round(bitmap.height*s))
  c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height)
  return await imageBlob(c,quality)
 }finally{bitmap.close()}
}
function downloadPhoto(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
function photoUpload(input,multi){
 const wrap=document.createElement('div'),select=document.createElement('input'),status=document.createElement('small'),downloads=document.createElement('div')
 select.type='file';select.accept='image/*';select.multiple=!!multi
 wrap.append('Сжать и подготовить фото: ',select,status,downloads);input.parentElement.after(wrap)
 select.onchange=async()=>{
  select.disabled=true;editorPhotoBusy++;if(typeof refreshSaveButtons==='function')refreshSaveButtons();status.textContent='Обработка…';downloads.replaceChildren()
  try{
   const names=[]
   for(const file of select.files){
    const name='edit-'+crypto.randomUUID().replaceAll('-','')
    if(!/^[a-zA-Z0-9_-]+$/.test(name))throw Error('Недопустимое имя файла')
    const full=await editorEncode(file),thumb=await editorEncode(file,480,.76)
    const previous=editorPhotos.get(name);if(previous)URL.revokeObjectURL(previous.url)
    editorPhotos.set(name,{url:URL.createObjectURL(full),full,thumb})
    names.push(name)
    const btn=document.createElement('button');btn.type='button';btn.textContent='Скачать '+name+'.webp ('+Math.round(full.size/1024)+' КБ)';btn.onclick=()=>downloadPhoto(full,name+'.webp')
    downloads.append(btn,document.createElement('br'))
    status.textContent='Готово: '+Math.round(file.size/1024)+' → '+Math.round(full.size/1024)+' КБ; миниатюра '+Math.round(thumb.size/1024)+' КБ. При сохранении на GitHub оба файла будут загружены автоматически; скачивание необязательно.'
   }
   input.value=multi?Array.from(new Set([...input.value.split(',').map(s=>s.trim()).filter(Boolean),...names])).join(', '):names[0]
   input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}))
  }catch(e){status.textContent='Ошибка: '+e.message}finally{select.disabled=false;editorPhotoBusy--;if(typeof refreshSaveButtons==='function')refreshSaveButtons()}
 }
}
