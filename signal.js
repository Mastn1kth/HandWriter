"use strict";
function makeSignal(){
 let audio;
 const enabled=document.getElementById("sound");
 const error=document.getElementById("soundError");
 const dialog=document.getElementById("finished");
 function warn(){error.textContent="Звук недоступен. Следите за сообщением на экране."}
 function arm(){
  error.textContent="";
  try{
   audio??=new AudioContext();
   return audio.resume().catch(warn);
  }catch{warn();return Promise.resolve()}
 }
 function ring(last){
  if(audio?.state!=="running"){warn();return}
  try{
   const start=audio.currentTime;
   const notes=last?[523,659,784]:[660,880,660,880];
   notes.forEach((hz,i)=>{
    const tone=audio.createOscillator(),gain=audio.createGain();
    const t=start+i*.26;
    tone.frequency.value=hz;
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(.14,t+.015);
    gain.gain.linearRampToValueAtTime(0,t+.23);
    tone.connect(gain).connect(audio.destination);
    tone.start(t);tone.stop(t+.24);
   });
  }catch{warn()}
 }
 document.getElementById("listen").onclick=async()=>{await arm();ring(false)};
 document.getElementById("dismiss").onclick=()=>dialog.close();
 return {
  prepare(){if(enabled.checked)arm()},
  done(n,count,next){
   const last=n===count;
   document.getElementById("donePage").textContent="Страница "+n+" из "+count+" завершена";
   document.getElementById("doneTitle").textContent=last?"Последняя страница готова":"Переверните лист";
   document.getElementById("doneNote").textContent=last?"Убедитесь, что каретка остановилась, и снимите ручку.":"После остановки снимите ручку, переверните и закрепите лист. Откройте страницу "+(n+1)+", заново привяжите ручку и выполните пробу.";
   const button=document.getElementById("advance");
   button.hidden=last;
   button.onclick=()=>{dialog.close();next()};
   dialog.showModal();
   if(enabled.checked)ring(last);
  }
 };
}
