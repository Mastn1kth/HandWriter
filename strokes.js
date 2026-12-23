"use strict";
// Координаты узлов на сетке 4 × 6, пробел отделяет штрихи.
const alphabet = {
А:"062046 1444",Б:"4000063645443303",В:"06003041423303 3344453606",
Г:"060040",Д:"06051520303545 0545 4546",Е:"40000646 0333",Ё:"41010646 0333 1011 3031",
Ж:"002340 062346 2026",З:"01103041423313 334445361605",
И:"00064046",Й:"02064146 102130",К:"0006 400346",Л:"0611204046",М:"0600234046",
Н:"0006 0343 4046",О:"103041453616050110",П:"06004046",Р:"06003041423303",
С:"4130100105163645",Т:"0040 2026",У:"002340 231606",Ф:"2026 021131424334140302",
Х:"0046 4006",Ц:"00053530 354546",Ч:"00021343 4046",Ш:"00064640 2026",Щ:"00053530 354546 1510",
Ъ:"0010163645443313",Ы:"00062635342303 4046",Ь:"00063645443303",
Э:"0110304145361605 1343",Ю:"0006 0313 201115263645413020",Я:"46401001021343 2306",
A:"062046 1444",B:"06003041423303 3344453606",C:"4130100105163645",D:"06002041452606",
E:"40000646 0333",F:"060040 0333",G:"41301001051636454323",H:"0006 0343 4046",I:"1030 2026 1636",
J:"004045361605",K:"0006 400346",L:"000646",M:"0600234046",N:"06004640",O:"103041453616050110",
P:"06003041423303",Q:"103041453616050110 2446",R:"06003041423303 2346",S:"413010010213334445361605",
T:"0040 2026",U:"000516364540",V:"002640",W:"0006234640",X:"0046 4006",Y:"002340 2326",Z:"00400646",
0:"103041453616050110",1:"022026 0646",2:"01103041420646",3:"004023334445361605",4:"3036 200444",
5:"400003334445361605",6:"40300105163645443303",7:"004016",8:"103041423313020110 1304051636454433",
9:"06364541301001021343", ".":"2526",",":"2517","!":"2024 2526","?":"01103041422324 2526",
":":"2122 2526",";":"2122 2517","-":"0343","+":"0343 2125","=":"0242 0444","/":"0640",
"(":"30111536",")":"10313516",'"':"1012 3032","'":"2022","%":"0640 00110100 35464635","_":"0646"
};

const MAX_TEXT=500000;
function paginate(raw,c){
 if(raw.length>MAX_TEXT)throw Error("Максимум 500 000 знаков");
 const text=raw.normalize().replace(/[–—−]/g,"-").replace(/[«»“”]/g,'"').replace(/…/g,"...");
 const cols=Math.floor((c.width-c.left-c.right)/(c.size*.9));
 const rows=1+Math.floor((c.height-4-c.top+1e-8)/c.pitch);
 if(cols<1||c.top<c.size+1||c.pitch<c.size*1.2||rows<1)throw Error("Проверьте поля, высоту букв и шаг строк");
 const missing=new Set();
 for(const ch of text)if(!/\s/.test(ch)&&!alphabet[ch.toUpperCase()])missing.add(ch);
 if(missing.size)throw Error("Нет знаков в шрифте — "+[...missing].slice(0,12).join(" "));
 const sheets=[];
 let lines=[];
 function push(line){
  if(lines.length===rows){
   if(lines.some(Boolean))sheets.push(lines);
   lines=[];
  }
  lines.push(line);
 }
 for(const paragraph of text.split(/\r\n?|\n/)){
  let line="";
  for(let word of paragraph.trim().split(/\s+/)){
   if(line&&line.length+1+word.length>cols){push(line);line=""}
   while(word.length>cols){push(word.slice(0,cols));word=word.slice(cols)}
   line+=(line?" ":"")+word;
  }
  push(line);
 }
 if(lines.some(Boolean)||!sheets.length)sheets.push(lines);
 return sheets;
}
// Векторные координаты нужны только для открытой страницы.
function tracePage(lines,c){
 const paths=[];
 if(lines.reduce((sum,line)=>sum+line.length,0)>30000)throw Error("Более 30 000 знаков на листе. Уменьшите лист или увеличьте буквы");
 lines.forEach((line,row)=>{
  const y=c.top+row*c.pitch;
  for(let x=0;x<line.length;x++){
   const ch=line[x];
   if(ch===" ")continue;
   const key=ch.toUpperCase(),h=c.size*(key===ch?1:.79);
   for(const stroke of alphabet[key].split(" ")){
    paths.push(stroke.match(/../g).map(([a,b])=>[
     c.left+x*c.size*.9+(+a+(6-b)*c.slope)*c.size/6,y-(6-b)*h/6
    ]));
   }
  }
 });
 return paths;
}
function plan(paths,c,p,dry){
 if(!paths.length)throw Error("Нет текста");
 const m=c.machine;
 const z=p.z+(dry?3:0), up=p.z+5;
 if(!(p.z>=0 && up<=m.z-5 && c.speed>=5 && c.speed<=40))throw Error("Проверьте Z и скорость");
 const lift="G1 Z"+up.toFixed(3)+" F240";
 function xy(x,y,f){
  if(!(x>=m.x0+1 && x<=m.x0+m.w-1 && y>=m.y0+1 && y<=m.y0+m.h-1))throw Error("Траектория за пределами профиля. Измените положение листа или поля");
  return "G1 X"+x.toFixed(3)+" Y"+y.toFixed(3)+" F"+f;
 }
 const home=xy(p.x,p.y,1500);
 const groups=[["G90",lift,"M400"]];
 for(const path of paths){
  const moves=path.map(([x,y],i)=>xy(p.x+x-c.left,p.y-y+c.top,i?c.speed*60:1500));
  groups.push([moves.shift(),"G1 Z"+z.toFixed(3)+" F240",...moves,lift,"M400"]);
 }
 groups.push([home,"M400"]);
 return groups;
}
if(typeof module!=="undefined")module.exports={paginate,tracePage,plan,alphabet};
