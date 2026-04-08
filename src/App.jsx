import { useState, useRef, useEffect, useCallback } from "react";

const T = {
  bg: "#0d0b1a", surface: "#120f24", border: "#1e1a35",
  red: "#7C6FE0", redDim: "#5B4FD4", redBg: "rgba(124,111,224,0.07)",
  text: "#f0eeff", muted: "#9b96c0", dim: "#4a4570", faint: "#1a1730",
};

const GLOBAL_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,900;1,700&family=DM+Mono:wght@400;500&family=DM+Sans:wght@300;400;500;600&display=swap');
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
body { background: #0d0b1a; color: #f0eeff; font-family: 'DM Sans', sans-serif; -webkit-font-smoothing: antialiased; }
button { cursor: pointer; border: none; background: none; font-family: inherit; }
textarea, input { font-family: inherit; outline: none; }
@keyframes blink { 0%,100%{opacity:1} 50%{opacity:.2} }
@keyframes spin { to { transform: rotate(360deg); } }
@keyframes fadeUp { from { opacity:0; transform:translateY(14px); } to { opacity:1; transform:translateY(0); } }
@keyframes shimmer { 0%{background-position:-200% center} 100%{background-position:200% center} }
`;

function roundRect(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.arcTo(x+w,y,x+w,y+r,r);ctx.lineTo(x+w,y+h-r);ctx.arcTo(x+w,y+h,x+w-r,y+h,r);ctx.lineTo(x+r,y+h);ctx.arcTo(x,y+h,x,y+h-r,r);ctx.lineTo(x,y+r);ctx.arcTo(x,y,x+r,y,r);ctx.closePath();}
function wrapText(ctx,text,maxW){const words=String(text).split(" ");const lines=[];let line="";for(const w of words){const t=line?line+" "+w:w;if(ctx.measureText(t).width>maxW&&line){lines.push(line);line=w;}else line=t;}if(line)lines.push(line);return lines;}

function drawSlide(canvas,slide,index,total){if(!canvas||!slide)return;const W=1080,H=1080,PAD=88;canvas.width=W;canvas.height=H;const ctx=canvas.getContext("2d");ctx.fillStyle="#0d0b1a";ctx.fillRect(0,0,W,H);const g=ctx.createRadialGradient(W+20,-20,0,W+20,-20,600);g.addColorStop(0,"rgba(124,111,224,0.30)");g.addColorStop(0.5,"rgba(91,79,212,0.10)");g.addColorStop(1,"rgba(0,0,0,0)");ctx.fillStyle=g;ctx.fillRect(0,0,W,H);const lg=ctx.createLinearGradient(PAD,0,W*0.65,0);lg.addColorStop(0,"rgba(91,79,212,0.85)");lg.addColorStop(1,"rgba(91,79,212,0)");ctx.fillStyle=lg;ctx.fillRect(PAD,PAD-2,W-PAD*2,2);ctx.font="500 24px 'DM Mono',monospace";ctx.fillStyle="#4a4570";ctx.textAlign="right";ctx.fillText(String(index+1).padStart(2,"0")+" / "+String(total).padStart(2,"0"),W-PAD,PAD+4);ctx.textAlign="left";let Y=H-PAD;if(slide.cta){const label=slide.cta+"  →";ctx.font="500 28px 'DM Mono',monospace";const tw=ctx.measureText(label).width;const bh=66,bpx=44,bw=tw+bpx*2;const bx=PAD,by=Y-bh;roundRect(ctx,bx,by,bw,bh,bh/2);ctx.fillStyle="#7C6FE0";ctx.fill();ctx.fillStyle="#fff";ctx.fillText(label,bx+bpx,by+bh/2+10);Y=by-48;}if(slide.body){ctx.font="400 32px 'DM Sans',sans-serif";ctx.fillStyle="#9b96c0";const lines=wrapText(ctx,slide.body,W-PAD*2);const lh=52,bh=lines.length*lh;Y-=bh;lines.forEach((ln,i)=>ctx.fillText(ln,PAD,Y+i*lh+36));Y-=36;}if(slide.type==="stat"&&slide.stat){if(slide.stat.label){ctx.font="400 30px 'DM Sans',sans-serif";ctx.fillStyle="#9b96c0";const ll=wrapText(ctx,slide.stat.label,W-PAD*2);const lh=46,bh=ll.length*lh;Y-=bh;ll.forEach((ln,i)=>ctx.fillText(ln,PAD,Y+i*lh+30));Y-=28;}ctx.font="900 170px 'Playfair Display',serif";ctx.fillStyle="#7C6FE0";Y-=170;ctx.fillText(String(slide.stat.value),PAD,Y+150);Y-=40;}if(slide.headline&&slide.type!=="stat"){const FS=86,LH=98;const segments=String(slide.headline).split(/(\*[^*]+\*)/g);const tokens=[];for(const seg of segments){const isItalic=seg.startsWith("*")&&seg.endsWith("*");const txt=isItalic?seg.slice(1,-1):seg;for(const ch of txt)tokens.push({ch,italic:isItalic});}const lines=[];let lineTokens=[];let lineW=0;for(const tok of tokens){ctx.font=(tok.italic?"italic ":"")+"900 "+FS+"px 'Playfair Display',serif";const cw=ctx.measureText(tok.ch).width;if(lineW+cw>W-PAD*2&&lineTokens.length&&tok.ch!==" "){lines.push(lineTokens);lineTokens=[tok];lineW=cw;}else{lineTokens.push(tok);lineW+=cw;}}if(lineTokens.length)lines.push(lineTokens);const blockH=lines.length*LH;Y-=blockH;lines.forEach((lt,li)=>{let x=PAD;for(const tok of lt){ctx.font=(tok.italic?"italic ":"")+"900 "+FS+"px 'Playfair Display',serif";ctx.fillStyle=tok.italic?"#7C6FE0":"#f0eeff";ctx.fillText(tok.ch,x,Y+li*LH+FS);x+=ctx.measureText(tok.ch).width;}});Y-=44;}if(slide.eyebrow){ctx.font="500 22px 'DM Mono',monospace";ctx.fillStyle="#4a4570";Y-=28;ctx.fillText(String(slide.eyebrow).toUpperCase(),PAD,Y);Y-=24;}if(slide.badge){ctx.font="500 21px 'DM Mono',monospace";const bt=String(slide.badge).toUpperCase();const tw=ctx.measureText(bt).width;const bpx=32,bh=52,bw=tw+bpx*2+28;const bx=PAD,by=Y-bh;roundRect(ctx,bx,by,bw,bh,bh/2);ctx.strokeStyle="#5B4FD4";ctx.lineWidth=2;ctx.stroke();ctx.beginPath();ctx.arc(bx+bpx-8,by+bh/2,6,0,Math.PI*2);ctx.fillStyle="#7C6FE0";ctx.fill();ctx.fillStyle="#7C6FE0";ctx.fillText(bt,bx+bpx+10,by+bh/2+8);Y=by-20;}}

function SlidePreview({slide,index,total,width,height}){const ref=useRef(null);useEffect(()=>{if(ref.current&&slide)drawSlide(ref.current,slide,index,total);},[slide,index,total]);return <canvas ref={ref} style={{width,height,display:"block"}} />;}
function SlideImage({slide,index,total,style}){const[src,setSrc]=useState("");useEffect(()=>{if(!slide)return;const c=document.createElement("canvas");drawSlide(c,slide,index,total);setSrc(c.toDataURL("image/png"));},[slide,index,total]);if(!src)return <div style={{background:T.surface,...style}} />;return <img src={src} alt={"Slide "+(index+1)} style={{display:"block",...style}} />;}

function ExportModal({slides,initialIndex,onClose}){const[cur,setCur]=useState(initialIndex);const[dl,setDl]=useState("idle");const dlOne=useCallback((i)=>{const c=document.createElement("canvas");drawSlide(c,slides[i],i,slides.length);const a=document.createElement("a");a.href=c.toDataURL("image/png");a.download="slide-"+(i+1)+".png";document.body.appendChild(a);a.click();document.body.removeChild(a);},[slides]);const dlAll=useCallback(async()=>{setDl("running");for(let i=0;i<slides.length;i++){dlOne(i);await new Promise(r=>setTimeout(r,700));}setDl("done");},[slides,dlOne]);return(
  <div onClick={onClose} style={{position:"fixed",inset:0,zIndex:999,background:"rgba(0,0,0,0.85)",display:"flex",alignItems:"center",justifyContent:"center",backdropFilter:"blur(8px)"}}>
    <div onClick={e=>e.stopPropagation()} style={{background:"#120f24",border:"1px solid #2a2545",borderRadius:16,padding:28,width:440,display:"flex",flexDirection:"column",gap:16,maxHeight:"92vh",overflowY:"auto"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <span style={{fontFamily:"monospace",fontSize:10,color:T.dim,textTransform:"uppercase",letterSpacing:"0.1em"}}>Экспорт · {slides.length} слайдов</span>
        <button onClick={onClose} style={{color:T.dim,fontSize:22}}>×</button>
      </div>
      <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
        {slides.map((_,i)=><button key={i} onClick={()=>setCur(i)} style={{width:36,height:36,borderRadius:8,border:"1.5px solid "+(i===cur?T.red:T.border),background:i===cur?T.redBg:"transparent",color:i===cur?T.red:T.dim,fontFamily:"monospace",fontSize:12}}>{i+1}</button>)}
      </div>
      <div style={{borderRadius:8,overflow:"hidden",border:"1px solid "+T.border}}>
        <SlideImage slide={slides[cur]} index={cur} total={slides.length} style={{width:"100%",height:"auto"}} />
      </div>
      <button onClick={()=>dlOne(cur)} style={{padding:"13px",borderRadius:10,background:T.red,color:"#fff",fontFamily:"monospace",fontSize:12}}>↓  Скачать слайд {cur+1}  (1080×1080 PNG)</button>
      <button onClick={dlAll} disabled={dl==="running"} style={{padding:"11px",borderRadius:10,border:"1px solid "+(dl==="done"?T.border:T.redDim),background:"transparent",color:dl==="done"?T.dim:T.red,fontFamily:"monospace",fontSize:11,opacity:dl==="running"?0.5:1}}>
        {dl==="running"?"Скачиваем...":dl==="done"?"✓ Готово":"↓  Скачать все "+slides.length+" слайда"}
      </button>
    </div>
  </div>
);}

async function generateCarousel(topic,lang,apiKey,onStatus){
  const isRu=lang==="ru";
  const headers={"Content-Type":"application/json","x-api-key":apiKey,"anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-usage":"true"};
  onStatus(isRu?"Ищем данные...":"Searching...");
  const s=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers,body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:1000,tools:[{type:"web_search_20250305",name:"web_search"}],system:isRu?"Исследователь. ~300 слов: цифры, факты, цитаты. Только проза, на русском.":"Research assistant. ~300 word brief, real stats, plain prose.",messages:[{role:"user",content:(isRu?"Исследуй для Instagram-карусели: ":"Research for Instagram carousel: ")+'"'+topic+'"'}]})});
  const sd=await s.json();
  if(sd.error)throw new Error(sd.error.message);
  const brief=sd.content.filter(b=>b.type==="text").map(b=>b.text).join("\n");
  onStatus(isRu?"Собираем слайды...":"Building slides...");
  const g=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers,body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:1000,system:"Carousel designer. Raw JSON array only. All text in "+(isRu?"Russian":"English")+". Schema:[{slide,type:'cover'|'body'|'stat'|'cta',badge,eyebrow,headline:'max 7 words *accent*',body:'max 22 words',stat:{value,label},cta}]. 5 slides: 1=cover,2-3=body,4=stat(real#),5=cta. Editorial tone.",messages:[{role:"user",content:'Topic: "'+topic+'"\n\nResearch:\n'+brief}]})});
  const gd=await g.json();
  if(gd.error)throw new Error(gd.error.message);
  const raw=gd.content.find(b=>b.type==="text")?.text||"[]";
  return JSON.parse(raw.replace(/```json|```/g,"").trim());
}

function Label({c}){return(
  <div style={{fontFamily:"monospace",fontSize:9,letterSpacing:"0.18em",textTransform:"uppercase",color:T.dim,display:"flex",alignItems:"center",gap:8}}>
    {c}<div style={{flex:1,height:1,background:T.border}} />
  </div>
);}
function Spin(){return <div style={{width:13,height:13,border:"2px solid rgba(255,255,255,.25)",borderTopColor:"#fff",borderRadius:"50%",animation:"spin .7s linear infinite"}} />;}

function ApiKeyInput({apiKey,onChange}){
  const[show,setShow]=useState(false);
  const valid=apiKey.startsWith("sk-ant-");
  return(
    <div style={{display:"flex",flexDirection:"column",gap:6}}>
      <div style={{position:"relative"}}>
        <input
          type={show?"text":"password"}
          value={apiKey}
          onChange={e=>onChange(e.target.value)}
          placeholder="sk-ant-..."
          style={{width:"100%",background:T.surface,border:"1px solid "+(valid?T.redDim:T.border),borderRadius:8,padding:"9px 36px 9px 11px",color:T.text,fontSize:12,fontFamily:"monospace"}}
          onFocus={e=>e.target.style.borderColor=T.redDim}
          onBlur={e=>e.target.style.borderColor=valid?T.redDim:T.border}
        />
        <button onClick={()=>setShow(s=>!s)} style={{position:"absolute",right:10,top:"50%",transform:"translateY(-50%)",color:T.dim,fontSize:13,lineHeight:1}}>
          {show?"🙈":"👁"}
        </button>
      </div>
      {!valid&&<a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noreferrer" style={{fontFamily:"monospace",fontSize:9,color:T.redDim,textDecoration:"none",letterSpacing:"0.05em"}}>
        → Отримати ключ на console.anthropic.com
      </a>}
    </div>
  );
}

export default function App(){
  const[topic,setTopic]=useState("");
  const[slides,setSlides]=useState([]);
  const[active,setActive]=useState(0);
  const[loading,setLoading]=useState(false);
  const[status,setStatus]=useState("");
  const[error,setError]=useState("");
  const[exp,setExp]=useState(false);
  const[expIdx,setExpIdx]=useState(0);
  const[lang,setLang]=useState("ru");
  const[apiKey,setApiKey]=useState(()=>localStorage.getItem("cg_api_key")||"");

  const saveKey=useCallback(v=>{setApiKey(v);localStorage.setItem("cg_api_key",v);},[]);

  const S=0.265,PW=Math.round(1080*S),PH=Math.round(1080*S);
  const hasKey=apiKey.startsWith("sk-ant-");

  const go=useCallback(async()=>{
    if(!topic.trim()||!hasKey)return;
    setLoading(true);setError("");setSlides([]);setActive(0);
    try{const r=await generateCarousel(topic.trim(),lang,apiKey,setStatus);setSlides(r);}
    catch(e){setError(e.message||"Ошибка. Попробуй ещё раз.");}
    finally{setLoading(false);setStatus("");}
  },[topic,lang,apiKey,hasKey]);

  return(
    <>
      <style>{GLOBAL_CSS}</style>
      {exp&&slides.length>0&&<ExportModal slides={slides} initialIndex={expIdx} onClose={()=>setExp(false)} />}
      <div style={{minHeight:"100vh",background:"#0d0b1a"}}>
        <div style={{borderBottom:"1px solid "+T.border,padding:"14px 24px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <div style={{display:"inline-flex",alignItems:"center",gap:8,border:"1.5px solid "+T.redDim,borderRadius:100,padding:"5px 14px",color:T.red,fontFamily:"monospace",fontSize:10,letterSpacing:"0.12em",textTransform:"uppercase"}}>
            <div style={{width:5,height:5,borderRadius:"50%",background:T.red,animation:"blink 2s infinite"}} />
            Carousel Generator · Codeco
          </div>
          <span style={{fontFamily:"monospace",fontSize:10,color:"#2a2545"}}>1080×1080 · PNG</span>
        </div>
        <div style={{display:"flex",height:"calc(100vh - 53px)"}}>
          <div style={{width:280,flexShrink:0,borderRight:"1px solid "+T.border,padding:"20px 18px",display:"flex",flexDirection:"column",gap:16,overflowY:"auto"}}>
            <Label c="API Ключ" />
            <ApiKeyInput apiKey={apiKey} onChange={saveKey} />
            <Label c="Язык" />
            <div style={{display:"flex",gap:6}}>
              {["ru","en"].map(l=><button key={l} onClick={()=>setLang(l)} style={{flex:1,padding:"7px",borderRadius:6,border:"1px solid "+(lang===l?T.redDim:T.border),background:lang===l?T.redBg:"transparent",color:lang===l?T.red:T.dim,fontFamily:"monospace",fontSize:11}}>{l==="ru"?"🇷🇺 RU":"🇺🇸 EN"}</button>)}
            </div>
            <Label c="Тема" />
            <textarea value={topic} onChange={e=>setTopic(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();go();}}} placeholder="например: 8 скрытых команд в Claude Code" rows={4} style={{width:"100%",background:T.surface,border:"1px solid "+T.border,borderRadius:8,padding:"11px 13px",color:T.text,fontSize:13,lineHeight:1.6,resize:"none"}} onFocus={e=>e.target.style.borderColor=T.redDim} onBlur={e=>e.target.style.borderColor=T.border} />
            <button onClick={go} disabled={loading||!topic.trim()||!hasKey} style={{width:"100%",padding:"12px",borderRadius:8,background:loading?T.faint:T.red,color:"#fff",fontFamily:"monospace",fontSize:12,letterSpacing:"0.07em",opacity:(!topic.trim()||!hasKey)&&!loading?0.4:1,display:"flex",alignItems:"center",justifyContent:"center",gap:10}}>
              {loading?<><Spin />Генерируем...</>:"Создать карусель →"}
            </button>
            {!hasKey&&<div style={{fontFamily:"monospace",fontSize:10,color:T.dim,textAlign:"center"}}>Введіть API ключ вище</div>}
            {status&&<div style={{fontFamily:"monospace",fontSize:10,color:T.red,display:"flex",alignItems:"center",gap:8}}><div style={{width:4,height:4,borderRadius:"50%",background:T.red,animation:"blink 1.2s infinite"}} />{status}</div>}
            {error&&<div style={{padding:"9px 12px",background:T.redBg,border:"1px solid rgba(124,111,224,0.2)",borderRadius:8,fontFamily:"monospace",fontSize:10,color:T.red}}>{error}</div>}
            {slides.length>0&&<>
              <div style={{height:1,background:T.border}} />
              <Label c="Экспорт" />
              <button onClick={()=>{setExpIdx(active);setExp(true);}} style={{width:"100%",padding:"10px",borderRadius:8,border:"1px solid "+T.border,background:"transparent",color:T.muted,fontFamily:"monospace",fontSize:11}}>Скачать слайд {active+1} →</button>
              <button onClick={()=>{setExpIdx(0);setExp(true);}} style={{width:"100%",padding:"10px",borderRadius:8,border:"1px solid "+T.redDim,background:T.redBg,color:T.red,fontFamily:"monospace",fontSize:11}}>Скачать все {slides.length} слайда →</button>
            </>}
          </div>
          <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:slides.length||loading?"flex-start":"center",padding:"32px 20px",gap:18,overflowY:"auto"}}>
            {!slides.length&&!loading&&<div style={{textAlign:"center"}}>
              <div style={{fontFamily:"serif",fontSize:24,fontWeight:700,color:T.text,marginBottom:8}}>Введи тему</div>
              <div style={{fontSize:13,color:T.muted,maxWidth:260,lineHeight:1.7,margin:"0 auto"}}>Claude ищет данные в интернете и собирает 5 слайдов готовых к публикации</div>
            </div>}
            {loading&&<div style={{width:PW,height:PH,borderRadius:8,background:"linear-gradient(90deg,"+T.surface+" 25%,#1e1940 50%,"+T.surface+" 75%)",backgroundSize:"200% 100%",animation:"shimmer 1.8s infinite"}} />}
            {slides.length>0&&!loading&&<>
              <div style={{borderRadius:6,overflow:"hidden",border:"1px solid "+T.border,cursor:"pointer"}} onClick={()=>{setExpIdx(active);setExp(true);}}>
                <SlidePreview slide={slides[active]} index={active} total={slides.length} width={PW} height={PH} />
              </div>
              <div style={{fontFamily:"monospace",fontSize:10,color:T.dim}}>Слайд {active+1} из {slides.length} · нажми для экспорта</div>
            </>}
          </div>
          {slides.length>0&&<div style={{width:134,flexShrink:0,borderLeft:"1px solid "+T.border,padding:"18px 10px",display:"flex",flexDirection:"column",gap:9,overflowY:"auto"}}>
            <div style={{fontFamily:"monospace",fontSize:8,letterSpacing:"0.15em",textTransform:"uppercase",color:T.dim,marginBottom:2}}>Слайды</div>
            {slides.map((slide,i)=><button key={i} onClick={()=>setActive(i)} style={{padding:0,background:"none",border:"none",cursor:"pointer"}}>
              <div style={{border:"1.5px solid "+(active===i?T.redDim:T.border),borderRadius:5,overflow:"hidden",position:"relative"}}>
                <SlidePreview slide={slide} index={i} total={slides.length} width={114} height={114} />
                {active===i&&<div style={{position:"absolute",inset:0,background:"rgba(124,111,224,0.07)"}} />}
              </div>
              <div style={{fontFamily:"monospace",fontSize:8,color:active===i?T.red:T.dim,marginTop:3,textTransform:"uppercase"}}>{String(i+1).padStart(2,"0")} · {slide.type}</div>
            </button>)}
          </div>}
        </div>
      </div>
    </>
  );
}
