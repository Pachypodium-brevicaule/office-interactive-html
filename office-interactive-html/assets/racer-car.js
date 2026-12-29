// S09 • original chase-camera car. Cache the body and animate light separately.
(() => {
  "use strict";
  const cache = new Map();
  function body(turn, paint, detail) {
    const surface = document.createElement("canvas");
    surface.width = 590 * detail;
    surface.height = 220 * detail;
    const g = surface.getContext("2d");
    g.scale(detail,detail);
    g.translate(turn<0?378:212,10);
    const ink = "#0c091b", rubber = "#100e1f";
    const path = (d, color, stroke, size=1) => {
      const p = new Path2D(d);
      if (color) { g.fillStyle=color; g.fill(p); }
      if (stroke) { g.strokeStyle=stroke; g.lineWidth=size; g.stroke(p); }
    };
    const band = (top,bottom,...colors) => {
      const v=g.createLinearGradient(0,top,0,bottom);
      colors.forEach((color,i)=>v.addColorStop(i/(colors.length-1),color));
      return v;
    };
    const sides = fn => {
      for(const side of [-1,1]) {
        g.save(); g.scale(side,1); fn(side); g.restore();
      }
    };
    const metal=band(144,180,"#dacbe9","#443556","#161128","#8089b4","#33264b");
    const enamel=band(60,162,"#ffffcd",paint,paint,paint,"#7b27427a");
    const shift=turn*107;
    g.lineJoin="round";
    g.lineCap="round";
    // Project the flank and both wheels in car coordinates. The rear plane
    // receives its own foreshortening below, along with the lights and exhaust.
    if (Math.abs(turn)>=.25) {
      g.save(); g.scale(Math.sign(turn),1);
      const yaw=Math.abs(turn)*.42, c=Math.cos(yaw), s=Math.sin(yaw);
      function point([x,h,z]){
        const depth=z*c+(192-x)*s, k=1760/(1760+depth);
        return [(x+z*s/c)*k,196+(340-h)*k-340];
      }
      function face(color,pts,line){
        g.beginPath();
        for(const p of pts)g.lineTo(...point(p));
        g.closePath();g.fillStyle=color;g.fill();
        if(line){g.strokeStyle=line;g.lineWidth=2;g.stroke()}
      }
      face("#080416b0",[[-182,0,0],[200,0,16],[200,0,555],[30,0,590]]);
      face(ink,[[104,29,0],[194,26,10],[194,14,565],[166,84,562],[118,138,368],[82,158,251],[78,114,57]]);
      face(paint,[[153,105,17],[189,124,100],[156,125,250],[173,128,399],[197,135,462],[195,128,505],[198,90,572],[188,27,598],[194,17,90]],ink);
      face("#7e253b87",[[194,52,102],[191,103,70],[179,79,430],[191,28,502],[193,27,154]]);
      face(ink,[[192,32,198],[184,76,196],[178,104,332],[185,44,261]]);
      face("#ffc8ce",[[184,110,111],[159,117,332],[173,110,430]]);
      face("#ffefb7",[[190,35,185],[190,42,369],[194,37,403]]);
      face("#ffeec8",[[181,128,430],[197,134,452],[196,130,493],[190,125,487]]);
      face("#432943",[[197,84,531],[199,81,574],[197,63,580],[192,66,552]]);
      face("#c7feff",[[199,80,546],[199,81,574],[198,73,574]]);
      face("#101120",[[192,32,510],[194,36,582],[185,16,603],[194,20,504]]);
      face(ink,[[194,29,80],[197,25,575],[201,15,566],[203,13,160]]);
      face(paint,[[110,100,118],[86,157,242],[101,144,343],[165,120,451],[151,116,291]],ink);
      face("#301c47",[[129,119,186],[101,148,248],[105,141,332],[151,120,412]],ink);
      face("#dd91cf77",[[118,124,274],[105,144,268],[137,128,392]]);
      for(const z of [475,88]){
        const ring=(r,x=198,start=0,n=30)=>Array.from({length:n},(_,i)=>{
          const a=(i+start)*Math.PI/15;
          return [x-(z>200?9:0),62+Math.sin(a)*r,z+Math.cos(a)*r];
        });
        face(ink,ring(69,192));
        face("#261e38",ring(61),ink);
        face("#8d7696",ring(48));
        face("#161323",ring(43));
        for(let j=0;j<30;j+=5)face("#625b8d",[[z>200?191:200,62,z],...ring(43,200,j,3)]);
        face(paint,ring(14,201));
        face("#ffdfb4",ring(69,192,2,11).concat(ring(65,193,2,11).reverse()));
      }
      g.restore();
    }
    sides(s=>{
      path("M116 121Q116 105 136 105H171Q191 105 191 127L190 178Q190 195 180 195H135Q123 195 122 185Z",band(125,195,"#09071a","#272137","#171429","#060510"),"#0a0714",3);
      for(let i=0;i<5;i++){
        const x=138+i*10;
        path("M"+x+" 163l-1 29",null,"#0b0815",2);
      }
      path("M189 142L187 184 185 189",null,s>0?"#645492":"#93446c",1.8);
    });
    // Upper chassis. The front of the greenhouse moves more than the rear tires.
    g.save();
    g.translate(shift,0);
    g.transform(1,0,-shift/128,1,0,0);
    path("M-171 83L-137 48L-105 11Q-99 4 -84 3Q0 -2 84 3Q97 4 105 11L137 48 171 83Z",band(0,77,"#fff5c5",paint,paint,"#4e1732"),ink,3);
    path("M-106 13Q-87 5 0 5T106 13L99 10Q50 7 -96 12Z","#fff7cd");
    path("M-130 61L-98 16Q-93 10 0 10T98 16L130 61Z",band(10,64,"#181333","#5b3662","#191027","#120f20"),ink,3);
    path("M-91 15Q-44 11 93 15L104 29Q28 17 -101 27Z","#fd95bb4d");
    path("M-72 14L-20 13 -73 53 -115 49Z","#ffa2bd28");
    path("M16 13L42 14 1 50 -23 48Z","#adbeff22");
    for(let j=0;j<5;j++){
      const w=94+j*4;
      g.fillStyle="#110b25a0";g.fillRect(-w,24+j*6,2*w,1.3);
    }
    sides(s=>{
      path("M100 13L109 17 150 65 133 65Z",paint);
      path("M101 14L112 20 146 57 139 56Z",s>0?"#d9f9ff91":"#ffb0a4ba");
      path("M107 18L116 24 155 66 150 67Z",ink);
      path("M114 44L150 43 157 49 149 52 119 51Z",ink);
      path("M143 49L142 39 148 34 169 34 174 39 171 45 159 50Z",ink,ink,2);
      path("M143 40L149 35H169L173 40 151 43Z",paint);
      path("M146 44L169 42 166 46 154 48Z","#60537c");
    });
    g.restore();
    // Side panels seen between the wheels on a turn.
    sides(s=>{
      const dx=s*shift*.58;
      path("M116 56L"+(151+dx)+" 56L"+(161+dx)+" 65L"+(179+Math.min(dx,0))+" 121 169 153 106 120Z",paint,ink,2);
      path("M120 60L"+(153+dx)+" 62L"+(176+Math.min(dx,0))+" 106 148 98Z","#371b3a99");
      path("M134 63L"+(157+dx)+" 64L169 74Z","#fff7bb");
    });
    // Upper creases, air intakes and engine cover.
    g.save();
    g.translate(shift*.32,0);
    g.transform(1,0,-shift/170,1,shift*.3,0);
    path("M-177 106L-165 65Q-160 53 -139 52L-91 51H91L139 52Q160 53 165 65L177 106Z",enamel,ink,2);
    path("M-100 52L100 52 119 84 -119 84Z","#1b1529",ink,2);
    for(let i=0;i<4;i++){
      const w=94+i*5,y=58+i*7;
      path("M"+(-w)+" "+y+"h"+(2*w)+"l5 3h"+(-2*w-10)+"Z",i===3?"#625075":"#4b3a58");
    }
    sides(s=>{
      path("M103 54L143 53Q158 53 165 67L171 89 163 86Z",paint);
      path("M105 55L145 54 157 58 164 66 135 61Z","#fff6c6");
      path("M108 61L122 62 144 78 129 78Z",ink);
      path("M135 65L147 68 160 80 149 77Z",s>0?"#f7ffffb2":"#ffe8a2aa");
    });
    g.restore();
    // Wide-body rear fascia.
    g.save();
    g.transform(1,0,-shift/350,1,shift*.35,0);
    path("M-196 150L-191 98Q-187 87 -176 79L-150 74 -98 81H98L150 74 176 79Q187 87 191 98L196 150 183 166 111 172 -111 172 -183 166Z",enamel,ink,3);
    path("M-186 92L-165 80 -93 85H93L165 80 186 92 171 89 85 92H-85L-171 89Z","#fff0b2");
    path("M-189 97L-174 88 -101 91Q0 96 101 91L174 88 189 97 170 128 102 129 71 139 -71 139 -102 129 -170 128Z",band(90,139,"#100817","#29112e","#090819"),ink,3);
    path("M-183 95L-144 95 -100 99H100L144 95H183L176 103 99 108 -99 108 -176 103Z","#4c1b36");
    sides(s=>{
      const edge=s===1?"#bdeaff":"#ffabaa";
      path("M187 97L194 148 182 164 120 167 138 152 169 147Z","#36103799");
      path("M188 101L189 133 183 150 186 128Z",edge);
      path("M182 116L172 129 111 132 122 140 175 138Z",paint);
      path("M175 131L161 134 124 134 157 136 174 135Z","#fff6ceb0");
      path("M183 138L177 155 129 158 139 141Z",ink);
      path("M144 143L179 141 174 146 140 147Z","#493450");
      path("M144 145L175 143",null,"#fc305a",2.5);
      path("M58 112L97 113 115 124 76 130Z","#0f0919");
      for(let j=0;j<5;j++){
        g.fillStyle="#45304e";g.fillRect(71+j*6,115,2,7);
      }
      // Twin arrow tail lamps.
      const lamps="M48 101L98 101 135 95 175 95 161 115 116 115 97 108H53Z";
      path(lamps,"#ad0733","#ee164b",4);
      path("M48 101H97L136 95H175L161 115H117L103 110 159 110 166 101 136 101 97 106H53Z","#ff2445");
      path("M48 102H98L136 96H173L162 113H121",null,"#ffbab3",2.4);
      for(let i=0;i<3;i++)path("M"+(127+i*12)+" 103l-4 5",null,"#ffa381",3.5);
      path("M48 102H17",null,"#fc2851",2);
    });
    path("M-9 100L1 97 10 101 1 109Z","#e7d9e3");
    path("M-5 101L0 100 6 101 0 105Z",ink);
    // Number plate and undertray.
    path("M-88 128L-61 122H61L88 128 124 156 185 155 197 166 153 174 108 179 -108 179 -153 174 -197 166 -185 155 -124 156Z","#1f162d",ink,3);
    path("M-197 166L-193 171 -147 178 -97 182H97L147 178 193 171 197 166 127 171 92 175 -92 175 -127 171Z","#060511");
    path("M-59 120L-44 112H44L59 120 45 147 -45 147Z",ink,"#452c48",2);
    g.fillStyle="#ffedbe";g.fillRect(-31,117,62,23);
    g.fillStyle="#291c36";g.font="bold italic 20px Arial";g.textAlign="center";g.fillText("S09",0,136);
    path("M-56 150H56L83 173 -83 173Z","#0a091a");
    for(let i=-2;i<=2;i++){
      let x=i*22;
      path("M"+x+" 151l"+(i*8)+" 34h6l"+(-i*8)+" -34Z","#241b38","#09091c",2);
      path("M"+x+" 154l"+(i*8)+" 28",null,"#61446c",1.5);
    }
    sides(s=>{
      path("M96 158L119 157 136 175 116 178Z",ink);
      path("M128 171L191 164 155 171Z",s>0?"#6ec4e7":"#ec73a7");
      path("M65 150L82 142H112L123 154 115 167H79Z",metal,ink,2);
      path("M73 151L85 146H108L116 154 110 163H83Z","#070818");
      path("M80 157L83 161 110 161 114 154",null,"#f65541",2);
    });
    g.restore();
    // Raised composite wing with two supports and paired endplates.
    g.save();
    g.translate(turn*5,0);
    sides(s=>{
      path("M67 54L78 54 90 82 85 85H71L74 79Z",ink,ink,2);
      path("M68 54L73 54 80 79 75 80Z","#4a3d5e");
      path("M73 54L76 54 84 75Z","#b38da6");
    });
    path("M-181 54L-173 42 -117 44 -68 49H68L117 44 173 42 181 54 131 57 78 63H-78L-131 57Z",band(42,63,"#71465d","#231b36","#110f26","#080718"),ink,2);
    path("M-174 43L-116 45 -70 49H70L116 45 174 43",null,"#d99baf",2);
    path("M-165 52L-127 51 -78 57H78L127 51 165 52 131 53 78 61 -78 61 -131 53Z","#443653");
    sides(s=>{
      path("M162 41L186 36 190 42 187 63 168 66Z",ink,ink,2);
      path("M172 44L186 40 184 59 175 62Z",paint);
      path("M168 43L185 38",null,"#ffdee8",2);
      path("M177 51L186 47V51L175 56Z",ink);
    });
    g.restore();
    return surface;
  }

  window.racerCar = function(ctx,x,bottomY,width,steer=0,paint="#ffbf14",boost=0,time=0,brake=false) {
    if (!(width>0)) return;
    const d=width>205?2:1;
    const angle=Math.round(Math.min(1,Math.max(-1,steer))*12)/12;
    const key=paint+"/"+angle+"/"+d;
    if(!cache.has(key)) {
      if(cache.size>=48) cache.delete(cache.keys().next().value);
      cache.set(key,body(angle,paint,d));
    }
    ctx.save();
    ctx.translate(x,bottomY);
    ctx.scale(width/400,width/400);
    function light(cx,cy,w,h,color) {
      ctx.save();ctx.translate(cx,cy);ctx.scale(w,h);
      let v=ctx.createRadialGradient(0,0,0,0,0,1);
      v.addColorStop(0,color);v.addColorStop(1,color.slice(0,7)+"00");
      ctx.fillStyle=v;ctx.fillRect(-1,-1,2,2);ctx.restore();
    }
    light(0,-8,266,36,"#070512ed");
    light(0,-10,218,23,"#060414ff");
    light(0,-7,180,16,"#f8284e99");
    light(-angle*48,-Math.abs(angle)*10,208,21,"#070512ee");
    ctx.translate(-angle*48,-Math.abs(angle)*10);
    ctx.transform(Math.cos(angle*.42),angle*.05,0,1,0,0);
    ctx.translate(0,-196);
    ctx.imageSmoothingEnabled=true;
    if(width<180)ctx.imageSmoothingQuality="medium";
    ctx.drawImage(cache.get(key),angle<0?-378:-212,-10,590,220);
    ctx.globalCompositeOperation="lighter";
    for (const side of [-1,1]) {
      light(143*side+angle*2,105,63,20,"#ff1b3749");
      light(143*side+angle*2,104,80,4,"#ff122230");
      if(brake)light(122*side,105,130,56,"#ff2222dd");
      if(boost>0) {
        const xf=side*95-angle*9;
        const length=boost*(63+18*Math.sin(time*53+side*13)+9*Math.cos(time*29));
        light(xf,162,48,36,"#2c80ffad");
        light(xf,172,25,28,"#7dd8ffcc");
        ctx.save();ctx.translate(xf,151);ctx.scale(side,1);
        for (const [size,color] of [[1,"#342affba"],[.76,"#289cffed"],[.44,"#bcffff"]]) {
          ctx.beginPath();
          ctx.moveTo(-16*size,1);ctx.lineTo(17*size,1);ctx.lineTo(23*size,9);
          ctx.lineTo((11+length*.13)*size,length*.51*size);
          ctx.lineTo(9*size,length*.33*size);
          ctx.lineTo(length*.06*size,length*size);
          ctx.lineTo(-8*size,length*.5*size);ctx.lineTo(-10*size,length*.63*size);
          ctx.lineTo(-17*size,10);ctx.closePath();
          ctx.fillStyle=color;ctx.fill();
        }
        ctx.restore();
      }
    }
    ctx.restore();
  };
})();
