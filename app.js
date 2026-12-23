"use strict";
const $=id=>document.getElementById(id);
const player=makePlayer();
const signal=makeSignal();
let machine,paths=[];
let pages=[],index=0,c,link,origin,expected,tested=false,busy=false,running=false,paused=false,stop=false,zoom=false;
function status(msg,error=false){
 $("status").textContent=msg;
 $("status").className=error?"error":"";
}
function controls(){
 $("editor").disabled=busy; if(busy)player.finish();
 $("play").disabled=$("seek").disabled=busy||!paths?.length;
 $("smaller").disabled=busy||+$("size").value<=2;
 $("larger").disabled=busy||+$("size").value>=Math.min(10,+$("pitch").value/1.2,+$("top").value-1)-.09999;
 $("mm").textContent=$("size").value+" мм";
 $("number").disabled=$("jump").querySelector("button").disabled=busy||pages.length<2;
 $("sound").disabled=$("listen").disabled=busy;
 $("prev").disabled=busy||!index;
 $("next").disabled=busy||index>=pages.length-1;
 $("connect").disabled=busy;
 $("connect").textContent=link?"Отключить":"Подключить USB";
 $("state").textContent=link?"●  USB подключён":"○  USB отключён";
 $("model").disabled=$("customize").disabled=$("baud").disabled=busy||!!link;
 $("safe").disabled=busy||!link;
 $("capture").disabled=busy||!link||!$("safe").checked||!pages.length;
 $("dry").disabled=busy||!origin||!pages.length;
 $("write").disabled=$("dry").disabled||!tested;
 $("pause").disabled=$("stop").disabled=!running||stop;
 $("pause").textContent=paused?"Продолжить":"Пауза";
}
function reset(){
 tested=false;
 origin=expected=null;
 $("coords").textContent="Точка ещё не задана";
 $("progress").value=0;
 $("safe").checked=false;
 controls();
}
function fit(){
 if(!pages.length)return;
 const scale=Math.min(($("desk").clientWidth-20)/c.width,($("desk").clientHeight-20)/c.height)*(zoom?2:1);
 $("paper").style.width=c.width*scale+"px";
 $("paper").style.height=c.height*scale+"px";
}
function render(n=0,reuse=false){
 reset();
 paths=[];index=0;
 player.show([],0); $("paper").innerHTML="";
 $("page").textContent="Нет страницы";
 $("count").textContent=$("source").value.length+" знаков";
 try{
  if(!reuse){
  c={machine};
  for(const field of document.querySelectorAll("#editor input[type=number],#slope")){
   if(!field.value||!field.checkValidity())throw Error("Проверьте значение поля «"+field.parentElement.firstChild.textContent+"»");
   c[field.id]=Number(field.value);
  }

  pages=paginate($("source").value,c);
  }
  index=Math.min(n,pages.length-1);
  $("number").max=pages.length;
  $("number").value=index+1;
  paths=tracePage(pages[index],c);
  const {width:w,height:h,pitch:d,left:x,top:y,right:r}=c;
  let grid="";
  if($("rule").selectedIndex<2)for(let i=y%d;i<h;i+=d)grid+="M0 "+i+"H"+w;
  if(!$("rule").selectedIndex)for(let i=x%d;i<w;i+=d)grid+="M"+i+" 0V"+h;
  const ink=paths.map(path=>"M"+path.map(point=>point.join(",")).join("L")).join("");
  $("paper").setAttribute("viewBox","0 0 "+w+" "+h);
  $("paper").innerHTML='<path stroke="#b3d2ee" stroke-width=".15" d="'+grid+'"/><path stroke="#ed9296" stroke-width=".3" d="M'+(w-r)+' 0V'+h+'"/><path id="ink" stroke="#2047a7" stroke-width=".36" fill="none" stroke-linecap="round" stroke-linejoin="round" d="'+ink+'"/><circle cx="'+x+'" cy="'+y+'" r="1" fill="#009875"/>';
  $("page").textContent="Страница "+(index+1)+" из "+pages.length;
  $("dim").textContent=w+" × "+h+" мм";
  player.show(paths,c.speed); fit();
  status(ink?"Точка от верхнего левого угла — "+x+" мм вправо, "+y+" мм вниз":"Страница пустая");
 }catch(e){pages=[];status(e.message,true)}
 controls();
}
$("editor").oninput=e=>{if(e.target.type!=="file")render()};
$("clear").onclick=()=>{$("source").value="";render()};
$("load").onclick=()=>$("file").click();
$("file").onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 e.target.value="";
 busy=true;controls();
 try{
  if(file.size>2000000)throw Error();
  const text=new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer()); if(text.length>MAX_TEXT)throw Error(); $("source").value=text;render();
 }catch{status("Нужен TXT в UTF-8 до 2 МБ и 500 000 знаков",true)}
 finally{busy=false;controls()}
};
$("prev").onclick=()=>render(index-1,true);
$("jump").onsubmit=e=>{e.preventDefault();if(!busy&&pages.length)render(+$("number").value-1,true)};
$("smaller").onclick=()=>{$("size").stepDown();render(index)};
$("larger").onclick=()=>{$("size").stepUp();render(index)};
$("next").onclick=()=>render(index+1,true);
$("zoom").onclick=()=>{zoom=!zoom;$("zoom").textContent=zoom?"По размеру":"Увеличить";fit()};
window.onresize=fit;
$("safe").onchange=()=>{$("safe").checked?controls():reset()};
function lost(e){
 link=null;stop=true;reset();
 $("info").textContent="USB отключён. Перед повтором заново обнулите оси без ручки и тетради.";
 status(e.message,true);
}
$("connect").onclick=async()=>{
 busy=true;controls();
 const device=new Link();
 try{
  if(link){await link.close();lost(Error("Отключено"));status("Порт закрыт");return}
  if(!navigator.serial)throw Error("Откройте в Edge или Chrome с доступом к USB");
  const port=await navigator.serial.requestPort();
  status("Проверяю Marlin…");
  $("info").textContent=await device.open(port,+$("baud").value,lost);
  link=device;status("Выполните привязку к листу");
 }catch(e){await device.close();lost(e)}
 finally{busy=false;controls()}
};
$("capture").onclick=async()=>{
 busy=true;controls();
 try{
  const p=await link.position();
  plan(paths,c,p,true);
  expected=origin=p;tested=false;
  $("coords").textContent="X "+p.x+"   Y "+p.y+"   Z "+p.z;
  status("Проверьте высоту и свободный ход всей каретки");
 }catch(e){reset();status(e.message,true)}
 finally{busy=false;controls()}
};
async function run(dry){
 if(busy||!origin||(!dry&&!tested))return;
 if(!confirm((dry?"Проба на 3 мм выше касания":"Письмо ручкой")+" • страница "+(index+1)+". Путь свободен, оси удерживаются и положение не менялось?"))return;
 if(!dry)signal.prepare();
 busy=true;tested=false;paused=stop=false;controls();
 try{
  const groups=plan(paths,c,origin,dry);
  const p=await link.position();
  if(["x","y","z"].some(k=>Math.abs(p[k]-expected[k])>.05))throw Error("Координаты изменились. Повторите привязку");
  running=true;controls();
  for(let i=0;i<groups.length;i++){
   while(paused&&!stop)await new Promise(r=>setTimeout(r,100));
   if(stop)break;
   status((dry?"Проба":"Письмо")+" · "+Math.round(i/groups.length*100)+" %");
   for(const cmd of groups[i])await link.send(cmd);
   $("progress").value=(i+1)/groups.length;
  }
  if(!link)throw Error("Связь потеряна. Проверьте принтер");
  if(stop){reset();status("Остановлено. Повторите привязку")}
  else{
   expected={...origin,z:origin.z+5};
   tested=dry;
   if(!dry){reset();$("progress").value=1;signal.done(index+1,pages.length,()=>render(index+1,true))}
   status(dry?"Проба завершена. Проверьте совпадение с листом":"Страница написана. Снимите ручку перед сменой листа");
  }
 }catch(e){reset();status(e.message,true)}
 finally{busy=running=paused=false;controls()}
}
$("dry").onclick=()=>run(true);
$("write").onclick=()=>run(false);
$("pause").onclick=()=>{paused=!paused;status(paused?"Пауза после штриха. Следите за удержанием осей":"Продолжаю");controls()};
$("stop").onclick=()=>{stop=true;controls()};
window.onbeforeunload=e=>{if(busy){e.preventDefault();e.returnValue=true}};
profileMenu(m=>{machine=m;render()});
documents(render,value=>{busy=value;controls()},status);
