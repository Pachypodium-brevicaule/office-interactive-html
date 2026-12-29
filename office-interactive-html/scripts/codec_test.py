"""Offline O1575 regression tests. Node.js is optional for the JS roundtrip."""
from __future__ import annotations

import hashlib
import json
import random
import shutil
import subprocess
import tempfile
import unicodedata as ud
import unittest
from pathlib import Path
from zipfile import ZipFile

from codec1575 import ALPHABET,BASE,decode,encode,decode_legacy,encoded_units,body_units
from office_html import ASSETS,build,verify
from utf16_inspector import START,JS,MARKER,STATS_MARKER,inspect,measure,attach


def coverage_bytes():
    """Every digit occurs exactly once in the low base-56000 position."""
    return b"".join(sum((k+j)<<(63*j) for j in range(8)).to_bytes(63,"little")
                    for k in range(0,BASE,8))


def damaged_examples():
    text=encode(b"123456789")
    wrong_crc=text.replace("cbf43926","dbf43926")
    body=text.split(":")[-1]
    return [text[:-1], text+"!", text.replace(":9:",":11:"),
            text.replace(":2:",":3:",1),wrong_crc,text[:-1]+"<",
            text.replace(body,ALPHABET[10]+body[1:]),
            text.replace(body,ALPHABET[-1]*4+body[4:]),
            encode(b"\0")[:-2]+ALPHABET[1]+ALPHABET[0],
            "O1575:2:9007199254740991:00000000:", ""]


class TestBinary(unittest.TestCase):
    def test_frozen_alphabet(self):
        self.assertEqual(len(set(ALPHABET)),56000)
        self.assertTrue(all(ord(c)<65536 and ud.category(c)[0] not in "MZ" and
                            (ud.category(c)[0]!="C" or ud.category(c)=="Co")
                            for c in ALPHABET))
        for form in ("NFC","NFKC"):
            self.assertEqual(ud.normalize(form,ALPHABET),ALPHABET)
        # Canonical composition needs a second component or Hangul jamo.
        cp=set(map(ord,ALPHABET))
        self.assertFalse(cp.intersection(range(0x1100,0x1200)))
        for i in range(65536):
            pair=ud.decomposition(chr(i)).split()
            if len(pair)==2 and not pair[0].startswith("<"):
                self.assertNotIn(int(pair[1],16),cp)

    def test_every_symbol_four_forms(self):
        raw=coverage_bytes()
        text=encode(raw)
        self.assertEqual(text.split(":")[-1][3::4],ALPHABET)
        for form in ("NFC","NFKC","NFD","NFKD"):
            self.assertTrue(decode(ud.normalize(form,text))==raw,form)

    def test_lengths_padding_and_bits(self):
        rng=random.Random(1575)
        for n in [*range(300),511,512,2049,65537]:
            raw=rng.randbytes(n)
            text=encode(raw)
            self.assertEqual(len(text),encoded_units(n))
            self.assertEqual(len(text.split(":")[-1]),body_units(n))
            self.assertTrue(decode(text)==raw)
        self.assertEqual(encode(b""),"O1575:2:0:00000000:")
        self.assertEqual(encode(b"123456789"),"O1575:2:9:cbf43926:\u6e30\u1390\u5130\u9ec7\u00a1\u00a1\u00a1\u012a")

    def test_reject_damage(self):
        for text in damaged_examples():
            with self.assertRaises(ValueError):
                decode(text)
        with self.assertRaisesRegex(ValueError,"SHA-256"):
            decode(encode(b"abc"),sha256="0"*64)

    def test_legacy_only_when_selected(self):
        text="\u1000"*3+"\u212b"
        raw=b"\x2b\x10"
        self.assertEqual(decode_legacy(text,2,sha256=hashlib.sha256(raw).hexdigest()),raw)
        with self.assertRaises(ValueError):
            decode(text)
        with self.assertRaises(ValueError):
            decode_legacy(ud.normalize("NFC",text),2)
        for digit,symbol in ((4095,0x1fff),(4096,0x2100),(50943,0xd7ff),(50944,0xe000),(55999,0xf3bf)):
            self.assertEqual(decode_legacy("\u1000"*3+chr(symbol),2),digit.to_bytes(2,"little"))

    def test_utf16_and_escaped_json(self):
        s='가🌳"\\\r\n'
        prop=json.dumps(s,ensure_ascii=False)
        row=measure(prop,reference=2)
        self.assertEqual(row["html_utf16_units"],len(s)+1)
        self.assertEqual(row["property_utf16_units"],len(prop)+1)
        self.assertEqual(row["reference_minus_actual"],2-len(prop)-1)

    def test_embedded_verification(self):
        raw=coverage_bytes()
        with tempfile.TemporaryDirectory() as d:
            original=Path(d)/"synthetic.bin"
            original.write_bytes(raw)
            for ext in (".pptx",".ppsx",".xlsx",".docx"):
                out=Path(d)/("demo"+ext)
                data=build([ASSETS/"binary.html"],out,payload=original)
                self.assertTrue(data["measurements"][0]["binary"]["original_match"])
                self.assertTrue(inspect(out,expected_raw=raw)[0]["binary"]["original_match"])
                with self.assertRaisesRegex(ValueError,"binary mismatch"):
                    verify(out,original=b"other")
            damaged=Path(d)/"bad.docx"
            with ZipFile(out) as z,ZipFile(damaged,"x") as changed:
                for name in z.namelist():
                    part=z.read(name)
                    if name.endswith("webextension1.xml"):
                        crc=encode(raw).split(":")[3].encode("ascii")
                        part=part.replace(b":"+crc+b":",b":00000000:",1)
                    changed.writestr(name,part)
            with self.assertRaisesRegex(ValueError,"CRC32"):
                verify(damaged)

    def test_template_requires_data(self):
        with tempfile.TemporaryDirectory() as d:
            out=Path(d)/"empty.pptx"
            with self.assertRaisesRegex(ValueError,"requires --payload"):
                build([ASSETS/"binary.html"],out)
            self.assertFalse(out.exists())

    def test_missing_and_duplicate_markers(self):
        for page in ("<main></main>","<!--OFFICE1575-->"*2):
            with self.assertRaises(ValueError):
                attach(page,b"binary")
        with self.assertRaisesRegex(ValueError,"OFFICE1575-STATS"):
            attach(MARKER + STATS_MARKER * 2, b"binary")
        with self.assertRaisesRegex(ValueError,"Unclosed"):
            measure(json.dumps(START+"broken"))

    def test_unmarked_payload_preserves_page(self):
        raw = b"without statistics"
        expected = START + encode(raw) + "</div>\n<script>\n" + JS.read_text("utf-8") + "\n</script>"
        self.assertEqual(attach("before" + MARKER + "after", raw), "before" + expected + "after")

    def test_payload_metrics(self):
        prefix = '<script type="application/json" id="office1575-metrics">'
        for n in (0, 1, 7, 64, 8192):
            raw = random.Random(1575).randbytes(n)
            source = '<p title="한글">🌳\\\r\n</p>' + MARKER + STATS_MARKER
            page = attach(source, raw)
            self.assertNotIn(STATS_MARKER, page)
            self.assertEqual(page.count(prefix), 1)
            value = page.split(prefix)[1].split("</script>")[0]
            expected = {
                "raw_bytes": n,
                "encoded_units": encoded_units(n),
                "base64_units": 4 * ((n + 2) // 3),
                "html_utf8_bytes": len(page.encode("utf-8")),
                "property_utf16_units": len(json.dumps(page, ensure_ascii=False).encode("utf-16-le")) // 2,
            }
            self.assertEqual(value, json.dumps(expected, separators=(",", ":")))

    def test_payload_metrics_in_office(self):
        with tempfile.TemporaryDirectory() as d:
            src = Path(d) / "template.html"
            src.write_bytes(("<!doctype html>\r\n" + STATS_MARKER + MARKER).encode("utf-8"))
            original = Path(d) / "data.bin"
            original.write_bytes(bytes(range(256)))
            out = Path(d) / "demo.pptx"
            build([src], out, payload=original)
            row = inspect(out, expected_raw=original.read_bytes())[0]
            page = attach(src.read_bytes().decode("utf-8"), original.read_bytes())
            stats = json.loads(page.split('id="office1575-metrics">')[1].split("</script>")[0])
            self.assertEqual(stats["html_utf8_bytes"], row["html_utf8_bytes"])
            self.assertEqual(stats["property_utf16_units"], row["property_utf16_units"])
            self.assertEqual(stats["raw_bytes"], row["binary"]["bytes"])
            self.assertEqual(stats["encoded_units"], row["binary"]["encoded_units"])
            self.assertEqual(stats["base64_units"], row["binary"]["base64_units"])

    @unittest.skipUnless(shutil.which("node"),"Install Node.js to run JavaScript comparisons")
    def test_interoperability(self):
        rng=random.Random(1575)
        samples=[rng.randbytes(n) for n in (*range(130),512,8193)]+[coverage_bytes()]
        with tempfile.TemporaryDirectory() as d:
            vec=Path(d)/"checks.json"
            vec.write_text(json.dumps({"samples":[[s.hex(),encode(s)] for s in samples],
                                       "bad":damaged_examples()},ensure_ascii=False),encoding="utf-8")
            script=r"""
const c=require(process.argv[1]), fs=require('node:fs'), assert=require('node:assert/strict');
const tests=JSON.parse(fs.readFileSync(process.argv[2],"utf8"));
for(const [hex,s] of tests.samples){
  const bytes=Buffer.from(hex,"hex");
  if(c.encode(bytes)!==s)throw Error("Encoding mismatch for "+bytes.length);
  for(const form of ["NFC","NFKC","NFD","NFKD"]){
    if(Buffer.compare(bytes,c.decode(s.normalize(form))))throw Error(form);
  }
}
for(const item of tests.bad) assert.throws(()=>c.decode(item));
assert.equal(Buffer.from(c.decodeLegacy("\u1000\u1000\u1000\u212b",2)).toString("hex"),"2b10");
"""
            subprocess.run(["node","-e",script,str(JS),str(vec)],check=True,timeout=50)


if __name__=="__main__":
    unittest.main(verbosity=2)

