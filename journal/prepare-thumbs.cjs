'use strict'
const fs=require('node:fs'),cp=require('node:child_process'),hash=b=>require('node:crypto').createHash('sha256').update(b).digest('hex').slice(0,20)
const dir='journal/thumbs'
fs.mkdirSync(dir,{recursive:true})
let count=0,all=0,after=0
for(const file of new Set(require('../deals.json').deals.map(d=>d.image).filter(Boolean))){
 if(!/^img\/[\w.-]+\.(png|jpe?g)$/i.test(file)||!fs.lstatSync(file).isFile())continue
 const original=fs.readFileSync(file),target=dir+'/'+hash(original)+'.webp'
 all+=original.length
 if(!fs.existsSync(target))cp.execFileSync('ffmpeg',['-nostdin','-n','-v','error','-i',file,'-vf',"scale=w='min(312,iw)':h='min(504,ih)':force_original_aspect_ratio=decrease",'-frames:v','1','-c:v','libwebp','-quality','85',target])
 const n=fs.statSync(target).size
 if(n<original.length)count++
 after+=Math.min(n,original.length)
}
console.log({count,all,after})
