"use strict";
const cards=Array.from(document.querySelectorAll("[data-category]"));
const filters=Array.from(document.querySelectorAll("[data-filter]"));
const count=document.getElementById("project-count");
function applyFilter(category){
  let visible=0;
  cards.forEach(card=>{const show=category==="all"||card.dataset.category===category;card.hidden=!show;if(show)visible++;});
  filters.forEach(btn=>btn.setAttribute("aria-pressed",String(btn.dataset.filter===category)));
  if(count)count.textContent=visible+" projet"+(visible===1?"":"s");
}
filters.forEach(btn=>btn.addEventListener("click",()=>applyFilter(btn.dataset.filter)));
function revealHash(){
  const id=location.hash.slice(1);
  const target=id&&document.getElementById(id);
  if(target&&target.matches("[data-category]")){
    if(target.hidden)applyFilter("all");
    const detail=target.querySelector("details");if(detail)detail.open=true;
  }
}
window.addEventListener("hashchange",revealHash);
revealHash();
document.querySelectorAll("[data-print]").forEach(btn=>btn.addEventListener("click",()=>window.print()));
let printState=[];
window.addEventListener("beforeprint",()=>{printState=Array.from(document.querySelectorAll("details"),el=>[el,el.open]);printState.forEach(([el])=>el.open=true);});
window.addEventListener("afterprint",()=>{printState.forEach(([el,open])=>el.open=open);printState=[];});
