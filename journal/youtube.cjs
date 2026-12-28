'use strict'
// 유튜브 프로필 주소로 들어온 사람만 보는 쪽 (2026-12-28 대표님 "다섯 가지 모두 시작").
// 영상 목록은 deals.json 의 youtube 에 있고 tools/coupang-scan/videos.cjs 가 채운다. 사는 단추에는 유튜브 이름표를 단 링크(v.url)만 쓴다.
const fs=require('node:fs')
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const won=n=>n.toLocaleString('ko-KR')+'원'
const day=s=>{const m=/^\d{4}[-.](\d\d)[-.](\d\d)/.exec(s||'');return m?+m[1]+'월 '+ +m[2]+'일':''}
const style='<style>.tube h1{font-size:clamp(27px,5vw,42px);margin:26px 0 10px}.tube .lead{font-size:16px;line-height:1.7;max-width:40em}.tube .notice{margin:12px 0 0}.tube #deals{grid-template-columns:repeat(auto-fit,minmax(min(100%,430px),1fr));margin-bottom:48px}.tube article{flex-direction:row;align-items:flex-start;gap:16px;padding:14px}.tube .shot{flex:0 0 36%;max-width:180px;aspect-ratio:9/16;border-radius:12px;overflow:hidden;background:var(--ink)}.tube .shot img{display:block;width:100%;height:100%;object-fit:cover}.tube .inner{padding:4px 0 0;gap:9px;min-width:0}.tube h2{font-size:18px;line-height:1.42;letter-spacing:-.04em}.tube .ended{font-size:14px;line-height:1.55;color:#56655d}.tube .again{font-size:14px;font-weight:700;color:var(--green);padding:10px 0}.tube .again:hover{color:var(--red)}@media(max-width:710px){.tube .lead{font-size:15px}.tube #deals{margin-top:16px}}</style>'
function card(v,deals){
 const deal=v.item&&deals.find(d=>d.itemId===v.item&&(!d.stock||d.stock==='판매 중'))
 const watch='https://www.youtube.com/shorts/'+v.id
 return '<article data-time="'+esc(deal?deal.checkedAt:'')+'"><a class="shot" href="'+watch+'" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">'+(fs.existsSync('img/yt-'+v.id+'.webp')?'<img src="/img/yt-'+v.id+'.webp" width="360" height="640" loading="lazy" decoding="async" alt="">':'')+'</a><div class="inner">'+
  '<div class="by"><span>'+day(v.at)+' 영상</span></div><h2>'+esc(v.title)+'</h2>'+
  (deal?'<p class="money"><b>'+won(deal.price)+'</b></p><p class="basis">3주 평균 '+won(deal.normalPrice)+'보다 '+won(deal.normalPrice-deal.price)+' 싸요</p><p class="terms">'+day(deal.checkedAt)+' '+esc((/\d\d:\d\d/.exec(deal.checkedAt)||[''])[0])+' 확인. '+esc(deal.conditions)+'</p>'+(v.url?'<a class="go" target="_blank" rel="sponsored nofollow noopener noreferrer" href="'+esc(v.url)+'">쿠팡에서 보기 <span aria-hidden="true">↗</span></a>':'')
   :v.item?'<p class="ended">할인이 끝나 사는 곳을 내렸어요. 다시 싸지면 여기에 값을 적을게요.</p>':'')+
  '<a class="again" href="'+watch+'" target="_blank" rel="noopener">영상 다시 보기</a></div></article>'
}
module.exports=({out,save,data})=>{
 const home=fs.readFileSync(out+'index.html','utf8'),videos=[].concat(data.youtube||[]).filter(v=>v&&/^[\w-]{11}$/.test(v.id)&&v.title&&(!v.url||/^https:\/\/link\.coupang\.com\/a\/\w+$/.test(v.url)))
 const top=home.slice(0,home.indexOf('<main')).replace(/<script[\s\S]*?<\/script>/g,'').replace(/<title>.*?<\/title>/,'<title>영상에서 본 상품 | 혼살랩</title><meta name="description" content="혼자살기연구소 쇼츠에 나온 상품의 지금 값과 할인이 끝났는지를 영상별로 보여 드려요.">').replace(/<meta (?:name="description" content="자취|property="og:[^"]+")[^>]*>/g,'').replace('https://honsal-lab.pages.dev/"','https://honsal-lab.pages.dev/youtube/"').replaceAll(' aria-current="page"','').replace('<body data-mode="list">','<body>').replace('#products">가격 목록','#deals">영상 목록')
 const stale=/<script defer src="\/stale\.js[^>]*><\/script>/.exec(home)[0]
 save('youtube/index.html',top.replace('</head>','<meta name="robots" content="noindex">'+stale+style+'</head>')+'<main class="wrap tube"><h1>영상에서 본 상품</h1><p class="lead">보신 영상을 찾아 주세요. 값은 영상을 올린 뒤에 바뀌기도 해서, 여기에는 마지막으로 확인한 값을 적어요.</p><p class="notice">'+esc(data.disclosure)+'</p><div id="deals">'+(videos.map(v=>card(v,data.deals)).join('')||'<p>아직 올린 영상이 없어요.</p>')+'</div></main>'+home.slice(home.indexOf('<footer')).replace(/<template[\s\S]*?<\/template>/g,''))
}
module.exports.card=card
