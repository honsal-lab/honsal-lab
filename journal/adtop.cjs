'use strict'
// 쿠팡 파트너스 최종 승인 반려(2026-12-29 메일): "대가성 문구는 활동 게시물 최상단 혹은 제목에", "본문과 구별되게", "글자 크기를 본문보다 크게 하거나 눈에 띄는 색으로"
// 쿠팡 링크가 실린 모든 쪽과 첫 화면의 맨 위(머리글보다 위)에 고지를 넣는다. 빌드의 맨 마지막에 부른다
const fs=require('node:fs')
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
module.exports=({out,save,data})=>{
 const bar='<p id="adtop" role="note" style="margin:0;padding:12px 16px;background:#ffe9a8;color:#111;font:700 17px/1.5 system-ui,sans-serif;text-align:center;border-bottom:2px solid #c99700"><span style="display:inline-block;margin-right:8px;padding:1px 8px;background:#111;color:#fff;border-radius:6px">광고</span>'+esc(data.disclosure)+'</p>'
 const walk=d=>fs.readdirSync(out+d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(d+e.name+'/'):[d+e.name])
 const done=[]
 for(const f of walk('')){
  if(!f.endsWith('.html'))continue
  const s=fs.readFileSync(out+f,'utf8')
  if(f!=='index.html'&&!/link\.coupang\.com|coupa\.ng/.test(s)||s.includes('id="adtop"'))continue
  const t=s.replace(/<body[^>]*>/,m=>m+bar)
  if(t===s)throw Error('본문이 시작하는 곳을 찾지 못해 고지를 넣지 못함: '+f)
  save(f,t);done.push(f)
 }
 if(!done.includes('index.html'))throw Error('첫 화면에 고지를 넣지 못함')
 return done
}
