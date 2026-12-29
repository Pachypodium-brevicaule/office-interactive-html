"""Lossless binary-to-BMP encoding for UTF-16 text slots, O1575 version 2.

63 little-endian bits per four big-endian base-56000 digits. The header carries
the original length and CRC32 for accidental corruption detection. It is not
an authentication mechanism. The legacy pack63 path must be selected explicitly.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
import unicodedata
import zlib
from pathlib import Path

BASE = 56000
MASK = (1 << 63) - 1
PREFIX = "O1575:2:"
HEADER = re.compile(r"O1575:2:(0|[1-9][0-9]{0,15}):([a-f0-9]{8}):")
RANGES = json.loads(Path(__file__).with_name("codec1575-ranges.json").read_text("ascii"))
ALPHABET = "".join(chr(start+i) for start,count in RANGES for i in range(count))
if len(ALPHABET) != BASE or len(set(ALPHABET)) != BASE:
    raise ValueError("Invalid O1575 alphabet")
REVERSE = {letter:i for i,letter in enumerate(ALPHABET)}


def body_units(length: int) -> int:
    if type(length) is not int or not 0 <= length < 2**53:
        raise ValueError("Invalid byte length")
    return 4*((8*length+62)//63)


def encoded_units(length: int) -> int:
    return len(PREFIX)+len(str(length))+10+body_units(length)


def crc_hex(data) -> str:
    return f"{zlib.crc32(data):08x}"


def encode(data: bytes) -> str:
    if not isinstance(data,(bytes,bytearray,memoryview)):
        raise TypeError("Expected bytes")
    raw=bytes(data)
    out=[f"{PREFIX}{len(raw)}:{crc_hex(raw)}:"]
    # A group of 63 bytes contains exactly eight full words.
    for start in range(0,len(raw),63):
        block=raw[start:start+63]
        bits=int.from_bytes(block,"little")
        for _ in range((len(block)*8+62)//63):
            value=bits & MASK
            bits >>= 63
            value,d=divmod(value,BASE)
            value,c=divmod(value,BASE)
            a,b=divmod(value,BASE)
            out.append(ALPHABET[a]+ALPHABET[b]+ALPHABET[c]+ALPHABET[d])
    return "".join(out)


def _old_digit(ch: str) -> int:
    n=ord(ch)
    if 0x1000<=n<0x2000:
        return n-0x1000
    if 0x2100<=n<0xd800:
        return n-0x1100
    if 0xe000<=n<0x1900+BASE:
        return n-0x1900
    raise ValueError("Unknown legacy character")


def _unpack(text: str, length: int, legacy=False) -> bytes:
    if len(text)!=body_units(length):
        raise ValueError("Incorrect number of symbols")
    out=bytearray()
    digit=_old_digit if legacy else REVERSE.__getitem__
    for start in range(0,len(text),32):
        group=text[start:start+32]
        bits=0
        for i in range(len(group)-4,-1,-4):
            try:
                word=((digit(group[i])*BASE+digit(group[i+1]))*BASE+digit(group[i+2]))*BASE+digit(group[i+3])
            except KeyError:
                raise ValueError("Unknown O1575 character") from None
            if word>MASK:
                raise ValueError("63-bit word overflow")
            bits=(bits<<63)|word
        take=min(length-len(out),63)
        if bits>>(8*take):
            raise ValueError("Nonzero trailing padding")
        out.extend(bits.to_bytes(take,"little"))
    return bytes(out)


def _check_sha(data,expected):
    if expected is not None:
        if not isinstance(expected,str) or not re.fullmatch("[0-9a-fA-F]{64}",expected):
            raise ValueError("Expected 64 hexadecimal SHA-256 characters")
        if hashlib.sha256(data).hexdigest()!=expected.lower():
            raise ValueError("SHA-256 mismatch")
    return data


def decode(text: str, *, sha256=None) -> bytes:
    """Decode only the framed v2 format. Normalize before counting the body."""
    m=HEADER.match(text)
    if not m:
        raise ValueError("Invalid O1575 v2 header")
    payload=unicodedata.normalize("NFC",text[m.end():])
    data=_unpack(payload,int(m[1]))
    if crc_hex(data)!=m[2]:
        raise ValueError("CRC32 mismatch")
    return _check_sha(data,sha256)


def decode_legacy(text: str, byte_length: int, *, sha256=None) -> bytes:
    """Read original headerless pack63. Do not normalize its original symbols."""
    return _check_sha(_unpack(text,byte_length,legacy=True),sha256)


def main(argv=None):
    p=argparse.ArgumentParser(description="Pack or verify one lossless O1575 text file.")
    sub=p.add_subparsers(dest="command",required=True)
    for action in ("pack","unpack","check"):
        s=sub.add_parser(action)
        s.add_argument("source",type=Path)
        if action!="check":
            s.add_argument("-o","--output",type=Path,required=True)
        if action!="pack":
            s.add_argument("--sha256",help="Optional reference digest of the original bytes")
            s.add_argument("--legacy-size",type=int,help="Explicit original byte count for headerless pack63 only")
    a=p.parse_args(argv)
    try:
        source=a.source.read_bytes()
        legacy=getattr(a,"legacy_size",None) is not None
        if a.command=="pack":
            text=encode(source)
            raw=decode(text)
            if raw!=source:
                raise ValueError("Byte comparison failed")
            saved=text.encode("utf-8")
        else:
            text=source.decode("utf-8-sig")
            if legacy:
                raw=decode_legacy(text,a.legacy_size,sha256=a.sha256)
            else:
                raw=decode(text,sha256=a.sha256)
            saved=raw
        if a.command!="check":
            with a.output.open("xb") as fp:
                fp.write(saved)
        print(json.dumps({"format":"pack63" if legacy else "O1575:2",
            "bytes":len(raw),"utf16_units":len(text.encode("utf-16le"))//2,
            "sha256":hashlib.sha256(raw).hexdigest(),
            "verified_by":"byte comparison" if a.command=="pack" else
                 "reference SHA-256" if a.sha256 else "unverified legacy" if legacy else "CRC32"}))
    except (ValueError,OSError) as e:
        print(f"Error: {e}",file=sys.stderr)
        return 1
    return 0


if __name__=="__main__":
    raise SystemExit(main())

