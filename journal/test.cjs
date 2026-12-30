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

const qualifies=require('./views.cjs').meetsPriceRule
const sample={normalPrice:100000,price:90000,priceBasis:'동일 옵션 최근 3주 평균'}
a(qualifies(sample))
for(const change of [{price:90001},{price:0},{priceBasis:'3주 미확인'},{priceBasis:''},{normalPrice:null},{normalPrice:'100000'}])a(!qualifies({...sample,...change}))
const storefront=JSON.parse(fs.readFileSync(root+'/deals.json'))
a([...storefront.deals,...storefront.external].every(qualifies))
const home=fs.readFileSync(root+'/index.html','utf8')
for(const x of storefront.external.filter(x=>!x.stock||x.stock==='판매 중'))a(home.includes('최근 3주 평균 '+x.normalPrice.toLocaleString('ko-KR')+'원 대비 '))
// 가격이 오르면 tools/coupang-scan/guard.cjs 가 이 번호로 찾아 바로 내린다
const linked=storefront.deals.filter(d=>/coupang\.com/.test(d.url))
for(const d of linked)a.match(String(d.itemId),/^\d+-\d+$/,d.id+': deals.json에 itemId(쿠팡 상품번호-옵션번호)를 넣어야 자동 가격 점검이 됩니다')
a.equal(new Set(linked.map(d=>d.itemId)).size,linked.length,'같은 쿠팡 상품이 두 번 올라가 있습니다')
console.log('All-store discount and evidence checks OK')

const pick=require('./market.js')
const make=(i,store='other',rate=10+i)=>({store,rate,price:100-i,text:'sample'+i})
const examples=Array.from({length:21},(_,i)=>make(i))
const parts=[1,2,3].map(p=>pick(examples,'other','','rate',p).visible)
a.deepEqual(parts.map(x=>x.length),[10,10,1])
a.equal(new Set(parts.flat()).size,21)
a.equal(pick(examples,'other','sample20','price',3).page,1)
a.equal(pick(examples,'other','','price',1).visible[0].price,80)
const mixed=[make(0,'naver',39.999),make(1,'coupang',40),make(2,'other',45)]
a.deepEqual(pick(mixed,'hot','','rate',1).visible,[mixed[2],mixed[1]])
for(const x of mixed)a.deepEqual(pick(mixed,x.store,'','rate',1).visible,[x])
const spread=[40,39.999,30,29.999,20,19.999,10,9.999].map((r,i)=>make(i,'naver',r))
for(const [key,want] of [['hot',[40]],['30',[39.999,30]],['20',[29.999,20]],['10',[19.999,10]]])a.deepEqual(pick(spread,key,'','rate',1).visible.map(x=>x.rate),want,key)
const shown=[...home.matchAll(/data-rate="([\d.]+)"/g)].map(m=>+m[1])
const counts=[...home.matchAll(/<a href="\/#(all|hot|30|20|10)"[^>]*>[^<]*<small>(\d+)개/g)].map(m=>+m[2])
a.deepEqual(counts,[[10,Infinity],[40,Infinity],[30,40],[20,30],[10,20]].map(([lo,hi])=>shown.filter(r=>r>=lo&&r<hi).length))
a(!/생활 가이드|가격 기록|단가 계산기|views\.js|home\.js/.test(home))
a(home.includes('market.js?v='))
a.equal((home.split('<template')[0].match(/<article data-store=/g)||[]).length,Math.min(10,[...storefront.deals,...storefront.external].filter(x=>!x.stock||x.stock==='판매 중').length),'첫 화면은 할인 상품을 할인율 순으로 10개까지 보인다')
console.log('Market navigation, search, thresholds and 10/10/1 pagination OK')

const extOffer=require('./market.cjs').externalOffer
const refOffer={...sample,priceBasis:'쿠팡 동일 옵션 최근 3주 평균',seller:'네이버',comparison:{source:'coupang',ownHistoryAvailable:false,itemId:'123-456',average:100000,sellerSpec:'AB-12 2L 1대',coupangSpec:'AB-12 2L 1대'}}
a.equal(extOffer(sample),sample)
a(extOffer(refOffer).conditions.includes('쿠팡 최근 3주 평균 100,000원'))
a.equal(extOffer(refOffer).seller,'네이버')
a.throws(()=>extOffer({...refOffer,comparison:null}))
a.throws(()=>extOffer({...refOffer,price:90001}))
for(const change of [{ownHistoryAvailable:true},{source:'list'},{average:120000},{itemId:''},{coupangSpec:'AB-13 2L 1대'}])
  a.throws(()=>extOffer({...refOffer,comparison:{...refOffer.comparison,...change}}))
console.log('Coupang fallback, appliance match and source labels OK')

const across=pick.combinedMarket(pick)
const offers=[...mixed,make(7,'other',9.999),make(8,'naver',10)]
a.equal(across(offers,'all','','rate',1).total,4)
a.equal(across(offers,'all','sample8','price',1).total,1)
a.equal(across(offers,'hot','','rate',1).total,2)
a.equal(across(examples,'all','','price',3).visible.length,1)
a.equal(offers[0].store,'naver')
console.log('Combined search, minimum discount, hot scope, pagination OK')

const stale=require('./stale.js'),noon=Date.parse('2026-12-22T12:00:00+09:00')
for(const [t,want] of [['2026-12-21 12:01 KST',false],['2026-12-21 12:00 KST',true],['2026.12.22 11:00',false],['',true],['어제',true]])a.equal(stale(t,noon),want,t)
for(const f of ['index.html',...fs.readdirSync(root+'/pick').map(x=>'pick/'+x+'/index.html')])a.equal((fs.readFileSync(root+'/'+f,'utf8').match(/src="\/stale\.js\?v=/g)||[]).length,1,f)
console.log('Stale price notice on home and collections OK')

const tube=fs.readFileSync(root+'/youtube/index.html','utf8'),tagged=(storefront.youtube||[]).map(v=>v.url)
for(const [,u] of tube.matchAll(/href="(https:\/\/link\.coupang\.com[^"]*)"/g))a(tagged.includes(u),'유튜브 손님 쪽에는 유튜브 이름표를 단 링크만 쓴다')
a(tube.includes('name="robots" content="noindex"')&&!fs.readFileSync(root+'/sitemap.xml','utf8').includes('/youtube/'))
const tubeCard=(v,d)=>require('./youtube.cjs').card({id:'a'.repeat(11),title:'t',at:'2026-12-21',item:'1-2',url:'https://link.coupang.com/a/x',...v},[{itemId:'1-2',price:90,normalPrice:100,checkedAt:'2026-12-28 01:14 KST',...d}])
a(tubeCard({},{}).includes('class="go"'))
for(const [v,d] of [[{url:''},{}],[{},{stock:'품절'}],[{item:'3-4'},{}]])a(!tubeCard(v,d).includes('class="go"'))
for(const f of files)a(fs.readFileSync(root+'/'+f,'utf8').includes('property="og:image"'),f)
console.log('YouTube page links and share previews OK')
// 쿠팡 파트너스 최종 승인 반려(2026-12-29): 쿠팡 링크가 실린 쪽과 첫 화면은 본문 맨 처음이 대가성 문구여야 한다
for(const f of files){
 const html=fs.readFileSync(root+'/'+f,'utf8'),need=f==='index.html'||/link\.coupang\.com|coupa\.ng/.test(html)
 a.equal(/<body[^>]*><p id="adtop"[^>]*font:700 17px[^>]*>.*?쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다\.<\/p>/.test(html),need,f)
}
console.log('Disclosure at the very top of every page with Coupang links OK')
