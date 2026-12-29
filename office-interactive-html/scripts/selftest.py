"""Offline package tests. Run this file directly. No Office installation required."""
import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from zipfile import ZipFile

from html_assets import prepare
from codec_test import TestBinary  # Included in the default unittest run.
from office_html import ASSETS, DEFAULT_PREVIEW, HOSTS, SUITES, build, probe, verify
from utf16_inspector import REFERENCE_UNITS

SAMPLE = '<!doctype html>\r\n<html lang="ko"><body>🌿 "한글" &amp; &lt; \' \\\\ </body></html>\r\n'


class TestOffice(unittest.TestCase):
    def setUp(self):
        t=tempfile.TemporaryDirectory()
        self.addCleanup(t.cleanup)
        self.tmp=Path(t.name)
        self.src=self.tmp/"한글 예제"
        self.src.mkdir()
        self.input=self.put("sample file.html",SAMPLE)

    def put(self,name,data):
        path=self.src/name
        path.parent.mkdir(parents=True,exist_ok=True)
        path.write_bytes(data.encode() if isinstance(data,str) else data)
        return path

    def test_01_unicode_roundtrip(self):
        for ext in HOSTS:
            dst=self.tmp/("양식 1"+ext)
            build([self.input],dst)
            self.assertTrue(verify(dst,[SAMPLE])["source_match"])
            with self.assertRaisesRegex(ValueError,"mismatch"):
                verify(dst,["bad"])

    def test_02_preserve_user_output(self):
        out=self.tmp/"result.pptx"
        out.write_bytes(b"original")
        with self.assertRaises(ValueError):
            build([self.input],out)
        self.assertEqual(out.read_bytes(),b"original")

    def test_03_no_wrong_extension(self):
        with self.assertRaises(ValueError):
            build([self.input],self.tmp/"result.pptm")

    def test_04_multipage(self):
        for ext in HOSTS:
            out=self.tmp/("pages"+ext)
            result=build([self.input,ASSETS/"counter.html"],out)
            self.assertEqual(result["html_blocks"],2)
            with ZipFile(out) as z:
                if ext==".xlsx":
                    self.assertIn("xl/worksheets/sheet2.xml",z.namelist())
                elif ext==".docx":
                    self.assertIn(b"<w:pageBreakBefore/>",z.read("word/document.xml"))
                else:
                    self.assertIn("ppt/slides/slide2.xml",z.namelist())

    def test_05_pair_and_rect(self):
        out=self.tmp/"pair.pptx"
        build([self.input,self.input],out,pair=True)
        with ZipFile(out) as z:
            self.assertNotIn("ppt/slides/slide2.xml",z.namelist())
            self.assertEqual(z.read("ppt/slides/slide1.xml").count(b"<we:webextensionref"),2)
        out2=self.tmp/"single.pptx"
        build([self.input],out2,box=(64,100,640,360))
        with ZipFile(out2) as z:
            xml=z.read("ppt/slides/slide1.xml")
            self.assertNotIn(b'noMove="1"',xml)
            self.assertIn(b'cx="6096000"',xml)

    def test_06_bad_dimensions_or_arguments(self):
        for ext,options in [(".xlsx",{"size":(0,500)}),(".docx",{"size":(625,300)}),
                            (".pptx",{"box":(1000,20,800,500)}),(".pptx",{"pair":True}),
                            (".docx",{"pair":True}),(".docx",{"box":(0,0,500,230)}),
                            (".pptx",{"size":(200,200)}),(".xlsx",{"advance":True})]:
            out=self.tmp/("invalid"+ext)
            with self.assertRaises(ValueError):
                build([self.input],out,**options)
            self.assertFalse(out.exists())

    def test_07_preview(self):
        with self.assertRaises(ValueError):
            build([self.input],self.tmp/"poster.docx",poster=self.put("bad.png",b"\x89PNG\r\n\x1a\n"))

    def test_08_probe_sets(self):
        for s in SUITES:
            for ext in HOSTS:
                with self.subTest(suite=s,ext=ext):
                    out=self.tmp/(s+ext)
                    if s in ("racer","galaxy") and ext not in (".pptx",".ppsx"):
                        with self.assertRaisesRegex(ValueError, "PowerPoint"):
                            probe(s,out)
                        continue
                    result=probe(s,out)
                    if s=="racer":
                        row=result["measurements"][0]
                        self.assertEqual(row["binary"]["bytes"], 4096*832*3)
                        self.assertTrue(row["binary"]["original_match"])
                        self.assertLessEqual(row["property_utf16_units"], REFERENCE_UNITS)
                    if s=="galaxy":
                        row=result["measurements"][0]
                        self.assertEqual(row["binary"]["bytes"], 8*1024*1024)
                        self.assertTrue(row["binary"]["original_match"])
                        self.assertEqual(row["binary"]["encoded_units"], 4_260_909)
                        self.assertEqual(row["binary"]["base64_units"], 11_184_812)
                        self.assertGreater(row["html_utf8_bytes"], 12*1024*1024)
                    self.assertEqual(result["html_blocks"],2 if s=="bridge" else 1)
                    self.assertEqual(result["runtime"],"not_checked")

    def test_09_bundle_local(self):
        src=ASSETS/"local/index.html"
        code,notes,files=prepare(src,True)
        self.assertEqual(files,["art/hills.svg","art/path.svg","styles/walk.css","walk.js"])
        self.assertFalse(notes)
        self.assertIn("data:image/svg+xml;base64,",code)
        self.assertNotIn('src="walk.js"',code)
        self.assertNotIn('href="styles/',code)
        self.assertIn("let minutes=15",code)
        self.assertIn("WALK ",code)

    def test_10_paths_and_escaping(self):
        self.put("images/a b.png",DEFAULT_PREVIEW.read_bytes())
        s='<img alt="한글 &amp; &#34;test&#34;" src="images/a%20b.png?x=1#pic">'
        path=self.put("nested.html",s)
        self.assertEqual(prepare(path)[0],s)
        data=prepare(path,True)[0]
        self.assertIn("#pic",data)
        self.assertIn("한글 &amp; &quot;test&quot;",data)
        self.assertIn("data:image/png;base64,",data)

    def test_11_reject_source_escape(self):
        (self.tmp/"outside.png").write_bytes(DEFAULT_PREVIEW.read_bytes())
        for url in ("https://example.invalid/image.png","//example.invalid/img.svg",
                    "file:///C:/notes.png","../outside.png","%2e%2e/outside.png",r"..\outside.png",
                    "C:/escape.png","%5c%5cnetwork%5cimage.png","/absolute/path","nonexistent.png"):
            with self.subTest(url=url),self.assertRaises((ValueError,OSError)):
                prepare(self.put("bad.html",f'<img src="{url}">'),True)

    def test_12_unsafe_or_ambiguous_inline(self):
        self.put("bad.js",'let s="</script>";')
        self.put("a.css",'@import "b.css";')
        self.put("not-a-picture.txt","hello")
        for html in ('<script src="bad.js"></script>','<script defer src="x.js"></script>',
                     '<link href="a.css" rel="stylesheet">','<img srcset="a.svg 1x">',
                     '<base href="/">','<img src="not-a-picture.txt">',
                     '<script src="a.js" type="module"></script>',
                     '<link rel="stylesheet" href="a.css" integrity="abc">'):
            with self.assertRaises(ValueError):
                prepare(self.put("bad.html",html),True)

    def test_13_audit(self):
        html="""<body onload="start()"><script type="application/json">{}</script>
        <div hidden><script type="application/json">{}</script></div>
        <script>fetch('/demo');window.addEventListener("load",f);localStorage.getItem("a");
        new Worker('a'); URL.createObjectURL(b); Excel.run(f);import("data:text/javascript,");</script></body>"""
        vals=prepare(self.put("review.html",html))[1]
        codes=[r["code"] for r in vals]
        self.assertEqual(codes.count("TOP_JSON"),1)
        self.assertTrue({"ONLOAD","STATE","REQUEST","WORKER","IMPORT","BLOB_URL","HOST"}<=set(codes))

    def test_14_damaged_relationship(self):
        good=self.tmp/"good.pptx"
        broken=self.tmp/"broken.pptx"
        build([self.input],good)
        with ZipFile(good) as src,ZipFile(broken,"x") as dst:
            for part in src.namelist():
                if not part.endswith("webextension1.xml"):
                    dst.writestr(part,src.read(part))
        with self.assertRaises(ValueError):
            verify(broken)

    def test_15_cli_from_any_folder(self):
        cli=Path(__file__).resolve().with_name("office_html.py")
        env=dict(os.environ,PYTHONDONTWRITEBYTECODE="1")
        for args in (["build",str(self.input),"-o","x.docx"],["verify","x.docx","--source",str(self.input)]):
            item=subprocess.run([sys.executable,str(cli),*args],cwd=self.tmp,capture_output=True,env=env,check=True)
            self.assertTrue(json.loads(item.stdout)["source_match"])

    def test_16_data_uris_are_untouched(self):
        code='<!doctype html>\r\n<style>p{background:url(#p)}</style>\r\n<img src="data:image/png;base64,QWE=">'
        copy=self.put("copy.html",b"\xef\xbb\xbf"+code.encode("utf-8"))
        self.assertEqual(prepare(copy,True)[0],code)


    def test_17_kiosk(self):
        path=self.tmp/"kiosk.pptx"
        build([self.input],path,kiosk=True)
        with ZipFile(path) as z:
            self.assertIn(b"<p:kiosk/>",z.read("ppt/presProps.xml"))
        with self.assertRaises(ValueError):
            build([self.input],self.tmp/"bad.pptx",kiosk=True,advance=True)
        with self.assertRaises(ValueError):
            build([self.input],self.tmp/"bad.docx",kiosk=True)

    def test_18_observations(self):
        from report import records,render
        rows=records()
        self.assertEqual(len({x[0] for x in rows}),112)
        self.assertEqual(sum(x[4] for x in rows),8)
        for column in (0,2,3):
            for phase,n in ((5,86),(6,87)):
                self.assertEqual(sum(x[phase][column]=="OK" for x in rows if not x[4]),n)
        self.assertEqual(sum(x[6][4]=="OK" for x in rows if not x[4]),104)
        self.assertNotIn("/*__DATA__*/",render())
        self.assertIn("FONT",{w["code"] for w in prepare(ASSETS/"render.html")[1]})


if __name__=="__main__":
    unittest.main(verbosity=2)

