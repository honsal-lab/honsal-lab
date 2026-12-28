'use strict'
// 가격을 확인한 지 24시간이 지난 상품에 안내를 붙인다. 다시 확인해 checkedAt을 고치면 사라진다.
function isStale(time,now){
  const m=/^(\d{4})[-.](\d\d)[-.](\d\d) (\d\d:\d\d)/.exec(time)
  return !(now-Date.parse(m?m[1]+'-'+m[2]+'-'+m[3]+'T'+m[4]+':00+09:00':'')<864e5) // 시각을 못 읽어도 재확인 대상
}
if(typeof module!=='undefined')module.exports=isStale
else {
  // market.js가 카드를 옮기기 전에 전부 모아 둔다
  const cards=[...document.querySelectorAll('#deals article'),...(document.getElementById('rest')?.content.children||[])]
  const mark=()=>{
    for(const el of cards)if(!el.querySelector('.stale')&&isStale(el.dataset.time,Date.now())){
      const p=document.createElement('p')
      p.className='stale'
      p.textContent='가격 재확인 필요 · 확인한 지 24시간이 지났어요'
      el.querySelector('.money')?.after(p)
    }
  }
  mark()
  setInterval(mark,60000) // 켜 둔 화면에서도 24시간이 지나면 안내한다
  document.addEventListener('visibilitychange',mark)
}
