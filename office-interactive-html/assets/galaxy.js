(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const ko = document.documentElement.lang === "ko";
  const tr = (en, kr) => ko ? kr : en;
  const fmt = n => n.toLocaleString("en-US");
  const mib = n => (n / 1048576).toFixed(2) + " MiB";
  const c = $("scene"), ctx = c.getContext("2d");
  const W = c.width, H = c.height, cx = W * .50, cy = H * .47;
  const button = $("go"), reset = $("reset"), cover = $("cover");
  const status = text => { $("status").textContent = text; };
  const next = () => new Promise(ok => requestAnimationFrame(ok));
  const idle = tr("Load stars.bin","stars.bin 열기");
  const rotate = tr("Tilt galaxy","시점 변경");
  const verified = tr("1,048,576 stars  ·  CRC32 OK","별 1,048,576개  ·  CRC32 일치");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pi = Math.PI, tau = 2 * pi;
  let stars, pose = 0, seed = 42;
  const noise = () => ((seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 4294967296);

  // The cover is decorative. The spiral is always projected from the decoded file.
  function drawCover() {
    ctx.clearRect(0,0,W,H);
    ctx.save();
    ctx.translate(cx,cy);
    seed = 42;
    for (let i=0; i<1100; i++) {
      const x=(noise()-.5)*W, y=(noise()-.5)*H;
      ctx.fillStyle="rgba(169,189,255,"+noise()*.45+")";
      ctx.fillRect(x,y,1.7,1.7);
    }
    const g=ctx.createRadialGradient(0,0,80,0,0,360);
    g.addColorStop(0,"#1a215a"); g.addColorStop(1,"#141a4800");
    ctx.fillStyle=g; ctx.fillRect(-400,-400,800,800);
    ctx.rotate(-.34);
    for(let i=0; i<54; i++){
      const t=i/53, a=371+105*t, b=112+130*t, angle=.052*Math.sin(t*tau)-.33*t;
      ctx.beginPath(); ctx.ellipse(0,0,a,b,angle,0,tau);
      ctx.lineWidth=.97;
      ctx.strokeStyle="hsla("+(203+54*t)+",100%,72%,"+(.3+.4*t)+")";
      ctx.stroke();
      for(let j=0;j<32;j++){
        const theta=noise()*tau, x=a*Math.cos(theta), y=b*Math.sin(theta);
        ctx.fillStyle=j%4===0?"#f0f1ff":"#7ea1f0";
        ctx.fillRect(x*Math.cos(angle)-y*Math.sin(angle),y*Math.cos(angle)+x*Math.sin(angle),1.7,1.7);
      }
    }
    for(const [x,y,r] of [[-304,18,7],[221,-175,10],[161,133,5],[-114,191,3]]){
      ctx.beginPath();ctx.arc(x,y,r,0,tau);
      ctx.shadowBlur=20;ctx.shadowColor="#c0ff73";ctx.fillStyle="#d6ff70";ctx.fill();
    }
    ctx.restore();
  }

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
    const scale=magnification*(478+94*Math.abs(s))/32767, h=scale*Math.cos(roll), k=scale*Math.sin(roll);
    const ax=h*u-k*q*v,ay=-h*v-k*q*u,az=k*s;
    const bx=k*u+h*q*v,by=-k*v+h*q*u,bz=-h*s;
    const glints=[], exposure=(.26+1.06*Math.abs(q))*magnification**.68;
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
    for(const [rad,amount] of [[3,.31],[17,.39]]) {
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
  const poses=[[.32,.79,-.34],[1.07,1.37,.31],[2.70,.46,.26]];
  const levels=[.5,.75,1,1.25,1.5,2,2.5,3];
  const controls=$("controls"), more=$("zoomIn"), less=$("zoomOut"), point=$("point");
  let view=[...poses[0],1], level=levels.indexOf(1), frame=0, drag=null;
  function paint(p) {
    view=p;
    project(...p);
    $("zoomLevel").textContent=Math.round(p[3]*100)+"%";
  }
  function moveTo(target, duration) {
    cancelAnimationFrame(frame);
    less.disabled=level===0;
    more.disabled=level===levels.length-1;
    if(reduced){paint(target);return}
    const from=view, start=performance.now();
    // Choose the short arc even after several complete turns.
    const delta=target.map((v,i)=>{
      const d=v-from[i];
      return i===3 ? d : d-tau*Math.round(d/tau);
    });
    function tick() {
      const t=Math.min(1,(performance.now()-start)/duration);
      if(t>=1){paint(target);return}
      const eased=t*t*(3-2*t);
      paint(from.map((v,i)=>v+delta[i]*eased));
      frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
  }
  function tilt() {
    pose=(pose+1)%poses.length;
    moveTo([...poses[pose],levels[level]],1350);
  }
  function home() {
    pose=0;level=levels.indexOf(1);
    moveTo([...poses[0],1],790);
  }
  function zoom(step) {
    const i=Math.min(levels.length-1,Math.max(0,level+step));
    if(i===level)return;
    level=i;
    moveTo([...view.slice(0,3),levels[level]],440);
  }
  more.onclick=()=>zoom(1);
  less.onclick=()=>zoom(-1);

  function aim(e) {
    const {left,top,width,height}=drag.box;
    point.style.left=(e.clientX-left)+"px";
    point.style.top=(e.clientY-top)+"px";
    const [a,t,r]=drag.origin;
    return [a+(e.clientX-drag.x)*tau/width,t+(e.clientY-drag.y)*pi/height,r,levels[level]];
  }
  c.addEventListener("pointerdown",e=>{
    if(!stars || drag || e.button!==0)return;
    e.preventDefault();
    c.focus({preventScroll:true});
    c.setPointerCapture(e.pointerId);
    cancelAnimationFrame(frame);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,box:c.getBoundingClientRect(),origin:view};
    aim(e);c.classList.add("dragging");
  });
  c.addEventListener("pointermove",e=>{
    if(!drag || drag.id!==e.pointerId)return;
    const p=aim(e);
    // A single projection per display frame, even with a high-rate mouse.
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>paint(p));
  });
  function finish(e) {
    if(!drag || drag.id!==e.pointerId)return;
    if(e.type==="pointerup"){
      cancelAnimationFrame(frame);
      paint(aim(e));
    }
    drag=null;c.classList.remove("dragging");
  }
  for(const event of ["pointerup","pointercancel","lostpointercapture"])
    c.addEventListener(event,finish);
  c.addEventListener("wheel",e=>{
    if(!stars || e.ctrlKey || e.metaKey || !e.deltaY)return;
    e.preventDefault();
    if(!drag)zoom(-Math.sign(e.deltaY));
  },{passive:false});
  c.addEventListener("keydown",e=>{
    if(!stars || drag || e.ctrlKey || e.metaKey || e.altKey)return;
    const [a,t,r]=view;
    const dx=Number(e.key==="ArrowRight")-Number(e.key==="ArrowLeft");
    const dy=Number(e.key==="ArrowDown")-Number(e.key==="ArrowUp");
    if(dx || dy)moveTo([a+.32*dx,t+.22*dy,r,levels[level]],150);
    else if(e.key==="+" || e.key==="=")zoom(1);
    else if(e.key==="-")zoom(-1);
    else if(e.key==="Home")home();
    else return;
    e.preventDefault();
  });
  function intro(){
    stars=null;pose=0;reset.hidden=controls.hidden=true;cover.hidden=$("host").hidden=false;
    c.removeAttribute("tabindex");
    button.textContent=idle;button.disabled=false;drawCover();
    status(tr("Embedded in this slide","슬라이드에 포함된 파일"));
  }
  async function run(){
    button.disabled=reset.disabled=true;
    try {
      if (stars) {tilt();return}
      $("status").title="";
      button.textContent=tr("Decoding…","복원 중…");
      status(tr("Checking length and CRC32…","길이 및 CRC32 검사 중…"));
      await next();await next();
      const bytes=Office1575.fromPage();
      if(bytes.byteLength!==8388608)throw Error("Expected 1,048,576 records");
      stars=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
      cover.hidden=$("host").hidden=true;
      c.tabIndex=0;controls.hidden=false;
      paint([...poses[0],1]);
      status(verified);button.textContent=rotate;reset.hidden=false;
    } catch(e) {
      intro();status(tr("Could not load the catalog","데이터 복원 실패"));
      $("status").title=String(e);
    } finally {button.disabled=reset.disabled=false}
  }
  const meta=$("office1575-metrics");
  if (!meta) {drawCover();status(tr("Build this example with the CLI","CLI로 예제를 먼저 생성하세요"));return}
  const m=JSON.parse(meta.textContent);
  $("raw").textContent="stars.bin · "+mib(m.raw_bytes);
  $("html").textContent=mib(m.html_utf8_bytes);
  $("html").title=fmt(m.html_utf8_bytes)+" bytes / contentBlockHtml "+fmt(m.property_utf16_units)+" UTF-16 units";
  $("base").textContent=fmt(m.base64_units);
  $("packed").textContent=fmt(m.encoded_units);
  const ratio=m.encoded_units/m.base64_units;
  $("ratio").style.width=(100*ratio)+"%";
  $("pct").textContent=(100-100*ratio).toFixed(1)+"%";
  reset.onclick=home;
  button.onclick=run;
  intro();
})();
