/* O1575:2. Self-contained, identical frozen alphabet to codec1575-ranges.json.
   This CRC checks accidental damage. Never treat it as a signature. */
(function(root,factory){
  const api=factory();
  if (typeof module==="object" && module.exports) module.exports=api;
  else root.Office1575=api;
})(globalThis,function(){
  "use strict";
  const ranges=[[161,7],[191,115],[308,11],[321,8],[330,53],[384,68],[461,36],[500,188],[697,31],[741,27],[910,20],[931,45],[983,25],[1018,137],[1162,166],[1329,38],[1369,46],[1776,10],[2308,54],[2404,29],[2437,8],[2451,22],[2474,7],[2534,24],[2579,22],[2602,7],[2662,10],[2693,9],[2707,22],[2730,7],[2790,12],[2821,8],[2835,22],[2858,7],[2918,18],[2990,12],[3046,21],[3077,8],[3090,23],[3114,16],[3174,10],[3191,10],[3204,9],[3218,23],[3242,10],[3302,10],[3332,9],[3346,41],[3416,10],[3430,26],[3461,18],[3482,24],[3507,9],[3520,7],[3558,10],[3585,48],[3647,8],[3663,13],[3724,24],[3751,10],[3792,10],[3840,12],[3853,11],[3866,27],[3933,12],[4030,8],[4046,13],[4096,43],[4159,23],[4213,13],[4240,10],[4254,40],[4304,44],[4608,73],[4688,7],[4704,41],[4752,33],[4792,7],[4808,15],[4824,57],[4888,67],[4960,29],[4992,26],[5024,86],[5120,640],[5761,28],[5792,89],[5888,18],[5919,19],[5952,18],[5984,13],[6016,52],[6100,9],[6112,10],[6128,10],[6144,11],[6160,10],[6176,89],[6279,34],[6320,70],[6400,31],[6468,42],[6528,44],[6576,26],[6608,11],[6622,57],[6686,55],[6784,10],[6800,10],[6816,14],[6917,47],[6981,8],[6992,27],[7028,11],[7043,30],[7086,56],[7164,40],[7227,15],[7245,60],[7312,43],[7357,11],[7424,44],[7531,13],[7545,34],[7680,154],[7836,122],[7968,38],[8016,8],[8031,18],[8064,53],[8164,4],[8216,12],[8255,8],[8266,13],[8352,8],[8361,24],[8576,9],[8592,156],[8753,248],[9003,252],[9280,11],[9451,1313],[10765,103],[10871,101],[10973,151],[11126,32],[11159,229],[11390,113],[11513,45],[11568,56],[11648,23],[11776,94],[11904,26],[11936,83],[12272,12],[12289,41],[12353,86],[12448,95],[12549,43],[12704,68],[12784,16],[12872,8],[13312,28813],[42128,55],[42192,348],[42560,47],[42622,30],[42656,80],[42752,112],[42865,90],[43002,8],[43020,23],[43056,10],[43072,56],[43138,50],[43214,12],[43250,13],[43264,38],[43310,25],[43396,47],[43457,13],[43471,11],[43494,25],[43520,41],[43588,8],[43600,10],[43612,31],[43646,50],[43739,16],[43824,44],[43872,9],[43888,115],[44016,10],[44032,11172],[57344,6400],[64830,18]];
  const rev=new Int32Array(65536).fill(-1), chars=[];
  for(const [start,count] of ranges) for(let j=0;j<count;j++){
    const code=start+j;
    if(code>65535 || rev[code]!==-1) throw Error("Bad alphabet");
    rev[code]=chars.length;
    chars.push(String.fromCharCode(code));
  }
  if(chars.length!==56000) throw Error("Incomplete alphabet");
  const prefix="O1575:2:", base=56000n, mask=(1n<<63n)-1n;
  const crcTable=Uint32Array.from({length:256},(_,i)=>{
    for(let n=0;n<8;n++)i=i&1?(i>>>1)^0xedb88320:i>>>1;
    return i>>>0;
  });
  function crcHex(raw){
    let crc=-1;
    for(const byte of raw)crc=crcTable[(crc^byte)&255]^(crc>>>8);
    return ((crc^-1)>>>0).toString(16).padStart(8,"0");
  }
  function bodyUnits(n){
    if(!Number.isSafeInteger(n)||n<0)throw Error("Invalid byte length");
    return Number(4n*((8n*BigInt(n)+62n)/63n));
  }
  function encode(data){
    if(data instanceof ArrayBuffer)data=new Uint8Array(data);
    if(!(data instanceof Uint8Array))throw TypeError("Expected Uint8Array or ArrayBuffer");
    const out=[prefix+data.length+":"+crcHex(data)+":"];
    let x=0n,bits=0n;
    for(let j=0;j<data.length;j++){
      x|=BigInt(data[j])<<bits;
      bits+=8n;
      if(bits<63n&&j+1<data.length)continue;
      let w=x&mask;
      x>>=63n;bits-=63n;
      const d=Number(w%base);w/=base;
      const c=Number(w%base);w/=base;
      const b=Number(w%base);w/=base;
      out.push(chars[Number(w)]+chars[b]+chars[c]+chars[d]);
    }
    if(bits>0n){
      let w=x,s="";
      for(let n=0;n<4;n++){s=chars[Number(w%base)]+s;w/=base}
      out.push(s);
    }
    return out.join("");
  }
  function old(code){
    if(code>=0x1000&&code<0x2000)return code-0x1000;
    if(code>=0x2100&&code<0xd800)return code-0x1100;
    if(code>=0xe000&&code<0x1900+56000)return code-0x1900;
    return -1;
  }
  function unpack(text,length,legacy){
    if(text.length!==bodyUnits(length))throw Error("Incorrect number of symbols");
    const data=new Uint8Array(length);
    let x=0n,bits=0n,k=0;
    for(let i=0;i<text.length;i+=4){
      let w=0n;
      for(let j=i;j<i+4;j++){
        const code=text.charCodeAt(j);
        const value=legacy?old(code):rev[code];
        if(value<0)throw Error("Unknown symbol");
        w=w*base+BigInt(value);
      }
      if(w>mask)throw Error("63-bit word overflow");
      x|=w<<bits;bits+=63n;
      while(bits>=8n && k<length){
        data[k++]=Number(x&255n);
        x>>=8n;bits-=8n;
      }
    }
    if(x!==0n||k!==length)throw Error("Invalid padding or size");
    return data;
  }
  function decode(text){
    if(typeof text!=="string")throw TypeError("Expected a string");
    const m=/^O1575:2:(0|[1-9]\d{0,15}):([a-f0-9]{8}):/.exec(text);
    if(!m)throw Error("Invalid O1575 v2 header");
    const out=unpack(text.slice(m[0].length).normalize("NFC"),Number(m[1]),false);
    if(crcHex(out)!==m[2])throw Error("CRC32 mismatch");
    return out;
  }
  function decodeLegacy(text,byteLength){
    return unpack(text,byteLength,true);
  }
  function fromPage(){
    const node=document.getElementById("office1575-data");
    if(!node)throw Error("Missing Office payload");
    return decode(node.textContent);
  }
  return Object.freeze({encode,decode,decodeLegacy,bodyUnits,fromPage,crcHex});
});
