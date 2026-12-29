# O1575 binary encoding and verification

[한국어](encoding.ko.md) · [Authoring guide](authoring.md) · [Compatibility report](results.md)

O1575 packs 63 bits into four UTF-16 code units. This independently developed format accepts arbitrary byte arrays. The examples include generated RGB pixels, a synthetic star catalog and a test PNG. It can fit more data into a string with a fixed UTF-16 length, even when the resulting file takes more bytes on disk.

## Recreate the keyboard racing game

Open `examples/racer.pptx` in the release kit. To rebuild it, run the following from the skill directory with a fresh output filename. Verification compares the embedded HTML with the bundled template and decodes the panorama for a byte-by-byte comparison.

```sh
python scripts/office_html.py probe racer -o racer.pptx
python scripts/office_html.py verify racer.pptx --source assets/racer.html --bundle --payload assets/racer.rgb
```

| English Sunset Sprint slide | Measurement |
| --- | ---: |
| Panorama, 4,096 × 832 pixels × 3 RGB channels | 10,223,616 bytes |
| Base64 for these bytes | 13,631,488 UTF-16 units |
| O1575 including the header | 5,192,974 UTF-16 units |
| Entire Office property including JSON escaping | 5,240,223 UTF-16 units |
| UTF-8 HTML | 15,539,303 bytes (14.82 MiB) |

The complete property uses 99.95% of our 5,242,880-unit test reference. That number is an observation from our tests. Check your target Office build after changing the page. The PPTX itself is a compressed package.

## Recreate the 8 MiB galaxy

Open `examples/galaxy.pptx` from a release kit. In a source checkout, run this command from the skill directory to generate a fresh copy.

```sh
python scripts/office_html.py probe galaxy -o galaxy.pptx
```

To keep the source binary for an independent byte comparison, use the expanded steps instead.

```sh
python scripts/starfield.py stars.bin
python scripts/office_html.py build assets/galaxy.html --bundle --payload stars.bin -o stars.pptx
python scripts/utf16_inspector.py stars.pptx --original stars.bin
```

Each of the 1,048,576 records has three little-endian signed 16-bit coordinates and two unsigned bytes for color and brightness. The seeded generator synthesizes the catalog locally, without padding or external data. The decoder restores those exact bytes. Canvas projects them again for each view. The animated GIF shows a real Windows PowerPoint session with edited timing. The package checks are independent of Office runtime support.

**Display build metrics in your page.** Add `<div hidden><!--OFFICE1575-STATS--></div>` once before the consumer script, alongside the required payload marker. Read `JSON.parse(document.getElementById("office1575-metrics").textContent)` for `raw_bytes`, `encoded_units`, `base64_units`, `html_utf8_bytes` and `property_utf16_units`. Measurements include the metrics script itself. The comparison between encodings covers just the encoded data. The Office property includes the entire HTML wrapped as a JSON string. The UTF-8 count describes a standalone copy of that HTML. Neither value is the compressed PPTX size.

## Try the example

Open one of the files in the kit's `examples` directory — `binary.pptx`, `binary.xlsx`, `binary.docx` or `binary.html` — and click **Restore & check**. Look for a 192 × 108 image and `PASS 448 / d17c4463 / 192×108`. The example checks the restored bytes and the ability to display the PNG separately. The skill's `assets/binary.html` is an empty template.

Run these commands in the skill directory to build sample documents and compare the embedded bytes with the original. Choose unused output filenames.

```sh
python scripts/office_html.py probe binary -o demo.pptx
python scripts/office_html.py build assets/binary.html --payload assets/test-pattern.png -o demo.xlsx
python scripts/office_html.py verify demo.xlsx --source assets/binary.html --payload assets/test-pattern.png
python scripts/utf16_inspector.py demo.xlsx --original assets/test-pattern.png
```

To attach data to your own page, put one `<!--OFFICE1575-->` marker in the body before the script that reads the data. Build with `--payload file.bin`. The writer inserts a hidden element and a standalone JavaScript decoder. `Office1575.fromPage()` returns a `Uint8Array` on success and throws an exception on failure. Supply your own renderer for the file format you intend to display. The example template previews PNG only.

```html
<output id="state"></output>
<!--OFFICE1575-->
<script>
try {
  const bytes = Office1575.fromPage();
  document.getElementById("state").textContent = bytes.length + " bytes";
} catch (err) {
  document.getElementById("state").textContent = "Check failed · " + err.message;
}
</script>
```

The option attaches one binary file to one HTML page. The separate `--bundle` option handles stylesheets and media. Ordinary HTML builds leave O1575 off. The decoder runs from the embedded script without additional network requests. Initial offline startup of the Office component remains unverified.

## Format and normalization

**Header.** Start with the ASCII string `O1575:2:<byte-count>:<crc32>:`. Use the original byte count in decimal and eight lowercase hexadecimal digits for CRC32. Append the body immediately, with no spaces or line breaks.

**Body.** Read each byte least significant bit first. Pack the stream into 63-bit integers, zero-filling any unused high bits of the final integer. Convert each integer to four base-56,000 digits and write the corresponding symbols most significant digit first. Because `56000⁴ > 2⁶³`, four digits cover the entire range.

**Length.** For `n` input bytes, the body occupies `4 × ceil(8 × n / 63)` UTF-16 code units. Each full group carries 63/4 = 15.75 bits per unit. Base64 carries 6 bits per unit, giving O1575 roughly 2.625 times the payload capacity for long inputs under an equal UTF-16 budget. Allow space for the header, decoder, HTML and JSON escaping when measuring a complete page.

**Alphabet.** The 56,000 symbols come from the Basic Multilingual Plane in Unicode 15.0. The selection excludes controls, combining marks, unassigned characters, whitespace, surrogates, composable Hangul jamo and characters that change when normalized individually. It includes 6,400 private-use characters. Missing glyphs do not affect decoding, but filtering out private-use characters can destroy the data.

The fixed table in `scripts/codec1575-ranges.json` contains ascending `[start code point, run length]` pairs. This preserves symbol assignments across Unicode versions. The JavaScript implementation embeds the same table, and the tests compare every symbol across implementations. Changing the mapping requires a new format version.

**Normalization.** The body is designed to remain stable under NFC and NFKC. NFD and NFKD can expand characters such as Hangul syllables. The decoder applies **NFC to the body alone before checking length**. Preserve the generated text through distribution. A host might check the length of a decomposed string before the decoder can restore it.

**Verification.** The decoder checks the header version, length, symbols, 63-bit range, trailing padding and CRC32. Provide `--payload` to the verifier or `--original` to the inspector to compare the bytes directly. CRC32 detects accidental corruption. It offers no protection against deliberate changes and provides no authentication or encryption.

See [Unicode Standard Annex #15](https://www.unicode.org/reports/tr15/) for normalization and the U+212B example. [Base32768](https://github.com/qntm/base32768) is another project that makes use of UTF-16 capacity. O1575 runs independently and the two formats are incompatible.

## Encode or decode a standalone file

```sh
python scripts/codec1575.py pack assets/test-pattern.png -o image.o1575
python scripts/codec1575.py check image.o1575
python scripts/codec1575.py unpack image.o1575 -o restored.png
python scripts/codec1575.py check image.o1575 --sha256 4766bb3681b715febf9b7afffa0f3e2b787989eaf07a90fae4eb7f6190e9e62d
```

`pack` immediately decodes its output and compares the bytes. `unpack` validates the data before opening a new output file. Use `--sha256` with a trusted digest obtained separately. A checksum stored with the bytes cannot identify who changed them if someone replaces both.

### Migrate a headerless pack63 body

The legacy decoder uses the original alphabet. Put only the encoded body in a UTF-8 file. Supply the exact byte count before padding through `--legacy-size`. The decoder cannot infer lost bytes or repair damaged symbols.

```sh
python scripts/codec1575.py unpack legacy.txt --legacy-size 448 -o old.bin
python scripts/codec1575.py pack old.bin -o migrated.o1575
```

Here `448` is an example length. Legacy bodies have no built-in CRC. The tool reports `unverified legacy` unless you supply a reference digest. In JavaScript, use `Office1575.decodeLegacy(text, originalLength)`. In Python, use `decode_legacy(text, byte_length, sha256=...)`. **Preserve the original legacy symbols.** Applying NFC to a legacy body can irreversibly change characters such as U+212B.

## Measure UTF-16 length

```sh
python scripts/utf16_inspector.py demo.pptx
python scripts/utf16_inspector.py demo.xlsx --reference 5242880
python scripts/utf16_inspector.py assets/counter.html
```

For Office documents, the inspector parses the XML and counts UTF-16 code units in the **entire JSON string** stored in `contentBlockHtml`. For standalone HTML, it estimates the property length using the writer's serialization. A template measured before bundling excludes the data and scripts that will be added later.

| Field | Meaning |
| --- | --- |
| `html_utf8_bytes` | UTF-8 bytes in the HTML after JSON decoding |
| `html_utf16_units` | UTF-16 code units in the HTML after JSON decoding |
| `property_code_points` | Unicode code points in the JSON property after XML parsing |
| `property_utf16_units` | UTF-16 code units in the actual property, including JSON escapes |
| `reference_minus_actual` | Reference value minus measured property length |
| `binary.original_match` | `true` after a successful byte comparison or `null` without an original. A mismatch causes the command to fail. |

**5,242,880 UTF-16 code units is a comparison point from earlier PowerPoint experiments.** It has no standing as a published Microsoft limit, an inherent UTF-16 limit or a common threshold across Office apps. The comparison never blocks file generation. This round of tests did not remeasure the boundary.

## Recorded checks

The desktop tests ran on December 26, 2026, on Windows with Microsoft 365 build 16.0.20625.20254.

| Test | Observed result |
| --- | --- |
| 448-byte synthetic PNG | After a click, PowerPoint edit and slide show views, Excel and Word all showed `PASS 448 / d17c4463 / 192×108`. |
| 441,000 synthetic bytes using every symbol | PowerPoint returned the expected CRC32 of `eb8e494c`. |
| Same block converted to NFD | The input expanded from 224,024 to 247,052 units. Excel restored the same 441,000 bytes and CRC32. |
| One changed CRC32 digit | Word showed `CRC32 mismatch` and `FAIL`. The intentionally damaged file is excluded from the kit. |
| 1,048,576 synthetic bytes | Python recovered the original after each of the four normalization forms. O1575 used 532,637 units including its header, versus 1,398,104 units for Base64. The UTF-8 O1575 text occupied 1,587,799 bytes. |
| Python and JavaScript interoperability | Encodings matched for 133 inputs. The tests recovered every symbol and all four normalization forms, and detected corruption, truncation and out-of-range values. |

Run `python scripts/selftest.py` for all checks or `python scripts/codec_test.py` for the codec alone. Only the JavaScript comparisons require Node.js. They are skipped when it is unavailable. To reproduce the 1 MiB measurement, generate the input with `random.Random(1575).randbytes(1048576)` in Python 3.12. Compare UTF-16 length and disk space separately.
