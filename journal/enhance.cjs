'use strict'
const fs=require('node:fs'),assert=require('node:assert/strict')
const hash=b=>require('node:crypto').createHash('sha256').update(b).digest('hex').slice(0,20)
module.exports=({base,out,save,esc,pages,guides,page,ad,data})=>{
 const read=name=>fs.readFileSync(out+name,'utf8')
 const more=require('./extra.json'), all=[...guides,...more]
 const path=id=>'/blog/'+id+'/'
 const card=([id,cat,t,l])=>'<a class="post" data-cat="'+esc(cat)+'" href="'+path(id)+'"><small>'+esc(cat)+'</small><strong>'+esc(t)+'</strong><span>'+esc(l)+'</span></a>'
 const calculator='<section id="wash"><h2>우리 집 세탁비 계산</h2>'+['월 고정비','빨래방 한 바구니','집 세탁 한 바구니'].map((label,i)=>'<label>'+label+' (원)<input type="number" min="0" max="100000000" required value="'+[16000,5000,1200][i]+'"></label>').join('')+'<output aria-live="polite"></output></section><script defer src="/wash.js"></script>'
 save('wash.js',fs.readFileSync('journal/wash.js'))
 for(const [i,g] of more.entries()){
  const [id,cat,t,l]=g
  assert(/^[a-z-]+$/.test(id)&&!pages.includes(path(id))&&guides.some(a=>a[1]===cat))
  page(path(id),t,l,'<article><p class="kicker">'+esc(cat)+' · 혼살랩 편집팀</p><h1>'+esc(t)+'</h1><p class="lead">'+esc(l)+'</p>'+
   [4,6,8].map(j=>'<h2>'+esc(g[j])+'</h2><p>'+esc(g[j+1])+'</p>').join('')+
   (id==='laundry'?calculator:'')+'<p><small>AI 작성 지원 · 계산과 치수는 설명용 예시</small></p></article>'+ad+
   '<h2>다음에 읽을 글</h2>'+card(more[(i+1)%more.length]),true)
 }
 save('blog/index.html',read('blog/index.html').replace('role="status">'+guides.length+'편','role="status">'+all.length+'편').replace('</main>',more.map(card).join('')+'</main>'))
 const map={}
 for(const {image} of data.deals){
  if(!/^img\/[\w.-]+\.(?:jpe?g|png|webp|avif)$/i.test(image))continue
  const orig=fs.readFileSync(image),file='thumbs/'+hash(orig)+'.webp'
  if(!fs.existsSync('journal/'+file))continue
  const thumb=fs.readFileSync('journal/'+file)
  if(thumb.length>=orig.length||thumb.toString('ascii',8,12)!=='WEBP')continue
  save(file,thumb);map[image]='/'+file
 }
 const app=read('app.js')
 assert(app.includes('src: deal.image,'))
 save('app.js',app.replace('src: deal.image,','src: ('+JSON.stringify(map)+')[deal.image] || deal.image,'))
 save('_headers',read('_headers')+'\n/thumbs/*\n  Cache-Control: public, max-age=31536000, immutable\n')
 save('lab.css',read('lab.css')+'\n#wash{padding:18px;background:#f0f6f4;border-radius:16px}#wash label{display:block;margin:12px 0}#wash input{display:block;width:100%;box-sizing:border-box;font-size:16px;padding:10px}#wash output{font-weight:bold;color:#135844}aside[aria-label="광고"]{margin:48px auto;min-height:160px;clear:both}@media(max-width:520px){.tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:auto}.tabs>*{min-width:0;white-space:normal}nav{flex-wrap:wrap;gap:10px!important}.toolsline{flex-wrap:wrap}.toolsline input{min-width:0;max-width:100%;box-sizing:border-box}.post{overflow-wrap:anywhere}}')
 for(const url of pages){
  const file=url.slice(1)+'index.html', g=all.find(a=>path(a[0])===url)
  const org={'@type':'Organization',name:'혼살랩',url:base+'/about/'}
  const schema=g?{'@type':'BlogPosting',headline:g[2],description:g[3],author:org,articleSection:g[1]}:{'@type':url==='/'?'WebSite':url==='/blog/'?'Blog':'WebPage',name:read(file).match(/<title>(.*?)<\/title>/)[1],publisher:org}
  const json=JSON.stringify({'@context':'https://schema.org',url:base+url,inLanguage:'ko',...schema}).replaceAll('<','\\u003c')
  save(file,read(file).replace('src="app.js"','src="app.js?v='+hash(read('app.js'))+'"').replace('</head>','<link rel="alternate" type="application/rss+xml" title="혼살랩 생활 가이드" href="/feed.xml"><script type="application/ld+json">'+json+'</script></head>'))
 }
 save('feed.xml','<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>혼살랩 생활 가이드</title><link>'+base+'/blog/</link><description>혼자 사는 집의 소비와 생활비</description>'+[...more,...guides].map(([id,,t,l])=>'<item><title>'+esc(t)+'</title><description>'+esc(l)+'</description><link>'+base+path(id)+'</link><guid>'+base+path(id)+'</guid></item>').join('')+'</channel></rss>')
 save('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+pages.map(u=>'<url><loc>'+base+u+'</loc></url>').join('')+'</urlset>')
 assert.equal(read('blog/index.html').split('data-cat=').length-1,all.length)
 console.log('Final routes',pages.length,'guides',all.length,'thumbs',Object.keys(map).length)
}
