// 배포 홈페이지. 가격 자료와 하위 페이지는 기존 Pages 빌드에서 가져온다.
const fs = require('node:fs');
const hash = bytes => require('node:crypto').createHash('sha256').update(bytes).digest('hex').slice(0,20);
module.exports = ({save,out,verify,data}) => {
  const read = name => fs.readFileSync('journal/'+name,'utf8');
  const thumbs = {};
  for(const {image} of data.deals) {
    if(!/^img\/[\w.-]+\.(?:png|jpe?g|webp|avif)$/i.test(image)) continue;
    const url='thumbs/'+hash(fs.readFileSync(image))+'.webp';
    if(fs.existsSync(out+url))thumbs[image]='/'+url;
  }
  const css=read('home.css'), js=read('home.js').replace('/*THUMBNAILS*/{}',JSON.stringify(thumbs));
  save('home.js',js);
  save('home.css',css);
  for(const asset of ['basket.svg','home-logo.png'])save(asset,fs.readFileSync('journal/'+asset));
  const schema='<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@type':'WebSite',name:'혼살랩',url:'https://honsal-lab.pages.dev/',inLanguage:'ko'})+'</script>';
  save('index.html',read('home.html').replace('<!--metadata-->',verify+schema)
    .replace('/home.js','/home.js?v='+hash(js)).replace('/home.css','/home.css?v='+hash(css)));
  const contests = require('./contests.json');
  const esc = s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const entries = contests.slice().sort((a,b)=>a.due.localeCompare(b.due)).map(c=>{
    if(!/^https:\/\//.test(c.url)||!/^\d{4}-\d\d-\d\d$/.test(c.due)||!Number.isFinite(Date.parse(c.due))||(c.time&&!/^\d\d:\d\d$/.test(c.time)))throw Error('공고 링크 또는 날짜 확인');
    const stamp = esc(c.due.replaceAll('-','.')+' '+(c.time||''));
    return '<article data-due="'+c.due+'" data-time="'+(c.time||'')+'" data-busan="'+(c.busan?'yes':'')+'">'+
      '<div class="deadline"><strong></strong><time datetime="'+c.due+'">'+stamp+'</time></div>'+
      '<div class="copy"><small>'+esc(c.field)+(c.busan?' · 부산·경남':'')+'</small><h2>'+esc(c.title)+'</h2>'+
      '<b>'+esc(c.who)+'</b><p>'+esc(c.note)+'</p></div><a href="'+esc(c.url)+'" target="_blank" rel="noopener noreferrer" aria-label="'+esc(c.title)+' 공고 보기 (새 창)">공고 보기 ↗</a></article>';
  }).join('');
  const homePage=read('home.html');
  const script=read('contests.js');
  save('contests.js',script);
  const html = homePage.slice(0,homePage.indexOf('<main')).replace('자취 생활용품 가격 비교','대학생 공모전 모아보기')
    .replace('자취 생활용품 가격 비교','대학생 공모전 모아보기')
    .replace(/<meta (?:name="description"|property="og:description").*?>/g,'')
    .replace('</title>','</title><meta name="description" content="대학생 공모전의 접수 마감일과 참가 조건을 살펴보세요. 부산 지역 공고를 따로 볼 수 있습니다.">')
    .replace('pages.dev/"','pages.dev/contests/"').replace('/home.css','/home.css?v='+hash(css))
    .replace('/home.js','/contests.js?v='+hash(script)).replace('<!--metadata-->',verify)
    .replace('href="/" aria-current="page"','href="/"').replace('href="/contests/"','href="/contests/" aria-current="page"')
    .replace('href="#products">가격 목록','href="#board">공모전 목록')
    .replace('<body>','<body class="contests">')+
    read('contests.html').replace('<!--entries-->',entries)+homePage.slice(homePage.indexOf('<footer'),homePage.indexOf('<template'))+'</body></html>';
  save('contests/index.html',html);
  const sitemap=fs.readFileSync(out+'sitemap.xml','utf8');
  save('sitemap.xml',sitemap.replace('</urlset>','<url><loc>https://honsal-lab.pages.dev/contests/</loc></url></urlset>'));
};

