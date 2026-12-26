'use strict'
// Finish one transparent master. Run --inspect for component indices.
const {ensure,config,vec,loadImage,saveNew}=require('./png.cjs')
const [file,json,out]=process.argv.slice(2)
ensure(file && json,'node finish.cjs master.png --inspect  |  node finish.cjs master.png config.json out.png')
const {w:W,h:H,b:g,format,channels}=loadImage(file)
ensure(W===H && W>=512 && W<=4096 && format==='PNG' && /a$/i.test(channels),'Expected a square transparent PNG master, 512 to 4096 px per side')
function calc(pix,mask){
 const a=new Int32Array(W*W),labels=[]
 let q=new Int32Array(a.length)
 for(let i=0;i<a.length;i++){
  if(a[i]||!mask(pix,4*i,i%W,i/W|0))continue
  let j=0,m=1,lx=W,ly=W,hx=0,hy=0
  const id=labels.length+1;a[i]=id;q[0]=i
  while(j<m){
   const p=q[j++],x=p%W,y=p/W|0;lx=Math.min(x,lx);ly=Math.min(y,ly);hx=Math.max(x,hx);hy=Math.max(y,hy)
   for(let b of [p+1,p-1,p+W,p-W]){
    if(Math.abs(p%W-b%W)>1||b<0||b>=a.length||a[b]||!mask(pix,b*4,b%W,b/W|0))continue
    a[b]=id;q[m++]=b
   }
  }
  labels.push({id,i,m,b:[lx,ly,hx,hy]})
 }
 labels.sort((a,b)=>b.m-a.m)
 return {a,labels}
}
const N=512,S=3
const clamp=t=>Math.min(1,Math.max(t,0)),mix=(a,b,t)=>a*(1-t)+b*t,transition=(x,lo,hi)=>clamp((x-lo)/(hi-lo))
const dist=(x,y,[cx,cy,rx,ry])=>Math.hypot((x-cx)/rx,(y-cy)/ry)
const isInk=(x,y,brows)=>brows.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b)
function sampler(buf,step,mask,retro=false) {
 const n=Math.ceil(W/step),tbl=new Float64Array((n+2)*(n+2)*4)
 for(let y=0;y<W;y++)for(let x=0;x<W;x++){
   const i=4*(y*W+x),a=buf[i+3]/255
   if(a<.10||mask&&!mask[i/4])continue
   const j=4*(Math.floor(x/step)+Math.floor(y/step)*n)
   for(let c=0;c<3;c++)tbl[j+c]+=buf[i+c]*a
   tbl[j+3]+=a
 }
 for(let j=0;j<tbl.length;j+=4)if(tbl[j+3])for(let c=0;c<3;c++)tbl[j+c]/=tbl[j+3]
 // Use green as a brightness proxy to avoid color noise.
 if(retro){
   const before=tbl.slice()
   for(let i=0;i<n*n;i++){
     const p=4*i
     if(!before[p+3])continue
     let w=0,z=0
     for(let u=-2;u<=2;u++)for(let v=-2;v<=2;v++){
       let j=4*(i+u+n*v)
       if(i%n+u<0||i%n+u>=n||!(before[j+3]>0))continue
       const diff=before[p+1]-before[j+1]
       const weight=Math.exp(-.22*(u*u+v*v)-.0017*diff*diff)
       w+=weight;z+=weight*diff
     }
     const boost=Math.max(-7,Math.min(7,.95*z/Math.max(.1,w)))
     const q=before[p+1]+boost
     const delta=boost+.75*(5*Math.round(q/5)-q)
     for(let c=0;c<3;c++)tbl[p+c]=Math.max(0,Math.min(before[p+c]+delta,255))
   }
 }
 const soften=retro?t=>clamp((t-.5)*10+.5)*.96+.04*t:t=>clamp((t-.5)*2.2+.5)*.73+.27*t
 return (x,y,c)=>{
   const a=x/step-.5,b=y/step-.5,u=Math.floor(a),v=Math.floor(b)
   const tx=soften(a-u),ty=soften(b-v)
   let z=0,wt=0
   for(let k=0;k<4;k++){
     const r=u+(k&1),s=v+(k>>1),w=(k&1?tx:1-tx)*(k&2?ty:1-ty)
     if(r<0||s<0||r>=n||s>=n)continue
     const j=4*(r+s*n);if(tbl[j+3]<1)continue
     z+=tbl[j+c]*w;wt+=w
   }
   return wt>.0001?z/wt:buf[4*(Math.floor(x)+W*Math.floor(y))+c]
 }
}
function span(path,y){
 const e=[]
 for(let i=0;i<path.length;i++){
   const [x1,y1]=path[i],[x2,y2]=path[(i+1)%path.length]
   if((y1>=y)!=(y2>=y))e.push(x1+(x2-x1)*(y-y1)/(y2-y1))
 }
 return e.sort((a,b)=>a-b)
}

let clear=0
for(let i=3;i<g.length;i+=4)if(g[i]===0)clear++
ensure(clear>W*W*.02,'The master needs a transparent background')
const {a,labels}=calc(g,(p,i)=>p[i+3]>128)
ensure(labels.length,'No pet component found')
if(json==='--inspect'){
 console.log('Side length',W,'Components by area, index 0 is the subject')
 console.table(labels.slice(0,24).map(({m,b},i)=>({index:i,area:m,bounds:b.join(',')})))
 process.exit(0)
}
ensure(out,'Specify an output PNG path')
const pr=config(json)
const {eyes,brows=[],marks=[],eyeMix=.52,glintCap=148}=pr
ensure(Array.isArray(marks) && Array.isArray(brows), "Expected lists for marks and brows")
const ellipse=e=>vec(e,4) && e[0]>=0 && e[0]<W && e[1]>=0 && e[1]<W && e[2]>0 && e[3]>0
ensure(Array.isArray(eyes) && eyes.every(ellipse),'Use one [cx,cy,rx,ry] ellipse per visible eye')
for(const part of [pr.nose,pr.mouth,...(pr.details??[])])if(part!==undefined)ensure(ellipse(part),'Invalid detail ellipse')
ensure([eyeMix,glintCap].every(Number.isFinite)&&eyeMix>=0&&eyeMix<=1&&glintCap>=0&&glintCap<=255,'Check eyeMix and glintCap')
for(const b of brows)ensure(vec(b,4)&&b.every(Number.isInteger)&&Math.min(...b)>=2&&Math.max(...b)<W-2&&b[2]>b[0]&&b[3]>b[1],'Invalid brow rectangle')
const ids=new Map()
const bounds=labels[0].b.slice()
for(const [i,m] of marks.entries()){
 const [rank,x,y]=m
 ensure(vec(m,3) && rank>=1 && Number.isInteger(rank) && labels[rank] && !ids.has(labels[rank].id) && i<255,'Check symbol indices against --inspect')
 ids.set(labels[rank].id,i+1)
 const [l,t,r,b]=labels[rank].b
 bounds[0]=Math.min(bounds[0],l+x);bounds[1]=Math.min(bounds[1],t+y)
 bounds[2]=Math.max(bounds[2],r+x);bounds[3]=Math.max(bounds[3],b+y)
}
const [l,t,r,b]=bounds
const center=pr.center??[(l+r+1)/2,(t+b+1)/2],unit=pr.unit??(Math.max(r-l,b-t)+1)/456
ensure(vec(center,2)&&Number.isFinite(unit)&&unit>0,'Verify center and unit')
const [mx,my]=center
ensure(Math.max(mx-l,my-t,r-mx,b-my)/unit<256,'The subject or symbols would be cropped. Adjust center or unit')
if(pr.path)ensure(pr.path.length>=3 && pr.path.every(p=>vec(p,2) && p.every(t=>t>=0 && t<W)
    && Math.max(Math.abs(p[0]-mx),Math.abs(p[1]-my))<unit*256),'The closed contour must fit on the canvas')
// Measure texture cells at the final crop, preserving an explicit grid for reproducible exports.
const cellWidth = count => W / unit / count
const inRange = px => px >= 5.2 && px <= 5.7
const autoGrid = inRange(cellWidth(94)) ? 94 : Math.max(48, Math.min(180, Math.round(W / unit / 5.4)))
const grid = pr.grid === undefined ? autoGrid : pr.grid
ensure(Number.isInteger(grid) && grid >= 48 && grid <= 180, 'grid must be an integer from 48 to 180')
console.log('grid=%d, cell=%s px at 512', grid, cellWidth(grid).toFixed(2))
if (!inRange(cellWidth(grid))) console.warn('Review fur at 100%: cell size outside 5.2–5.7 px')
const under=Buffer.from(g),mask=new Uint8Array(W*W),icon=new Uint8Array(W*W)
for(let r=0;r<a.length;r++){
  if(a[r]===labels[0].id)mask[r]=1
  else icon[r]=ids.get(a[r])??0
}
for(let n=0;n<2;n++){
 const copy=icon.slice()
 for(let r=W;r<a.length-W;r++)if(!icon[r]&&!mask[r])icon[r]=copy[r-1]||copy[r+1]||copy[r-W]||copy[r+W]
}
 // Remove brow ink from the fur sampler to avoid a dark halo.
 for(const [l,t,right,bottom] of brows) for(let x=l;x<=right;x++){
   let up=bottom+1,dn=t-1
   for(let y=t;y<=bottom;y++)if(g[4*(y*W+x)]<168){up=Math.min(up,y-1);dn=Math.max(dn,y+1)}
   if(dn<=up)continue
   up--;dn++
   for(let y=up+1;y<dn;y++)for(let c=0;c<3;c++)
     under[(y*W+x)*4+c]=Math.round(mix(g[4*(up*W+x)+c],g[4*(dn*W+x)+c],(y-up)/(dn-up)))
 }
 const lo=sampler(under,W/grid,mask,true),detail=sampler(under,W/258,mask),ink=sampler(g,2.30*unit,mask)
 let outside=0
 const acc=new Float32Array(N*N*4),subpos=x=>Math.ceil(((x-mx)/unit+N/2)*S-.5)
 for(let row=0;row<N*S;row++){
   const y=((row+.5)/S-N/2)*unit+my,P=pr.path?span(pr.path,y):[l,r+1],base=N*Math.floor(row/S)
   if(y>=0&&y<W)for(let p=0;p<P.length;p+=2)for(let q=Math.max(0,subpos(P[p]));q<Math.min(S*N,subpos(P[p+1]));q++){
     const dst=4*(base+Math.floor(q/S)),x=((q+.5)/S-N/2)*unit+mx
     if(x<0||x>=W)continue
     const r=Math.floor(x)+Math.floor(y)*W,i=4*r
     if(!pr.path&&!mask[r])continue
     // A loose path can include the background or fill spaces between paws.
     if(pr.path && !mask[r] && g[i+3]<10)outside++
     const eye=eyes.reduce((d,e)=>Math.min(d,dist(x,y,e)),Infinity)
     const wt=(1-transition(eye,.76,1.18))*eyeMix
     const nose=pr.nose && .45*(1-clamp((dist(x,y,pr.nose)-.55)*2.6))
     const mouth=pr.mouth && .65*(1-clamp((dist(x,y,pr.mouth)-.52)*1.55))
     const bi=i
     const pen=isInk(x,y,brows)?1-transition(.299*g[bi]+.587*g[bi+1]+.114*g[bi+2],120,195):0
     for(let c=0;c<3;c++){
       let z=lo(x,y,c)
       if(nose)z=mix(z,detail(x,y,c),nose)
       if(mouth)z=mix(z,detail(x,y,c),mouth)
       for(const e of pr.details??[])z=mix(z,detail(x,y,c),.62*(1-transition(dist(x,y,e),.36,1)))
       if(wt){
         const glint=1-transition(eye,.48,.68)
         const eyeColor=mix(g[i+c],Math.min(g[i+c],glintCap),glint)
         z=mix(z,eyeColor,wt)
       }
       if(pen)z=mix(z,Math.max(0,mix(g[bi+c],ink(x,y,c),.3)-[12,9,6][c]*transition(165-g[bi+c],0,80)),pen)
       acc[dst+c]+=z
     }
     acc[dst+3]++
   }
   // Keep detached symbols separate from the subject.
   for(let n=1;n<=marks.length;n++){
   const [,ox,oy]=marks[n-1]
   const sy=Math.floor(y-oy)
   if(sy<0||sy>=W)continue
   for(let q=0;q<N*S;q++){
     const sx=Math.floor(((q+.5)/S-N/2)*unit+mx-ox)
     if(sx<0||sx>=W)continue
     let r=sy*W+sx
     if(icon[r]!==n)continue
     const a=g[4*r+3]/255;if(a<.06)continue
     const dst=4*(base+Math.floor(q/S))
     for(let c=0;c<3;c++)acc[dst+c]+=g[4*r+c]*a
     acc[dst+3]+=a
   }
   }
 }
 const rgba=Buffer.alloc(N*N*4)
 for(let i=0;i<acc.length;i+=4){
   const density=acc[i+3];if(!density)continue
   rgba[i+3]=Math.round(255*clamp(density/S/S));if(!rgba[i+3])continue
   for(let c=0;c<3;c++)rgba[i+c]=Math.round(acc[i+c]/density)
 }

ensure(outside<N*N*S*S*.025,'The path misses the master. Check the pose, tail and paw gaps')
saveNew(out,rgba)
