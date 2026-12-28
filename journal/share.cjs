'use strict'
// 링크를 보냈을 때 뜨는 그림과 제목. 모든 쪽을 만든 뒤 맨 끝에 빠진 것만 채운다 (2026-12-28)
const fs=require('node:fs')
module.exports=({out,save,base})=>{
 save('og.png',fs.readFileSync('journal/og.png'))
 for(const file of fs.readdirSync(out,{recursive:true}).map(f=>String(f).replaceAll('\\','/')).filter(f=>/(^|\/)index\.html$/.test(f))){
  const html=fs.readFileSync(out+file,'utf8'),tag=(p,v)=>v&&!html.includes('property="'+p+'"')?'<meta property="'+p+'" content="'+v+'">':''
  save(file,html.replace('</head>',tag('og:type','website')+tag('og:site_name','혼살랩')+tag('og:title',/<title>([^<]*)</.exec(html)?.[1])+tag('og:description',/<meta name="description" content="([^"]*)"/.exec(html)?.[1])+tag('og:url',/<link rel="canonical" href="([^"]*)"/.exec(html)?.[1])+tag('og:image',base+'/og.png')+tag('og:image:width','1200')+tag('og:image:height','630')+'<meta name="twitter:card" content="summary_large_image"></head>'))
 }
}
