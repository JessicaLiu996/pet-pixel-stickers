'use strict'
const fs = require('node:fs')
const path = require('node:path')
const {execFileSync} = require('node:child_process')
const magick = (args, input) => execFileSync('magick', ['-quiet', ...args], {input, maxBuffer:132*1024*1024})
const ensure = (ok,msg) => { if (!ok) throw Error(msg) }
const config = f => JSON.parse(fs.readFileSync(f,'utf8'))
const vec = (a,n) => Array.isArray(a) && a.length===n && a.every(Number.isFinite)
function loadImage(file) {
  const f=path.resolve(file)
  ensure(fs.statSync(f).isFile(), 'Expected a local image file')
  const info=magick(['-ping',f,'-format','%w %h %m %[channels]\\n','info:']).toString().trim()
  ensure(!info.includes('\n'),'Expected a single frame')
  const [width,height,format,channels]=info.split(' ')
  const w=Number(width),h=Number(height)
  ensure(w>0 && h>0 && w*h<=32e6,'Check image dimensions and orientation')
  const b=magick([f,'-depth','8','rgba:-'])
  ensure(b.length===w*h*4,'Unexpected frame size or count')
  return {b,w,h,format,channels}
}
function checkSticker(img) {
  const {w,h,b,format,channels}=img
  ensure(format==='PNG' && w===512 && h===512 && /a$/i.test(channels),'Expected a 512 x 512 PNG with alpha')
  let l=w,t=h,r=-1,d=-1,clear=0,solid=0
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const a=b[(x+y*w)*4+3]
    if(!a){clear++;continue}
    if(a>=230)solid++
    l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);d=Math.max(d,y)
  }
  ensure(clear>0 && solid>0,'Need both clear and opaque pixels')
  const margins=[l,t,w-1-r,h-1-d]
  ensure(Math.min(...margins)>0,'Visible pixels touch the edge. Check the crop and transparency')
  const major=Math.max(r-l+1,d-t+1)
  return {bounds:[l,t,r,d],margins,major,review:Math.min(...margins)<20 || major<440 || major>466}
}
function saveNew(file,b) {
  ensure(/\.png$/i.test(file) && b.length===512*512*4,'Only 512 x 512 PNG is supported')
  checkSticker({w:512,h:512,b,format:'PNG',channels:'srgba'})
  const png=magick(['-size','512x512','-depth','8','rgba:-','-strip','-define','png:compression-level=9','PNG32:-'],b)
  fs.writeFileSync(file,png,{flag:'wx'})
  const img=loadImage(file)
  ensure(img.b.equals(b),'Decoded pixels differ from the export buffer')
  console.log(file,checkSticker(img))
}
module.exports={ensure,config,vec,loadImage,checkSticker,saveNew}
if(require.main===module){
  const args=process.argv.slice(2)
  ensure(args.length,'node png.cjs sticker.png [another.png ...]')
  for(const file of args)console.log(file,checkSticker(loadImage(file)))
}
