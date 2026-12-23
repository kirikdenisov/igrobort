// Frames are expressed in percentages of the original images so the crop
// is identical in the editor and on narrow or wide cards.
function fitPair(frame,game,real,config={}){
 const ratio=Number(config.ratio)||1.6
 frame.style.aspectRatio=String(ratio)
 function fit(img,[x=50,y=50,zoom=100,angle=0]=[]){
  function apply(){
   if(!img.naturalWidth)return
   const ar=img.naturalWidth/img.naturalHeight
   const r=angle*Math.PI/180,c=Math.abs(Math.cos(r)),s=Math.abs(Math.sin(r))
   const minW=ratio*c+s,minH=c+ratio*s
   const h=Math.max(minW/ar,minH)*Math.max(1,zoom/100),w=h*ar
   const dx=Math.min((w-minW)/2,Math.max((minW-w)/2,w*(.5-x/100)))
   const dy=Math.min((h-minH)/2,Math.max((minH-h)/2,h*(.5-y/100)))
   Object.assign(img.style,{position:'absolute',inset:'auto',maxWidth:'none',maxHeight:'none',width:100*w/ratio+'%',height:100*h+'%',left:50+100*(dx*Math.cos(r)-dy*Math.sin(r))/ratio+'%',top:50+100*(dx*Math.sin(r)+dy*Math.cos(r))+'%',transform:'translate(-50%,-50%) rotate('+angle+'deg)',transformOrigin:'center',margin:'0',border:'none',borderRadius:'0'})
  }
  img.onload=apply
  apply()
 }
 fit(game,config.game)
 fit(real,config.real)
}
