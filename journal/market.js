'use strict'
function selectPage(rows,store,query,sort,page){
  const clean=s=>s.toLowerCase().replace(/키친타월/g,'키친타올').replace(/\s+/g,'')
  const words=query.trim().split(/\s+/).map(clean)
  const items=rows.filter(r=>(store==='hot'?r.rate>=40:r.store===store)&&words.every(w=>r.text.includes(w)))
    .sort((a,b)=>sort==='price'?a.price-b.price:sort==='date'?b.time.localeCompare(a.time):b[sort]-a[sort])
  const pages=Math.max(1,Math.ceil(items.length/10))
  page=Math.min(pages,Math.max(1,page))
  return {page,pages,total:items.length,visible:items.slice((page-1)*10,page*10)}
}
if(typeof module!=='undefined')module.exports=selectPage
else {
  const $=id=>document.getElementById(id)
  const names=new Map([['hot','핫딜'],['coupang','쿠팡'],['naver','네이버'],['other','기타 판매처']])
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
    $('results').textContent=r.total?'':$('search').value.trim()?'검색 결과가 없습니다.':store==='hot'?'현재 40% 이상 할인 상품이 없습니다. 판매처별 탭에서 다른 할인을 확인하세요.':'현재 할인 기준을 충족한 상품이 없습니다.'
    $('pager').hidden=r.pages<=1
    $('position').textContent=page+' / '+r.pages
    $('prev').disabled=page===1
    $('next').disabled=page===r.pages
  }
  function route(){
    const key=location.hash.slice(1)
    if(key==='products'&&store)return
    store=names.has(key)?key:'hot'
    for(const a of document.querySelectorAll('header nav a')){
      if(a.pathname==='/'&&(a.hash.slice(1)||'hot')===store)a.setAttribute('aria-current','page')
      else a.removeAttribute('aria-current')
    }
    $('title').textContent=names.get(store)
    document.title=names.get(store)+' | 혼살랩'
    $('rule').textContent='최근 3주 평균보다 '+(store==='hot'?40:10)+'% 이상 저렴한 상품'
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
  window.addEventListener('hashchange',route)
  route()
}
