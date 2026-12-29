'use strict'
// 이사철 손님이 바로 쓰는 계산기. 본문만 검수본을 쓰고 머리말·메뉴·바닥글은 방금 만든 about 쪽에서 가져와 옛 모양으로 남지 않게 한다 (2026-12-29)
const fs=require('node:fs'),assert=require('node:assert/strict')
const TITLE=/<title>(.*?)<\/title>/,DESC=/<meta name="description" content="(.*?)"/
module.exports=({out,save})=>{
 const done=[] // 모두 맞춰 본 뒤에 한꺼번에 쓴다. 하나라도 어긋나면 사이트는 이 쪽이 없던 그대로 남는다
 const read=f=>fs.readFileSync(out+f,'utf8'),src=f=>fs.readFileSync('journal/first-room/'+f,'utf8')
 const find=(s,re)=>{const m=re.exec(s);assert(m,'첫 자취 예산표: '+re);return m[1]}
 const swap=(s,from,to,n=1)=>{assert.equal(s.split(from).length-1,n,'첫 자취 예산표, 자리를 못 찾음: '+from);return s.replaceAll(from,()=>to)}
 const split=s=>{const a=s.indexOf('<main'),b=s.indexOf('</main>')+7;assert(a>0&&b>a);return [s.slice(0,a),s.slice(a,b),s.slice(b)]}
 const mine=src('index.html'),desc=find(mine,DESC)
 let [top,,foot]=split(read('about/index.html'))
 top=swap(top,find(top,TITLE),find(mine,TITLE),2)
 top=swap(top,find(top,DESC),desc)
 for(const end of ['">','","inLanguage"'])top=swap(top,'/about/'+end,'/first-room/'+end)
 top=swap(top,'<script defer src="/ui.js"></script>','<link rel="stylesheet" href="/first-room/room.css"><script defer src="/first-room/room.js"></script>')
 done.push(['first-room/index.html',top+split(mine)[1]+foot])
 for(const f of ['room.css','room.js'])done.push(['first-room/'+f,src(f)])
 const edit=(f,from,to)=>done.push([f,swap(read(f),from,to)])
 edit('index.html','</nav><section id="products"','<a href="/first-room/">첫 자취 예산표</a></nav><section id="products"')
 const count=+find(read('blog/index.html'),/role="status">(\d+)편/)
 edit('blog/index.html','role="status">'+count+'편</span></div>','role="status">'+(count+1)+'편</span></div><a class="post" data-cat="자취 꿀팁" href="/first-room/"><small>자취 꿀팁</small><strong>첫 자취 예산표</strong><span>'+desc+'</span></a>')
 const kept='입력값을 혼살랩 서버로 보내거나 저장하지 않습니다.'
 edit('privacy/index.html',kept,kept+' 첫 자취 예산표에 넣은 금액과 체크한 내용은 지금 쓰는 브라우저에만 저장하며 혼살랩으로 보내지 않습니다.')
 done.at(-1)[1]=done.at(-1)[1].replace('고친 날 2026년 12월 28일','고친 날 2026년 12월 29일')
 edit('sitemap.xml','</urlset>','<url><loc>https://honsal-lab.pages.dev/first-room/</loc></url></urlset>')
 for(const [f,s] of done)save(f,s)
}
