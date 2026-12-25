(() => {
  "use strict";
  const S=Solar, $=id=>document.getElementById(id), map=$("map");
  const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");};
  const sample=()=>({version:1,latitude:40,date:today(),time:780,objects:[
    {id:"b1",type:"building",name:"North pavilion",x:112,y:68,width:16,depth:8,height:8},
    {id:"b2",type:"building",name:"East wing",x:702,y:85,width:12,depth:12,height:6},
    {id:"t1",type:"tree",name:"Plane tree",x:280,y:129,radius:3,height:9},
    {id:"t2",type:"tree",name:"Maple",x:478,y:250,radius:3.5,height:7},
    {id:"t3",type:"tree",name:"Garden tree",x:147,y:299,radius:2.5,height:6},
    {id:"s1",type:"seat",name:"Seat A",x:243,y:175},
    {id:"s2",type:"seat",name:"Seat B",x:405,y:286},
    {id:"s3",type:"seat",name:"Seat C",x:574,y:170}
  ]});
  const copy=o=>JSON.parse(JSON.stringify(o));
  const escape=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const storageKey="shadeshift-lab-v1";
  function validate(raw){
    if(!raw || raw.version!==1 || !Array.isArray(raw.objects) || raw.objects.length>60 ||
      !Number.isFinite(raw.latitude) || raw.latitude < -65 || raw.latitude>65 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(raw.date) || !Number.isFinite(Date.parse(raw.date)) ||
      !Number.isFinite(raw.time) || raw.time<360 || raw.time>1080) throw Error("Invalid plan");
    const ids=new Set();
    const objects=raw.objects.map(o=>{
      if(!o || !["tree","building","seat"].includes(o.type) || typeof o.id!=="string" || ids.has(o.id) ||
        typeof o.name!=="string" || !Number.isFinite(o.x) || !Number.isFinite(o.y))throw Error("Invalid object");
      ids.add(o.id);
      const v={id:o.id.slice(0,80),type:o.type,name:o.name.slice(0,40),x:S.clamp(o.x,20,780),y:S.clamp(o.y,20,400)};
      if(o.type!=="seat"){
        if(!Number.isFinite(o.height) || o.height<1 || o.height>30)throw Error("Invalid height");
        v.height=o.height;
        if(o.type==="tree"){
          if(!Number.isFinite(o.radius) || o.radius<.5 || o.radius>8)throw Error("Invalid canopy");
          v.radius=o.radius;
        }else{
          if(!Number.isFinite(o.width)||!Number.isFinite(o.depth)||o.width<1||o.width>40||o.depth<1||o.depth>30)throw Error("Invalid building");
          v.width=o.width;v.depth=o.depth;
        }
      }
      return v;
    });
    return {version:1,latitude:raw.latitude,date:raw.date,time:raw.time,objects};
  }
  let state=sample(), selected=null, history=[], timer=null, drag=null, toastTimer;
  try{const saved=localStorage.getItem(storageKey);if(saved)state=validate(JSON.parse(saved));}catch(_){}
  function save(){try{localStorage.setItem(storageKey,JSON.stringify(state));}catch(_){}}
  function checkpoint(){history.push(copy(state));if(history.length>50)history.shift();$("undo").disabled=false;}
  function toast(message){$("toast").textContent=message;$("toast").classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").classList.remove("show"),2500);}
  const points=p=>p.map(v=>v.map(n=>n.toFixed(1)).join(",")).join(" ");
  const timeString=m=>{const h=Math.floor(m/60), min=Math.floor(m%60);return (h%12||12)+":"+String(min).padStart(2,"0")+(h<12?" AM":" PM");};
  const dir=a=>["N","NE","E","SE","S","SW","W","NW"][Math.round(a/45)%8];
  function baseMap(){
    return `<defs>
      <pattern id="pavers" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="#e9dfbf"/><path d="M0 0H20V20" fill="none" stroke="#cbbf9c" stroke-width=".7"/><path d="M3 5h2m9 10h2" stroke="#d7c9a4" stroke-width="1"/></pattern>
      <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="7" height="7" fill="#778e9b" fill-opacity=".73"/><path d="M0 0V7" stroke="#a8bac1" stroke-width="2" opacity=".7"/></pattern>
      <pattern id="roof" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#89869a"/><path d="M0 0H12" stroke="#a7a4b4" stroke-width="2"/></pattern>
      <clipPath id="plot"><rect x="20" y="20" width="760" height="380" rx="8"/></clipPath>
    </defs>
    <rect width="800" height="420" fill="#c3cfb2"/>
    <g clip-path="url(#plot)"><rect x="20" y="20" width="760" height="380" fill="url(#pavers)"/>
      <path d="M20 215H780 M360 20V400" stroke="#f7edcf" stroke-width="26" opacity=".7"/>
      <path d="M20 202H780 M20 228H780 M347 20V400 M373 20V400" stroke="#cfc29e" stroke-width="1.2" opacity=".8"/>
      <rect x="25" y="370" width="750" height="25" rx="4" fill="#b2c49c" stroke="#8eaa7e"/>
      <path d="M30 382h738" stroke="#9caf87" stroke-dasharray="2 5"/>
    </g>
    <rect x="20" y="20" width="760" height="380" rx="8" fill="none" stroke="#a9ab90" stroke-width="2"/>
    <g transform="translate(749 354)" pointer-events="none"><circle r="20" fill="#f8f5e7" stroke="#b3ad96"/><path d="M0 -13L5 6 0 3 -5 6Z" fill="#45634d"/><text y="-23" text-anchor="middle" font-size="10" font-weight="700" fill="#405642">N</text></g>
    <g transform="translate(665 388)" pointer-events="none"><path d="M0 -4v5h50v-5" fill="none" stroke="#53624b" stroke-width="1.5"/><text x="25" y="-7" text-anchor="middle" font-size="9" fill="#53624b">5 m</text></g>`;
  }
  function objectArt(o, shaded){
    const name=escape(o.name), sel=selected===o.id?" selected":"";
    let art="",outline="";
    if(o.type==="building"){
      const w=o.width*10,d=o.depth*10,x=o.x-w/2,y=o.y-d/2;
      art=`<rect x="${x+3}" y="${y+5}" width="${w}" height="${d}" rx="3" fill="#5b5b68" opacity=".45"/>
      <rect x="${x}" y="${y}" width="${w}" height="${d}" rx="3" fill="url(#roof)" stroke="#575468" stroke-width="2"/>
      <rect x="${x+5}" y="${y+5}" width="${Math.max(1,w-10)}" height="${Math.max(1,d-10)}" rx="2" fill="none" stroke="#c2bfce"/>
      <path d="M${x+8} ${y+d-9}h${Math.max(1,w-16)}" stroke="#6a667a" stroke-width="2"/>`;
      outline=`<rect class="selection" x="${x-4}" y="${y-4}" width="${w+8}" height="${d+8}" rx="5"/>`;
    }else if(o.type==="tree"){
      const r=o.radius*10;
      art=`<circle cx="${o.x}" cy="${o.y}" r="${r+4}" fill="#b9c5a0" stroke="#90a77d"/>
        <circle cx="${o.x}" cy="${o.y}" r="${r}" fill="#65946b" stroke="#426e4b" stroke-width="1.5"/>`;
      for(let i=0;i<8;i++){let a=i*Math.PI/4;art+=`<circle cx="${o.x+Math.cos(a)*r*.53}" cy="${o.y+Math.sin(a)*r*.53}" r="${r*.39}" fill="${i%2?"#78a57a":"#86af7c"}" opacity=".85"/>`;}
      art+=`<circle cx="${o.x-2}" cy="${o.y-3}" r="${r*.28}" fill="#a0bc89"/>`;
      outline=`<circle class="selection" cx="${o.x}" cy="${o.y}" r="${r+8}"/>`;
    }else{
      art=`<circle cx="${o.x}" cy="${o.y}" r="11" fill="${shaded?"#4c7082":"#b76841"}" stroke="#fff8df" stroke-width="2.5"/>
      <path d="M${o.x-5} ${o.y-3}h10m-10 4h10m-8 4v2m6-2v2" stroke="white" stroke-width="1.7" stroke-linecap="round"/>`;
      outline=`<circle class="selection" cx="${o.x}" cy="${o.y}" r="15"/>`;
    }
    return `<g class="map-object${sel}" data-id="${escape(o.id)}" tabindex="0" role="button" aria-label="Select ${name}">${art}${outline}<title>${name}</title></g>`;
  }
  function renderMap(s,rep){
    const shadows=state.objects.map(o=>S.shadow(o,s)).filter(p=>p.length).map(p=>`<polygon points="${points(p)}" fill="url(#hatch)"/>`).join("");
    const seats=new Map(rep.seats.map(o=>[o.id,o.shaded]));
    const ordered=state.objects.filter(o=>o.type!=="seat").concat(state.objects.filter(o=>o.type==="seat"));
    map.innerHTML=baseMap()+`<g clip-path="url(#plot)" pointer-events="none">${shadows}</g>`+ordered.map(o=>objectArt(o,seats.get(o.id))).join("");
  }
  function renderEditor(){
    const o=state.objects.find(v=>v.id===selected), ed=$("editor");
    if(!o){ed.innerHTML='<p class="muted">Select a tree, building or seat on the canvas to edit it.</p>';return;}
    const field=(key,label,min,max,step)=>`<label>${label}<input type="number" data-field="${key}" min="${min}" max="${max}" step="${step}" value="${o[key]}"></label>`;
    ed.innerHTML=`<h3>Edit ${escape(o.type)}</h3><label>Name<input data-field="name" maxlength="40" value="${escape(o.name)}"></label><div class="fields">
      ${o.type==="tree"?field("radius","Canopy radius (m)",.5,8,.5)+field("height","Height (m)",1,30,.5):""}
      ${o.type==="building"?field("width","Width (m)",1,40,.5)+field("depth","Depth (m)",1,30,.5)+field("height","Height (m)",1,30,.5):""}</div>
      <button class="text-btn" id="remove">Remove object</button>`;
    ed.querySelectorAll("[data-field]").forEach(input=>input.addEventListener("change",()=>{
      const k=input.dataset.field, val=k==="name"?input.value.trim().slice(0,40):Number(input.value);
      if(k==="name"?!val:(!Number.isFinite(val)||val<Number(input.min)||val>Number(input.max))){renderEditor();return;}
      checkpoint();o[k]=val;save();render(false);renderEditor();
    }));
    $("remove").onclick=()=>{checkpoint();state.objects=state.objects.filter(v=>v.id!==selected);selected=null;save();render();toast("Object removed");};
  }
  function render(editor=true){
    const s=S.sun(state.latitude,state.date,state.time), rep=S.report(state.objects,s);
    renderMap(s,rep);
    $("time").value=state.time;$("timeLabel").textContent=timeString(state.time);
    $("latitude").value=state.latitude;$("latValue").textContent=Math.abs(state.latitude)+"°"+(state.latitude<0?" S":state.latitude>0?" N":"");
    $("date").value=state.date;
    $("percent").textContent=rep.percent+"%";
    $("ring").style.background=`conic-gradient(#315b47 ${rep.percent}%,#e7eadf 0)`;
    $("metricText").textContent="Estimated at "+timeString(state.time);
    const count=rep.seats.filter(v=>v.shaded).length;
    $("seatCount").textContent=`${count} of ${rep.seats.length} seats shaded`;
    $("seatAdvice").textContent=!rep.seats.length?"Add a seat to check its shade.":count===rep.seats.length?"All seats have shade right now.":"Move seats or objects to explore shade.";
    $("sunReadout").textContent=s.up<=0?"☾ Sun below horizon · No direct sunlight":`☀ Sun altitude ${Math.round(s.altitude)}°  ·  Bearing ${dir(s.azimuth)} (${Math.round(s.azimuth)}°)`;
    renderHours();
    $("undo").disabled=!history.length;
    if(editor)renderEditor();
  }
  function renderHours(){
    const seats=state.objects.filter(o=>o.type==="seat");
    const hours=Array.from({length:13},(_,i)=>{
      const minute=360+i*60,s=S.sun(state.latitude,state.date,minute);
      const shadows=state.objects.map(o=>S.shadow(o,s)).filter(p=>p.length);
      const count=seats.filter(o=>shadows.some(p=>S.inside(o.x,o.y,p))).length;
      return {minute,count,percent:seats.length?100*count/seats.length:0,daylight:s.up>0};
    });
    const best=hours.filter(h=>h.daylight).sort((a,b)=>b.count-a.count||Math.abs(a.minute-state.time)-Math.abs(b.minute-state.time))[0];
    $("bestTime").textContent=seats.length && best && best.count ? "Best sampled hour · "+timeString(best.minute) : "No shaded seats sampled";
    $("hours").innerHTML=hours.map(h=>`<button class="hour${Math.abs(h.minute-state.time)<30?" active":""}" data-minute="${h.minute}" title="${timeString(h.minute)} · ${h.count} of ${seats.length} seats shaded" aria-label="${timeString(h.minute)}, ${h.count} of ${seats.length} seats shaded"><span class="bar"><i style="height:${h.percent}%"></i></span><small>${h.minute/60%12||12}</small></button>`).join("");
  }
  $("hours").addEventListener("click",e=>{
    const b=e.target.closest("[data-minute]");if(!b)return;
    stop();state.time=Number(b.dataset.minute);render(false);save();
  });
  function select(id){selected=id;render();}
  function position(e){const p=map.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(map.getScreenCTM().inverse());}
  map.addEventListener("pointerdown",e=>{
    const g=e.target.closest("[data-id]");if(!g){select(null);return;}
    const o=state.objects.find(v=>v.id===g.dataset.id);if(!o)return;
    const p=position(e);selected=o.id;drag={id:o.id,startX:p.x,startY:p.y,x:o.x,y:o.y,moved:false};
    map.setPointerCapture(e.pointerId);render();
  });
  map.addEventListener("pointermove",e=>{
    if(!drag)return;const p=position(e),o=state.objects.find(v=>v.id===drag.id);if(!o)return;
    const dx=p.x-drag.startX,dy=p.y-drag.startY;
    if(!drag.moved && Math.hypot(dx,dy)<2)return;
    if(!drag.moved){checkpoint();drag.moved=true;}
    o.x=S.clamp(drag.x+dx,20,780);o.y=S.clamp(drag.y+dy,20,400);render(false);
  });
  const end=()=>{if(drag && drag.moved)save();drag=null;};
  map.addEventListener("pointerup",end);map.addEventListener("pointercancel",end);
  map.addEventListener("keydown",e=>{
    const g=e.target.closest("[data-id]");if(!g)return;
    if(e.key==="Enter"||e.key===" "){e.preventDefault();select(g.dataset.id);focusObject(g.dataset.id);}
    const delta={ArrowLeft:[-5,0],ArrowRight:[5,0],ArrowUp:[0,-5],ArrowDown:[0,5]}[e.key];
    if(delta){e.preventDefault();const id=g.dataset.id,o=state.objects.find(v=>v.id===id);checkpoint();selected=id;o.x=S.clamp(o.x+delta[0],20,780);o.y=S.clamp(o.y+delta[1],20,400);save();render();focusObject(id);}
  });
  function focusObject(id){Array.from(map.querySelectorAll("[data-id]")).find(g=>g.dataset.id===id)?.focus();}
  document.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>{
    if(state.objects.length>=60){toast("Plan limit reached");return;}
    checkpoint();const type=b.dataset.add,id="o"+Date.now()+Math.random().toString(36).slice(2,7);
    const o={id,type,name:type[0].toUpperCase()+type.slice(1),x:360+Math.random()*50,y:200+Math.random()*30};
    if(type==="tree"){o.radius=3;o.height=7;}if(type==="building"){o.width=10;o.depth=7;o.height=6;}
    state.objects.push(o);selected=id;save();render();toast("Added "+type+" · drag to position");
  });
  $("undo").onclick=()=>{if(!history.length)return;state=history.pop();selected=null;save();render();toast("Change undone");};
  function stop(){if(timer){clearInterval(timer);timer=null;}$("play").textContent="▶ Play day";}
  $("play").onclick=()=>{
    if(timer){stop();save();return;}
    if(state.time>=1080)state.time=360;
    $("play").textContent="Ⅱ Pause";
    timer=setInterval(()=>{state.time=Math.min(1080,state.time+10);render(false);if(state.time>=1080){stop();save();}},100);
  };
  $("time").oninput=e=>{stop();state.time=Number(e.target.value);render(false);save();};
  $("latitude").oninput=e=>{stop();state.latitude=Number(e.target.value);render(false);save();};
  $("date").onchange=e=>{if(!e.target.value)return;stop();state.date=e.target.value;render(false);save();};
  $("help").onclick=()=>$("guide").showModal();$("closeGuide").onclick=()=>$("guide").close();
  $("reset").onclick=()=>$("confirmReset").showModal();$("cancelReset").onclick=()=>$("confirmReset").close();
  $("doReset").onclick=()=>{stop();checkpoint();state=sample();selected=null;save();render();$("confirmReset").close();toast("Sample restored");};
  $("export").onclick=()=>{
    const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");
    a.href=url;a.download="shadeshift-"+state.date+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  $("import").onclick=()=>$("file").click();
  $("file").onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    try{if(file.size>200000)throw Error();const next=validate(JSON.parse(await file.text()));stop();checkpoint();state=next;selected=null;save();render();toast("Plan imported");}
    catch(_){toast("Could not load this plan. Choose a valid ShadeShift JSON file.");}
    e.target.value="";
  };
  render();save();
})();
