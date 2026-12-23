from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(channel="msedge")
 p=b.new_page(viewport={"width":1440,"height":920})
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))

 url=Path("index.html").resolve().as_uri()
 p.goto(url)
 assert p.evaluate("!!navigator.serial")
 assert p.locator("#paper path").count()==4
 p.select_option("#model","7")
 assert "300 × 300" in p.inner_text("#volume")
 p.click("#customize")
 p.fill("input[name=name]","Test 350")
 p.fill("input[name=w]","350")
 p.click("form .dark")
 assert "350 × 300" in p.inner_text("#volume")
 p.reload()
 p.select_option("#model",label="Test 350")
 assert "350 × 300" in p.inner_text("#volume")
 p.select_option("#model","0")
 p.screenshot(path="preview.png")
 full=p.get_attribute("#ink","d")
 assert len(full)>50
 p.click("#play")
 p.wait_for_function("document.querySelector('#seek').value<1000")
 p.click("#play")
 assert len(p.get_attribute("#ink","d"))<len(full)
 p.locator("#seek").press("End")
 assert p.get_attribute("#ink","d")==full
 p.on("dialog",lambda d:d.accept())
 p.fill("#source","Тест")
 p.fill("#pitch","6")
 with p.expect_download() as save:
  p.click("#save")
 data=save.value.path().read_bytes()
 p.click("#clear")
 p.fill("#pitch","7")
 p.set_input_files("#projectFile",{"name":"page.json","mimeType":"application/json","buffer":data})
 p.wait_for_function("document.querySelector('#source').value==='Тест'")
 assert p.input_value("#pitch")=="6"
 p.set_input_files("#projectFile",{"name":"bad.json","mimeType":"application/json","buffer":b'{}'})
 p.wait_for_function("document.querySelector('#status').textContent.includes('JSON')")
 assert p.input_value("#source")=="Тест"
 p.fill("#source","Я\n"*45)
 p.click("#next")
 assert "2 из 2" in p.inner_text("#page")
 p.set_input_files("#file",{"name":"book.txt","mimeType":"text/plain","buffer":("Книга "*80000).encode()})
 p.wait_for_function("document.querySelector('#source').value.length===480000")
 total=int(p.get_attribute("#number","max"))
 assert total>200
 p.fill("#number",str(total))
 p.click("#jump button")
 assert f"{total} из {total}" in p.inner_text("#page")
 p.click("#smaller")
 assert p.input_value("#size")=="3.9"
 for _ in range(4): p.click("#smaller")
 assert int(p.get_attribute("#number","max"))<total
 for _ in range(5): p.click("#larger")
 assert int(p.get_attribute("#number","max"))==total
 p.fill("#height","30")
 p.fill("#source","Я\n\nЯ")
 assert "1 из 2" in p.inner_text("#page")
 p.evaluate("""()=>{
 window.notes=[];
 const start=OscillatorNode.prototype.start;
 OscillatorNode.prototype.start=function(...args){
 notes.push(this.frequency.value);return start.apply(this,args)
 }
 }""")
 p.click("#listen")
 p.wait_for_function("notes.length===4")
 p.evaluate("""()=>{
 let s,z=7;
 window.sent=[];
 const port={
 open:async()=>{},close:async()=>{},
 readable:new ReadableStream({start(c){s=c}}),
 writable:new WritableStream({write(bytes){
 const t=new TextDecoder().decode(bytes).trim();
 sent.push(t);
 if(t.startsWith('G1 Z'))z=parseFloat(t.slice(4));
 const reply=t==='M115'?'FIRMWARE_NAME:Marlin 2.0\\n':t==='M114'?'X:20 Y:200 Z:'+z+' E:0\\n':'';
 s.enqueue(new TextEncoder().encode(reply+'ok\\n'));
 }})};
 Object.defineProperty(navigator,'serial',{value:{requestPort:async()=>port}});
 }""")
 p.set_default_timeout(8000)
 p.click("#connect")
 p.check("#safe")
 assert p.is_disabled("#model")
 p.click("#capture")
 p.click("#dry")
 p.wait_for_selector("#write:enabled")
 assert "G1 Z7.000 F240" not in p.evaluate("sent")
 p.click("#write")
 p.wait_for_selector("#finished[open]")
 assert p.inner_text("#doneTitle")=="Переверните лист"
 assert p.evaluate("notes.length")==8
 sent=p.evaluate("sent.length")
 p.click("#advance")
 assert "2 из 2" in p.inner_text("#page")
 assert p.is_disabled("#dry") and p.is_disabled("#write")
 assert sent==p.evaluate("sent.length")
 p.check("#safe")
 p.click("#capture")
 p.click("#dry")
 p.click("#write")
 p.wait_for_selector("#finished[open]")
 assert p.is_hidden("#advance") and p.evaluate("notes.length")==11
 p.click("#dismiss")
 p.uncheck("#sound")
 p.check("#safe")
 p.click("#capture")
 assert "G1 Z7.000 F240" in p.evaluate("sent")
 p.click("#dry")
 p.wait_for_selector("#write:enabled")
 p.click("#write")
 p.wait_for_selector("#finished[open]")
 assert p.evaluate("notes.length")==11
 p.click("#dismiss")
 p.check("#safe")
 p.click("#capture")
 p.click("#dry")
 p.wait_for_selector("#write:enabled")
 p.fill("#source","Новое")
 assert p.is_disabled("#write") and p.is_disabled("#dry")
 p.click("#connect")
 assert not errors,errors
 print("Edge OK",p.evaluate("sent.length"))
 b.close()
