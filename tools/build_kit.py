"""Build one localized ZIP from a Git checkout. Run once per language, with Python 3.10+."""
import argparse
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]
SKILL = "office-interactive-html"
LANGUAGE_DIR = "locales/ko/"
GITHUB = "https://github.com/Pachypodium-brevicaule/office-interactive-html"


def copy_sources(target, lang):
    """Copy only versioned inputs. Exclude unrelated files, caches and user documents."""
    listing = subprocess.check_output(
        ["git", "ls-files", "-z", "--", SKILL, LANGUAGE_DIR, "README.md", "README.ko.md",
         "docs/media/office-demo.gif", "docs/media/racer.gif", "docs/media/galaxy.gif",
         "LICENSE", "NOTICE"], cwd=ROOT
    ).decode("utf-8").split("\0")
    for name in sorted(filter(None, listing)):
        src = ROOT / name
        if not src.is_file() or src.is_symlink() or ROOT not in src.resolve().parents:
            raise ValueError(f"Invalid release input: {name}")
        if name.startswith(LANGUAGE_DIR):
            continue
        dest = target / name
        if lang == "ko":
            if name == "README.ko.md" or name == SKILL + "/SKILL.ko.md":
                continue
            if name == "README.md":
                text = (ROOT / "README.ko.md").read_text(encoding="utf-8")
                text = text.replace("[English](README.md)", f"[English]({GITHUB})")
                dest.write_text(text, encoding="utf-8", newline="\n")
                continue
            if name == SKILL + "/SKILL.md":
                src = ROOT / SKILL / "SKILL.ko.md"
            if name.startswith(SKILL + "/"):
                localized = LANGUAGE_DIR + name[len(SKILL) + 1:]
                if localized in listing:
                    src = ROOT / localized
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(src.read_bytes())


def generate(target):
    """Rebuild examples, probes and reports with the selected UI and shared writer."""
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(target / SKILL / "scripts"))
    from office_html import ASSETS, build, probe, verify
    from report import render
    from utf16_inspector import attach

    examples, probes, reports = (target / name for name in ("examples", "probes", "reports"))
    for folder in (examples, probes, reports):
        folder.mkdir()
    html = target / "results.html"
    html.write_text(render(), encoding="utf-8", newline="\n")
    sizes = {"pptx": None, "xlsx": (976, 605), "docx": (608, 540)}
    for ext, size in sizes.items():
        probe("local", examples / f"walk.{ext}")
        probe("binary", examples / f"binary.{ext}")
        probe("features", probes / f"features.{ext}")
        build([html], reports / f"results.{ext}", size=size)
    for name in ("lifecycle", "patterns", "render"):
        probe(name, probes / f"{name}.pptx")
    probe("racer", examples / "racer.pptx")
    probe("galaxy", examples / "galaxy.pptx")
    probe("controls", examples / "controls.pptx")
    probe("bridge", examples / "two-objects.pptx")
    build([ASSETS / "controls.html"], examples / "kiosk.pptx", kiosk=True)
    build([ASSETS / "counter.html"], examples / "small-counter.pptx", box=(176, 100, 928, 522))
    png = (ASSETS / "test-pattern.png").read_bytes()
    page = attach((ASSETS / "binary.html").read_bytes().decode("utf-8-sig"), png)
    (examples / "binary.html").write_text(page, encoding="utf-8", newline="\n")
    for ext in sizes:
        verify(examples / f"binary.{ext}", [page], original=png)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("language", choices=("en", "ko"))
    parser.add_argument("output", type=Path, help="New .zip file in an existing directory")
    args = parser.parse_args()
    if args.output.suffix.lower() != ".zip" or args.output.exists():
        parser.error("Choose an unused .zip path")
    with TemporaryDirectory() as folder:
        target = Path(folder)
        copy_sources(target, args.language)
        # Keep the notice when the user copies just the skill directory.
        (target / SKILL / "LICENSE").write_bytes((target / "LICENSE").read_bytes())
        generate(target)
        with ZipFile(args.output, "x", compression=ZIP_DEFLATED, compresslevel=9) as archive:
            for file in sorted(target.rglob("*")):
                if file.is_file() and "__pycache__" not in file.parts:
                    archive.write(file, file.relative_to(target).as_posix())


if __name__ == "__main__":
    main()
