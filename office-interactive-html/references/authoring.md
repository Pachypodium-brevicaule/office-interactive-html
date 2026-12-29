# Build an interactive Office document

[한국어](authoring.ko.md) · [Compatibility report](results.md) · [Binary data and size checks](encoding.md)

## How the document works

The writer creates a new Office Open XML document. It serializes the entire page as a JSON string and stores it in the `contentBlockHtml` property of `webextensions/webextensionN.xml`. A relationship ID connects a visible object to that part. A compatible Office installation runs the page through a Microsoft web component. The file contains no VBA or separate installer.

| Format | Where the page appears | What to check |
| --- | --- | --- |
| PPTX / PPSX | A DrawingML graphic frame on a slide | Try the controls in Normal view and Slide Show view separately. |
| XLSX | A drawing object on the worksheet | Check the result inside the widget. Changing the widget does not update worksheet cells. |
| DOCX | An inline drawing in a body paragraph | Check margins, zoom, page breaks and compatibility with the target build. |

The tested installation used the catalog reference `fa000000210` with `sdxcatalog`. The writer reproduces a structure observed on that machine. Word support is experimental. For the scope of Microsoft's documented platform, see [Content add-ins on Microsoft Learn](https://learn.microsoft.com/en-us/office/dev/add-ins/design/content-add-ins).

The writer links a static PNG to both the object snapshot and `mc:Fallback`. A preview can show this PNG even on a working installation. To confirm the page is live, click a button and look for a changed value. Some incompatible installations may show a blank object.

## Build and verify

Run these commands from the skill directory with Python 3.10 or later. The scripts use the standard library. Create any parent directories first, choose unused filenames and quote paths that contain spaces.

```sh
python scripts/office_html.py build assets/counter.html -o counter.pptx
python scripts/office_html.py build assets/local/index.html --bundle -o walk.xlsx
python scripts/office_html.py build assets/local/index.html --bundle --size 600 420 -o walk.docx
python scripts/office_html.py build assets/controls.html --box 160 90 960 540 -o small.pptx
python scripts/office_html.py build assets/counter.html assets/controls.html --pair -o pair.pptx
python scripts/office_html.py build assets/controls.html --kiosk -o kiosk.pptx
python scripts/office_html.py build assets/local/index.html --bundle -o direct.ppsx
python scripts/office_html.py verify walk.xlsx --source assets/local/index.html --bundle
```

- **PowerPoint** uses a 1280 × 720 grid. Use `--box X Y W H` to position a widget that you can move and resize in the editor. Use `--pair` with two source files to place two 616 × 348 widgets side by side.
- **Excel** places the object near the second row. **Word** starts each new widget paragraph on a new page. Use `--size W H` for dimensions in logical pixels.
- **Previews** can share one PNG via `--poster`. For a different image per widget, pass `[(html_string, png_bytes), ...]` directly to `powerpoint`, `excel` or `word` in `scripts/office_block.py`.

Design each widget to run independently. Separate objects may have separate windows and storage.

## Write HTML that works inside Office

### Initialize once

Put the script near the end of the page. This example also works when the document has already loaded. The guard prevents the same element from being initialized twice.

```html
<div id="app" data-step="2">
  <button id="advance" type="button">Next</button>
  <output id="value" aria-live="polite">0</output>
</div>
<script>
(() => {
  function start() {
    const root = document.getElementById("app");
    if (!root || root.dataset.started) return;
    root.dataset.started = "1";
    const out = root.querySelector("#value");
    root.querySelector("#advance").onclick = () => {
      out.textContent = String(Number(out.textContent) + Number(root.dataset.step));
    };
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else start();
})();
</script>
```

### Include the data in the page

Use `data-*` attributes for small values. For structured data, use a JavaScript object or a hidden element. The following `application/json` script worked when nested in a hidden `div`. Serialize values with a JSON encoder and escape any `<` in the serialized data as `\u003c` to avoid an unintended closing tag.

```html
<div hidden>
  <script id="seed" type="application/json">{"values":[2,4,6]}</script>
</div>
<script>
const input = JSON.parse(document.getElementById("seed").textContent);
</script>
```

### Choose a media source

The tests loaded embedded PNG, SVG, silent MP4 and WebM from `data:` URLs. If you already have a Blob, try `createImageBitmap(blob)`, `blob.text()`, `blob.arrayBuffer()` or FileReader. The tests found limitations with `fetch(dataUrl)` and `URL.createObjectURL(blob)`.

To seek in a video, wait for metadata, set `currentTime` and wait for `seeked`. Reaching the requested time by itself does not establish frame accuracy.

### Load fonts locally

Start with system fonts and a fallback stack. If you can redistribute a font, try passing its bytes directly to `FontFace`. This worked with the synthetic test font included in `assets/render.html`.

```js
async function installFont(base64Text) {
  const data = Uint8Array.from(atob(base64Text), c => c.charCodeAt(0));
  const face = await new FontFace("LocalDemo", data.buffer).load();
  document.fonts.add(face);
}
```

### Make controls easy to reach

Provide on-screen buttons, range sliders and drag controls using Pointer Events. Read values on `input` or `change`. With an input method editor, composition, full-width characters and key event counts may differ from what appears on screen.

During a slide show, the mouse wheel may advance the presentation. For a single interactive slide, try `--kiosk`. For a multi-slide kiosk presentation, plan navigation separately. The writer does not create navigation links.

### Measure the widget

Use a root element with `position:fixed; inset:0`, responsive widths and text wrapping. For pixel graphics, measure the displayed element and size its drawing buffer using `devicePixelRatio`. Zoom can change when a slide show starts. Measure again on `resize` or with `ResizeObserver`. Choose a tolerance appropriate to the measurement when comparing dimensions.

## What each command checks

| Command | Scope and limits |
| --- | --- |
| `audit` | Scans the source without running it. Reports warning IDs and relevant lines. Names in JavaScript strings and comments can trigger warnings, and dynamically generated URLs can escape detection. |
| `build --bundle` | Reads static files under the source folder. Resolves HTML paths relative to the page and CSS paths relative to the stylesheet. Ignores the query string when locating a local file. Supports simple CSS and synchronous classic scripts. |
| `verify` | Checks the package structure that this writer produces. A valid Office file with a different layout or external relationships may fail. This check does not validate every Office schema, run the widget or audit its security. |

The bundler does not compile JavaScript, sanitize HTML or change security settings. Review SVG references, generated URLs, modules, runtime requests, complex CSS and external resources separately. Prepare dependencies from approved files. Omitting `--bundle` leaves external links in the source.

**Recipients may recover the HTML and data.** Package only content you intend to share.

