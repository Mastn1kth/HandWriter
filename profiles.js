"use strict";
const models=[
 ["Creality Ender-3 V2",220,220,250],
 ["Creality Ender-3",220,220,250],
 ["Creality Ender-3 Pro",220,220,250],
 ["Creality Ender-3 Neo",220,220,250],
 ["Creality Ender-3 V2 Neo",220,220,250],
 ["Creality Ender-3 S1",220,220,270],
 ["Creality Ender-3 S1 Pro",220,220,270],
 ["Creality Ender-3 S1 Plus",300,300,300],
 ["Creality Ender-3 Max Neo",300,300,320],
 ["Sovol SV06",220,220,250]
].map(([name,w,h,z])=>({name,w,h,z,x0:0,y0:0,baud:115200}));
function validProfile(m){
 return m&&typeof m.name==="string"&&m.name.trim().length>0&&m.name.length<=60&&
 ["w","h","z"].every(k=>Number.isInteger(m[k])&&m[k]>=20&&m[k]<=1500)&&
 ["x0","y0"].every(k=>Number.isInteger(m[k])&&Math.abs(m[k])<=1500)&&
 [9600,19200,38400,57600,115200,230400,250000,500000].includes(m.baud);
}
function profileMenu(change){
 const menu=document.getElementById("model");
 const baud=document.getElementById("baud");
 const id="handwriter.profiles.v1";
 try{
  const saved=JSON.parse(localStorage.getItem(id)||"[]");
  if(Array.isArray(saved))models.push(...saved.filter(validProfile).slice(0,100));
 }catch{}
 function select(i){
  menu.replaceChildren(...models.map((m,j)=>new Option(m.name,j)),new Option("＋ Свой принтер…","custom"));
  menu.value=i;
  const m=models[i];
  baud.value=m.baud;
  document.getElementById("volume").textContent=m.w+" × "+m.h+" × "+m.z+" мм · Marlin";
  document.title="HandWriter · "+m.name;
  change(m);
 }
 let current=0;
 const dialog=document.getElementById("profile");
 const form=dialog.querySelector("form");
 function edit(){
  for(const [k,v] of Object.entries(models[current]))form.elements[k].value=k==="name"?"":v;
  menu.value=current;
  dialog.showModal();
 }
 menu.onchange=()=>{
  if(menu.value==="custom")return edit();
  current=+menu.value;
  select(current);
 };
 document.getElementById("customize").onclick=edit;
 document.getElementById("cancel").onclick=()=>dialog.close();
 form.onsubmit=e=>{
  e.preventDefault();
  const m=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,k==="name"?v.trim():Number(v)]));
  if(!validProfile(m)||models.some(x=>x.name===m.name))return alert("Проверьте параметры. Название должно быть уникальным");
  if(models.length>=110)return alert("Сохранено 100 профилей");
  current=models.push(m)-1;
  try{localStorage.setItem(id,JSON.stringify(models.slice(10)))}catch{alert("Профиль доступен только до закрытия страницы")}
  dialog.close();
  select(current);
 };
 select(0);
}
if(typeof module!=="undefined")module.exports={models,validProfile};
