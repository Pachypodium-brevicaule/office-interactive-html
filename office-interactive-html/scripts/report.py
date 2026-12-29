"""Build a portable English compatibility report from the three recorded runs."""
import argparse
import json
from pathlib import Path
from office_block import ROOT

REF=ROOT/"references"
# Translate the two localized feature names without modifying the source observations.
NAMES={"T04": "CSS variables", "T25": "Korean UTF-8"}
LABELS={
    "T": """Update a DOM value
Measure grid positions and widths
Lay out flex items
Apply a custom property
Detect the end of an animation
Run a scripted animation
Measure an SVG path
Decode an SVG data URL
Decode an SVG blob URL
Read a canvas pixel
Export a PNG
Convert an offscreen canvas
Read a red pixel
Read a red pixel
Create a bitmap
Check two frame timestamps
Schedule a timer
Detect a resize
Detect a DOM change
Apply a shadow tree
Read form data
Check input validity
Open and close a dialog
Show a popover
Round-trip Korean text
Format a localized value
Read synthetic data
Fetch a data URL
Fetch a blob URL
Run a script from a data URL
Run an inline module
Import a data URL dynamically
Start a classic worker from a blob URL
Start a module worker from a blob URL
Use a message port
Connect two channels in one widget
Check a function result
Read a stream
Read back a stored value
Read back a stored value
Open a test database and write to it
Read a test cache
Process audio offline
Decode a silent WAV
Record and play a blob URL
Extract selected text
Parse XML
Clone an object
Office document context
Excel workbook API
Word document API
PowerPoint presentation API
File picker function
Clipboard write function
Fullscreen availability flag
H.264 support hint
Run an inline click handler
Run a static inline module
Apply styles inside a widget
Expand a details element
Play a silent MP4
Play a silent WebM
Check the silent WAV playhead
Match a media query""",
    "D": """Find JSON in a div by ID
Find JSON in a div by type
Read template content
Read text in a hidden div
Read a textarea value
Read a hidden input
Read a data attribute
Access a JavaScript object
Find the original script ID
Detect the body load event
Detect DOM readiness
Detect the window load event
Link a data URL stylesheet
Apply an inline stylesheet
Read a Blob as text
Access a binary buffer
Convert a file to a data URL
Create a bitmap from a Blob
Decode a PNG blob URL
Decode a PNG data URL
Parse JSON
Read a byte array
Parse a query string
Insert a script dynamically""",
    "R": """Style a parent based on its child
Style by container width
Read pseudo-element content
Adopt a new stylesheet
Apply a data URL font in CSS
Load a FontFace from a data URL
Load a FontFace from bytes
Check fraction layout
Measure a path
Measure a referenced shape
Measure HTML inside SVG
Check pixels from an SVG
Load one image candidate
Create a PNG bitmap from a Blob
Register a custom element
Clone template content
Reset form inputs
Receive an idle callback
Resolve an animation promise
Receive two frame callbacks
Round-trip text with gzip
Convert a Blob to a data URL
Seek in an MP4
Read colors from the target frame""",
}
NOTES={
    "T09":"The same SVG loaded from a data URL. See T08 and R22.",
    "T16":"In some PPSX runs the second timestamp did not increase. R20 confirmed that both callbacks ran.",
    "T28":"Try a JSON string or place a data element inside a div. See D01 and D07.",
    "T29":"If you have the Blob, try reading it with .text() or .arrayBuffer().",
    "T30":"Bundle external code ahead of time and try an inline script.",
    "T32":"Bundle dependencies and test an inline module. T31 and T58 passed.",
    "T33":"Consider splitting work into smaller tasks on the main thread.",
    "T34":"This check covers only workers loaded from blob URLs.",
    "T36":"Two channels in the same page exchanged messages. Two separate widgets received no messages from each other.",
    "T39":"The test value disappeared after reopening the document. Use a separate method for persistent storage.",
    "T40":"The test value lasted for the session and disappeared on reopening.",
    "T41":"Accessing the test database raised an error. Keep temporary state in memory.",
    "T42":"The test could not open a cache in this environment.",
    "T45":"This check combines recording and playback. The failure does not isolate which step failed. T62 passed.",
    "T50":"Changing an HTML table does not write to Excel cells.",
    "T53":"The test did not open a file picker.",
    "T54":"The test did not read or change the clipboard.",
    "T63":"The first attempt raised NotAllowedError. Playback time advanced after a click to rerun the test. Audio volume was untested.",
    "D01":"The same JSON placed directly inside the body was still missing after three seconds.",
    "D02":"Placement matters. Compare the two layouts in assets/lifecycle.html.",
    "D09":"The current script may lose its original ID.",
    "D10":"Initialize at the end of the body or check document.readyState.",
    "D12":"Use DOMContentLoaded or document.readyState with a guard against duplicate initialization.",
    "D13":"Try putting the CSS directly in a style element.",
    "D19":"The same PNG worked as a data URL and as a bitmap created directly from a Blob.",
    "R05":"Passing the same synthetic font as bytes worked. See R07.",
    "R06":"Pass an ArrayBuffer to FontFace and check the rendered width.",
    "R07":"This check measured one custom glyph. Test other fonts individually.",
    "R10":"PowerPoint edit view measured 25.999998. The allowed error was 0.25.",
    "R11":"PowerPoint edit view measured 61.981. The allowed error was 0.25.",
    "R23":"The test jumped to 61% of a synthetic clip, waited for the seeked event and checked the time difference.",
}


def records():
    result=[]
    for fname,letter in (("observations","T"),("patterns","D"),("render","R")):
        sheet=json.loads((REF/(fname+".json")).read_text("utf-8"))
        labels=LABELS[letter].splitlines()
        for idx,(r,caption) in enumerate(zip(sheet["results"],labels,strict=True),1):
            rid=letter+f"{idx:02d}"
            if rid!=r["id"]:
                raise ValueError("Label mismatch: "+rid)
            presence=letter=="T" and 49<=idx<=56
            def sample(k):
                return r.get(k,"-")
            groups=[]
            for cols in (("pptEdit","showClick","excelOpen","wordOpen","edgeOpen"),
                         ("pptxClick","showClick","excelClick","wordClick","edgeClick")):
                groups.append([sample(k) for k in cols] if letter=="T" else [sample(k) for k in ("pptEdit","showClick","excelOpen","wordOpen","edgeOpen")])
            result.append([rid,NAMES.get(rid,r["name"]),caption,NOTES.get(rid,""),presence,*groups])
    return result


def render():
    doc=(ROOT/"assets/results.template.html").read_text("utf-8")
    rows=json.dumps(records(),ensure_ascii=False,separators=(",",":")).replace("<",r"\u003c")
    return doc.replace("/*__DATA__*/[]",rows)


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("output",type=Path)
    args=p.parse_args()
    if args.output.suffix.lower()!=".html":
        p.error("Expected a new .html file")
    with args.output.open("x",encoding="utf-8",newline="\n") as f:
        f.write(render())

