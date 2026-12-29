# HTML compatibility in PowerPoint, Excel and Word

[한국어](results.ko.md) · [Authoring guide](authoring.md) · [Binary data and normalization tests](encoding.md)

**Test environment** · December 26, 2026 · Microsoft 365 desktop for Windows 16.0.20625.20254 · Microsoft Edge 159.0.4402.78 as the browser control

**Clicking an HTML button changed a value inside a slide, a worksheet and a Word page.** Each newly created document contained the HTML and its static assets. The Microsoft web component ran on the test PC without installing a separate viewer for the experiment. Results can depend on component availability and organizational policy.

The original tests used Korean labels. The instructions below use the corresponding English controls. The [binary recovery and Unicode normalization tests](encoding.md) were recorded separately from the 112 checks below.

## 1. What the 112 checks measured

The suite separates **104 behavior checks** (56 basic, 24 data and initialization, 24 rendering) from **8 API visibility checks**. Some cases test the same feature through different routes. The counts describe these test cases and cannot be used as a general browser compatibility score.

| Check | PowerPoint edit | Slide show | Excel | Word | Edge |
| --- | ---: | ---: | ---: | ---: | ---: |
| Basic (T), on opening | 45/56 | Unmeasured | 45/56 | 45/56 | 55/56 |
| Basic (T), after clicking Run again | 46/56 | 46/56 | 46/56 | 46/56 | 56/56 |
| Data (D) | 19/24 | Unmeasured | 19/24 | 19/24 | 24/24 |
| Rendering (R) | 22/24 | 22/24 | 22/24 | 22/24 | 24/24 |
| API visibility (T49–T56) | 3/8 | 3/8 | 3/8 | 3/8 | 4/8 |

Combining the basic rerun with D and R gives **87/104** in each of PPTX edit view, XLSX and DOCX. Edge passed 104/104 under the same scoring rule. We did not calculate a slide show total because D was not run separately there. Manual interactions, reopening documents, timer samples and local HTTP requests are additional observations outside this table.

- [Basic observations](observations.json) distinguish PowerPoint editing, slide shows, a separate PPSX, Excel, Word and Edge. Edge loaded the basic suite over local HTTP and D and R from local files.
- [Data observations](patterns.json) and [rendering observations](render.json) include individual results and tolerances.
- `OK` means the observed result met the test condition. `NO` or `FAIL` indicates an unexpected value, and `ERR` indicates an exception. `API` and `NONE` record only whether a function or flag was visible.
- Opening a PPSX directly in Slide Show view showed a preview first. Once activated, it scored 45/56 both initially and after a click. WAV playback worked, but T16 failed its check for increasing timestamps across two frames. This also occurred once when rerunning the PPSX in edit view, then passed on another click. Receiving a callback and seeing the timestamp advance are separate checks.

## 2. What worked and where it failed

| Area | Observed working | Limitations and alternatives |
| --- | --- | --- |
| Interface | DOM, Korean text, Grid, Flexbox, CSS variables, form validation, inline clicks, HTML dialogs and popovers | Provide buttons for presentations where the host may capture wheel input or keyboard shortcuts. |
| Graphics | SVG paths and references, MathML, Canvas 2D, OffscreenCanvas, WebGL 1 and 2 pixel reads | PNG and SVG images failed with `blob:` URLs. Try `data:` URLs or a bitmap created directly from a Blob. |
| Timing and animation | CSS animations, Web Animations, timers, ResizeObserver and frame callbacks | Callback timestamps did not always increase strictly. |
| JavaScript | Inline classic scripts and modules, WebAssembly function calls, streams, structured cloning and custom elements | Scripts and dynamic imports from `data:` URLs failed, as did classic and module workers using `blob:` URLs. Bundle dependencies in advance. |
| Embedded data | `data-*` attributes, `template`, hidden elements, JavaScript objects, reading Blobs directly and array buffers | Fetching `data:` and `blob:` URLs failed, as did a stylesheet link using a `data:` URL. Include JSON and CSS inline. |
| Fonts | Passing synthetic font bytes to `FontFace` and checking glyph width | Loading the same font through CSS `@font-face` or `FontFace` with a `data:` URL produced `NetworkError`. |
| Video and audio | Silent MP4 and WebM playback time, seeking to 61% of the MP4, copying that scene to Canvas and detecting multiple colors | Recording and replaying a WebM via `blob:` failed as a complete sequence. This did not isolate the recording step. A silent WAV advanced after a user click. |
| State | JavaScript state, MessageChannel and BroadcastChannel within one object, immediate storage reads after writes | IndexedDB and the Cache API produced errors. Separate objects did not exchange messages in the tests, and stored values did not reappear after reopening. |

After the basic rerun, T09, T28, T29, T30, T32, T33, T34, T41, T42 and T45 still failed. D09, D10, D12, D13, D19, R05 and R06 also failed. Each result applies to the route tested. Other implementations may behave differently.

**API visibility.** A file picker function, a clipboard write function and an H.264 codec hint were visible. We did not actually pick a local file or read or write the clipboard. The probes returned no positive result for the fullscreen flag, `Office.context.document`, `Excel.run`, `Word.run` or `PowerPoint.run` in this page. Separate Office add-ins and other runtimes were outside the test.

## 3. Hands-on checks

### PowerPoint

The book counter increased from ₩5,000 to ₩7,500 in Normal view and then to ₩10,000 in the slide show. The value remained after exiting the show. When F5 reloaded a focused HTML page, the slide show button on the status bar started the presentation.

**Duplicate, save and reopen.** We changed the original slide's total to ₩7,500 and duplicated the slide. The duplicate started at ₩5,000. Raising its total to ₩10,000 left the original at ₩7,500. Both HTML sources extracted after saving matched the input, and the PNG was unchanged. Reopening reset both slides to ₩5,000. The duplicate's button still worked.

**Mouse wheel during a show.** Scrolling advanced a single-slide presentation to its end screen. In a two-slide comparison with the same wheel direction and distance, the ordinary presentation advanced from slide 1 to 2 and the kiosk presentation stayed on slide 1. The HTML wheel counter in kiosk mode remained at zero. The checkbox still worked. Exiting took two presses of Esc.

Use `--kiosk` to select that mode. See [Microsoft's guide to self-running presentations](https://support.microsoft.com/en-us/powerpoint/training/create-a-self-running-presentation) and [Open XML ShowProperties](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.presentation.showproperties?view=openxml-3.0.1).

### Excel

The button in the worksheet widget changed its total from ₩5,000 to ₩7,500. Adding a worksheet and returning preserved the value. The HTML remained identical after saving, and the counter reset to ₩5,000 on reopening. The test did not establish a way to write to actual worksheet cells from this block.

### Word

The control file used ordinary HTML import through `altChunk`. It displayed the text and initial value, but clicking had no effect. In the file that linked a web block to an inline DrawingML object, the counter advanced from ₩5,000 to ₩7,500 to ₩10,000. After paragraph formatting and saving, the HTML was intact. Reopening restored the initial value and the button still worked. The approach is experimental. Sometimes the first click only selected the object.

### Communication between objects

We tried two objects on a single PowerPoint slide, two Excel worksheets and two Word pages. Although the channel was created, the other object's receive count stayed at zero. Writing the number 1 in the first object displayed `L=1` and `S=1` there only. When each document reopened, even the first object could no longer read the test key. This observation alone cannot establish that the underlying data was physically erased.

### Input controls

In Slide Show view the range slider moved from 25 to 50 and a custom drag bar moved from 20 to 66. The checkbox, drop-down, text entry and opening and closing a modal all worked.

PowerPoint displayed two characters with zero `keydown` events, and 7 appeared as a full-width digit. Excel and Word showed a half-width 7 and one `keydown` event. Input method state differed, so the results cannot be attributed solely to the host. In edit view in all three apps, the focused control moved from 50 to 49 with the wheel, then back to 50 with the right arrow.

## 4. Implementation details that affected the results

**Timing and placement.** Two JSON script elements in the same document behaved differently. The one directly under `body` was unreadable immediately, during a microtask, on the next task, at the next animation frame and after 100 ms, 1 second and 3 seconds. The one inside a hidden `div` was readable from the first check. We observed `DOMContentLoaded` but neither `body`'s `onload` nor the window's `load` event. Some scripts already saw `readyState` as `complete` on their first read.

**Display scaling.** In PowerPoint edit view, `devicePixelRatio` was about 0.98. SVG widths specified as 26 and 62 measured 25.999998 and 61.980999. In Slide Show view the ratio became 2 and the widths measured 26 and 62. We repeated R10 and R11 with a tolerance of ±0.25. This tolerance applied to those two checks only, leaving font and video checks unchanged.

**Bundled assets.** The walking calculator used one external stylesheet, one classic script and two SVGs referenced from HTML and CSS respectively. In all three apps, switching from **15 min** to **45 min** changed the distance from 1.0 km to 3.0 km. We checked the applied styles, image width and background `data:` URL, and inspected the icon and background visually in PowerPoint.

**Local requests.** A server at `127.0.0.1` served only synthetic JSON and PNG data. We compared `fetch`, XMLHttpRequest and image requests. Edge produced two JSON GETs and one PNG GET. The three Office apps issued no additional GETs for the same resources and each request failed. Office document-control APIs remained undetected after 3.2 seconds. External HTTPS sites, intranets and the full range of authentication methods were outside this test.

## 5. Long-running sessions

In each of the three original documents, we clicked **Add a click** once on opening and again at the end. The start time remained unchanged and the count N increased from 1 to 2.

| App | Start time (KST) | Last displayed elapsed time | One-second timer calls | Final click count |
| --- | --- | ---: | ---: | ---: |
| PowerPoint | 12:49:58 | 86 min 7 sec | 5,167 | 2 |
| Excel | 13:00:08 | 76 min 1 sec | 4,561 | 2 |
| Word | 13:00:19 | 75 min 52 sec | 4,552 | 2 |

In a separate test we stayed on the second slide in PowerPoint edit view and the second worksheet in Excel for more than 30 minutes. The first object in each file had started at 13:34:20. When we returned, PowerPoint showed 31 min 27 sec and Excel showed 31 min 10 sec. Each first object still showed 1 and advanced to 2 on another click. The 45-minute selection on each second screen also persisted. The documents remained open throughout.

An obscured Word window sometimes showed an earlier time. Reactivating it updated both elapsed time and callback count. We left a sample blank when accessibility information was missing for an app.

The [timer observations](timers.json) are screen readings and may include stale accessibility text. These one-second timer samples lack the precision to measure fine-grained performance or rule out brief interruptions.

## 6. Reproduce the observations

Run the commands below from the skill directory. Use fresh output filenames. To compare Office builds, open the same generated files on each.

```sh
python scripts/office_html.py probe features -o functions.pptx
python scripts/office_html.py probe patterns -o data.xlsx
python scripts/office_html.py probe render -o graphics.docx
python scripts/office_html.py probe lifecycle -o timing.pptx
python scripts/office_html.py probe controls -o controls.pptx
python scripts/office_html.py probe bridge -o two.pptx
python scripts/office_html.py probe watch -o timer.xlsx
python scripts/office_html.py build assets/watch.html assets/local/index.html --bundle -o away.pptx
python scripts/office_html.py probe local -o walk.docx
```

1. Change the extension for the target app. Record PPTX editing, PPTX slide shows and opening PPSX directly as separate cases.
2. In each automated suite, read the completion count and failure details, then click **Run again**. Record both the initial result and the rerun. Keep API visibility separate from behavior passes.
3. In `bridge`, compare send and receive counts between the two objects. Write only the number 1 to the designated test key. If it persists after reopening, click **Clear test value**. In `watch`, click **Add a click** once and compare the start time and count over time.
4. Optionally run `python scripts/local_check.py new-check --seconds 180` to start a temporary HTTP server on the local machine. Open the printed control URL in Edge, then open the new documents one by one. Compare the request log. The server only serves the test resources and stops on Ctrl+C or timeout. Keep the generated files local because they point to a temporary address.

**Scope.** Microsoft's [interactive slide guide](https://support.microsoft.com/en-us/powerpoint/copilot/create-interactive-slides-with-copilot-in-powerpoint) describes interactive web content and saving in PowerPoint. It provides no endorsement of this writer's XML structure or its experimental Word behavior. We did not test macOS, Office on the web or mobile, other versions or accounts, first launch offline, Protected View or organization-specific add-in policies. Recipients may recover the embedded HTML. Include only data approved for sharing.
