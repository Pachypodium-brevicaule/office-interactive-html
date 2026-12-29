---
name: office-interactive-html
description: "Build, audit, and test interactive HTML content blocks inside PowerPoint PPTX or PPSX, Excel XLSX, and Word DOCX. Use for HTML-to-Office packaging, portable local CSS/JS/media, a clickable in-slide or in-sheet interface, static fallback troubleshooting, comparing Office HTML runtime features, or adding checked 15.75-bit O1575 payloads and measuring UTF-16 contentBlockHtml length. 대화형 HTML 슬라이드, 엑셀 시트·워드 본문 안의 HTML 개체, HTML 호환성 검사 및 재현 예제에 사용한다."
---

# Office Interactive HTML

Make a fresh document from trusted HTML and check that the intended interaction actually works. Answer in the user's language. Distinguish file packaging, HTML runtime behavior, and access to Office's own document model.

## Choose the scope

- For compatibility questions, use [the compatibility report](references/results.md). It describes one Windows Microsoft 365 build. For exact cases, see [basic checks](references/observations.json), [data and startup](references/patterns.json), [graphics and video](references/render.json), and [timed observations](references/timers.json).
- For a new document, use the standard-library scripts below. Resolve script paths relative to this skill directory. Use Python 3.10+ and an explicit fresh output path. Preserve existing files. This writer creates new containers. It does not merge an arbitrary user document or update a signed template.
- If the requested effect needs actual cell writes, document editing, remote data, shared state across objects, or reliable persistence, describe that dependency. Do not promise it through this block. Separate an HTML calculator from an Office data integration.
- Use approved, shareable inputs. A recipient who can read the package may recover the HTML and embedded data. Do not put credentials or private test fixtures in examples. Leave Office security policy and add-in settings unchanged.
- Do not add this mechanism to unrelated ordinary presentations or spreadsheets.

## Prepare and build

The examples assume this directory as the working directory. Replace source and output names with user paths, quoted as necessary.

```sh
python scripts/office_html.py audit page.html
python scripts/office_html.py build page.html -o demo.pptx --bundle
python scripts/office_html.py verify demo.pptx --source page.html --bundle
```

1. Inspect the input and dependencies without executing untrusted code. Review the audit output. It scans common patterns, including strings or comments, and may miss dynamic requests. Its warnings are hints.
2. Use `--bundle` only on a controlled source tree. Each entry HTML sets its own root. It supports UTF-8 CSS links, simple CSS `url()` paths, synchronous classic JS, images and common media under that root. It reads assets locally. Check the returned file list. Resolve external assets, module graphs, `defer`, `async`, `srcset`, CSS imports and runtime requests upstream. It does not fetch them. Test fonts separately.
3. For a standalone HTML file omit `--bundle`. If a business rule demands a verbatim source, keep the original and skip bundling. The reader removes a UTF-8 BOM, preserving CRLF within text. For bundled output comparison, run `verify` with the same option.
4. Choose the extension and layout. The PPTX default fills one 16:9 slide. `--box 80 120 640 360` creates a smaller movable object on a 1280 × 720 grid. `--pair` needs two sources. Otherwise each input gets a new slide, worksheet or Word page. `--size W H` sets the Excel or Word dimensions in logical pixels. Default Excel is 896 × 504, Word 608 × 342. Word accepts up to 624 × 810. Supply `--poster fallback.png` for a meaningful static preview.
5. Ordinary PPTX uses click advance off by default. The presentation may still consume the wheel. `--advance` enables click advance. `--kiosk` is opt-in, most useful on a single slide. The writer adds no navigation links for multiple kiosk slides. Kiosk does not deliver wheel events to HTML in our run. With focus inside an object, Esc may be needed twice. PPSX is a separate startup path. Test it from a fresh open.
6. Read [implementation and authoring notes](references/authoring.md) when adapting source, diagnosing layout or adding assets.

## Optional binary attachment and length checks

For binary packing, integrity checks, UTF-16 accounting, or legacy pack63 migration, see [the O1575 format and test guide](references/encoding.md). Use this only when requested. Normal HTML and asset bundling remain independent.

Build the two PowerPoint examples from the skill folder.

```sh
python scripts/office_html.py probe racer -o racer.pptx
python scripts/office_html.py probe galaxy -o galaxy.pptx
```

1. **Sunset Sprint** is a keyboard-only 1.8 km race against five rivals with a 4,096 × 832 RGB panorama. Focus the game by clicking inside the Office block if needed. Prefer WASD in Slide Show. If PowerPoint takes focus, select the game again and press P. The key labels are indicators only. Press Enter to start or retry after finishing. Hold Up or W to accelerate, release to coast, and hold Down or S to brake. Hold Left/Right or A/D to steer continuously. Try Shift to drift at speed and C to toggle automatic throttle. Test Space for boost and P for pause and resume. Report only behavior verified in the requested Office view.
2. **Galaxy** generates 8 MiB of synthetic star data. Load the catalog and try drag rotation, zoom and reset on one slide.

The racer, galaxy and binary templates use `<!--OFFICE1575-STATS-->` for exact build metrics. Report encoded UTF-16 units separately from UTF-8 HTML bytes and the size of the zipped Office file.

```sh
python scripts/office_html.py probe binary -o bytes.pptx
python scripts/office_html.py build assets/binary.html --payload assets/test-pattern.png -o bytes.xlsx
python scripts/office_html.py verify bytes.xlsx --source assets/binary.html --payload assets/test-pattern.png
python scripts/utf16_inspector.py bytes.xlsx --original assets/test-pattern.png
```

Place a single `<!--OFFICE1575-->` in the body before the consuming script. Read the verified Uint8Array through `Office1575.fromPage()`. Use the included template for PNG display. The same API returns arbitrary bytes for the user's own renderer. No network fetch, no separate viewer, and no extra package dependency are needed by the decoder itself.

Use `scripts/codec1575.py` for standalone pack, unpack and check. Read legacy data only with its original byte count and preferably a trusted reference SHA-256. Compare the original bytes when available. CRC32 detects accidental corruption. It does not authenticate the origin or conceal content. Treat 5,242,880 UTF-16 code units as a historical estimate for comparison only, not a documented Office limit. Run `scripts/codec_test.py` after changes and report any skipped JS interop checks.

## Verify by behavior

```sh
python scripts/office_html.py probe counter -o sample.pptx
python scripts/office_html.py probe local -o sample.xlsx
python scripts/office_html.py probe controls -o sample.docx
python scripts/office_html.py probe features -o baseline.pptx
```

- `verify` checks the writer's ZIP, relationships, blocks, PNG references, and optionally the decoded source. `runtime: not_checked` means application behavior remains untested. Do not claim compatibility from a valid file.
- Open only authorized fixtures with a compatible desktop app if testing is in scope. Wait for `LIVE`, click **Add a book**, and check 5,000 → 7,500. Test slide show separately. For a comparison, use `features`, `patterns` and `render`. Capture the app build, view, observed state, click result, and reopen behavior. For interaction failures, try the same trusted source in a standalone browser. A visible API is weaker evidence than a successful operation.
- Other suites are `lifecycle`, `watch`, `controls` and `bridge`. `bridge` creates two objects and has explicit test-key write and cleanup buttons. Use synthetic data only. For the optional local control, follow [the test protocol](references/results.md). Never include the temporary loopback documents in a distribution.
- Run `python scripts/selftest.py` after modifying the writer. `python scripts/report.py results.html` rebuilds the interactive results table from the recorded JSON and `assets/results.template.html`. The report is a snapshot. The probes are live.
- Deliver the requested documents and note any warnings, assumptions, untested platforms, and whether you verified clicks or only the package. This uses an observed Office web content component. The file carries the page, while availability depends on Office version, service availability and policy. Do not promise universal offline operation.
