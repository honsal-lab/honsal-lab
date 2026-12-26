'use strict'
// 할인율 구간. 40% 이상은 hot 하나로 보고, 나머지는 반올림하지 않은 할인율로 나눈다.
const RATES={hot:[40,Infinity],30:[30,40],20:[20,30],10:[10,20]}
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
  const names=new Map([['hot','핫딜'],['coupang','쿠팡'],['naver','네이버'],['other','기타 판매처'],['30','30%대 할인'],['20','20%대 할인'],['10','10%대 할인']])
  const rows=[...$('deals').children,...$('rest').content.children].map(el=>{
    const {price,store,save,rate,time}=el.dataset
    return {el,price:+price,store,save:+save,rate:+rate,time:time.replace(/\./g,'-'),text:el.textContent.toLowerCase().replace(/키친타월/g,'키친타올').replace(/\s+/g,'')}
  })
  let store,page
  function render(index=1){
    const r=selectPage(rows,store,$('search').value,$('sort').value,index)
    page=r.page
    $('count').textContent=r.total+'개'
    $('deals').replaceChildren(...r.visible.map(x=>x.el))
    $('results').textContent=r.total?'':$('search').value.trim()?'검색 결과가 없습니다.':RATES[store]?'현재 '+(store==='hot'?'40% 이상':store+'%대')+' 할인 상품이 없습니다. 다른 할인율을 눌러 보세요.':'현재 할인 기준을 충족한 상품이 없습니다.'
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
    store=names.has(key)?key:'hot'
    for(const a of document.querySelectorAll('header nav a')){
      if(a.pathname==='/'&&(a.hash.slice(1)||'hot')===store)a.setAttribute('aria-current','page')
      else a.removeAttribute('aria-current')
    }
    markRate(store)
    $('title').textContent=names.get(store)
    document.title=names.get(store)+' | 혼살랩'
    $('rule').textContent='최근 3주 평균보다 '+(RATES[store]&&store!=='hot'?RATES[store].join('% 이상 ')+'% 미만':(store==='hot'?40:10)+'% 이상')+' 저렴한 상품'
    $('search').value=''
    render()
  }
  for(const b of document.querySelectorAll('#switch button'))b.onclick=()=>{
    document.body.dataset.mode=b.dataset.mode
    for(const x of b.parentElement.children)x.setAttribute('aria-pressed',String(x===b))
  }
  function move(index){render(index);$('products').scrollIntoView()}
  $('next').onclick=()=>move(page+1)
  $('prev').onclick=()=>move(page-1)
  $('sort').onchange=$('search').oninput=()=>render()
  $('find').onclick=()=>move(1)
  $('search').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)move(1)}
  // 전체 보기를 켠 채 같은 구간을 다시 눌러도 그 구간으로 돌아온다
  for(const a of document.querySelectorAll('#rates a'))a.onclick=()=>setTimeout(route)
  window.addEventListener('hashchange',route)
  route()
}
// Temporary product link, separate from price comparisons.
;(() => {
  if (typeof document === 'undefined') return;
  const until = Date.parse('2026-12-22T02:47:00+09:00');
  const hero = document.querySelector('main .bar');
  if (location.pathname !== '/' || !hero || Date.now() >= until) return;
  const box = document.createElement('aside');
  box.style.cssText = 'margin:16px 0;padding:16px 20px;background:#fff;border:1px solid #e5decd;border-radius:16px;line-height:1.6;word-break:keep-all';
  const link = document.createElement('a');
  link.href = 'https://link.coupang.com/a/jFtGgRSfue';
  link.target = '_blank';
  link.rel = 'sponsored noopener noreferrer';
  link.style.cssText = 'font-weight:700;color:#17563e;text-decoration:underline';
  link.textContent = 'FIREBAT F2 미니 PC · 16GB / 512GB 쿠팡에서 보기 ↗';
  const notice = document.createElement('small');
  notice.style.display = 'block';
  notice.textContent = '쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.';
  box.append(link, notice);
  hero.before(box);
  const expire = () => { if (Date.now() >= until) box.remove(); };
  setTimeout(expire, until - Date.now() + 50);
  window.addEventListener('pageshow', expire);
  document.addEventListener('visibilitychange', expire);
})();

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
else {
  const byId = id => document.getElementById(id)
  const field = byId('search'), title = byId('title'), rule = byId('rule')
  const label = document.createElement('label'), all = document.createElement('input')
  all.type = 'checkbox'
  all.autocomplete = 'off'
  label.className = 'all-markets'
  label.append(all, '전체 판매처에서 보기')
  document.querySelector('main .bar').after(label)
  byId('count').setAttribute('role','status')
  const pickMarket = combinedMarket(selectPage)
  let pending, original
  selectPage = (rows,store,...args) => {
    clearTimeout(pending)
    // The original route sets the heading before rendering a new store.
    if (all.checked && title.textContent !== '전체 상품') {
      all.checked = false
      original = null
      switchScope()
    }
    return pickMarket(rows,all.checked ? 'all' : store,...args)
  }
  function switchScope() {
    if (all.checked) {
      original = [title.textContent, rule.textContent, document.title]
      title.textContent = '전체 상품'
      rule.textContent = '최근 3주 평균보다 10% 이상 저렴한 상품'
      document.title = '전체 상품 | 혼살랩'
    } else if (original) {
      ;[title.textContent, rule.textContent, document.title] = original
      original = null
    }
    field.setAttribute('aria-label', all.checked ? '전체 판매처 검색' : '현재 목록 검색')
  }
  all.onchange = () => {
    switchScope()
    if (all.checked) for (const a of document.querySelectorAll('#rates a')) a.removeAttribute('aria-current')
    else byId('rates').querySelector('a[href="/#' + (location.hash.slice(1) || 'hot') + '"]')?.setAttribute('aria-current','true')
    byId('sort').onchange()
  }
  const refresh = field.oninput
  field.oninput = e => {
    clearTimeout(pending)
    if (!e.isComposing) pending = setTimeout(refresh, 150)
  }
  field.addEventListener('compositionend', () => field.oninput({isComposing:false}))
}
