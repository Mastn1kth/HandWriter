"use strict";
// Документ содержит только текст и параметры редактора.
function documents(render,lock,report){
 const fields=Array.from(document.querySelectorAll("#editor input[type=number],#editor select"));
 const source=document.getElementById("source");
 const picker=document.getElementById("projectFile");
 document.getElementById("save").onclick=()=>{
  const settings=Object.fromEntries(fields.map(f=>[f.id,f.value]));
  const doc=JSON.stringify({version:1,text:source.value,settings},null,2);
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([doc],{type:"application/json"}));
  a.download="HandWriter.json";
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),3000);
 };
 document.getElementById("restore").onclick=()=>picker.click();
 picker.onchange=async()=>{
  const file=picker.files[0];
  if(!file)return;
  picker.value="";
  lock(true);
  try{
   if(file.size>3100000)throw Error();
   const doc=JSON.parse(await file.text());
   if(doc.version!==1||typeof doc.text!=="string"||doc.text.length>MAX_TEXT)throw Error();
   for(const f of fields){
    const val=doc.settings[f.id];
    const copy=f.cloneNode(true);
    copy.value=val;
    if(typeof val!=="string"||!val||copy.value!==val||!copy.checkValidity())throw Error();
   }
   if(source.value&&!confirm("Заменить текущий текст и настройки листа?"))return;
   for(const f of fields)f.value=doc.settings[f.id];
   source.value=doc.text;
   render();
  }catch{report("Не удалось открыть проект HandWriter. Проверьте файл JSON",true)}
  finally{lock(false)}
 };
}
