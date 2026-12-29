'use strict'
const fs=require('node:fs')
module.exports=({out,save})=>{
 const read=f=>fs.readFileSync(out+f,'utf8')
 const home=read('index.html'), cards=home.match(/<article data-store=[\s\S]*?<\/article>/g)||[]
 const groups=[
  ['meal','하루 한 끼','밥을 지을까, 데울까?','취사와 설거지를 할 시간이 있으면 쌀과 냄비부터, 식사 시간이 매번 다르면 실온에 둘 수 있는 즉석밥부터 보세요.','밥 짓는 날','찰보리쌀|양수냄비|맛있는 밥|총각김치','pantry','작은 냉동실에 한 주치 장을 넣는 순서'],
  ['quick','간편식','야근 뒤 한 그릇','포장 수량을 먼저 보세요. 밀키트 두 팩을 한 번에 받는다면 표시된 보관 온도와 냉장고 빈칸을 먼저 확인하세요.','라면과 밀키트','라면|냉면|밀푀유|떡볶이|만두|즉석밥','fridge','냉장고에 넣기 전에 확인할 것'],
  ['break','커피와 간식','한 봉지씩 꺼내 먹는 간식','24봉을 일주일에 두 봉씩 먹으면 12주가 걸려요. 평소 먹는 속도와 남은 소비기한을 비교한 뒤 묶음 크기를 고르세요.','간식 서랍','커피|팝콘|몽쉘|초콜릿|빈츠|크래커|과자|파인애플컵','stock','먹는 속도에 맞게 묶음 수량 고르기'],
  ['home','살림살이','좁은 집에 맞는 살림','옷걸이는 봉의 남은 길이를, 롤 수세미는 싱크대 옆 폭을 재 보세요. 다시 사는 제품은 보관할 자리까지 가격에 넣어 보세요.','자취방 정리','옷걸이|수세미|바세린|도마|장갑|커튼|모기장|티포트|매트리스','measure','싱크대 아래에서 잴 세 곳'],
  ['fresh','과일과 채소','혼자 먹을 만큼 고르는 과일','봉지 수와 한 봉지의 무게를 같이 보세요. 여러 봉지를 한 번에 받는다면 며칠 안에 먹을 수 있는지 세고, 냉장고 채소칸에 들어가는지 먼저 확인하세요.','장바구니에 담을 과일','사과|토마토|귤|바나나|샐러드|고구마','stock','먹는 속도에 맞게 묶음 수량 고르기']
 ]
 const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;')
 const lists=groups.map(g=>cards.filter(c=>new RegExp(g[5]).test(c.match(/<h3>(.*?)<\/h3>/)?.[1]||'')))
 const menu=active=>'<nav class="shelves" aria-label="용도별로 찾기">'+groups.map(([slug,name],i)=>'<a href="/pick/'+slug+'/"'+(slug===active?' aria-current="page"':'')+'>'+name+' <small>'+lists[i].length+'</small></a>').join('')+'</nav>'
 const style='<style>.shelves{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0 20px}.shelves a,.how{font-size:14px;font-weight:700;display:inline-block;color:#214b40;background:#e6efe7;padding:10px 14px;border-radius:9px;text-decoration:none}.shelves a:hover,.shelves a[aria-current]{background:#164839;color:white}.shelves small{margin-left:3px}.collection h1{font-size:clamp(26px,5vw,40px);letter-spacing:-.06em;margin:24px 0 10px}.collection .lead{max-width:44em;line-height:1.7;word-break:keep-all}.how{background:#fff0da;margin-bottom:12px}.collection #deals{display:grid}.collection h2{font-size:21px;margin:18px 0}.shelves a:focus-visible{outline:3px solid #b95423}</style>'
 const stale=home.match(/<script defer src="\/stale\.js[^>]*><\/script>/)[0]
 const withStyle=s=>s.replace('</head>',style+'</head>')
 save('index.html',withStyle(home.replace('<section id="products"',menu('')+'<section id="products"')))
 groups.forEach(([slug,name,title,lead,section,match,guide,advice],i)=>{
   const url='/pick/'+slug+'/'
   let top=home.slice(0,home.indexOf('<main')).replace(/<script[\s\S]*?<\/script>/g,'').replace(/<title>.*?<\/title>/,'<title>'+name+' | 혼살랩</title>').replace(/<meta (?:name="description"|property="og:[^"]+")[^>]*>/g,'').replace('</title>','</title><meta name="description" content="'+esc(lead)+'">').replace('https://honsal-lab.pages.dev/"','https://honsal-lab.pages.dev'+url+'"').replaceAll(' aria-current="page"','')
   const notice=home.match(/<p class="notice">.*?<\/p>/)[0]
   save('pick/'+slug+'/index.html',withStyle(top).replace('</head>',stale+'</head>')+'<main class="wrap collection">'+menu(slug)+'<h1>'+esc(title)+'</h1><p class="lead">'+esc(lead)+'</p><a class="how" href="/blog/'+guide+'/">'+advice+' →</a><section id="products"><h2>'+section+' · '+lists[i].length+'개</h2>'+notice+'<div id="deals">'+(lists[i].join('')||'조건에 맞는 상품을 확인 중입니다.')+'</div></section></main>'+home.slice(home.indexOf('<footer')))
   const file='blog/'+guide+'/index.html'
   save(file,read(file).replace('</main>','<div class="pick"><a href="'+url+'">'+name+' 상품 비교 →</a></div></main>'))
 })
 const sitemap=read('sitemap.xml')
 save('sitemap.xml',sitemap.replace('</urlset>',groups.map(g=>'<url><loc>https://honsal-lab.pages.dev/pick/'+g[0]+'/</loc></url>').join('')+'</urlset>'))
 try{require('./first-room.cjs')({out,save})}catch(e){console.warn('첫 자취 예산표를 건너뜀: '+e.message)} // 이 쪽 때문에 빌드가 멈추면 끝난 할인을 내리는 일까지 멈춘다
}
