'use strict'
const fs=require('node:fs'),cp=require('node:child_process'),assert=require('node:assert/strict')
const guides=require('./guides.json'), archive=require('./archive.json')
const base='https://honsal-lab.pages.dev', repo='https://github.com/honsal-lab/honsal-lab'
const out='cf-dist/'
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const pages=['/']
function save(file,data){
 assert(/^[\w./-]+$/.test(file)&&!file.includes('..'))
 fs.mkdirSync(out+require('path').dirname(file),{recursive:true})
 fs.writeFileSync(out+file,data)
}
function copy(file,dest=file){
 const s=fs.lstatSync(file)
 assert(s.isFile()&&s.size<25*1024*1024)
 save(dest,fs.readFileSync(file))
}
for(const f of ['app.js','style.css','deals.json'])copy(f)
for(const f of ['ui.js','lab.css'])copy('journal/'+f,f)
assert(fs.lstatSync('img').isDirectory())
for(const f of fs.readdirSync('img'))if(/^[\w.-]+\.(jpe?g|png|webp|avif)$/i.test(f))copy('img/'+f)
const data=JSON.parse(fs.readFileSync('deals.json','utf8'))
const pub=process.env.ADSENSE_CLIENT||'',slot=process.env.ADSENSE_ARTICLE_SLOT||''
if(pub&&!/^ca-pub-\d{16}$/.test(pub))throw Error('Invalid publisher')
const ads=pub&&/^\d{10}$/.test(slot)&&process.env.ADSENSE_APPROVED==='yes'&&process.env.CMP_READY==='yes'
// search.json: 구글 서치 콘솔과 네이버 서치어드바이저가 준 확인 글자. 비어 있으면 넣지 않는다
const owner=require('./search.json')
const verify=(pub?'<meta name="google-adsense-account" content="'+pub+'">':'')+(owner.google?'<meta name="google-site-verification" content="'+esc(owner.google)+'">':'')+(owner.naver?'<meta name="naver-site-verification" content="'+esc(owner.naver)+'">':'')
if(pub)save('ads.txt','google.com, '+pub.slice(3)+', DIRECT, f08c47fec0942fa0\n')
const ad=ads?'<aside aria-label="광고"><small>광고</small><script async crossorigin="anonymous" src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+pub+'"></script><ins class="adsbygoogle" style="display:block" data-ad-client="'+pub+'" data-ad-slot="'+slot+'" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({});</script></aside>':''
const links=[['/','핫딜'],['/blog/','생활 가이드'],['/price/','가격 기록'],['/calc/','단가 계산기']]
function nav(path){
 return '<nav class="labnav" aria-label="주요 메뉴"><div class="wrap toolsline" style="margin:0 auto;gap:0 18px">'+links.map(([u,n])=>'<a href="'+u+'"'+(u===path?' aria-current="page"':'')+'>'+n+'</a>').join('')+'</div></nav>'
}
const foot='<nav aria-label="사이트 정보" class="wrap labfoot"><b>혼살랩</b><a href="/about/">운영 원칙 · 문의</a><a href="/privacy/">개인정보처리방침</a><a href="/blog/">생활 가이드</a></nav>'
const css='<link rel="stylesheet" href="/lab.css">'+verify
const home=fs.readFileSync('index.html','utf8')
assert(home.includes('</header>')&&home.includes('</main>')&&home.includes('</head>'))
save('index.html',home.replace('</head>',css+'<link rel="canonical" href="'+base+'/"></head>').replace('</header>','</header>'+nav('/')).replace('</main>','<section class="pick"><strong>생활 가이드</strong><a href="/blog/delivery/">무료배송까지 3천 원, 더 담을까?</a><a href="/blog/towel/">키친타월 가격 비교</a><a href="/blog/">전체 보기 →</a></section></main>'+foot))
function page(path,title,desc,body,article=false){
 pages.push(path)
 save(path.slice(1)+'index.html','<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+' | 혼살랩</title><meta name="description" content="'+esc(desc)+'"><link rel="canonical" href="'+base+path+'"><link rel="stylesheet" href="/style.css">'+css+'<script defer src="/ui.js"></script></head><body><a class="skip-link" href="#main">본문으로 이동</a><header class="site-header"><div class="wrap header-inner"><a class="brand" href="/"><span aria-hidden="true">🔥</span><b>혼살랩</b></a><span>1인 가구 생활 연구소</span></div></header>'+nav(article?'/blog/':path)+'<main id="main" class="wrap paper '+(article?'article':'')+'">'+body+'</main>'+foot+'</body></html>')
}
function intro(k,t,s){return '<p class="kicker">'+k+'</p><h1>'+esc(t)+'</h1><p>'+esc(s)+'</p>'}
const categories=[...new Set(guides.map(g=>g[1]))]
page('/blog/','생활 가이드','자취 꿀팁, 생활용품 비교와 생활비 절약법',intro('혼살랩 블로그','생활 가이드','혼자 사는 집에 알맞은 양과 가격을 찾아보세요.')+
 '<div class="toolsline"><select id="filter" aria-label="글 분류"><option value="">전체 글</option>'+categories.map(c=>'<option>'+esc(c)+'</option>').join('')+'</select><input type="search" id="term" placeholder="제목 · 소개 검색" aria-label="가이드 검색"><span id="found" role="status">'+guides.length+'편</span></div>'+
 guides.map(([id,cat,t,lead])=>'<a class="post" data-cat="'+esc(cat)+'" href="/blog/'+id+'/"><small>'+esc(cat)+'</small><strong>'+esc(t)+'</strong><span>'+esc(lead)+'</span></a>').join(''))
for(const [i,[id,cat,t,lead,...blocks]] of guides.entries()){
 assert(/^[a-z-]+$/.test(id)&&blocks.length%2===0)
 const next=guides[(i+1)%guides.length]
 page('/blog/'+id+'/',t,lead,'<article><p class="kicker">'+esc(cat)+' · 혼살랩 편집팀</p><h1>'+esc(t)+'</h1><p class="lead">'+esc(lead)+'</p>'+
 blocks.map((b,j)=>j%2?'<p>'+esc(b)+'</p>':'<h2>'+esc(b)+'</h2>').join('')+
 '<p><small>AI 작성 지원 · '+(id==='towel'?'혼살랩 가격 기록 기준':'계산과 치수는 설명용 예시')+'</small></p></article>'+ad+
 '<div class="pick"><a href="/calc/">단가 직접 비교하기</a><a href="/blog/'+next[0]+'/">다음 글 · '+esc(next[2])+'</a></div>',true)
}
function box(name,values){
 return '<fieldset><legend>상품 '+name+'</legend>'+['할인 적용가 (원)','배송비 (원)','묶음 수량','한 개당 양'].map((s,i)=>'<label>'+s+(i===3?' (<span>매</span>)':'')+'<input required type="number" min="'+[1,0,1,0.001][i]+'" max="1000000000" step="'+(i===3?'0.001':'1')+'" value="'+values[i]+'"></label>').join('')+'<output></output></fieldset>'
}
page('/calc/','단가 계산기','배송비 포함 가격과 묶음 수량을 비교하세요.',intro('생활용품 비교','단가 계산기','키친타월 두 묶음의 예시입니다. 가격과 용량을 바꾸면 결과가 바로 계산됩니다.')+
 '<form id="calc"><label>비교 단위 <select id="unit"><option value="100|매">100매</option><option value="100|g">100g</option><option value="100|mL">100mL</option><option value="1|개">1개</option><option value="1|회">1회</option></select></label><div class="pair">'+box('A',[4550,0,6,150])+box('B',[10680,0,12,250])+'</div><p id="verdict" role="status"></p><button type="reset">예시로 초기화</button></form><h2>어떻게 계산하나요?</h2><p>배송비를 더한 총액을 전체 용량으로 나누고 비교 단위를 곱합니다. 2L 두 병이라면 100mL를 선택한 뒤 묶음 수량에 2, 한 개당 양에 2000을 입력하세요. 낱개 가격은 1개를 선택하고 한 개당 양을 1로 두세요.</p><a class="link" href="/blog/towel/">실제로 쓰는 장수까지 비교하기 →</a>')

const snapshots=[]
function git(...args){return cp.execFileSync('git',args,{encoding:'utf8',timeout:12000,stdio:['ignore','pipe','ignore']})}
try{
 if(git('rev-parse','--is-shallow-repository').trim()==='true'&&process.env.CF_PAGES==='1'){
  try{git('fetch','--depth=120','origin','main')}catch{console.warn('History limited to local commits')}
 }
 const commits=git('log','-60','--format=%H','--','deals.json').trim().split('\n').reverse()
 for(const h of commits)if(/^[a-f0-9]{40}$/.test(h)){
  try{snapshots.push(JSON.parse(git('show',h+':deals.json')))}catch{}
 }
}catch{console.warn('Git history unavailable')}
snapshots.push(data)
const items=archive.map(a=>({...a,title:'종료 · '+a.title,basis:'특가와 종료 후 재확인 가격입니다. 현재 판매 가격은 판매처에서 확인하세요.'}))
for(const d of data.deals){
 const points=new Map()
 for(const snap of snapshots){
  const match=snap.deals?.find(x=>x.id===d.id&&x.title===d.title)
  if(match&&Number.isFinite(match.price)&&match.price>0&&(match.checkedAt||snap.updatedAt))points.set(match.checkedAt||snap.updatedAt,match.price)
 }
 if(points.size)items.push({title:'등록 · '+d.title,points:[...points].slice(-30),basis:d.priceBasis})
}
page('/price/','가격 기록','할인 중과 종료 후의 실제 확인 가격을 비교합니다.',intro('혼살랩 관찰 노트','상품별 가격 기록','막대 길이는 선택한 상품의 최고 관측가를 기준으로 합니다. 기록 사이의 가격은 추정하지 않습니다.')+
 '<label for="product">상품 선택</label><select id="product">'+items.map(x=>'<option>'+esc(x.title)+'</option>').join('')+'</select><div class="chartbox" aria-live="polite"><div id="chart"></div><p id="change"></p><small id="basis"></small></div><script type="application/json" id="series">'+JSON.stringify(items).replaceAll('<','\\u003c')+'</script><h2>어떤 가격을 기록하나요?</h2><p>등록 상품은 같은 상품 ID와 이름으로 확인한 가격 중 최근 30건까지 표시합니다. 평소가는 할인율 계산에 쓰는 참고값으로 그래프에서 제외합니다. 가격은 한국 시각 기준이며 옵션과 쿠폰에 따라 달라질 수 있습니다.</p><p>종료 상품 6종의 출처는 2026년 12월 15일 <a class="link" href="'+repo+'/commit/63cc9b1fa0e711fcb3ff837213792741f8e5731b">특가 등록</a>과 <a class="link" href="'+repo+'/commit/ed674fbd30441c1217683f5f907e190012db8a03">종료 확인 기록</a>입니다.</p>')
page('/about/','운영 원칙과 문의','가격 확인 방법, 광고 표시와 정정 요청',intro('혼살랩 소개','운영 원칙과 문의','혼살랩은 혼자 사는 사람에게 필요한 상품의 가격과 생활 정보를 정리합니다.')+
 '<h2>가격과 글을 확인하는 방법</h2><p>상품 옵션, 배송 조건, 확인 시각을 가격과 함께 표시합니다. 할인율은 평소가와 확인 가격의 차이를 평소가로 나눠 계산합니다. 평소가 출처와 기간은 카드별로 확인하세요. 생활 가이드에는 AI의 작성 도움을 활용하며 직접 사용하지 않은 상품의 체험 후기를 꾸며 쓰지 않습니다.</p><h2>수익과 제휴</h2><p>쿠팡 파트너스, 캐치셀 등 제휴 링크를 통해 구매하면 혼살랩이 수수료를 받을 수 있습니다. 상품 결제·배송·환불은 해당 판매처에서 처리합니다.</p><h2>오류 제보 및 문의</h2><p>상품명이나 글 제목, 틀린 내용, 확인 시각을 적어 주세요. GitHub 로그인 후 남기는 공개 게시물입니다. 이름, 전화번호, 주문번호, 결제 정보는 올리지 마세요.</p><a class="link" href="'+repo+'/issues/new">공개 문의 남기기 ↗</a>')
page('/privacy/','개인정보처리방침','사이트 이용, 제휴 링크 및 개인정보 문의 안내',intro('혼살랩 · 홈페이지','개인정보처리방침','시행일 2026년 12월 15일 · 고친 날 2026년 12월 28일')+
 '<h2>방문과 계산</h2><p>사이트에는 회원 가입이나 결제 양식이 없습니다. 단가 계산과 가이드 검색은 브라우저에서 처리하며 입력값을 혼살랩 서버로 보내거나 저장하지 않습니다. 사이트 제공과 보안을 위해 호스팅 업체 Cloudflare가 IP 주소, 접속 시각, 요청 URL 및 브라우저 정보를 처리할 수 있습니다. 보관 기준은 <a class="link" href="https://www.cloudflare.com/privacypolicy/">Cloudflare 개인정보처리방침</a>에서 확인하세요.</p><h2>방문 수 세기</h2><p>어떤 글이 도움이 되는지 알아보려고 방문 수를 셀 때는 Cloudflare Web Analytics를 씁니다. 본 쪽, 들어온 주소, 나라, 브라우저와 기기 종류, 화면이 뜨는 데 걸린 시간을 모아 숫자로만 봅니다. 쿠키나 브라우저 저장 공간을 쓰지 않으며, IP 주소로 누구인지 알아내지 않습니다. <a class="link" href="https://www.cloudflare.com/web-analytics/">Cloudflare 안내</a></p><h2>외부 링크와 광고</h2><p>판매처나 제휴 링크를 열면 해당 사업자가 유입과 구매 기여도 확인을 위해 쿠키 또는 링크 식별자를 사용할 수 있습니다. 외부 서비스에는 각 사업자의 개인정보처리방침이 적용됩니다.</p><p>'+(ads?'Google 광고를 사용합니다.':'현재 Google 광고를 게재하지 않습니다.')+' Google 광고가 제공되는 경우 Google과 광고 파트너가 IP 주소, 쿠키, 웹 비콘과 기기 식별자를 이용해 광고를 선택하고 성과를 측정하거나 부정 사용을 방지할 수 있습니다. 브라우저에서 쿠키를 차단하거나 삭제할 수 있습니다. <a class="link" href="https://policies.google.com/technologies/partner-sites?hl=ko">Google 데이터 사용 안내</a> · <a class="link" href="https://myadcenter.google.com/">광고 설정</a></p><h2>문의와 삭제 요청</h2><p>공개 문의는 GitHub에서 계정명과 글 내용이 공개되며 삭제될 때까지 남을 수 있습니다. 개인정보를 게시하지 마세요. 게시물 정정·삭제가 필요하면 <a class="link" href="/about/">혼살랩 문의</a>로 해당 글의 위치만 알려 주세요.</p>')
save('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+pages.map(u=>'<url><loc>'+base+u+'</loc></url>').join('')+'</urlset>')
save('robots.txt','User-agent: *\nAllow: /\nSitemap: '+base+'/sitemap.xml\n')
save('404.html','<!doctype html><html lang="ko"><meta charset="utf-8"><title>혼살랩</title><p>페이지를 찾지 못했습니다. <a href="/">혼살랩으로 돌아가기</a></p></html>')
save('_headers','/deals.json\n  Cache-Control: no-cache, must-revalidate\n/*\n  X-Content-Type-Options: nosniff\n')
console.log('Pages',pages.length,'products',data.deals.length,'price series',items.length,'snapshots',snapshots.length,'ads',!!ads)


require('./enhance.cjs')({base,out,save,esc,pages,guides,page,ad,data})

require('./home.cjs')({save,out,verify,data})
// 가이드, 가격 기록, 계산기에서도 캠퍼스 게시판으로 이동할 수 있게 한다.
for(const route of pages) {
  if(route==='/')continue;
  const file=route.slice(1)+'index.html';
  const source=fs.readFileSync(out+file,'utf8');
  save(file,source.replace('<a href="/">핫딜</a>', '<a href="/">가격 비교</a><a href="/contests/">공모전</a>')
    .replace('<span aria-hidden="true">🔥</span>', '<img src="/home-logo.png" width="36" height="36" style="border-radius:11px" alt="">'));
}
require('./views.cjs')({save,out,data})

require('./market.cjs')({save,out,data,pages})
require('./collections.cjs')({out,save})
require('./youtube.cjs')({out,save,data})
require('./share.cjs')({out,save,base})
// 쿠팡 파트너스 최종 승인 반려(2026-12-29): 대가성 문구를 쿠팡 링크가 실린 모든 쪽의 맨 위에 넣는다. 맨 마지막에 부른다
require('./adtop.cjs')({out,save,data})
