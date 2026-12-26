'use strict'
// Blend local edits in pixel coordinates measured from the top left.
const {ensure,config,vec,loadImage,checkSticker,saveNew}=require('./png.cjs')
const [master,ref,edit,json,out]=process.argv.slice(2)
ensure(out,'node gaze.cjs base.png reference.png edit.png config.json out.png')
const params=config(json)
const base=loadImage(master),photo=loadImage(ref),gen=loadImage(edit)
checkSticker(base)
ensure(gen.w===gen.h,'The edit must be square and match the base composition')
const scale=gen.w/512, result=Buffer.from(base.b)
const {eyes=[],brows=[]}=params
const {knee=93,highlightSlope=.53,rimLift=4}=params
ensure([knee,highlightSlope,rimLift].every(Number.isFinite) && knee>=0 && knee<=255 && highlightSlope>=0 && highlightSlope<=1 && Math.abs(rimLift)<=16,'Check the eye highlight settings')
const inside=([x,y],img)=>x>=0 && y>=0 && x<img.w && y<img.h
ensure(Array.isArray(eyes) && Array.isArray(brows) && eyes.length+brows.length,'Specify at least one eye or brow to edit')
for(const e of eyes){
  for(const [key,img] of [['pos',base],['ref',photo],['edit',gen]])
    ensure(vec(e[key],2) && inside(e[key],img),'Check the '+key+' eye center')
  ensure(vec(e.radius,2) && Math.min(...e.radius)>0 && Number.isFinite(e.refScale) && e.refScale>0,'Specify positive base radii and reference scale')
  if(e.rotation)ensure(vec(e.rotation,2) && Math.abs(Math.hypot(...e.rotation)-1)<0.001,'Expected [cos(theta),sin(theta)] for rotation')
}
for(const b of brows){
  ensure(vec(b.box,4) && vec(b.axis,3) && vec(b.shift,2) && vec(b.radii,2) && Math.min(...b.radii)>0,'Each brow needs box, axis, shift and radii')
  if(b.gate)ensure(vec(b.gate,3),'Invalid brow mask')
  if(b.center)ensure(vec(b.center,2),'Check the brow center')
  if(b.ceiling)ensure(vec(b.ceiling,3),'Expected three RGB values for ceiling')
}
const clamp=t=>Math.max(0,Math.min(1,t))
const lerp=(a,b,t)=>a*(1-t)+b*t
const smooth=u=>clamp(u)*clamp(u)*(3-2*clamp(u))
const ramp=(t,lo,hi)=>smooth((t-lo)/(hi-lo))
function avg(src,x,y,step,c){
 // Average a small area around each pixel center.
 const l=x+.5-step/2,t=y+.5-step/2,r=l+step,b=t+step
 ensure(Number.isFinite(step) && step>0 && l>=0 && t>=0 && r<=src.w && b<=src.h,'Sample out of bounds. Check eye position, scale and rotation')
 let s=0
 for(let v=Math.floor(t);v<b;v++)for(let u=Math.floor(l);u<r;u++){
   const w=(Math.min(u+1,r)-Math.max(u,l))*(Math.min(v+1,b)-Math.max(v,t))
   ensure(src.b[(u+v*src.w)*4+3]>0,'Sample hits transparency. Check the alignment')
   s+=w*src.b[(u+v*src.w)*4+c]
 }
 return s/(step*step)
}

function eyeMask(e,x,y){
 const [a,b]=e.radius
 return Math.hypot((x-e.pos[0])/a,(y-e.pos[1])/b)
}
function browMask(b,x,y){
 const [l,t,r,d]=b.box
 const [cx,cy,k]=b.gate ?? b.axis
 return ramp(Math.min(x-l,y-t,r-x,d-y),0,5)*(1-ramp(Math.abs(y-cy-k*(x-cx)),15,22))
}
function newEye(e,x,y,c){
 const d=eyeMask(e,x,y),[u,v]=[x-e.pos[0],y-e.pos[1]]
 const gain=1-ramp(d,1.15,1.73)
 if(gain===0)return
 const off=4*(x+512*y)+c,old=base.b[off]
 const [cos,sin]=e.rotation ?? [1,0]
 const tx=e.ref[0]+(u*cos-v*sin)*e.refScale,ty=e.ref[1]+(v*cos+u*sin)*e.refScale
 const sx=e.edit[0]+scale*u,sy=e.edit[1]+scale*v
 const p=avg(photo,tx,ty,e.refStep ?? 2*e.refScale,c),g=avg(gen,sx,sy,params.editStep ?? 1.88*scale,c)
 const center=1-ramp(d,.60,1.13)
 const spec=v=>v<=knee?v:knee+(v-knee)*highlightSlope
 const glint=1-ramp(d,.56,.82)
 const originalSoft=lerp(p,spec(p),glint)
 const generatedSoft=lerp(g,spec(g),glint)
 // Retain the original gaze in the center and blend the edit around the rim.
 const merged=lerp(generatedSoft,originalSoft,lerp(.14,.63,center))
 const anchorX=3*Math.floor(x/3)+1,anchorY=3*Math.floor(y/3)+1
 const grain=avg(gen,sx+(anchorX-x)*scale,sy+(anchorY-y)*scale,3*scale,c)
 const target=lerp(merged,lerp(grain,spec(grain),glint),.19)+rimLift*ramp(d,.72,1.1)
 result[off]=Math.round(Math.min(255,Math.max(0,lerp(old,target,.88*gain))))
}

function newBrow(b,x,y){
 const a=browMask(b,x,y)
 if(!a)return
 const [cx,cy,k]=b.axis,[rx,ry]=b.radii,[ox,oy]=b.center??[cx,cy]
 const off=4*(y*512+x),sx=scale*(x+.5-b.shift[0])-.5,sy=scale*(y+.5-b.shift[1])-.5
 const pitch=b.pitch??2.2*scale
 const alpha=1-ramp(avg(gen,sx,sy,scale,1),132,183)
 const line=1-ramp(Math.abs(y-cy-k*(x-cx)),13,20)
 const distance=Math.hypot((x-ox)/rx,(y-oy)/ry)
 const coverage=Math.max(alpha,line*(1-ramp(distance,.74,1.08)),1-ramp(base.b[off+1],146,168))
 for(let c=0;c<3;c++){
   const m=avg(gen,sx,sy,scale*1.03,c)
   const pixel=avg(gen,Math.floor(sx/pitch)*pitch+pitch/2-.5,Math.floor(sy/pitch)*pitch+pitch/2-.5,pitch,c)
   const z=lerp(m,pixel,.24)
   const flat=b.ceiling?lerp(z,Math.min(z,b.ceiling[c]),.79):z
   result[off+c]=Math.round(lerp(base.b[off+c],flat,coverage*a))
 }
}
let changed=0
for(let y=0;y<512;y++)for(let x=0;x<512;x++){
 const i=4*(x+512*y)
 if(!base.b[i+3])continue
 for(const b of brows)newBrow(b,x,y)
 for(const e of eyes)if(eyeMask(e,x,y)<1.73)for(let c=0;c<3;c++)newEye(e,x,y,c)
 if(!base.b.subarray(i,i+4).equals(result.subarray(i,i+4))){
   ensure(base.b[i+3]===result[i+3],'Unexpected alpha change')
   ensure(eyes.some(e=>eyeMask(e,x,y)<1.73)||brows.some(b=>browMask(b,x,y)>0),'A pixel changed outside the edit mask')
   changed++
 }
}
ensure(changed,'No changes found. Check the images and alignment')
saveNew(out,result)
console.log({changed,alphaChanges:0,changesOutsideMasks:0})
