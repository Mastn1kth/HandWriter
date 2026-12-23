const {models,validProfile}=require("./profiles");
const assert=require("node:assert/strict");
const {paginate,tracePage,plan,alphabet}=require("./strokes");
const layout=(text,c)=>paginate(text,c).map(lines=>tracePage(lines,c));
const c={machine:models[0],size:4,left:8,right:18,top:10,pitch:5,width:165,height:205,slope:.12,speed:20};
const p={x:20,y:200,z:7};
for(const key of Object.keys(alphabet))assert.match(alphabet[key],/^([0-4][0-7])+( ([0-4][0-7])+)*$/);
layout("АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ abcdefghijklmnopqrstuvwxyz 0123456789",c);
assert.throws(()=>layout("😅",c));
assert.equal(layout("Я\n".repeat(40),c).length,2);
const [paths]=layout("Привет, мир!",c);
assert.throws(()=>plan(paths,c,{...p,x:218},true));
for(const dry of [true,false]){
 const commands=plan(paths,c,p,dry).flat();
 assert.equal(commands.at(-1),"M400");
 assert(commands.includes(dry?"G1 Z10.000 F240":"G1 Z7.000 F240"));
 assert(commands.every(s=>/^(G90|G1 [XYZ]|M400)/.test(s)));
}
console.log("Layout and motion OK");
const Link=require("./usb");
async function serialTest(){
 const link=new Link();
 const log=[];
 let input;
 link.reader=new ReadableStream({start(s){input=s}}).getReader();
 link.writer={write:async data=>{
  const code=new TextDecoder().decode(data).trim();
  log.push(code);
  const push=s=>input.enqueue(new TextEncoder().encode(s));
  if(code==="M114")push("X:20.00 Y:200.00 Z:7.00 E:0\r\n");
  if(code==="G90")return push("Error:reset\n");
  push("o");push("k\r\n");
 },releaseLock(){}};
 link.listen();
 assert.deepEqual(await link.position(),p);
 await assert.rejects(link.send("G90"),/reset/);
 await assert.rejects(link.send("M114"));
 assert.deepEqual(log,["M400","M114","G90"]);
 console.log("Serial OK");
}
serialTest().catch(e=>{console.error(e);process.exitCode=1});
assert(models.every(validProfile));
assert(!validProfile({...models[0],w:-1}));
assert.doesNotThrow(()=>plan(paths,{...c,machine:models[7]},{...p,x:218},true));
assert.throws(()=>plan(paths,{...c,machine:models[7]},{...p,z:295},true));
assert.doesNotThrow(()=>plan(paths,{...c,machine:{...models[0],x0:-110,y0:-110}},{x:-90,y:90,z:5},false));
const long="Книга ".repeat(80000);
const book=paginate(long,c);
assert(book.length>200);
assert.equal(book.flat().join(" "),long.trim());
assert(paginate(long,{...c,size:3}).length<book.length);
assert.throws(()=>paginate("я".repeat(500001),c));
assert.equal(paginate("я".repeat(500000),c).flat().join("").length,500000);
console.log("Pagination OK",book.length);
