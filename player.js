"use strict";
// Длина каждого штриха нужна для равномерного воспроизведения.
function makePlayer(){
 const el=id=>document.getElementById(id);
 const play=el("play"), slider=el("seek"), summary=el("summary");
 let frame=0,total=0,distance=0,ink,stats="",speed=0;
 function pause(){
  cancelAnimationFrame(frame);
  frame=0;
  play.textContent="▶ Показать";
 }
 function draw(d){
  distance=Math.min(total,Math.max(0,d));
  slider.value=Math.round(distance/total*1000);
  paint(distance);
  summary.textContent=distance<total?Math.floor(distance/total*100)+" % · "+stats:stats;
 }
 function show(paths,rate){
  pause();
  ink=el("ink");
  speed=rate;
  total=0;
  slider.value=1000;
  summary.textContent="";
  play.disabled=slider.disabled=true;
  if(!ink||!paths.length)return;
  // Один путь SVG с разрывами начинает штриховку заново.
  // Храним отдельный слой текущего штриха и завершённые участки.
  const ends=[];
  for(const path of paths){
   for(let i=1;i<path.length;i++){
    total+=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]);
   }
   ends.push(total);
  }
  if(!total)return;
  const fragments=ink.getAttribute("d").split("M").slice(1).map(s=>"M"+s);
  const current=ink.cloneNode(false);
  current.removeAttribute("id");
  current.setAttribute("d","");
  ink.after(current);
  let prev=-1;
  paint=d=>{
   let low=0,high=ends.length;
   while(low<high){
    const mid=(low+high)>>1;
    if(ends[mid]<=d)low=mid+1;else high=mid;
   }
   if(prev!==low){
    ink.setAttribute("d",fragments.slice(0,low).join(""));
    current.setAttribute("d",fragments[low]||"");
    prev=low;
   }
   const partial=d-(ends[low-1]||0);
   current.style.visibility=partial>0?"visible":"hidden";
   current.style.strokeDasharray=partial+" "+(total+1);
  };
  stats=paths.length+" штр. · "+Math.round(total)+" мм";
  play.disabled=slider.disabled=false;
  draw(total);
 }
 let paint=()=>{};
 slider.oninput=()=>{pause();draw(total*slider.value/1000)};
 play.onclick=()=>{
  if(frame){pause();return}
  if(distance>=total)draw(0);
  let time=performance.now();
  function tick(now){
   draw(distance+speed*Number(el("factor").value)*Math.max(0,now-time)/1000);
   time=now;
   if(distance<total)frame=requestAnimationFrame(tick);
   else pause();
  }
  play.textContent="Ⅱ Пауза";
  frame=requestAnimationFrame(tick);
 };
 return {show,finish(){pause();if(total)draw(total)}};
}
