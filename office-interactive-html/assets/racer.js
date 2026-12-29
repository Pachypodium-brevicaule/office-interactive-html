(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const ko=document.documentElement.lang==="ko";
  const tr=(en,kr)=>ko?kr:en;
  const game=$("game"), canvas=$("track"), g=canvas.getContext("2d",{alpha:false});
  const sky=document.createElement("canvas");
  const W=1280,H=720,pi=Math.PI,clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
  const finish=1800, palette=["#19e3fe","#ff2365","#a773ff","#f5fffd","#ff6935"];
  const grid=[-5.6,5.6,.2,-5.8,5.8], gaps=[10,16,32,51,77], cruise=[146,160,175,198,218];
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  let state="loading",cars=[],distance=0,speed=0,elapsed=0,side=0,wheel=0,x=0,steer=0,charge=1,
    boost=0,hit=0,flash=0,rank=6,last=0,raf=0,ready=false,pass=0;
  let seed=1575,gasLock=false,drift=false,brake=false,draft=false;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function poly(c,...xy) {
    g.fillStyle=c; g.beginPath(); g.moveTo(xy[0],xy[1]);
    for(let j=2;j<xy.length;j+=2)g.lineTo(xy[j],xy[j+1]);
    g.closePath();g.fill();
  }
  function text(str,x,y,size,color,align="left") {
    g.fillStyle=color;g.textAlign=align;
    g.font="italic 900 "+size+"px 'Segoe UI', 'Malgun Gothic', sans-serif";
    g.fillText(str,x,y);
  }
  function sprite(w,h,draw) {
    const c=document.createElement("canvas");c.width=w;c.height=h;
    draw(c.getContext("2d"));return c;
  }

  // Draw the palms once, including the fronds and individual leaves.
  const palms=Array.from({length:4},(_,i)=>sprite(450,620,q=>{
    const lean=(i-1.5)*26;
    q.translate(225,618);
    q.beginPath(); q.moveTo(-11,0); q.quadraticCurveTo(-6,-210,lean-5,-420);
    q.lineTo(lean+5,-420); q.quadraticCurveTo(14,-210,15,0);
    q.fillStyle="#171433";q.fill();
    q.strokeStyle="#a24677";q.lineWidth=3;q.stroke();
    q.translate(lean,-420);
    for(let j=0;j<18;j++){
      const a=pi*2*j/18+rnd()*.26,reach=105+rnd()*107;
      const dx=Math.cos(a)*reach,dy=Math.sin(a)*reach*.76;
      const arc=rnd()*88+45;
      q.strokeStyle=j%4===0?"#3b1a51":"#171134";
      q.beginPath();q.moveTo(0,0);q.quadraticCurveTo(dx*.55,dy*.5-arc,dx,dy+44);
      q.lineWidth=5;q.stroke();
      for(let k=0;k<42;k++){
        const p=k/42,xx=dx*p*(1.1-.1*p),yy=dy*p-2*p*(1-p)*arc+44*p*p;
        const l=(.4+.6*Math.sin(p*pi))*(22+23*rnd());
        q.beginPath();q.moveTo(xx,yy);q.lineTo(xx+dx*.1+l*(k%2?-.34:.16),yy+l);q.lineWidth=1+5*(1-p);q.stroke();
      }
    }
  }));
  const asphalt=sprite(512,512,q=>{
    const img=q.createImageData(512,512);
    for(let i=0;i<img.data.length;i+=4){
      const c=rnd()*255;img.data[i]=img.data[i+1]=img.data[i+2]=c;img.data[i+3]=32;
    }
    q.putImageData(img,0,0);
  });
  const rect=(c,a,b,w,h)=>{g.fillStyle=c;g.fillRect(a,b,w,h)};
  const road=z=>62*Math.sin(z/154)+21*Math.sin(z/78)+4*Math.sin(z/47);
  const heading=z=>62/154*Math.cos(z/154)+21/78*Math.cos(z/78)+4/47*Math.cos(z/47);
  const hill=z=>6.1*Math.sin(z/117)+2.6*Math.cos(z/54);
  let horizon,roadOrigin,az,h0,fl,cam;
  function project(z){
    const d=z-distance,k=fl/Math.max(.01,d+10);
    const lateral=road(z)-roadOrigin-az*d;
    return {x:640+k*(lateral-cam), y:horizon+k*(4.5+h0-hill(z)),w:10*k,k};
  }
  function strip(a,b,x1,x2,c){
    poly(c,a.x+a.w*x1,a.y+.65,a.x+a.w*x2,a.y+.65,b.x+b.w*x2,b.y-.25,b.x+b.w*x1,b.y-.25);
  }
  function wall(a,b,s){
    const l=a.x+s*a.w*1.11, r=b.x+s*b.w*1.11;
    const line=(h,j,c)=>poly(c,l,a.y-a.k*h,r,b.y-b.k*h,r,b.y-b.k*j,l,a.y-a.k*j);
    line(0,1.28,"#140d2c");line(.18,.26,"#67355b");
    line(.97,1.17,s===1?"#04d7fc":"#ff346f");
    line(1.14,1.23,s===1?"#bdffff":"#ffd2ef");
    line(1.26,1.38,"#54235a");
  }
  function scenery(z,index,s){
    const p=project(z),k=p.k,base=p.x+s*k*11.6;
    if(index%4===0){
      const w=k*9.5;
      g.drawImage(palms[(Math.abs(index/4)+(s===1?1:0))%4],base+s*k*2-w*.5,p.y-w*1.37,w,w*1.38);
    }
    if(index%9===3){
      const u=base-s*k*2.3,t=p.y-9*k;
      rect("#1c123e",base-k*.115,t,k*.23,9*k);
      poly("#342053",base-k*.12,t,base+k*.12,t,u,t-1.4*k,u,t-1.16*k);
      rect("#ff7ca8",Math.min(u,base)-.2*k,t-1.55*k,2.5*k,.2*k);
      rect("#ffe6ba",Math.min(u,base)-.2*k,t-1.4*k,2.5*k,.11*k);
    }
    if(index%8===1 && z-distance<140){
      const side=Math.sign(heading(z+24)-az);
      if(s===-side){
        const a=base-s*.45*k,y=p.y-3.3*k;
        rect("#180e38",a-k*1.45,y-k*.82,k*2.9,k*1.64);
        for(let n=-1;n<=1;n++){
          const m=a+n*k*.86;
          poly("#fff43e",m-side*k*.45,y-k*.6,m,y-k*.6,m+side*k*.42,y,m,y+k*.6,m-side*k*.45,y+k*.6,m,y);
        }
      }
    }
  }
  // Twin viaduct towers, each with two visible faces and cable stays.
  const spans=[144,240,768,864,1456,1552];
  function bridge(z){
    const p=project(z),q=project(z+3);
    const pt=(o,x,y)=>[o.x+o.k*x,o.y-o.k*y];
    const face=(c,...points)=>poly(c,...points.flat());
    const front=(a,b,c,d,t)=>face(t,pt(p,a,b),pt(p,c,b),pt(p,c,d),pt(p,a,d));
    for(const s of [-1,1]){
      const a=11.3*s,b=13*s,h=18;
      // Each stay attaches to the moving deck at a distinct world coordinate.
      const cable=(r,u,v,c)=>face(c,pt(p,a,u),pt(p,a,u+.16),pt(r,b,v+.12),pt(r,b,v));
      for(let j=1;j<=5;j++){
        const r=project(z+8*j);
        cable(r,10+j*2,1.4,"#ffb58a");
      }
      front(a,0,b,21,"#311843");
      front(a,0,a+.32*s,21,"#f87884");
      face("#170e34",pt(p,a,0),pt(q,a,0),pt(q,a,21),pt(p,a,21));
      front(a,0,a+.1*s,h,s>0?"#9afcff":"#ffe6c0");
      front(a,20.8,b,21.1,"#ff3554");
      face("#402155",pt(p,a,10),pt(p,a,13),pt(p,a*.69,16),pt(p,a*.45,16));
      for(let j=1;j<=5;j++){
        const dz=Math.min(8*j,z-distance+7);
        const r=project(z-dz);
        cable(r,10+j*2,1.4+(10+j*2-1.4)*(1-dz/(8*j)),"#ffceaf");
      }
    }
    front(-11.4,15,11.4,17,"#391e4f");
    front(-11.3,16.7,11.3,17,"#ff8479");
    face("#130e2f",pt(p,-11.3,15),pt(q,-11.3,15),pt(q,11.3,15),pt(p,11.3,15));
    front(-11.3,14.95,11.3,15.13,"#47eaff");
  }
  function world(){
    fl=658-Math.min(boost*4,1)*33;
    az=heading(distance);h0=hill(distance);roadOrigin=road(distance);cam=x*.7-steer*.36;
    horizon=354-310*(hill(distance+32)-h0)/32;
    const sc=.536;
    const skyX=clamp((W-4096*sc)*(.5-.5*Math.sin(distance/158+.16))-side*1.7,-4096*sc+W+12,-12);
    const skyY=horizon-744*sc;
    const water=g.createLinearGradient(0,horizon,0,530);
    water.addColorStop(0,"#db4b8d");water.addColorStop(.25,"#361c6c");water.addColorStop(1,"#121336");
    rect(water,-64,-64,W+128,H+128);
    g.drawImage(sky,skyX,skyY,sky.width*sc,sky.height*sc);
    for(let i=0;i<50;i++){
      const u=(i*171.35+distance*.47)%1380-60;
      rect(i%2?"#fc68b347":"#00aada5f",u,horizon+35+(i*12.53)%53,22+i%9*9,1.4);
    }

    // Perspective projection of 4 m road segments. Distant geometry is painted first.
    const start=Math.floor(distance/4)-1, end=start+108;
    const roadPaint=g.createLinearGradient(0,horizon,0,H);
    roadPaint.addColorStop(0,"#e38193");roadPaint.addColorStop(.12,"#663d73");
    roadPaint.addColorStop(.38,"#332548");roadPaint.addColorStop(1,"#121129");
    const bands=[];
    let b=project((end+1)*4);
    for(let i=end;i>=start;i--){
      const z=i*4,a=project(z);
      bands.push([a,b,i,z]);
      if(a.y>=b.y){
        strip(a,b,-1.15,1.15,roadPaint);
        if((i&1)===0)strip(a,b,-1,1,"#411b501a");
        for(const s of [-1,1]){
          strip(a,b,s*.84,s*.995,s===1?"#036ba02b":"#fe299441");
          strip(a,b,s*.94,s*.957,"#fff1da");
          strip(a,b,s*.986,s*1.105,(i&1)?"#eb3269":"#ffe6ed");
          for(const m of [.41,.84])strip(a,b,s*m,s*(m+.043),"#0a0e231c");
          if(i%3===0)strip(a,b,s*.882,s*.91,"#ffece4");
        }
        if(spans.includes(z+8))strip(a,b,-1.11,1.11,"#160f335e");
        if(z>=finish && z<finish+8)for(let j=0;j<30;j++)
          strip(a,b,-1+j/15,-1+(j+1)/15,(j+i)%2?"#fff":"#202035");
      }
      b=a;
    }
    g.save();g.globalAlpha=.37;
    const off=(distance*3.1)%512;
    for(let n=0;n<3;n++)g.drawImage(asphalt,n*512,horizon+off-512,512,512);
    for(let n=0;n<3;n++)g.drawImage(asphalt,n*512,horizon+off,512,512);
    g.restore();
    for(const [a,b,i,z] of bands){
      if(spans.includes(z))bridge(z);
      if(i%2===0 && !spans.some(t=>Math.abs(z-t)<48)){
        scenery(z,i/2,-1);scenery(z,i/2,1);
      }
      for(const side of [-1,1]){
        wall(a,b,side);
        const k=a.k,xx=a.x+side*a.w*1.108;
        rect("#2a193f",xx-k*.09,a.y-1.65*k,.18*k,1.61*k);
        if(i%2===0)rect("#ffe697",xx-.12*k,a.y-1.65*k,.24*k,.18*k);
      }
    }
    if(distance>finish-300 && distance<finish+3){
      const p=project(finish),h=p.k*8;
      for(const s of [-1,1])rect("#232238",p.x+p.w*s-.3*p.k,p.y-h,.6*p.k,h);
      rect("#1d1137",p.x-p.w,p.y-h,2*p.w,2.65*p.k);
      text("FINISH",p.x,p.y-h+2.1*p.k,2.3*p.k,"#fff056","center");
    }
  }
  function vehicles() {
    for(const car of [...cars].sort((a,b)=>b.z-a.z)){
      const d=car.z-distance;
      if(d< -3.3 || d>350)continue;
      const p=project(car.z);
      const width=p.k*4.35;
      const u=p.x+car.x*p.k;
      if(u<-width || u>W+width)continue;
      const yaw=clamp((heading(car.z+5)-az-(u-640)/fl)*1.6,-1,1);
      window.racerCar(g,u,p.y,width,yaw,car.color,0,elapsed);
    }
    const shake=reduce?0:hit>.22?Math.sin(elapsed*78)*7:Math.sin(distance*.83)*speed*.003;
    const px=640+x*(fl*.03)+shake+steer*23;
    const shine=g.createRadialGradient(px,615,10,px,615,195);
    shine.addColorStop(0,boost>0?"#05cfff80":"#d5134c55");shine.addColorStop(1,"#70145c00");
    rect(shine,px-195,464,390,257);
    if(boost>0 && !reduce){
      for(let j=0;j<24;j++){
        const d=((elapsed*1.45+j*.237)%1)**2;
        const ang=pi*(.01+.12*((j*23)%13)/13);
        const dx=(j%2?1:-1)*Math.cos(ang), dy=Math.sin(ang);
        const len=260+800*d;
        poly(j%3?"#ffcff044":"#80edff66",640+dx*len,350+dy*len,640+dx*len,352+dy*len,640+dx*(len+125),350+dy*(len+125));
      }
    }
    window.racerCar(g,px,(state==="title"?609:648)+shake*.35,310,steer,"#ffbf14",boost>0?1:0,elapsed,brake||drift);
    if((drift||brake||hit>.45)&&speed>33&&!reduce){
      for(let i=0;i<22;i++){
        const a=(elapsed*2+i*.137)%1;
        g.globalAlpha=.34*(1-a);
        g.beginPath();
        g.arc(px-38*steer+(i%2?1:-1)*(122+54*a)-side*5*a,639+a*87+Math.sin(i*31)*18,7+29*a,0,pi*2);
        g.fillStyle=hit>.45?"#ffcd67":"#ded3ff";g.fill();
      }
      g.globalAlpha=1;
    }
    if(hit>0){
      const red=g.createRadialGradient(640,350,280,640,350,665);
      red.addColorStop(0,"#e71f4400");red.addColorStop(1,"rgba(255,56,92,"+hit*.55+")");
      rect(red,0,0,W,H);
    }
  }
  function timeString(t){
    return Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2,"0")+"."+String(Math.floor((t%1)*100)).padStart(2,"0");
  }
  function hud(){
    const shade=g.createLinearGradient(0,0,0,155);
    shade.addColorStop(0,"#090720ca");shade.addColorStop(1,"#12062900");
    rect(shade,0,0,W,155);
    g.save();
    g.shadowColor="#241041";g.shadowBlur=4;
    text(tr("POSITION","순위"),47,48,18,"#f0d5ff");
    text(String(rank),45,110,70,"#ffef50");text("/ 6",94,104,31,"white");
    text(timeString(elapsed),175,79,31,"white");
    text(Math.floor(speed).toString().padStart(3,"0"),1081,90,65,"#fff","right");
    text("KM/H",1090,86,19,"#ffea53");
    text("SUNSET  /  SPRINT",640,39,18,"#fff","center");
    // Plan view of this route, with live positions and a highlighted run.
    const dot=z=>[444+392*z/finish,74+road(z)*.17];
    g.lineCap="round";
    function route(end,width,color){
      g.beginPath();g.moveTo(...dot(0));
      for(let z=14;z<end;z+=14)g.lineTo(...dot(z));
      g.lineTo(...dot(end));g.lineWidth=width;g.strokeStyle=color;g.stroke();
    }
    route(finish,9,"#0c0828d9");route(finish,4,"#9085b8");route(distance,4,"#ffed56");
    function marker(z,size,c){
      g.beginPath();g.arc(...dot(Math.min(z,finish)),size,0,pi*2);
      g.lineWidth=2;g.strokeStyle="#10092c";g.stroke();g.fillStyle=c;g.fill();
    }
    for(const car of cars)marker(car.z,4,car.color);
    marker(distance,7,"#fff169");
    // Virtual six-speed tachometer and a row of LED shift lights.
    const gear=Math.min(6,Math.floor(speed/43)+1);
    const rev=gear<6?(speed%43)/43:Math.min(1,(speed-215)/76);
    text("G"+gear,938,86,22,"#fff","right");
    for(let i=0;i<22;i++){
      const x=928+10*i;
      poly(i>6+rev*15?"#655d82":i<14?"#54eaf8":i<18?"#ffea38":"#ff427c",
        x,109,x+7,109,x+11,100,x+4,100);
    }
    text((Math.floor(distance))+" / 1,800 m",640,111,17,"#fff","center");
    if(gasLock)text(tr("CRUISE","가속 유지"),126,562,17,"#ffed4a","center");
    if(!distance)text(tr("HOLD ↑ OR W TO LAUNCH","↑ 또는 W 키를 눌러 출발"),640,178,30,"#fff682","center");
    // Warn of opponents in the blind spots, including just behind the camera.
    for(const car of cars){
      const d=distance-car.z;
      if(d>0&&d<17){
        const s=car.x<x?-1:1,px=640+s*558,y=386+5*d;
        poly("#120e35",px+s*16,y,px-s*16,y-20,px-s*16,y+20);
        poly(car.color,px+s*11,y,px-s*12,y-15,px-s*12,y+15);
      }
    }
    if(drift||draft)text(drift?"DRIFT":"SLIPSTREAM",640,136,22,"#82ffff","center");
    if(flash>0){
      g.globalAlpha=Math.min(1,flash*3);
      const label=hit>.15?tr("CONTACT","충돌"):pass>0?tr("PASS +1","추월 +1"):tr("BOOST","부스트");
      text(label,640,171,43,hit>.15?"#ffb398":"#fff585","center");
    }
    g.restore();
    for(const id of pedals)$(id).classList.toggle("active",input(id)||id==="up"&&gasLock);
    $("energy").style.transform="scaleX("+charge+")";
    $("boost").classList.toggle("active",boost>0);
  }
  function draw(){
    g.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
    if(!ready)return;
    g.save();
    // Bank the chase camera into bends, keeping the instrument panel level.
    if(!reduce && state!=="title"){
      const roll=((heading(distance+28)-heading(distance))*-.16-wheel*.018)*speed/240;
      g.translate(640,360);g.rotate(roll);g.scale(1.072,1.072);g.translate(-640,-360);
    }
    world();vehicles();g.restore();
    if(state==="racing" || state==="paused")hud();
  }
  // Track coordinates are in metres. The heading derivative is the bend
  // seen from the chase camera. Tyres resist slip but have a finite grip.
  const bend=z=>(heading(z+5)-heading(z-5))*.1;
  const pedals=["left","right","up","down","drift"];
  const pressed=id=>[...held].some(c=>keys[c]===id);
  const until={};
  const input=id=>pressed(id)||until[id]>elapsed;
  function clearKeys(){
    held.clear();
    for(const id of pedals){until[id]=0;$(id).classList.remove("active")}
  }
  function reset(){
    clearKeys();
    distance=elapsed=speed=x=side=wheel=steer=boost=flash=hit=pass=0;
    gasLock=drift=brake=draft=false;
    charge=1;rank=6;
    cars=palette.map((color,i)=>({z:gaps[i],x:grid[i],start:grid[i],
      seed:i*1.6,speed:0,top:cruise[i],color,contact:false}));
  }
  function advance(dt){
    if(!distance&&!speed&&!gasLock&&!input("up")&&!boost){for(const id of pedals)if(!pressed(id))until[id]=0;return}
    elapsed+=dt;
    hit=Math.max(0,hit-dt);flash=Math.max(0,flash-dt);
    brake=input("down");
    if(brake)gasLock=false;
    boost=brake?0:Math.max(0,boost-dt);
    draft=cars.some(c=>c.z>distance+5&&c.z<distance+26&&Math.abs(c.x-x)<2.8);
    if(!boost)charge=Math.min(1,charge+dt*(draft?.32:.137));
    const v=speed/3.6, curve=bend(distance), turn=+input("right")-input("left");
    wheel+=(turn-wheel)*(1-Math.exp(-dt*(turn?9:16)));
    drift=input("drift")&&v>14;
    const gas=gasLock||input("up");
    const resistance=5+.00021*speed*speed;
    const engine=boost?112:gas?62-.19*speed:0;
    let accel=brake?-104:engine-resistance+(draft&&gas?6:0);
    if(drift)accel-=30;
    if(speed>228&&!boost)accel=Math.min(-38,accel);
    accel-=Math.abs(wheel)*v*.14+Math.abs(curve)*v*v*.26;
    speed=clamp(speed+accel*dt,0,boost?291:Math.max(speed,228));
    const grip=drift?2.65:6.9;
    const desired=wheel*Math.min(13,v*(drift?.41:.25));
    const lateral=clamp((desired-side)*grip,drift?-34:-63,drift?34:63);
    side+=(lateral-.86*curve*v*v)*dt;
    side=clamp(side,-v*.51,v*.51);
    x+=side*dt;
    const yaw=wheel*(drift?.98:.64)+side*.022-x*.032+curve*38;
    steer+=(clamp(yaw,-1,1)-steer)*(1-Math.exp(-dt*13));
    distance=Math.min(finish,distance+dt*Math.sqrt(v*v-side*side));
    for(const car of cars){
      // Rivals seek the inside of a bend and avoid the car ahead.
      const k=bend(car.z+17);
      let aim=car.start*.72+Math.sin(car.z*.013+car.seed)*1.9+k*240;
      let target=car.top-Math.abs(k)*v*26;
      for(const other of cars){
        const dz=other.z-car.z;
        if(dz>0&&dz<18&&Math.abs(other.x-car.x)<4.3){
          aim=other.x+(other.x>0?-5:5);
          if(dz<9)target=Math.min(target,other.speed-3);
        }
      }
      car.x+=clamp(aim-car.x,-3.9,3.9)*dt;
      car.speed+=clamp(target-car.speed,-32*dt,48*dt);
      car.z+=dt*car.speed/3.6;
      const dz=car.z-distance, dx=x-car.x;
      if(dz>-3.6&&dz<4.6&&Math.abs(dx)<3.95){
        const s=dx?Math.sign(dx):(car.x>0?-1:1);
        if(!car.contact&&dz>-1){
          speed=Math.max(0,Math.min(car.speed+4,speed*.74));
          hit=.71;flash=.53;pass=boost=0;side=s*5;
        }
        car.contact=true;
        const n=(3.95-Math.abs(dx))*s;
        x+=n*.42;car.x=clamp(car.x-n*.58,-8.5,8.5);
      }else if(Math.abs(dz)>6||Math.abs(dx)>4.3)car.contact=false;
    }
    if(Math.abs(x)>=8.65){
      if(hit<=0){speed*=.72;hit=.65;flash=.5;pass=boost=0}
      x=Math.sign(x)*8.65;side=-Math.sign(x)*Math.max(1.4,Math.abs(side)*.46);
    }
    const place=1+cars.filter(car=>car.z>distance).length;
    if(place<rank){flash=.75;pass=1}
    rank=place;
    if(distance>=finish)change("finish");
  }
  function frame(t){
    if(state!=="racing")return;
    let dt=Math.min(.25,Math.max(0,(t-last)/1000));
    last=t;
    while(dt>.000001 && state==="racing"){
      const step=Math.min(dt,1/90);
      advance(step);dt-=step;
    }
    draw();
    if(state==="racing")raf=requestAnimationFrame(frame);
  }
  function change(next) {
    cancelAnimationFrame(raf);
    if(next!=="racing")clearKeys();
    game.dataset.state=state=next;
    const cover=state==="title"||state==="loading";
    $("intro").hidden=$("splash").hidden=!cover;
    $("drive").hidden=state!=="racing";
    const paused=state==="paused";
    $("result").hidden=!(paused||state==="finish");
    if(!$("result").hidden){
      $("resultLabel").textContent=paused?"SUNSET SPRINT":tr("FINISH  /  1,800 m","완주  /  1,800 m");
      $("resultText").textContent=paused?tr("PAUSED","일시 정지"):rank===1?tr("VICTORY","우승!"):(ko?rank+"위":"P"+rank+" / 6");
      $("again").innerHTML=(paused?"<kbd>P</kbd> "+tr("RESUME","계속하기"):"<kbd>ENTER</kbd> "+tr("RACE AGAIN","다시 달리기"));
      $("score").textContent=timeString(elapsed)+"   ·   "+(6-rank)+tr(" overtaken","대 추월");
    }
    if(state==="racing"){
      canvas.focus({preventScroll:true});
      last=performance.now();raf=requestAnimationFrame(frame);
    }
  }
  function start(){
    if(!ready)return;
    if(state!=="paused")reset();
    change("racing");draw();
  }
  function turbo(){
    if(state!=="racing"||charge<.999||boost>0)return;
    charge=0;boost=3.1;flash=.65;pass=0;
  }
  // Keycaps only reflect input. The host has to give the slide keyboard focus.
  const keys={ArrowLeft:"left",ArrowRight:"right",KeyA:"left",KeyD:"right",
    ArrowUp:"up",KeyW:"up",ArrowDown:"down",KeyS:"down",KeyC:"lock",
    ShiftLeft:"drift",ShiftRight:"drift",Space:"boost",KeyP:"pause",Enter:"start",NumpadEnter:"start"};
  // Embedded Office views can deliver key and keyCode without code.
  function binding(e){
    if(keys[e.code])return e.code;
    const logical={" ":"Space",Shift:"ShiftLeft",Spacebar:"Space"};
    const key=e.key||"";
    const code=logical[key]||(key.length===1?"Key"+key.toUpperCase():key);
    if(keys[code])return code;
    return ({13:"Enter",16:"ShiftLeft",32:"Space",37:"ArrowLeft",38:"ArrowUp",
      39:"ArrowRight",40:"ArrowDown"})[e.keyCode]||"Key"+String.fromCharCode(e.keyCode);
  }
  const held=new Set();
  document.addEventListener("keyup",e=>{
    const code=binding(e);
    held.delete(code);
    if(pedals.includes(keys[code])&&!pressed(keys[code]))$(keys[code]).classList.remove("active");
  });
  window.addEventListener("blur",()=>{if(state==="racing")change("paused")});
  document.addEventListener("keydown",e=>{
    const code=binding(e),id=keys[code];
    if(!id||e.altKey||e.ctrlKey||e.metaKey)return;
    e.preventDefault();e.stopPropagation();
    if(e.repeat)return;
    if(state!=="racing"){
      if(id==="start"||(state==="paused"&&id==="pause"))start();
    }else if(id==="pause")change("paused");
    else if(id==="boost")turbo();
    else if(id==="lock")gasLock=!gasLock;
    else{
      // Keep very short taps visible even between slow Office paints.
      held.add(code);until[id]=elapsed+.095;$(id).classList.add("active");
    }
  });
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden && state==="racing")change("paused");
  });
  // No external requests when bundled inside an Office file.
  async function boot() {
    $("caption").textContent=tr("COASTAL RUN   /   1.8 KM","해안 도로   /   1.8 KM");
    $("tips").innerHTML=tr("↑ Throttle · ↓ Brake · ← → Steer &nbsp; / &nbsp; WASD<br>Shift Drift · Space Boost · C Cruise · P Pause","↑ 가속 · ↓ 브레이크 · ← → 조향 &nbsp; / &nbsp; WASD<br>Shift 드리프트 · Space 부스트 · C 가속 유지 · P 정지");
    $("boost").querySelector("b").textContent=tr("SPACE · BOOST","SPACE · 부스트");
    const meta=$("office1575-metrics");
    if(meta){
      const m=JSON.parse(meta.textContent);
      $("data").innerHTML="<b>"+(m.html_utf8_bytes/1048576).toFixed(2)+" MiB HTML</b><br>O1575 · 15.75 bits";
    }
    try {
      const raw=await readSky();
      sky.width=4096;sky.height=832;
      if(raw.byteLength!==sky.width*sky.height*3)throw Error("Incomplete panorama");
      const ctx=sky.getContext("2d"),pic=ctx.createImageData(sky.width,sky.height);
      for(let i=0,j=0;i<raw.length;){
        pic.data[j++]=raw[i++];pic.data[j++]=raw[i++];pic.data[j++]=raw[i++];pic.data[j++]=255;
      }
      ctx.putImageData(pic,0,0);
      ready=true;reset();change("title");draw();
      $("start").innerHTML="<kbd>ENTER</kbd>"+tr("START RACE","레이스 시작");
      canvas.focus({preventScroll:true});
    }catch(error){
      ready=false;$("start").textContent=tr("Load failed","불러오기 실패");
      $("caption").textContent=error.message;
    }
  }
  function readSky(){return Office1575.fromPage()}
  boot();
})();
