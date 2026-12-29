// The same synthetic <hhhBB catalog and projection as the Office example.
// The site streams raw records so a visitor can rotate before the full file arrives.
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const ko = document.documentElement.lang === "ko";
  const t = (en,kr) => ko ? kr : en;
  const viewer=$("viewer"), c=$("galaxy"), ctx=c.getContext("2d");
  const controls=viewer.querySelector("fieldset"), status=$("loading"), retry=$("retry");
  const W=c.width=1200, H=c.height=818, cx=W/2, cy=H/2;
  const count=1048576, size=count*8;
  const dataURL=new URL("stars.bin",document.currentScript.src);
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let stars;
  // Sum the energy of all projected records before mapping it to display RGB.
  const r = new Float32Array(W*H), g = new Float32Array(W*H), b = new Float32Array(W*H);
  const image = ctx.createImageData(W,H), pixels = image.data;
  const lut = new Float32Array(256*3), power = new Float32Array(256);
  const colors = [[0,1,.36,.10],[58,1,.65,.31],[110,1,.30,.49],[124,1,.12,.46],
    [156,.5,.38,1],[205,.14,.41,1],[255,.38,.78,1]];
  for (let k=0;k<256;k++) {
    const j=colors.findIndex(row=>row[0]>=k)||1, lo=colors[j-1], hi=colors[j];
    for(let t=0;t<3;t++) lut[k*3+t]=lo[t+1]+(hi[t+1]-lo[t+1])*(k-lo[0])/(hi[0]-lo[0]);
    power[k]=.29 * (k/40)**1.4;
  }
  const glow=document.createElement("canvas");
  glow.width=W; glow.height=H;
  const layer=glow.getContext("2d");
  function project(angle, tilt, roll, magnification) {
    r.fill(0);g.fill(0);b.fill(0);
    const u=Math.cos(angle),v=Math.sin(angle),q=Math.cos(tilt),s=Math.sin(tilt);
    const scale=magnification*(488+96*Math.abs(s))/32767, h=scale*Math.cos(roll), k=scale*Math.sin(roll);
    const ax=h*u-k*q*v,ay=-h*v-k*q*u,az=k*s;
    const bx=k*u+h*q*v,by=-k*v+h*q*u,bz=-h*s;
    const glints=[], exposure=(.26+1.08*Math.abs(q))*magnification**.68 * Math.min(5,(count/stars.byteLength*8)**.72);
    for (let i=0;i<stars.byteLength;i+=8) {
      const x=stars.getInt16(i,true), y=stars.getInt16(i+2,true), z=stars.getInt16(i+4,true);
      const px=(cx+x*ax+y*ay+z*az)|0, py=(cy+x*bx+y*by+z*bz)|0;
      if(px<0 || px>=W || py<0 || py>=H) continue;
      const pos=py*W+px, color=3*stars.getUint8(i+6), lum=stars.getUint8(i+7);
      const energy=power[lum]*exposure;
      r[pos]+=energy*lut[color];g[pos]+=energy*lut[color+1];b[pos]+=energy*lut[color+2];
      if(lum>232)glints.push(px,py,lum);
    }
    for(let i=0; i<W*H; i++) {
      const off=i*4;
      pixels[off]=255*r[i]/(1+r[i]);
      pixels[off+1]=255*g[i]/(1+g[i]);
      pixels[off+2]=255*b[i]/(1+b[i]);
      pixels[off+3]=Math.min(255,(r[i]+g[i]+b[i])*1950);
    }
    layer.putImageData(image,0,0);
    ctx.save();ctx.clearRect(0,0,W,H);
    ctx.drawImage(glow,0,0);
    ctx.globalCompositeOperation="lighter";
    for(const [rad,amount] of [[3,.35],[19,.47]]) {
      ctx.globalAlpha=amount;ctx.filter="blur("+rad+"px)";
      ctx.drawImage(glow,0,0);
    }
    ctx.filter="none";
    for (let i=0;i<glints.length;i+=3) {
      const x=glints[i],y=glints[i+1],z=glints[i+2]===255?5:2;
      ctx.globalAlpha=.51;ctx.fillStyle="#d2eeff";
      ctx.fillRect(x-z,y,z*2,1);ctx.fillRect(x,y-z,1,z*2);
    }
    ctx.restore();
  }

  const pi=Math.PI, poses=[[.32,.79,-.34],[1.06,1.36,.28],[2.64,.16,.32]];
  let pose=0, view=[...poses[0],1], frame=0, targetZoom=1;
  function paint(p) {
    view=p;
    project(...p);
    $("zoom").textContent=Math.round(100*view[3])+"%";
    $("zoom-in").disabled=view[3]>=3;
    $("zoom-out").disabled=view[3]<=.5;
  }
  function move(to,duration=260) {
    cancelAnimationFrame(frame);
    targetZoom=to[3];
    if(reduced.matches || !duration){paint(to);return}
    const from=view, start=performance.now();
    const delta=to.map((value,i)=>{
      const d=value-from[i];
      return i===3?d:d-2*pi*Math.round(d/(2*pi));
    });
    function tick() {
      const p=Math.min(1,(performance.now()-start)/duration);
      if(p===1){paint(to);return}
      const f=p*p*(3-2*p);
      paint(from.map((n,i)=>n+delta[i]*f));
      frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
  }
  const clamp=z=>Math.max(.5,Math.min(3,z));
  function zoom(by) {
    move([...view.slice(0,3),clamp(Math.round((targetZoom+by)*100)/100)]);
  }
  function reset() {
    pose=0;
    move([...poses[0],1],570);
  }
  $("reset").onclick=reset;
  $("tilt").onclick=()=>{
    pose=(pose+1)%poses.length;
    move([...poses[pose],targetZoom],920);
  };
  $("zoom-in").onclick=()=>zoom(.25);
  $("zoom-out").onclick=()=>zoom(-.25);
  c.addEventListener("keydown",e=>{
    if(!stars || e.ctrlKey || e.metaKey || e.altKey)return;
    const [a,s,r,z]=view;
    switch(e.key){
      case "Home":reset();break;
      case "+":case "=":zoom(.25);break;
      case "-":zoom(-.25);break;
      case "ArrowLeft":move([a-.35,s,r,z],145);break;
      case "ArrowRight":move([a+.35,s,r,z],145);break;
      case "ArrowUp":move([a,s-.20,r,z],145);break;
      case "ArrowDown":move([a,s+.20,r,z],145);break;
      default:return;
    }
    e.preventDefault();
  });

  // Rebase on every pointer-count change so switching from pinch to drag never jumps.
  const pointers=new Map();
  let origin;
  const distance=([a,b])=>Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
  function rebase() {
    const points=[...pointers.values()];
    origin={...points[0],start:view,d:points.length===2?distance(points):1};
  }
  c.addEventListener("pointerdown",e=>{
    if(!stars || e.button!==0 || pointers.size>=2)return;
    e.preventDefault();
    cancelAnimationFrame(frame);
    targetZoom=view[3];
    c.focus({preventScroll:true});
    c.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    c.dataset.active="true";
    rebase();
  });
  function position(e) {
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    const [a,s,r,z]=origin.start;
    if(pointers.size===2){
      targetZoom=clamp(z*distance([...pointers.values()])/origin.d);
      return [a,s,r,targetZoom];
    }
    const scale=Math.min(c.clientWidth,c.clientHeight*1.5);
    return [a+(e.clientX-origin.x)*2*pi/scale,s+(e.clientY-origin.y)*1.6*pi/scale,r,z];
  }
  c.addEventListener("pointermove",e=>{
    if(!pointers.has(e.pointerId))return;
    const p=position(e);
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>paint(p));
  });
  function finish(e){
    if(!pointers.has(e.pointerId))return;
    cancelAnimationFrame(frame);
    if(e.type==="pointerup")paint(position(e));
    pointers.delete(e.pointerId);
    if(pointers.size)rebase();
    else delete c.dataset.active;
  }
  for(const ev of ["pointerup","lostpointercapture","pointercancel"])
    c.addEventListener(ev,finish);

  // Use the native fullscreen API if available. A viewport overlay also works on iOS.
  function overlay(on) {
    viewer.classList.toggle("immersive",on);
    document.body.classList.toggle("lock",on);
    for(const el of document.querySelectorAll("body > header,body > footer,.intro,main > :not(.hero),.skip"))
      el.inert=on;
    const label=on?t("Exit full screen","전체 화면 종료"):t("Full screen","전체 화면");
    $("expand").title=label;
    $("expand").setAttribute("aria-label",label);
    $("expand").setAttribute("aria-pressed",String(on));
  }
  function exit() {
    if(document.fullscreenElement===viewer)document.exitFullscreen().catch(()=>overlay(false));
    else overlay(false);
  }
  $("expand").onclick=()=>{
    if(viewer.classList.contains("immersive")){exit();return}
    overlay(true);
    if(document.fullscreenEnabled && viewer.requestFullscreen)
      viewer.requestFullscreen().catch(()=>overlay(true));
  };
  document.addEventListener("fullscreenchange",()=>overlay(document.fullscreenElement===viewer));
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape" && viewer.classList.contains("immersive"))exit();
  });
  c.addEventListener("wheel",e=>{
    if(!stars || !viewer.classList.contains("immersive") || e.ctrlKey || !e.deltaY)return;
    e.preventDefault();
    zoom(-Math.sign(e.deltaY)*.1);
  },{passive:false});

  function showRecords(buffer,bytes) {
    stars=new DataView(buffer,0,bytes);
    paint(view);
    controls.disabled=false;
    status.hidden=true;
  }
  async function load() {
    retry.hidden=true;
    status.firstElementChild.textContent=t("Loading stars…","별을 불러오는 중…");
    try {
      const res=await fetch(dataURL);
      if(!res.ok)throw Error("Missing catalog");
      const data=new Uint8Array(size);
      let n=0;
      if(res.body){
        const reader=res.body.getReader();
        let next=65536;
        for(;;){
          const {value,done}=await reader.read();
          if(done)break;
          data.set(value,n); n+=value.byteLength;
          if(n>=next && n<size){
            showRecords(data.buffer,n-n%8);
            next=Math.max(n,next)*6;
          }
        }
      }else{
        const bytes=new Uint8Array(await res.arrayBuffer());
        data.set(bytes); n=bytes.byteLength;
      }
      if(n!==size)throw Error("Truncated catalog");
      showRecords(data.buffer,n);
      c.dataset.ready="true";
    } catch {
      status.hidden=false;
      status.firstElementChild.textContent=t("Couldn’t load all stars.","일부 별을 불러오지 못했습니다.");
      retry.hidden=false;
    }
  }
  retry.onclick=load;
  // Keep the 8 MiB catalog out of the racing demo's initial transfer.
  if("IntersectionObserver" in window){
    const seen=new IntersectionObserver(entries=>{
      if(!entries.some(entry=>entry.isIntersecting))return;
      seen.disconnect();
      load();
    },{rootMargin:"0px 0px -8% 0px"});
    seen.observe(viewer);
  }else load();

  const copy=$("copy"), label=copy.querySelector("span"), initial=label.textContent;
  let timer;
  copy.onclick=async()=>{
    const text=$("commands");
    try {
      await navigator.clipboard.writeText(text.textContent);
      label.textContent=t("Copied","복사 완료");
    } catch {
      const range=document.createRange();
      range.selectNodeContents(text);
      const sel=getSelection();
      sel.removeAllRanges();sel.addRange(range);
      label.textContent=t("Selected","선택 완료");
    }
    clearTimeout(timer);
    timer=setTimeout(()=>label.textContent=initial,2200);
  };
})();
