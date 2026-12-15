'use strict'
function rate(price,shipping,qty,size,base){
  const values=[price,shipping,qty,size,base]
  if(values.some(x=>!Number.isFinite(x)||x>1e9)||price<=0||shipping<0||qty<=0||size<=0||base<=0||![price,shipping,qty].every(Number.isInteger))return null
  return (price+shipping)*base/(qty*size)
}
if(typeof module!=='undefined')module.exports=rate
if(typeof document!=='undefined'){
 const $=s=>document.querySelector(s)
 const money=x=>x.toLocaleString('ko-KR',{maximumFractionDigits:3})+'원'
 const calc=$('#calc')
 if(calc){
  const refresh=()=>{
   const [base,unit]=$('#unit').value.split('|')
   const [a,b]=Array.from(calc.querySelectorAll('fieldset'),box=>{
    const nums=Array.from(box.querySelectorAll('input'),e=>e.validity.valid?e.valueAsNumber:NaN)
    box.querySelector('span').textContent=unit
    const n=rate(...nums,+base)
    box.querySelector('output').textContent=n===null?'입력값 확인':base+unit+'당 '+money(n)
    return n
   })
   $('#verdict').textContent=a===null||b===null?'가격·수량·용량은 0보다 크게, 배송비는 0 이상 입력하세요.': Math.abs(a-b)<0.0005?'표시 단가가 같아요.':(a<b?'A':'B')+'가 '+base+unit+'당 '+money(Math.abs(a-b))+' 더 저렴해요.'
  }
  calc.oninput=refresh;calc.onreset=()=>setTimeout(refresh);calc.onsubmit=e=>e.preventDefault();refresh()
 }
 const picker=$('#product')
 if(picker){
  const items=JSON.parse($('#series').textContent)
  const update=()=>{
   const d=items[picker.selectedIndex],peak=Math.max(...d.points.map(p=>p[1]))
   const chart=$('#chart');chart.replaceChildren()
   for(const [at,value] of d.points){
    const row=document.createElement('div'),time=document.createElement('small'),bar=document.createElement('div'),num=document.createElement('b')
    time.textContent=at;bar.className='bar';bar.style.width=(100*value/peak)+'%';num.textContent=money(value)
    row.append(time,num,bar);chart.append(row)
   }
   const points=d.points,delta=points.at(-1)[1]-points[0][1]
   $('#change').textContent=points.length<2?'첫 관측입니다. 다음 확인 때부터 변동을 비교합니다.':delta===0?'첫 기록과 마지막 가격이 같습니다.':'첫 기록보다 '+money(Math.abs(delta))+(delta>0?' 올랐습니다.':' 내렸습니다.')
   $('#basis').textContent=d.basis||''
  }
  picker.onchange=update;update()
 }
 const filter=$('#filter')
 if(filter){
  const search=()=>{
   let n=0
   document.querySelectorAll('.post').forEach(p=>{p.hidden=!!(filter.value&&p.dataset.cat!==filter.value)||!p.textContent.toLowerCase().includes($('#term').value.trim().toLowerCase());if(!p.hidden)n++})
   $('#found').textContent=n?n+'편':'검색 결과가 없습니다. 다른 단어를 입력해 보세요.'
  }
  filter.onchange=search;$('#term').oninput=search
 }
}
