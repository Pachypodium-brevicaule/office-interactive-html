# Language kits

The default source, [examples](../examples/) and [README](../README.md) are English. [한국어 사용 안내](../README.ko.md) links to the Korean download.

The Korean kit uses the same document writer, binary codec and recorded observations. Files under `ko/` replace their counterparts in the skill at build time. The packager selects the Korean README, skill instructions and app metadata, then regenerates the examples, probes and reports. The shared recordings show the English examples in the Korean desktop apps. Both kits include ready-to-open `examples/racer.pptx` and `examples/galaxy.pptx` files, plus an MIT license in the root and skill folder. The presentation files carry their own panorama and star catalog.

From the top level of a Git checkout with Python 3.10 or later, use new filenames for each run.

```sh
python tools/build_kit.py en english.zip
python tools/build_kit.py ko korean.zip
```

The script takes its input paths from the Git index and reads their current working copies. Review changes before publishing. Neither command uploads anything.
