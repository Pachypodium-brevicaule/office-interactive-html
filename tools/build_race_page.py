"""Rebuild the Pages version from the same race assets as the Office file.

Requires Pillow only for creating the lossless web texture.
"""
import sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SKILL = ROOT / "office-interactive-html"
sys.path.insert(0, str(SKILL / "scripts"))
from html_assets import prepare


def main():
    target = ROOT / "docs/race"
    target.mkdir(exist_ok=True)
    assets = SKILL / "assets"
    page, _, _ = prepare(assets / "racer.html", True)
    # Office packs RGB records into the page. On Pages, load their lossless PNG.
    raw = (assets / "racer.rgb").read_bytes()
    image = Image.frombytes("RGB", (4096, 832), raw)
    image.save(target / "panorama.png")
    assert Image.open(target / "panorama.png").tobytes() == raw
    web = """<script>
if(new URLSearchParams(location.search).get("lang")==="ko"){
  document.documentElement.lang="ko";
  document.getElementById("start").textContent="불러오는 중…";
}
document.getElementById("data").innerHTML="<b>4096 × 832</b><br>PANORAMA";
async function panorama() {
  const source=new Image();
  source.src="panorama.png";
  await source.decode();
  const layer=document.createElement("canvas");
  layer.width=source.naturalWidth;layer.height=source.naturalHeight;
  const context=layer.getContext("2d");
  context.drawImage(source,0,0);
  const rgba=context.getImageData(0,0,layer.width,layer.height).data;
  const rgb=new Uint8Array(rgba.length*3/4);
  for(let i=0,j=0;i<rgba.length;i+=4){
    rgb[j++]=rgba[i];rgb[j++]=rgba[i+1];rgb[j++]=rgba[i+2];
  }
  return rgb;
}
</script>"""
    assert "Office1575.fromPage()" in page
    page = page.replace("<!--OFFICE1575-->", web).replace("Office1575.fromPage()", "panorama()")
    page = page.replace("<div hidden><!--OFFICE1575-STATS--></div>", "")
    page = page.replace("<head>", '<head>\n  <link rel="icon" href="../assets/star.svg">')
    (target / "index.html").write_text(page, encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
