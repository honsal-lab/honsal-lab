'use strict'
const a=require('node:assert/strict'),fs=require('fs')
const rate=require('./ui')
a.equal(rate(10680,0,12,250,100),356)
a.equal(rate(8000,1000,2,1500,100),300)
a.equal(rate(8000,0,0,250,100),null)
a.equal(rate(8000,-1,1,250,100),null)
const root='cf-dist'
let files=fs.readdirSync(root,{recursive:true}).filter(f=>f.endsWith('index.html'))
a(files.length>=12)
for(const f of files){
 const html=fs.readFileSync(root+'/'+f,'utf8')
 a(html.includes('href="/privacy/"')&&html.includes('href="/about/"'))
 for(const [,u] of html.matchAll(/(?:src|href)="([^"]+)"/g)){
  if(/^(https:|data:|#)/.test(u))continue
  const path=new URL(u,'https://honsal-lab.pages.dev/').pathname
  a(fs.existsSync(root+path+(path.endsWith('/')?'index.html':'')),path)
 }
 if(!process.env.ADSENSE_APPROVED)a(!html.includes('adsbygoogle'))
}
a(fs.readFileSync('deals.json').equals(fs.readFileSync(root+'/deals.json')))
for(const d of require('../deals.json').deals)if(d.image)a(fs.existsSync(root+'/'+d.image))
const items=JSON.parse(fs.readFileSync(root+'/price/index.html','utf8').match(/id="series">(.+?)<\/script>/)[1])
a.equal(items[0].points[1][1]-items[0].points[0][1],7660)
console.log('Internal links, prices, ad gate and product assets OK')
