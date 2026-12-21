'use strict';
(() => {
  const $ = s => document.querySelector(s);
  const won = n => n.toLocaleString('ko-KR') + '원';
  const tiers = {all:'전체','40up':'40%↑ 핫딜','30':'30%대','20':'20%대','10':'10%대'};
  const order = ['all','40up','30','20','10'];
  const sort = {
    rate:(a,b)=>b.rate-a.rate, save:(a,b)=>b.diff-a.diff,
    price:(a,b)=>a.price-b.price, date:(a,b)=>b.checkedAt.localeCompare(a.checkedAt)
  };
  const current = () => order.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'all';
  const normalize = s => s.toLowerCase().replace(/키친타월/g,'키친타올').replace(/\s+/g,'');
  let rows = [], tier = current();
  function prepare(d) {
    if (!d || !d.title || !d.checkedAt || d.stock !== '판매 중' ||
        !Number.isSafeInteger(d.price) || !Number.isSafeInteger(d.normalPrice) ||
        d.price <= 0 || d.normalPrice <= d.price || !d.priceBasis ||
        !/^https:\/\//i.test(d.url || '')) return [];
    // 평소 평균가가 명시된 자료만 사용하고, 구간은 반올림 전에 결정한다.
    if (!/평균/.test(d.priceBasis)) return [];
    const diff = d.normalPrice-d.price, rate=diff*100/d.normalPrice;
    if (rate<10) return [];
    return [{...d, diff, rate, bucket:rate>=40?'40up':rate>=30?'30':rate>=20?'20':'10',
      terms:normalize([d.title,d.seller,d.summary,...(d.options || [])].join(' '))}];
  }
  function card(d) {
    const node = $('#item').content.firstElementChild.cloneNode(true);
    const get = s=>node.querySelector(s);
    if (/^img\/[\w.-]+\.(?:png|jpe?g|webp|avif)$/i.test(d.image)) {
      get('img').src=thumbs[d.image] || '/'+d.image;
      get('img').alt=d.imageAlt || d.title;
    } else get('img').remove();
    const badge=get('strong');
    badge.textContent=(d.bucket==='40up'?'핫딜 ':'')+(Math.floor(d.rate*10)/10)+'% ↓';
    badge.classList.toggle('hot',d.bucket==='40up');
    get('.by span').textContent=d.seller+' · '+(d.linkType || '제휴 링크');
    get('time').textContent=d.checkedAt.replace(' KST','')+' 확인';
    get('h3').textContent=d.title;
    get('.money b').textContent=won(d.price);
    get('.money s').textContent='평소 '+won(d.normalPrice);
    get('.saving').textContent='확인 당시 '+won(d.diff)+' 절약';
    const facts = [['구매 조건',d.conditions],['배송',d.shipping],['옵션',d.options?.join(' · ')],
      ['상품 설명',d.summary],['주의사항',d.caution],['평소가 근거',d.priceBasis],
      ['확인 방법',d.checkedMethod],['확인 담당',d.verifiedBy]];
    for(const [key,v] of facts) if(v) {
      const dt=document.createElement('dt'),dd=document.createElement('dd');
      dt.textContent=key;dd.textContent=v;get('dl').append(dt,dd);
    }
    get('.go').href=d.url;
    get('.go').setAttribute('aria-label',d.title+' 판매처에서 현재가 확인 (새 창)');
    return node;
  }
  function render(){
    const words=$('#search').value.trim().split(/\s+/).map(normalize);
    const list=rows.filter(d=>(tier==='all'||tier===d.bucket)&&words.every(w=>d.terms.includes(w)));
    for(const btn of $('#filters').children)btn.setAttribute('aria-pressed',String(btn.dataset.key===tier));
    $('#count').textContent=list.length+'개';
    $('#deals').replaceChildren(...list.sort(sort[$('#sort').value]).map(card));
    $('#results').textContent=list.length?'확인 시점의 가격입니다. 구매 전 판매처에서 쿠폰과 배송 조건을 확인하세요.':'조건에 맞는 상품이 없습니다. ';
    if(!list.length && rows.length){
      const reset=document.createElement('button');
      reset.textContent='전체 보기';reset.onclick=()=>{ $('#search').value='';choose('all');$('#search').focus() };
      $('#results').append(reset);
    }
  }
  function choose(key){
    tier=key;
    history.replaceState(null,'',key==='all'?location.pathname+location.search:'#'+key);
    render();
  }
  const thumbs=/*THUMBNAILS*/{};
  function start(data){
    rows=data.deals.flatMap(prepare);
    if(data.disclosure)$('#disclosure').textContent=data.disclosure;
    for(const key of order){
      const btn=document.createElement('button');
      btn.dataset.key=key;btn.textContent=tiers[key];btn.onclick=()=>choose(key);
      $('#filters').append(btn);
    }
    $('#sort').onchange=render;
    $('#search').oninput=render;
    $('#find').onclick=()=>{render();$('#products').scrollIntoView()};
    $('#search').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('#find').click()};
    window.addEventListener('hashchange',()=>{tier=current();render()});
    render();
  }
  fetch('/deals.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(start)
    .catch(()=>{ $('#results').textContent='가격 정보를 읽지 못했습니다. 새로고침해 주세요.' });
})();

// Temporary product link, separate from price comparisons.
;(() => {
  const until = Date.parse('2026-12-22T02:46:00+09:00');
  const hero = document.querySelector('main .hero');
  if (!hero || Date.now() >= until) return;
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
  hero.after(box);
  const expire = () => { if (Date.now() >= until) box.remove(); };
  setTimeout(expire, until - Date.now() + 50);
  window.addEventListener('pageshow', expire);
  document.addEventListener('visibilitychange', expire);
})();
