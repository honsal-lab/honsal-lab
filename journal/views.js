const modes=document.querySelectorAll('#modes button')
for(const btn of modes)btn.onclick=()=>{
  document.body.dataset.mode=btn.dataset.mode
  for(const other of modes)other.setAttribute('aria-pressed',String(btn===other))
}
const stores=document.querySelector('#others'), search=document.querySelector('#search'), ordering=document.querySelector('#sort')
const cards=[...stores.children]
function showStores(){
 const words=search.value.toLowerCase().trim().split(/\s+/)
 const visible=cards.filter(el=>words.every(w=>el.textContent.toLowerCase().includes(w)))
 if(ordering.value==='price')visible.sort((a,b)=>a.dataset.price-b.dataset.price)
 stores.replaceChildren(...visible)
 stores.parentElement.hidden=!visible.length
}
search.addEventListener('input',showStores)
ordering.addEventListener('change',showStores)
document.querySelector('#results').addEventListener('click',showStores)
new MutationObserver(()=>{
 for(const el of document.querySelectorAll('#deals .saving')){
   if(!el.nextElementSibling.matches('details'))continue
   const info=document.createElement('p')
   info.className='terms'
   info.textContent=[...el.parentElement.querySelectorAll('dd')].slice(0,2).map(d=>d.textContent).join(' · ')
   el.after(info)
 }
}).observe(document.querySelector('#deals'),{childList:true})
