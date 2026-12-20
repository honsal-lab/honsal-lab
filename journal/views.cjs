const fs=require('node:fs')
module.exports=({save,out,data})=>{
 const links=data.external.map(({title,seller,price,shipping,url,source,checkedAt,disclosure})=>{
   if(!/^https:\/\/(?:store\.ohou\.se\/goods\/\d+|www\.lotteon\.com\/p\/product\/LO\d+|item\.gmarket\.co\.kr\/Item\?goodscode=\d+|mkt\.shopping\.naver\.com\/link\/[a-f0-9]+)$/.test(url))throw Error('판매처 확인')
   const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;')
   return '<article data-price="'+Number(price)+'"><small>'+safe(seller)+' · '+safe(source)+' · '+safe(checkedAt)+' KST 확인</small><h3>'+safe(title)+'</h3><b>'+Number(price).toLocaleString('ko-KR')+'원</b><p>'+safe(shipping)+'</p><p>'+safe(disclosure||'구매 시 다른 사람에게 혜택이 제공될 수 있습니다.')+'</p><a class="go" target="_blank" rel="nofollow noopener noreferrer" href="'+url+'">판매처 보기 ↗</a></article>'
 }).join('')
 const more='<section id="stores"><h2>다른 판매처에서 찾은 상품</h2><p class="notice">구매 전 옵션과 쿠폰, 배송비를 확인하세요. 가격과 조건은 바뀔 수 있습니다. 할인율 필터는 쿠팡 상품에만 적용됩니다.</p><div id="others">'+links+'</div></section>'
 save('views.js',fs.readFileSync('journal/views.js'))
 save('views.css',fs.readFileSync('journal/views.css'))
 save('index.html',fs.readFileSync(out+'index.html','utf8')
   .replace('</head>','<link rel="stylesheet" href="/views.css"><script defer src="/views.js"></script></head>')
   .replace('생수, 세제, 키친타올 검색','상품명 또는 판매처 검색')
   .replace('생활용품 가격표','쿠팡 가격표')
   .replace('<div id="filters"','<div id="modes" role="group" aria-label="상품 보기"><button data-mode="grid" aria-pressed="true">카드</button><button data-mode="list">목록</button><button data-mode="compact">간단히</button></div><div id="filters"')
   .replace('<section class="resources">',more+'<section class="resources">'))
}
