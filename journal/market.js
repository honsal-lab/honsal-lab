'use strict'
// 할인율 구간. 40% 이상은 hot 하나로 보고, 나머지는 반올림하지 않은 할인율로 나눈다.
const RATES={all:[10,Infinity],hot:[40,Infinity],30:[30,40],20:[20,30],10:[10,20]}
function selectPage(rows,store,query,sort,page){
  const clean=s=>s.toLowerCase().replace(/키친타월/g,'키친타올').replace(/\s+/g,'')
  const words=query.trim().split(/\s+/).map(clean)
  const items=rows.filter(r=>(RATES[store]?r.rate>=RATES[store][0]&&r.rate<RATES[store][1]:r.store===store)&&words.every(w=>r.text.includes(w)))
    .sort((a,b)=>sort==='price'?a.price-b.price:sort==='date'?b.time.localeCompare(a.time):b[sort]-a[sort])
  const pages=Math.max(1,Math.ceil(items.length/10))
  page=Math.min(pages,Math.max(1,page))
  return {page,pages,total:items.length,visible:items.slice((page-1)*10,page*10)}
}
if(typeof module!=='undefined')module.exports=selectPage
else {
  const $=id=>document.getElementById(id)
  const names=new Map([['all','할인 상품'],['hot','핫딜'],['coupang','쿠팡'],['naver','네이버'],['other','기타 판매처'],['30','30%대 할인'],['20','20%대 할인'],['10','10%대 할인']])
  const rows=[...$('deals').children,...$('rest').content.children].map(el=>{
    const {price,store,save,rate,time}=el.dataset
    return {el,price:+price,store,save:+save,rate:+rate,time:time.replace(/\./g,'-'),text:el.textContent.toLowerCase().replace(/키친타월/g,'키친타올').replace(/\s+/g,'')}
  })
  const first=document.title
  let store,page,pending
  function render(index=1){
    clearTimeout(pending)
    const r=selectPage(rows,store,$('search').value,$('sort').value,index)
    page=r.page
    $('count').textContent=r.total+'개'
    $('deals').replaceChildren(...r.visible.map(x=>x.el))
    $('results').textContent=r.total?'':$('search').value.trim()?'검색 결과가 없습니다.':RATES[store]?'현재 '+(store==='all'?'':store==='hot'?'40% 이상 ':store+'%대 ')+'할인 상품이 없습니다. 다른 할인율을 눌러 보세요.':'현재 할인 기준을 충족한 상품이 없습니다.'
    $('pager').hidden=r.pages<=1
    $('position').textContent=page+' / '+r.pages
    $('prev').disabled=page===1
    $('next').disabled=page===r.pages
  }
  function markRate(key){
    for(const a of document.querySelectorAll('#rates a')){
      if(a.hash.slice(1)===key)a.setAttribute('aria-current','true')
      else a.removeAttribute('aria-current')
    }
  }
  function route(){
    const key=location.hash.slice(1)
    if(key==='products'&&store)return
    store=names.has(key)?key:'all'
    for(const a of document.querySelectorAll('header nav a')){
      if(a.pathname==='/'&&(a.hash.slice(1)||'all')===store)a.setAttribute('aria-current','page')
      else a.removeAttribute('aria-current')
    }
    markRate(store)
    $('title').textContent=names.get(store)
    document.title=store==='all'?first:names.get(store)+' | 혼살랩'
    $('rule').textContent='최근 3주 평균보다 '+(RATES[store]&&store!=='hot'&&store!=='all'?RATES[store].join('% 이상 ')+'% 미만':(store==='hot'?40:10)+'% 이상')+' 저렴한 상품'
    if(store!=='all')$('search').value='' // 전체로 넓힐 때는 찾던 말을 남긴다
    render()
  }
  for(const b of document.querySelectorAll('#switch button'))b.onclick=()=>{
    document.body.dataset.mode=b.dataset.mode
    for(const x of b.parentElement.children)x.setAttribute('aria-pressed',String(x===b))
  }
  function move(index){render(index);$('products').scrollIntoView()}
  $('next').onclick=()=>move(page+1)
  $('prev').onclick=()=>move(page-1)
  $('sort').onchange=()=>render()
  // 글자마다 다시 그리지 않고 잠깐 멈췄을 때 찾는다. 한글을 조합하는 동안은 기다린다
  const search=()=>{clearTimeout(pending);pending=setTimeout(render,150)}
  $('search').oninput=e=>{clearTimeout(pending);if(!e.isComposing)search()}
  $('search').addEventListener('compositionend',search)
  $('find').onclick=()=>move(1)
  $('search').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)move(1)}
  // 같은 구간을 다시 눌러도 검색을 지우고 그 구간으로 돌아온다
  for(const a of document.querySelectorAll('#rates a'))a.onclick=()=>setTimeout(route)
  window.addEventListener('hashchange',route)
  route()
}
// Use the existing renderer and its original card nodes for combined search.
function combinedMarket(select) {
  const cache = new WeakMap()
  return (rows, store, ...args) => {
    if (store !== 'all') return select(rows, store, ...args)
    if (!cache.has(rows)) cache.set(rows, rows.filter(x => x.rate >= 10)
      .map(x => ({...x, store:'all'})))
    return select(cache.get(rows), 'all', ...args)
  }
}
if (typeof module !== 'undefined') module.exports.combinedMarket = combinedMarket
