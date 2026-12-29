# Office Interactive HTML

**English** · [한국어](README.ko.md)　|　[Download the English kit](https://github.com/Pachypodium-brevicaule/office-interactive-html/releases/download/v2.3/Office-Interactive-HTML-v2.3-en.zip) · [한국어 ZIP](https://github.com/Pachypodium-brevicaule/office-interactive-html/releases/download/v2.3/Office-Interactive-HTML-v2.3-ko.zip)

Embed interactive HTML and JavaScript in **PowerPoint (PPTX), Excel (XLSX) and Word (DOCX)**. Use the [Codex skill](#html-to-pptx-with-a-codex-skill) or [Python CLI](#build-a-document-with-python) to bundle a local page, CSS, scripts and images in one document. On compatible Microsoft 365 desktops, readers can use the widget's buttons and charts right inside Office.

## 1. Sunset Sprint · A keyboard racing game on one PowerPoint slide

[**Play in your browser**](https://pachypodium-brevicaule.github.io/office-interactive-html/) · [Watch the PowerPoint recording](https://pachypodium-brevicaule.github.io/office-interactive-html/media/racer.mp4) · [Download the PPTX](https://github.com/Pachypodium-brevicaule/office-interactive-html/releases/download/v2.3/Racer-en.pptx) · [Download the HTML](https://github.com/Pachypodium-brevicaule/office-interactive-html/releases/download/v2.3/Racer-en.html)

![Steering around rivals on the sunset highway in Sunset Sprint.](docs/media/racer.gif)

Press **Enter** to start, hold **W** to accelerate and use **A/D** to steer. Hit **Space** to boost past a rival. The recording ends in **2nd place at 32.31 seconds**. Can you beat all five cars over 1.8 km?

**Keyboard only.** Give the game focus before pressing Enter. You may need to click once inside the slide. Use **WASD** in Slide Show because PowerPoint can intercept arrow keys. If focus moves away, the game pauses. Focus it again and press **P**. The key labels show the current input.

| Key | Action |
| --- | --- |
| **Enter** | Start or retry after finishing |
| **↑** or **W** | Hold to accelerate, release to coast |
| **↓** or **S** | Hold to brake |
| **← / →** or **A / D** | Hold to steer left or right continuously |
| **Shift** | Hold while turning at speed to drift |
| **C** | Toggle automatic throttle. Braking cancels it. |
| **Space** | Boost. Follow closely behind a rival to recharge faster. |
| **P** | Pause or resume |

The GIF and MP4 show highlights recorded in the PowerPoint editing window on Windows. Framing and timing were edited. We also tested keyboard input in Slide Show. The browser demo uses the same driving code and loads a PNG in place of the embedded panorama.

The English slide embeds **14.82 MiB of UTF-8 HTML**, including a 4,096 × 832 RGB panorama packed with [15.75-bit O1575 encoding](office-interactive-html/references/encoding.md). Its complete Office HTML property uses **5,240,223 UTF-16 units**. The 5,242,880-unit benchmark comes from our tests. Actual capacity can vary by Office build and environment.

## 2. A million stars. One slide.

[**Explore the galaxy in your browser**](https://pachypodium-brevicaule.github.io/office-interactive-html/#demo) · [Download the PPTX](https://github.com/Pachypodium-brevicaule/office-interactive-html/releases/download/v2.3/Galaxy-en.pptx) · [Download the HTML](https://github.com/Pachypodium-brevicaule/office-interactive-html/releases/download/v2.3/Galaxy-en.html) · [See how it works](office-interactive-html/references/encoding.md)

![Rotating, tilting and zooming a million stars in the PowerPoint editing window.](docs/media/galaxy.gif)

Click **Load stars.bin**. Drag the galaxy to rotate it and use **− / +** to zoom from 50% to 300%. **Tilt galaxy** cycles through three views. **Reset view** returns to the original angle at 100% without loading the file again.

The PPTX carries **8 MiB** of synthetic star coordinates, colors and brightness. The demo reads the data from the slide without a file picker or separate download.

| What the English demo measures | Result |
| --- | ---: |
| Embedded HTML, including the decoder and data, as UTF-8 | 12.11 MiB |
| Base64 representation of the data | 11,184,812 UTF-16 units |
| O1575 representation, including its header | 4,260,909 UTF-16 units |
| Entire Office HTML property, including JSON escaping | 4,284,713 UTF-16 units |

**15.75-bit O1575 encoding** packs 63 bits into four UTF-16 units. Here that takes **61.9% fewer units** than Base64 for the same bytes. This comparison measures text length. The HTML takes more bytes on disk than the original data. The build checks every byte, and the slide verifies length and CRC32 on load.

*Recorded in PowerPoint for Windows with the English demo and Korean Office menus. The GIF keeps the ribbon visible and adjusts the framing and timing. We also checked drag, zoom and reset on the same slide in Slide Show.*

## The same HTML across three apps

The same JavaScript calculator updates the distance as you choose a walking time in each app.

![Desktop capture of the same walking calculator in PowerPoint, Excel and Word. Selecting 15, 30 and 45 minutes shows 1.0, 2.0 and 3.0 km.](docs/media/office-demo.gif)

*Recorded in Microsoft 365 for Windows. The demo uses the English example with Korean Office menus. The app labels and playback indicator were added to the recording.*

## Try the same widget

[Download and unzip the kit](https://github.com/Pachypodium-brevicaule/office-interactive-html/releases/download/v2.3/Office-Interactive-HTML-v2.3-en.zip). Open a file from `examples/` in a compatible desktop app. You only need Python or Codex to create your own documents.

| Example | What to try |
| --- | --- |
| [PowerPoint](examples/walk.pptx) · [Excel](examples/walk.xlsx) · [Word](examples/walk.docx) | Click **30 min**, then **45 min**. The distance changes from **1.0 km** to **2.0 km** and **3.0 km**. Word may require selecting the object first. |
| [Small counter](examples/small-counter.pptx) | Move the widget in edit view, then click **Add a book** in the slide show. |
| [Binary data](examples/binary.pptx) | Click **Restore & check** to restore a test PNG. Look for `PASS 448 / d17c4463 / 192×108`. |

The file contains the HTML and its bundled assets. A Microsoft web component runs the page in Office. Availability depends on the app build, service availability and organization policy. Word support is experimental. A static preview or blank object can appear if the component cannot run. Offline startup is unverified. Keep your existing Office security settings.

## Build a document with Python

Use Python 3.10+ and the standard library. Run from the top of the extracted kit or repository. Choose a new output filename.

```sh
cd office-interactive-html
python scripts/office_html.py audit assets/local/index.html
python scripts/office_html.py build assets/local/index.html --bundle -o my-walk.pptx
python scripts/office_html.py verify my-walk.pptx --source assets/local/index.html --bundle
```

- Replace `assets/local/index.html` with a trusted page. Use `--bundle` for supported local CSS, classic JavaScript and images under its folder. Omit it for a self-contained page.
- Change the output extension to `.xlsx`, `.docx` or `.ppsx`. For a movable PowerPoint widget, add `--box 80 120 640 360` to the build command.
- The writer creates new documents without VBA. The widget controls its own HTML state. Writing to cells or editing Word text requires a separate integration.
- `verify` checks the package and its embedded source. Open the document and try a control to verify interaction. Check PowerPoint slide shows separately.

**Only include data intended for recipients.** Someone with access to the document can recover embedded HTML and data. Keep secrets and private files out of the source folder.

## HTML to PPTX with a Codex skill

**Can I turn an AI-generated HTML dashboard into an interactive PowerPoint slide?** Yes, if its controls run in the Office web component. Save the page and its assets locally. Check for external dependencies such as CDN scripts and API calls. The [bundling guide](office-interactive-html/references/authoring.md) explains which assets can travel with the file.

Copy the inner [`office-interactive-html/`](office-interactive-html/) folder containing [SKILL.md](office-interactive-html/SKILL.md) into your Codex skills directory. Try this prompt with your dashboard.

> $office-interactive-html Audit index.html, flag external dependencies, then bundle its local CSS, JavaScript and images into a one-slide PPTX. Keep the chart filters clickable. Verify the embedded source and tell me which controls you actually tested in PowerPoint Slide Show.

To rebuild the PowerPoint demos, run these commands from the skill folder.

```sh
python scripts/office_html.py probe racer -o racer.pptx
python scripts/office_html.py probe galaxy -o galaxy.pptx
```

## Explore the evidence

Open `results.html` locally to filter **112 recorded checks**. The [probes](probes/) run live tests. The [reports](reports/) show saved results.

On one Windows Microsoft 365 build (`16.0.20625.20254`), 87 of 104 behavior checks passed in each of PowerPoint edit view, Excel and Word after rerunning the basic suite. Eight additional checks covered API visibility. Slide show coverage was partial. The report records the original experiment. The walking calculator GIF shows a separate run of the English example.

- [Authoring guide](office-interactive-html/references/authoring.md) covers asset bundling, placement and preview images.
- [Compatibility report](office-interactive-html/references/results.md) details the tests, failures and reproduction steps.
- [O1575 encoding](office-interactive-html/references/encoding.md) packs 63 bits into four UTF-16 code units. The length inspector uses an empirical reference value. Encoding provides no confidentiality.

When reporting a compatibility issue, include the OS, Office build, view, example filename and visible result. Please use the supplied examples and omit private documents.

## License

The original code, documentation and synthetic examples are available under the [MIT License](LICENSE). Microsoft retains its rights in its product interfaces and trademarks.
