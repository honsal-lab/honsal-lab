'use strict'
function threshold(cost,away,home){
 return away>home?Math.floor(cost/(away-home))+1:null
}
if(typeof document==='undefined')module.exports=threshold
else {
 const box=document.getElementById('wash'), fields=[...box.querySelectorAll('input')]
 function update(){
  const count=threshold(...fields.map(f=>f.valueAsNumber))
  box.querySelector('output').textContent=fields.some(f=>!f.validity.valid)?'0원부터 1억 원까지 정수로 입력하세요.':count?'월 '+count+'바구니부터 집 세탁이 더 저렴해요.':'이 조건에서는 집 세탁이 더 저렴해지지 않아요.'
 }
 box.addEventListener('input',update);update()
}
