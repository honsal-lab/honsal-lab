'use strict'
const $=s=>document.querySelector(s),form=$('#budget'),KEY='honsal-first-room'
// [이름, 처음 고른 시기] now=들어가기 전, later=살아 보고, have=있음
const GOODS=[['이불과 베개','now'],['수건','now'],['샤워용품, 휴지','now'],['멀티탭','now'],['쓰레기통, 종량제 봉투','now'],['커튼 또는 블라인드','now'],['냄비, 프라이팬','later'],['그릇, 수저','later'],['전자레인지','later'],['빨래 건조대','later'],['청소 도구','later'],['책상, 의자','later'],['수납장, 행거','later'],['냉장고','have'],['세탁기','have']]
const WHEN=[['now','들어가기 전'],['later','살아 보고'],['have','있음, 안 삼']]
const body=$('#goods tbody')
GOODS.forEach(([name,when],i)=>{
 const tr=document.createElement('tr')
 tr.innerHTML='<th scope="row">'+name+'</th><td><select name="w'+i+'" aria-label="'+name+' 사는 때">'+WHEN.map(([v,t])=>'<option value="'+v+'"'+(v===when?' selected':'')+'>'+t+'</option>').join('')+'</select></td><td><input type="number" inputmode="decimal" name="p'+i+'" min="0" step="any" placeholder="0" aria-label="'+name+' 가격, 만 원"></td>'
 body.append(tr)
})
const checks=[...document.querySelectorAll('#lists input')]
const val=n=>{const v=parseFloat(form.elements[n].value);return Number.isFinite(v)&&v>0?v:0}
const won=v=>(Math.round(v*10)/10).toLocaleString('ko-KR')+'만 원'
// 주택 임대차 중개보수 상한. 입력과 결과는 만 원, 부가세 제외
function brokerCap(deposit,rent,kind){
 let base=deposit+rent*100
 if(base<5000)base=deposit+rent*70
 if(kind==='office')return {base,rate:.4,fee:base*.004}
 const [,rate,max]=[[5000,.5,20],[10000,.4,30],[60000,.3],[120000,.4],[150000,.5],[Infinity,.6]].find(r=>base<r[0])
 return {base,rate,fee:Math.min(base*rate/100,max||Infinity)}
}
function calc(){
 const deposit=val('deposit'),down=Math.min(val('down'),deposit),rent=val('rent'),pre=form.elements.pay.value==='pre'
 let now=0,later=0
 GOODS.forEach((g,i)=>{const w=form.elements['w'+i].value;form.elements['p'+i].disabled=w==='have';if(w==='now')now+=val('p'+i);if(w==='later')later+=val('p'+i)})
 const none=form.elements.kind.value==='none',broker=none?0:val('broker')
 form.elements.broker.disabled=none;$('#cap').disabled=none
 const moveIn=deposit-down+(pre?rent:0)+broker+val('move')+now,month=val('fee')+val('living')+later+(pre?0:rent)
 $('#r1').textContent=won(down);$('#r2').textContent=won(moveIn);$('#r3').textContent=won(month)
 $('#s2').textContent='잔금 '+won(deposit-down)+(pre?', 월세 '+won(rent):'')+', 중개보수 '+won(broker)+', 이사 '+won(val('move'))+', 살림 '+won(now)
 $('#s3').textContent=(pre?'':'월세 '+won(rent)+', ')+'관리비 '+won(val('fee'))+', 생활비 '+won(val('living'))+', 살림 '+won(later)
 const total=down+moveIn+month
 $('#verdict').textContent='첫 달까지 모두 '+won(total)+'이 필요합니다. 이 가운데 보증금 '+won(deposit)+'을 뺀 '+won(total-deposit)+'은 써서 없어지는 돈이에요.'
}
function save(){try{localStorage.setItem(KEY,JSON.stringify({a:auto,f:Object.fromEntries([...form.elements].filter(e=>e.name).map(e=>[e.name,e.value])),c:checks.filter(c=>c.checked).map(c=>c.id)}))}catch{}}
function load(){try{const s=JSON.parse(localStorage.getItem(KEY));if(!s)return
 auto=s.a!==false
 for(const [k,v] of Object.entries(s.f||{}))if(form.elements[k])form.elements[k].value=v
 checks.forEach(c=>{c.checked=(s.c||[]).includes(c.id)})}catch{}}
let auto=true // 중개보수를 직접 고치기 전까지는 보증금과 월세에 맞춰 상한을 다시 채운다
function fillCap(){
 const k=form.elements.kind.value,note=$('#capnote')
 if(k==='none'){note.textContent='';return}
 const r=brokerCap(val('deposit'),val('rent'),k)
 const fee=Math.ceil(r.fee*1.1*10-1e-9)/10
 form.elements.broker.value=fee
 note.textContent='거래금액 '+won(r.base)+' × '+r.rate+'%'+(r.fee<r.base*r.rate/100-1e-9?'인데 한도액이 있어 ':' = ')+won(r.fee)+'. 부가세 10%가 따로 붙는 곳이면 '+won(fee)+'이라 넉넉히 이 금액을 넣었어요.'
}
$('#cap').onclick=()=>{auto=true;fillCap();calc();save()}
$('#print').onclick=()=>print()
$('#clear').onclick=()=>{form.reset();checks.forEach(c=>{c.checked=false});auto=true;fillCap();calc();try{localStorage.removeItem(KEY)}catch{}}
form.addEventListener('submit',e=>e.preventDefault())
form.addEventListener('input',e=>{if(e.target.name==='broker'){auto=false;$('#capnote').textContent=''}else if(auto&&['deposit','rent','kind'].includes(e.target.name))fillCap();calc();save()})
$('#lists').addEventListener('change',save)
load();if(auto)fillCap();calc()
