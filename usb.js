"use strict";
class Link {
 async open(port,baudRate,loss){
  this.port=port;
  await port.open({baudRate});
  this.reader=port.readable.getReader();
  this.writer=port.writable.getWriter();
  this.loss=loss;
  this.listen();
  await new Promise(resolve=>setTimeout(resolve,3000));
  const result=await this.send("M115");
  if(!/FIRMWARE_NAME:.*Marlin/i.test(result)) throw Error("Нет ответа Marlin");
  return result.split("\n").find(s=>s.includes("FIRMWARE_NAME"))?.slice(0,65);
 }
 async listen(){
  let buf="";
  const decode=new TextDecoder();
  try{
   while(!this.closed){
    const {value,done}=await this.reader.read();
    if(done)throw Error("Порт закрыт");
    buf+=decode.decode(value,{stream:true});
    const lines=buf.split("\n");
    buf=lines.pop();
    for(let line of lines){
     line=line.trim();
     if(/^(error|!!|resend|start\b|rs\s|echo:unknown|.*halted|.*home .*first)/i.test(line) && (this.pending||this.ready))throw Error(line);
     if(!this.pending)continue;
     if(/^ok\b/i.test(line)){
      this.ready=true;
      this.pending.finish(null);
     }else this.pending.data.push(line);
    }
   }
  }catch(e){if(!this.closed)this.fail(e)}
 }
 fail(e){
  if(this.closed)return;
  this.pending?.finish(e);
  this.close();
  this.loss?.(e);
 }
 send(code){
  if(this.closed||this.pending)return Promise.reject(Error("Нет связи или порт занят"));
  return new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>this.fail(Error("Нет подтверждения за 30 с")),30000);
   const data=[];
   this.pending={data,finish:e=>{
    clearTimeout(timer);
    this.pending=null;
    if(e)reject(e);else resolve(data.join("\n"));
   }};
   this.writer.write(new TextEncoder().encode(code+"\n")).catch(e=>this.fail(e));
  });
 }
 async position(){
  await this.send("M400");
  const reply=await this.send("M114");
  const m=reply.match(/(?:^|\n)X:\s*(-?[\d.]+)\s+Y:\s*(-?[\d.]+)\s+Z:\s*(-?[\d.]+)/);
  if(!m||!m.slice(1).every(v=>Number.isFinite(+v)))throw Error("Не удалось прочитать XYZ");
  return {x:+m[1],y:+m[2],z:+m[3]};
 }
 async close(){
  this.closed=true;
  this.pending?.finish(Error("Отключено"));
  try{await this.reader?.cancel()}catch{}
  this.reader?.releaseLock();
  this.writer?.releaseLock();
  try{await this.port?.close()}catch{}
 }
}
if(typeof module!=="undefined")module.exports=Link;
