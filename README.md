# Office Interactive HTML

**English** · [한국어 · PPT에 HTML 넣기](README.ko.md)　|　[Download the English kit](https://github.com/Pachypodium-brevicaule/office-interactive-html/releases/download/v2.3/Office-Interactive-HTML-v2.3-en.zip) · [한국어 ZIP](https://github.com/Pachypodium-brevicaule/office-interactive-html/releases/download/v2.3/Office-Interactive-HTML-v2.3-ko.zip)

## How do I embed HTML in PowerPoint?

Turn a **local HTML file into an interactive PowerPoint slide**. Office Interactive HTML bundles HTML, CSS, JavaScript and images into one new `.pptx` file. On compatible Microsoft 365 desktops, you can click buttons, filter charts and run calculations in Slide Show without opening a browser.

**[Try the sales dashboard (.pptx)](https://github.com/Pachypodium-brevicaule/office-interactive-html/releases/download/v2.3/Report-en.pptx)** · Select **Europe**, then click the **August** bar to see revenue by channel. The example uses synthetic data.

**Use your own HTML.** From the folder containing this README in the extracted kit or repository, run the following with Python 3.10+. Replace `index.html` with the path to a trusted page. Choose an unused output name.

```sh
python office-interactive-html/scripts/office_html.py build index.html --bundle -o demo.pptx
```

The tool creates a new presentation. It cannot insert a slide into an existing deck. Open `demo.pptx` and try a control in Slide Show. Office version, service availability and organization policy affect playback.

[Large HTML and size limits](#why-wont-a-large-html-file-work-in-powerpoint) · [Python CLI and verification](#build-a-document-with-python) · [AI agents and Codex](#html-to-pptx-with-a-codex-skill) · [Excel and Word](#the-same-html-across-three-apps)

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

## Why won't a large HTML file work in PowerPoint?

**Check the embedded page after bundling.** A small `index.html` can grow when it includes local images and scripts. This tool stores the page as a JSON string in the `contentBlockHtml` property of an OOXML web extension (`ppt/webextensions/webextension1.xml` for the first block). The compressed PPTX size alone cannot tell you how long that string is.

Run this from the same folder as the quick start. The inspector reads the saved file without starting Office.

```sh
python office-interactive-html/scripts/utf16_inspector.py demo.pptx
```

| What you see | What to check next |
| --- | --- |
| `property_utf16_units` is high | This counts the stored string, including JSON escaping. Try reducing large images or replacing inline Base64 data. Treat **5,242,880 units** as an experimental reference only. Actual capacity can vary by Office build. |
| `package: ok` but the slide shows a static preview | Try the [small counter](examples/small-counter.pptx) on the same PC. If it also stays static, check the Office build, service availability and policy before changing the HTML. |
| The counter works but your chart is blank | Look for CDN scripts, module imports and runtime data requests. [Check what `--bundle` includes](office-interactive-html/references/authoring.md) and test the page with local assets. |

**How did 14.82 MiB of HTML fit?** We measured the stored UTF-16 string and built [O1575](office-interactive-html/references/encoding.md) to pack **63 bits into four UTF-16 units**. In the English racing demo, the same RGB image needs 13,631,488 units in Base64 or 5,192,974 with O1575, a **61.9% reduction**. The whole property, including the page and decoder, takes 5,240,223 units.

For your own binary data, put one `<!--OFFICE1575-->` marker before the consuming script, add `--payload data.bin` to the build command and read the bytes with `Office1575.fromPage()`. Your script decides how to display them. This is opt-in. A regular `--bundle` build leaves existing Base64 strings unchanged. [Build and verify a working PNG example](office-interactive-html/references/encoding.md#try-the-example).

## Build a document with Python

The Python CLI uses the standard library. From the top of the extracted kit or repository, enter the inner `office-interactive-html` directory once. This example builds the included walking calculator.

```sh
cd office-interactive-html
python scripts/office_html.py audit assets/local/index.html
python scripts/office_html.py build assets/local/index.html --bundle -o my-walk.pptx
python scripts/office_html.py verify my-walk.pptx --source assets/local/index.html --bundle
```

- Replace `assets/local/index.html` with a trusted page. Use `--bundle` for supported local CSS, classic JavaScript and images under its folder. Omit it for a self-contained page.
- Change the output extension for **Excel (XLSX), Word (DOCX)** or a PowerPoint Show (`.ppsx`). For a movable PowerPoint widget, add `--box 80 120 640 360` to the build command.
- The writer creates new documents without VBA. The widget controls its own HTML state. Writing to cells or editing Word text requires a separate integration.
- `verify` checks the package and its embedded source. Open the document and try a control to verify interaction. Check PowerPoint slide shows separately.

**Only include data intended for recipients.** Someone with access to the document can recover embedded HTML and data. Keep secrets and private files out of the source folder.

## HTML to PPTX with a Codex skill

**Using an AI coding agent?** Point it to [SKILL.md](office-interactive-html/SKILL.md) and your local HTML file. The agent can run the Python CLI directly. Ask it to report `source_match` and `runtime` separately. A matching source confirms the HTML was embedded. Testing a click in PowerPoint requires access to the desktop app.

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

## What did you build?

[Share a result or report a problem](https://github.com/Pachypodium-brevicaule/office-interactive-html/issues/new). Did you try a demo or build your own HTML slide? Tell us what you clicked in Slide Show and what changed. If an AI assistant helped you find or use the tool, we'd love to hear how.

For compatibility problems, include the OS, Office build, view, example filename and visible result. Issues are public. Please leave out private documents and company information.

## License

The original code, documentation and synthetic examples are available under the [MIT License](LICENSE). Microsoft retains its rights in its product interfaces and trademarks.
