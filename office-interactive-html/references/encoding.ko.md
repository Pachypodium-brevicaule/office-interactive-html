# 15.75비트 인코딩과 원본 확인

[English](encoding.md)

이 버전은 개인이 개발한 63비트 묶음 방식을 범용 바이트 배열에 적용합니다. 배포 예제에는 직접 생성한 RGB 파노라마, 가상의 별 데이터, 시험용 PNG가 들어 있습니다.

## 키보드 레이싱 게임 재현하기

배포 ZIP에서 `examples/racer.pptx`를 여세요. 직접 만들려면 스킬 폴더에서 새 파일 이름으로 다음 명령을 실행하세요. 두 번째 명령은 슬라이드의 HTML을 번들 결과와 대조하고 복원된 파노라마를 원본과 바이트 단위로 비교합니다.

```sh
python scripts/office_html.py probe racer -o racer.pptx
python scripts/office_html.py verify racer.pptx --source assets/racer.html --bundle --payload assets/racer.rgb
```

| 영문 선셋 스프린트 슬라이드 | 측정값 |
| --- | ---: |
| 파노라마 4,096 × 832픽셀 × RGB 3채널 | 10,223,616바이트 |
| 같은 데이터의 Base64 표현 | UTF-16 단위 13,631,488개 |
| 헤더를 포함한 O1575 표현 | UTF-16 단위 5,192,974개 |
| JSON 이스케이프를 포함한 Office 속성 전체 | UTF-16 단위 5,240,223개 |
| HTML의 UTF-8 크기 | 15,539,303바이트 (14.82 MiB) |

속성 전체 길이가 실험 기준인 5,242,880개의 99.95%입니다. 이 기준은 실험에서 얻은 값이므로 내용을 바꾸면 사용할 Office 환경에서 확인하세요. PPTX는 압축 파일이어서 실제 파일 크기는 별도로 측정합니다.

## 8 MiB 은하 예제 재현하기

배포 ZIP의 `examples/galaxy.pptx`를 열어 보세요. 소스에서 직접 만들려면 스킬 폴더에서 실행합니다.

```sh
python scripts/office_html.py probe galaxy -o galaxy.pptx
```

원본 바이너리도 남겨서 대조하려면 다음 세 단계를 사용합니다.

```sh
python scripts/starfield.py stars.bin
python scripts/office_html.py build assets/galaxy.html --bundle --payload stars.bin -o stars.pptx
python scripts/utf16_inspector.py stars.pptx --original stars.bin
```

별 1,048,576개 각각에 리틀 엔디언 부호 있는 16비트 좌표 3개와 색·밝기 각 1바이트를 씁니다. 난수 시드를 고정해 만든 합성 데이터이며 빈 공간을 채우기 위한 바이트는 없습니다. 복원된 원본 좌표를 시점마다 다시 투영합니다. GIF는 실제 Windows PowerPoint 영문 예제의 대기 시간 등을 편집한 영상입니다. 파일 구조 검사와 Office에서의 실행 결과는 따로 확인해야 합니다.

**HTML에 용량 표시하기**　기존 바이너리 마커와 함께 데이터 사용 스크립트 앞에 `<div hidden><!--OFFICE1575-STATS--></div>`를 한 번 넣습니다. `JSON.parse(document.getElementById("office1575-metrics").textContent)`에서 `raw_bytes`, `encoded_units`, `base64_units`, `html_utf8_bytes`, `property_utf16_units`를 읽을 수 있습니다. 표시용 스크립트 자체의 길이도 계산합니다. 두 인코딩은 데이터 부분만 비교합니다. Office 속성 길이에는 HTML 전체와 JSON 이스케이프가 포함됩니다. UTF-8 크기는 HTML을 파일로 저장했을 때의 값입니다. PPTX 압축 파일의 용량은 별개입니다.

## 1. 먼저 눌러 보기

ZIP의 `examples/binary.pptx`, `binary.xlsx`, `binary.docx` 또는 `binary.html`에서 **복원 및 검사**를 누릅니다. 정상이라면 192 × 108 그림과 `PASS 448 / d17c4463 / 192×108`이 나타납니다. 실제로 읽을 수 있는 데이터인지, 표시할 수 있는 PNG인지 따로 검사합니다. 스킬 내부의 `assets/binary.html`은 비어 있는 입력 템플릿입니다.

스킬 루트에서 다음 명령을 실행하면 같은 문서를 만들고, 안에 저장된 결과를 원본과 비교할 수 있습니다. 출력 경로는 새 파일이어야 합니다.

```sh
python scripts/office_html.py probe binary -o demo.pptx
python scripts/office_html.py build assets/binary.html --payload assets/test-pattern.png -o demo.xlsx
python scripts/office_html.py verify demo.xlsx --source assets/binary.html --payload assets/test-pattern.png
python scripts/utf16_inspector.py demo.xlsx --original assets/test-pattern.png
```

내 HTML에 붙이려면 `body` 안에서 소비자 스크립트보다 앞에 `<!--OFFICE1575-->`를 한 번 넣고 `--payload file.bin`을 사용합니다. 변환기가 숨김 요소와 독립 실행형 JS를 삽입합니다. `Office1575.fromPage()`는 검사에 성공하면 `Uint8Array`를 반환하고 실패하면 예외를 던집니다. 임의의 형식을 표시하려면 해당 형식을 이해하는 소비자 코드가 필요합니다. 템플릿 예제는 PNG에만 미리보기를 제공합니다.

```html
<output id="state"></output>
<!--OFFICE1575-->
<script>
try {
  const bytes = Office1575.fromPage();
  document.getElementById("state").textContent = bytes.length + " bytes";
} catch (err) {
  document.getElementById("state").textContent = "검사 실패 · " + err.message;
}
</script>
```

이 옵션은 한 HTML에 한 바이너리만 추가합니다. `--bundle`의 CSS 및 미디어 묶기는 별도 기능입니다. 기존 HTML 변환에 O1575를 강제로 적용하지 않습니다. 자동 삽입된 JS는 빌드에 포함되므로 추가 네트워크 요청 없이 실행됩니다. Office 실행 환경 자체의 최초 오프라인 지원 여부는 확인하지 않았습니다.

## 2. 형식 및 정규화

- ASCII 헤더는 `O1575:2:<원본 바이트 수>:<소문자 8자리 CRC32>:`입니다. 그 뒤에 공백과 줄바꿈 없이 본문을 붙입니다. 마지막 불완전한 63비트 묶음은 상위 비트를 0으로 채웁니다.
- 입력은 각 바이트의 낮은 비트부터 연속적으로 읽습니다. 63비트씩 정수로 만들고 56,000진수 네 자리로 변환합니다. 출력 기호는 높은 자리부터 네 개입니다. `56000⁴ > 2⁶³`이므로 63비트의 모든 조합을 표현합니다.
- 본문 길이는 `4 × ceil(8 × 원본 바이트 수 / 63)` UTF-16 코드 단위입니다. 한 묶음의 밀도는 63/4 = 15.75비트입니다. Base64의 단위당 6비트와 비교하면 긴 입력에서 수용량 비율이 약 2.625입니다. 실제 페이지에는 헤더와 라이브러리, HTML, JSON 이스케이프가 더해집니다.
- 문자표는 Unicode 15.0에서 선택한 BMP 문자 56,000개입니다. 제어 문자, 결합 부호, 미할당 문자, 공백, 서로게이트, 조합 가능한 한글 자모 및 단독 정규화로 바뀌는 문자를 제외했습니다. 사적 사용 영역 6,400자를 포함합니다. 화면에서 일부 글자가 네모로 보여도 디코딩은 글꼴을 사용하지 않습니다. 사적 사용 영역을 필터링하는 경로는 피하세요.
- `scripts/codec1575-ranges.json`은 오름차순 `[시작 코드, 연속 길이]`입니다. 문자표를 고정해 Unicode 버전이 바뀌어도 기호 대응은 동일합니다. JS에 같은 표를 넣고 전 기호를 양쪽 구현에서 비교합니다. 표의 의미를 바꾸면 형식 버전도 바꾸세요.
- NFC와 NFKC로 변환했을 때 본문이 유지되도록 구성했습니다. NFD와 NFKD는 한글 등을 분해해 본문 길이가 늘어날 수 있습니다. 디코더가 **본문만 먼저 NFC로 되돌린 뒤** 길이를 검사합니다. Office가 길이를 비교하기 전에 문자열이 늘어났다면 복원 전에 문제가 생길 수 있으므로 배포할 때는 생성된 원형을 유지합니다.
- 헤더 버전, 길이, 기호, 63비트 범위, 남는 패딩과 CRC32를 검사합니다. 원본이 있으면 `--payload`나 `--original`로 바이트를 직접 비교합니다. CRC32는 우발적인 손상 검출용입니다. 악의적인 수정 방지, 발신자 검증이나 암호화 기능을 제공하지 않습니다.

정규화의 원리와 U+212B 사례는 [Unicode 표준 부속서 15](https://www.unicode.org/reports/tr15/)를 참고하세요. UTF-16 공간을 활용하는 기존 프로젝트로 [Base32768](https://github.com/qntm/base32768)이 있습니다. 이 구현은 의존성 없이 별도로 실행되며 두 형식은 서로 호환되지 않습니다.

## 3. 바이너리만 따로 변환하기

```sh
python scripts/codec1575.py pack assets/test-pattern.png -o image.o1575
python scripts/codec1575.py check image.o1575
python scripts/codec1575.py unpack image.o1575 -o restored.png
python scripts/codec1575.py check image.o1575 --sha256 4766bb3681b715febf9b7afffa0f3e2b787989eaf07a90fae4eb7f6190e9e62d
```

`pack`은 인코딩 후 바로 역변환해 바이트를 비교합니다. `unpack`은 입력을 검증한 다음에만 새 출력 파일을 엽니다. `--sha256`에는 믿을 수 있는 위치에서 별도로 확보한 원본 해시를 넣습니다. 원본과 검사값을 함께 바꾸면 같은 파일 안의 검사값만으로는 변경자를 식별할 수 없습니다.

기존 `pack63` 무헤더 본문은 기존 문자표를 그대로 사용하는 전용 경로로 읽습니다. `--legacy-size`는 패딩 전 원본의 정확한 바이트 수입니다. 과거 HTML 전체가 아닌 인코딩된 본문만 UTF-8 파일로 넣습니다. 이미 손상된 문자나 유실된 바이트를 자동으로 추정하지 않습니다.

```sh
python scripts/codec1575.py unpack legacy.txt --legacy-size 448 -o old.bin
python scripts/codec1575.py pack old.bin -o migrated.o1575
```

448은 예시입니다. 구형 본문에는 자체 CRC가 없으므로 원본 해시를 추가하지 않으면 `unverified legacy`로 표시합니다. JS는 `Office1575.decodeLegacy(text, originalLength)`, Python은 `decode_legacy(text, byte_length, sha256=...)`를 사용합니다. 구형 본문에 임의로 NFC를 적용하면 U+212B처럼 복원할 수 없는 사례가 생깁니다.

## 4. UTF-16 측정

```sh
python scripts/utf16_inspector.py demo.pptx
python scripts/utf16_inspector.py demo.xlsx --reference 5242880
python scripts/utf16_inspector.py assets/counter.html
```

실제 문서에서는 XML을 먼저 파싱하고 `contentBlockHtml`의 값으로 얻은 **JSON 문자열 전체**를 UTF-16으로 셉니다. HTML 단독 파일은 이 도구의 직렬화 방식으로 추정합니다. 아직 묶지 않은 템플릿에는 앞으로 삽입될 데이터나 스크립트가 반영되지 않습니다.

| 출력값 | 의미 |
|---|---|
| `html_utf8_bytes` | JSON을 푼 HTML의 UTF-8 바이트 수 |
| `html_utf16_units` | JSON을 푼 HTML의 UTF-16 길이 |
| `property_code_points` | XML을 파싱한 JSON 속성의 유니코드 코드 포인트 수 |
| `property_utf16_units` | JSON 이스케이프 등을 포함한 실제 속성의 UTF-16 길이 |
| `reference_minus_actual` | 지정한 참고치에서 실제 속성 길이를 뺀 수 |
| `binary.original_match` | 원본과 바이트 비교를 했을 때만 참 또는 거짓으로 판정하며 불일치 시 명령이 실패합니다. 원본이 없으면 null입니다. |

**5,242,880은 과거 PowerPoint 실험을 토대로 둔 비교용 추정치입니다.** Microsoft가 공표한 한계, UTF-16 자체의 글자 수 한계 또는 모든 Office 앱의 공통 기준으로 보지 마세요. 비교 결과는 파일 생성을 차단하지 않습니다. 이번 수정에서는 경계값을 다시 탐색하지 않았습니다.

## 5. 검사 기록

2026년 12월 26일 Windows Microsoft 365 16.0.20625.20254에서 확인했습니다.

| 시험 | 확인한 결과 |
|---|---|
| 합성 PNG 448바이트 | PPTX 편집·발표, XLSX, DOCX 모두 버튼을 누른 뒤 `PASS 448 / d17c4463 / 192×108` |
| 전 기호를 사용하는 441,000바이트 합성 데이터 | PowerPoint에서 CRC32 `eb8e494c` 일치 |
| 같은 블록을 NFD로 변환 | 224,024단위에서 247,052단위로 늘어난 입력을 Excel에서 복원했습니다. 결과는 같은 441,000바이트와 CRC32였습니다. |
| CRC32 한 자리 변경 | Word의 시험 문서는 `CRC32 mismatch`와 `FAIL`을 표시했습니다. 손상시킨 시험 문서는 배포하지 않습니다. |
| 1,048,576바이트 합성 입력 | Python에서 정규화 네 가지를 거친 뒤 원본 일치. 헤더 포함 532,637단위, Base64 1,398,104단위. 실제 UTF-8로 저장한 O1575 문자열은 1,587,799바이트였습니다. |
| Python과 JS 상호 운용 | 133개 입력의 인코딩 일치, 전 기호 및 정규화 네 가지 복원, 손상·잘림·범위 오류 검출 |

`python scripts/selftest.py`로 전체 검사를, `python scripts/codec_test.py`로 인코딩 검사만 실행합니다. JavaScript 대조에는 Node.js가 필요합니다. Node.js가 없는 환경에서는 해당 검사만 건너뜁니다. 1MiB 측정용 입력은 Python 3.12의 `random.Random(1575).randbytes(1048576)`로 고정했습니다. 글자 수 절감과 디스크 사용량을 구분하세요. 이 형식은 일반 텍스트 파일 크기를 줄이는 압축기가 아닙니다.
