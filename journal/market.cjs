'use strict'
const fs=require('node:fs')
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const won=n=>n.toLocaleString('ko-KR')+'원'
function platform(x){
  if(new URL(x.url).protocol!=='https:')throw Error('판매처 URL 확인')
  if(new URL(x.url).hostname==='mkt.shopping.naver.com'||/네이버|naver/i.test(x.seller))return 'naver'
  return 'other'
}
// 만들어 둔 작은 그림이 있으면 그것을 쓴다 (enhance.cjs 와 같은 이름 규칙)
function thumb(image,out){
  if(!fs.existsSync(image))return image
  const file='thumbs/'+require('node:crypto').createHash('sha256').update(fs.readFileSync(image)).digest('hex').slice(0,20)+'.webp'
  return fs.existsSync(out+file)?file:image
}
// 봉·개·100g 하나에 얼마인지. deals.json 의 unit 은 {n:24, name:'봉'} 처럼 전체 수량을 적는다
function perUnit(x){
  if(!x.unit)return ''
  if(!(x.unit.n>1)||!x.unit.name)throw Error('단위 수량 확인: '+x.title)
  return '<p class="unit">'+esc(x.unit.name)+'당 약 '+won(Math.round(x.price/x.unit.n))+'</p>'
}
function row(x,store,out){
  const diff=x.normalPrice-x.price, rate=100*diff/x.normalPrice
  const hot=rate>=40
  const image=/^img\/[\w.-]+\.(?:jpe?g|webp|png|avif)$/i.test(x.image)?'<img loading="lazy" decoding="async" src="/'+esc(thumb(x.image,out))+'" alt="">':''
  const terms=[x.conditions,x.shipping].filter(Boolean).join(' ')
  const facts=[['옵션',x.options?.join(' · ')],['설명',x.summary],['주의사항',x.caution],['가격 근거',x.priceBasis],['출처',x.source],['확인 방법',x.checkedMethod]]
  const disclosure=x.disclosure||(store==='coupang'?'':'구매 시 다른 사람에게 혜택이 제공될 수 있습니다.')
  return '<article data-store="'+store+'" data-rate="'+rate+'" data-price="'+x.price+'" data-save="'+diff+'" data-time="'+esc(x.checkedAt)+'">'+
    '<div class="photo">'+image+'<strong class="'+(hot?'hot':'')+'">'+(hot?'핫딜 ':'')+Math.floor(rate*10)/10+'% ↓</strong></div>'+
    '<div class="inner"><div class="description"><div class="by"><span>'+esc(x.seller)+' · '+esc(x.linkType||(store==='coupang'?'제휴 링크':'판매처 링크'))+'</span><time>'+esc(x.checkedAt)+' 확인</time></div>'+
    '<h3>'+esc(x.title)+'</h3><p class="terms">'+esc(terms)+'</p>'+
    '<details><summary>옵션과 평소가 근거</summary><dl>'+facts.filter(([,v])=>v).map(([k,v])=>'<dt>'+k+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl></details></div>'+
    '<div class="quote"><p class="money"><b>'+won(x.price)+'</b></p>'+perUnit(x)+'<p class="basis">최근 3주 평균 '+won(x.normalPrice)+' 대비 '+won(diff)+' 절약</p>'+
    (disclosure?'<p class="terms">'+esc(disclosure)+'</p>':'')+
    '<a class="go" target="_blank" rel="sponsored nofollow noopener noreferrer" href="'+esc(x.url)+'" aria-label="'+esc(x.title)+' 판매처 새 창">'+esc(x.seller)+'에서 확인 <span>↗</span></a></div></div></article>'
}
module.exports=({save,out,data,pages})=>{
  const read=f=>fs.readFileSync(out+f,'utf8')
  const menu='<a href="/">전체</a><a href="/#hot">핫딜</a><a href="/#coupang">쿠팡</a><a href="/#naver">네이버</a><a href="/#other">기타</a><a href="/contests/">공모전</a>'
  function header(s,current){
    return s.replace(/(<nav[^>]*aria-label="주요 메뉴"[^>]*>(?:<div[^>]*>)?)[\s\S]*?(?=(?:<\/div>)?<\/nav>)/,(m,prefix)=>prefix+menu.replace('href="'+current+'"','href="'+current+'" aria-current="page"'))
      .replaceAll('<a href="/blog/">생활 가이드</a>','').replace(/<link rel="alternate"[^>]*feed.xml[^>]*>/g,'')
  }
  for(const path of new Set([...pages,'/contests/'])){
    if(path==='/')continue
    const file=path.slice(1)+'index.html'
    save(file,header(read(file),path))
  }
  const rows=[...data.deals.map(x=>[x,'coupang']),...data.external.map(x=>[x,platform(x)])]
    .filter(([x])=>!x.stock||x.stock==='판매 중')
    .sort(([a],[b])=>a.price/a.normalPrice-b.price/b.normalPrice)
  const cards=rows.map(([x,s])=>row(x,s,out))
  const n=Math.min(10,rows.length)
  const rates=rows.map(([x])=>100*(x.normalPrice-x.price)/x.normalPrice)
  const bands=[['all','전체',10,Infinity],['hot','40% 이상',40,Infinity],['30','30%대',30,40],['20','20%대',20,30],['10','10%대',10,20]]
    .map(([key,name,min,max],i)=>'<a href="/#'+key+'"'+(i?'':' aria-current="true"')+'>'+name+' <small>'+rates.filter(r=>r>=min&&r<max).length+'개</small></a>').join('')
  const file=f=>fs.readFileSync('journal/'+f,'utf8')
  const asset=name=>{
    const source=file(name)
    save(name,source)
    return '/'+name+'?v='+require('node:crypto').createHash('sha256').update(source).digest('hex').slice(0,12)
  }
  const home=header(read('index.html'),'/')
    .replace(/<link rel="stylesheet" href="\/views.css">.*?<\/script>/,'')
    .replace(/<script defer src="\/home.js[^"]*"><\/script>/,'<link rel="stylesheet" href="'+asset('market.css')+'"><script defer src="'+asset('stale.js')+'"></script><script defer src="'+asset('market.js')+'"></script>')
    .replace(/<section class="hero">[\s\S]*?<\/section>/,
      '<section class="bar"><div><h1 id="title">할인 상품</h1><p id="rule">최근 3주 평균보다 10% 이상 저렴한 상품</p></div><div class="lookup" role="search"><input id="search" type="search" placeholder="상품명 또는 판매처 검색" aria-label="현재 목록 검색"><button id="find">검색</button></div><img src="/basket.svg" alt=""></section>')
    .replace(/<div class="heading">[\s\S]*?(<select id="sort"[\s\S]*?<\/select>)[\s\S]*?<\/main>/,
      '<nav id="rates" aria-label="할인율별로 보기">'+bands+'</nav><div class="heading"><h2 id="listing">상품 <span id="count" role="status">'+rows.length+'개</span></h2><div id="controls">$1<div id="switch"><button data-mode="list" aria-pressed="true">가로 목록</button><button data-mode="grid" aria-pressed="false">카드</button></div></div></div>'+
      '<p class="notice">'+esc(data.disclosure)+' 가격과 배송 조건은 판매처에서 다시 확인하세요.</p>'+
      '<div id="results" role="status"></div><div id="deals">'+cards.slice(0,n).join('')+'</div><template id="rest">'+cards.slice(n).join('')+'</template>'+
      '<div id="pager" aria-label="페이지 이동"><button id="prev">이전</button><span id="position"></span><button id="next">다음</button></div></section></main>')
    .replace(/<template id="item">[\s\S]*?<\/template>/,'')
    .replace('<body>','<body data-mode="list">')
  save('index.html',home)
}

function externalOffer(x){
  const ref=x.comparison
  if(!ref){
    if(/쿠팡|로우차트|coupang|lowchart/i.test(x.priceBasis))throw Error('쿠팡 비교 근거 누락')
    return x
  }
  if(ref.source!=='coupang'||ref.ownHistoryAvailable!==false||
     !/^\d+-\d+$/.test(String(ref.itemId))||ref.average!==x.normalPrice||
     typeof ref.sellerSpec!=='string'||!ref.sellerSpec.trim()||ref.sellerSpec!==ref.coupangSpec||
     !/쿠팡/.test(x.priceBasis)||!require('./views.cjs').meetsPriceRule(x))
    throw Error('쿠팡 비교 근거 또는 동일 규격·수량 확인 필요')
  return {...x,conditions:['쿠팡 최근 3주 평균 '+won(ref.average)+' 대비 가격입니다. 이 판매처의 자체 가격 이력은 확인되지 않았습니다.',x.conditions].filter(Boolean).join(' '),
    priceBasis:x.priceBasis+' · '+ref.sellerSpec+' · 로우차트 '+ref.itemId}
}
const renderMarket=module.exports
module.exports=ctx=>renderMarket({...ctx,data:{...ctx.data,external:ctx.data.external.map(externalOffer)}})
module.exports.externalOffer=externalOffer

