(()=>{
  const $=id=>document.getElementById(id), choices=document.querySelectorAll("button[data-time]");
  let minutes=15;
  function paint(){
    for (const el of choices) el.setAttribute("aria-pressed",String(+el.dataset.time===minutes));
    $("distance").textContent=(minutes/15).toFixed(1);
    $("caption").textContent=minutes+" min";
    $("progress").style.width=minutes/45*100+"%";
    const css=getComputedStyle(document.querySelector("main")).getPropertyValue("--walk").trim()==="ready";
    const art=getComputedStyle(document.querySelector("article")).backgroundImage.includes("data:image/svg+xml");
    const img=$("emblem").naturalWidth>0;
    $("state").textContent="WALK "+minutes+" / "+[css,img,art].map(Number).join("")
  }
  for(const b of choices)b.onclick=()=>{minutes=+b.dataset.time;paint()};
  $("emblem").addEventListener("load",paint);
  paint();
})();
