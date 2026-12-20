'use strict';
const host = document.querySelector('#board');
const input = document.querySelector('#search');
const rows = Array.from(host.querySelectorAll('article'));
let region = 'all';
function show(){
  const now = Date.now();
  const day = Math.floor((now + 9 * 3600000)/86400000);
  let n = 0;
  for (const row of rows) {
    const {due,time,busan}=row.dataset;
    const left = Date.parse(due)/86400000-day;
    const expired = left<0 || (time && now >= Date.parse(due+'T'+time+':00+09:00'));
    row.hidden = !!expired || (region==='busan' && !busan) ||
      !row.querySelector('.copy').textContent.toLowerCase().includes(input.value.trim().toLowerCase());
    if(row.hidden)continue;
    n++;
    row.querySelector('strong').textContent = left ? 'D-'+left : '오늘 마감';
  }
  document.querySelector('#results').textContent=n ? '마감일 순 · '+n+'건' : '조건에 맞는 공고가 없어요. 다른 검색어나 전체 보기를 이용해 주세요.';
}
for(const b of document.querySelectorAll('#filters button')){
  b.onclick=()=>{
    region=b.dataset.region;
    for(const other of b.parentNode.children)other.setAttribute('aria-pressed',String(other===b));
    show();
  };
}
input.oninput=show;
document.querySelector('#find').onclick=()=>{show();host.scrollIntoView()};
document.querySelector('#share').onclick=async e=>{
  const out=document.querySelector('#shared');
  const url=location.origin+location.pathname;
  try{await navigator.clipboard.writeText(url);out.textContent='주소를 복사했습니다.'}
  catch{out.textContent=url}
};
show();
setInterval(show,60000);
document.addEventListener('visibilitychange',show);

// 로컬 주소를 커뮤니티에 잘못 공유하지 않도록 보호한다.
if (['localhost','127.0.0.1','[::1]'].includes(location.hostname)) {
  const share = document.querySelector('#share');
  share.textContent = '공개 전 미리보기';
  share.onclick = () => { document.querySelector('#shared').textContent = '이 PC 전용입니다. 공개 배포 후 주소를 복사할 수 있습니다.'; };
}
