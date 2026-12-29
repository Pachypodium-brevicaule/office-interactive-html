# Office Interactive HTML

[English](README.md) · **한국어**　|　[한국어판 다운로드](https://github.com/Pachypodium-brevicaule/office-interactive-html/releases/download/v2.3/Office-Interactive-HTML-v2.3-ko.zip) · [영문판 다운로드](https://github.com/Pachypodium-brevicaule/office-interactive-html/releases/download/v2.3/Office-Interactive-HTML-v2.3-en.zip)

**파워포인트(PPTX), 엑셀(XLSX), 워드(DOCX)** 안에서 HTML과 JavaScript로 만든 버튼과 차트를 직접 조작할 수 있습니다. Codex 스킬이나 Python 명령으로 HTML과 로컬 CSS, 스크립트, 이미지를 문서 하나에 묶습니다. 호환되는 Microsoft 365 데스크톱 앱이 필요합니다.

## 1. 선셋 스프린트 · PPT 한 장에서 키보드로 레이싱

[**웹에서 바로 플레이**](https://pachypodium-brevicaule.github.io/office-interactive-html/ko/) · [파워포인트 주행 영상](https://pachypodium-brevicaule.github.io/office-interactive-html/media/racer.mp4) · [한국어 PPTX 받기](https://github.com/Pachypodium-brevicaule/office-interactive-html/releases/download/v2.3/Racer-ko.pptx) · [한국어 HTML 받기](https://github.com/Pachypodium-brevicaule/office-interactive-html/releases/download/v2.3/Racer-ko.html)

![선셋 스프린트에서 노을이 지는 도로를 달리며 경쟁 차량을 추월하는 모습](docs/media/racer.gif)

**Enter**로 시작해 **W**로 가속하고 **A/D**로 코너를 돌아 보세요. 앞차를 추월할 때는 **스페이스바**로 부스트를 씁니다. 영상에서는 1.8km를 **32.31초에 달려 2위**로 들어왔습니다. 다섯 대를 모두 추월해 보세요.

**키보드 전용 게임입니다.** 게임 화면에 초점을 맞춘 뒤 Enter를 누르세요. 처음에는 화면 안을 한 번 클릭해야 할 수 있습니다. 슬라이드 쇼에서는 파워포인트가 방향키를 가져갈 수 있어 **WASD**를 권장합니다. 초점이 빠져 일시 정지되면 게임을 다시 선택하고 **P**를 누르세요. 화면에 표시된 키는 입력 상태를 보여 줍니다.

| 키 | 동작 |
| --- | --- |
| **Enter** | 출발 또는 완주 후 재도전 |
| **↑** 또는 **W** | 누르고 있으면 가속, 떼면 관성으로 주행 |
| **↓** 또는 **S** | 누르고 있으면 제동 |
| **← / →** 또는 **A / D** | 누르는 동안 원하는 방향으로 계속 조향 |
| **Shift** | 속도를 낸 뒤 코너에서 누르고 있으면 드리프트 |
| **C** | 자동 가속 켜기 또는 끄기. 제동하면 자동으로 꺼집니다. |
| **스페이스바** | 부스트. 앞차 뒤를 바짝 따라가면 충전이 빨라집니다. |
| **P** | 일시 정지 또는 계속하기 |

GIF와 MP4는 Windows용 파워포인트 편집 창에서 키보드로 플레이한 장면을 발췌해 화면 구도와 재생 시간을 조정했습니다. 슬라이드 쇼에서도 키 입력을 확인했습니다. 웹에서는 같은 주행 코드를 쓰고 배경은 PNG로 불러옵니다.

영문 슬라이드에 삽입한 HTML은 UTF-8로 **14.82 MiB**입니다. [15.75비트 인코딩(O1575)](office-interactive-html/references/encoding.ko.md)으로 담은 4,096 × 832 픽셀의 RGB 파노라마가 포함된 크기입니다. Office HTML 속성 전체 길이는 **UTF-16 단위 5,240,223개**입니다. 비교 기준인 5,242,880개는 실험에서 얻은 추정치이며, Office의 공식 한계로 확인된 값은 아닙니다.

## 2. 별 100만 개. 슬라이드 한 장.

[**웹에서 은하를 직접 돌려보기**](https://pachypodium-brevicaule.github.io/office-interactive-html/ko/#demo) · [한국어 PPTX 받기](https://github.com/Pachypodium-brevicaule/office-interactive-html/releases/download/v2.3/Galaxy-ko.pptx) · [한국어 HTML 받기](https://github.com/Pachypodium-brevicaule/office-interactive-html/releases/download/v2.3/Galaxy-ko.html) · [인코딩 원리](office-interactive-html/references/encoding.ko.md)

![PowerPoint 편집 창에서 슬라이드를 옮기지 않고 은하를 회전하고 확대하는 모습](docs/media/galaxy.gif)

**stars.bin 열기**를 누르세요. 은하를 드래그하면 회전하고, 오른쪽 위 **− / +**로 50~300%까지 확대·축소할 수 있습니다. **시점 변경**으로 세 가지 구도를 차례로 보거나 **시점 초기화**로 데이터를 다시 읽지 않고 처음 구도와 100% 배율로 돌아갈 수 있습니다.

합성한 별 1,048,576개의 위치·색·밝기 데이터 **8 MiB**가 슬라이드 안에 있습니다. 발표 중에 별도 파일을 고르거나 내려받을 필요가 없습니다.

| 영문 시연 파일의 측정 항목 | 결과 |
| --- | ---: |
| 복원 코드와 데이터를 포함한 HTML의 UTF-8 크기 | 12.11 MiB |
| 같은 원본을 Base64로 표현했을 때 | UTF-16 단위 11,184,812개 |
| 헤더를 포함한 O1575 인코딩 결과 | UTF-16 단위 4,260,909개 |
| JSON 이스케이프를 포함한 Office HTML 속성 전체 | UTF-16 단위 4,284,713개 |

**15.75비트 인코딩(O1575)**은 UTF-16 단위 4개에 63비트를 담습니다. 이 예제에서는 같은 원본을 Base64로 표현할 때보다 **UTF-16 단위 수를 61.9% 줄였습니다.** 디스크에 저장된 HTML 바이트 수는 원본 데이터보다 큽니다. 생성할 때 원본과 모든 바이트를 대조하고, 발표 중에 복원할 때는 길이와 CRC32를 검사합니다.

*Windows용 PowerPoint 편집 창에서 영문 예제를 직접 조작해 녹화했습니다. GIF는 리본 메뉴가 보이도록 화면 구도와 재생 속도를 조정했습니다. 슬라이드 쇼에서도 같은 슬라이드에서 드래그 회전, 확대, 초기화를 확인했습니다.*

## 같은 HTML을 세 앱에서 실행하기

세 앱에서 같은 산책 계산기의 시간을 바꾸면 예상 거리가 바로 달라집니다.

![PowerPoint, Excel, Word에서 15분, 30분, 45분을 누르면 예상 거리가 1.0km, 2.0km, 3.0km로 바뀌는 모습](docs/media/office-demo.gif)

*Windows용 Microsoft 365에서 영문 예제를 직접 눌러 녹화했습니다. 위쪽의 앱 이름과 재생 진행선은 편집할 때 추가했습니다.*

## 한국어판 체험하기

[한국어 ZIP](https://github.com/Pachypodium-brevicaule/office-interactive-html/releases/download/v2.3/Office-Interactive-HTML-v2.3-ko.zip)을 내려받아 압축을 푸세요. 한국어판에는 한국어 예제, 스킬 설명, 미리보기, 결과표, 제작 가이드가 들어 있습니다. GitHub 기본 브랜치의 예제는 영문판입니다.

| 파일 | 해 볼 일 |
| --- | --- |
| `examples/walk.pptx` · `walk.xlsx` · `walk.docx` | 15분에서 **30분**, **45분**을 차례로 누르세요. 거리가 1.0 km에서 2.0 km, 3.0 km로 바뀝니다. Word에서는 첫 클릭으로 개체만 선택될 수 있습니다. |
| `examples/small-counter.pptx` | 편집 화면에서 개체를 움직여 보고, 슬라이드 쇼에서 **한 권 추가**를 눌러 보세요. |
| `examples/binary.pptx` | **복원 및 검사**를 누르면 테스트 이미지와 `PASS 448 / d17c4463 / 192×108`이 표시됩니다. |

예제를 열어 볼 때는 Python이나 Codex가 필요하지 않습니다. 문서에 포함된 HTML은 Microsoft 웹 구성 요소에서 실행됩니다. Office 빌드와 서비스 가용성, 조직 정책에 따라 미리보기나 빈 개체만 보일 수 있습니다. Word 지원은 실험 단계이며 오프라인 최초 실행은 확인하지 않았습니다. 기존 보안 설정은 유지하세요.

## 내 HTML로 새 문서 만들기

Python 3.10 이상에서 표준 라이브러리로 실행합니다. 압축을 푼 폴더에서 아래 명령을 실행하세요. 출력 파일 이름은 기존 파일과 겹치지 않게 정합니다.

```sh
cd office-interactive-html
python scripts/office_html.py audit assets/local/index.html
python scripts/office_html.py build assets/local/index.html --bundle -o my-walk.pptx
python scripts/office_html.py verify my-walk.pptx --source assets/local/index.html --bundle
```

- `assets/local/index.html` 자리에 신뢰하는 HTML 경로를 넣으세요. `--bundle`은 해당 폴더 아래의 일반 JS, CSS, 이미지 등을 묶습니다. 이미 독립된 HTML이면 생략하세요.
- 확장자를 `.xlsx`, `.docx`, `.ppsx`로 바꿀 수 있습니다. PowerPoint에서 움직일 수 있는 작은 개체를 만들려면 `build` 명령에 `--box 80 120 640 360`을 추가하세요.
- 새 문서에는 VBA가 들어가지 않습니다. 값은 HTML 내부에서 바뀝니다. 셀이나 Word 본문을 수정하려면 별도 연동이 필요합니다.
- `verify`는 문서 구조와 포함된 원문을 검사합니다. 클릭 동작은 문서를 열어 직접 확인하세요. PowerPoint는 슬라이드 쇼에서도 따로 확인합니다.

**수신자가 HTML 원문과 포함된 데이터를 복원할 수 있습니다.** 공개할 수 있는 입력만 사용하세요.

## Codex 스킬로 HTML을 대화형 PPT로 변환하기

**AI로 만든 HTML 대시보드를 파워포인트에 넣어도 버튼이 작동하나요?** Office 웹 구성 요소에서 실행할 수 있는 기능이라면 가능합니다. HTML과 필요한 파일을 로컬에 저장하고, CDN에서 불러오는 스크립트나 외부 API 호출이 있는지 먼저 확인하세요. 함께 묶을 수 있는 파일은 [제작 가이드](office-interactive-html/references/authoring.ko.md)에서 확인할 수 있습니다.

압축을 푼 뒤 `SKILL.md`가 들어 있는 `office-interactive-html` 폴더를 Codex 사용자 스킬 디렉터리에 넣고 아래처럼 요청하세요.

> $office-interactive-html index.html에서 외부 연결이 필요한 부분을 점검하고, 로컬 CSS와 JavaScript, 이미지를 묶어서 PPT 한 장으로 만들어줘. 차트 필터를 누를 수 있게 해줘. 원문과 일치하는지 확인하고 PowerPoint 슬라이드 쇼에서 실제로 눌러 본 항목을 알려줘.

파워포인트 예제를 다시 만들려면 스킬 폴더에서 아래 명령을 실행하세요.

```sh
python scripts/office_html.py probe racer -o racer.pptx
python scripts/office_html.py probe galaxy -o galaxy.pptx
```

## 실험 결과와 기술 문서

`results.html`을 열면 기록된 검사 112개를 검색할 수 있습니다. `reports/`에는 결과표가, `probes/`에는 현재 PC에서 다시 검사할 문서가 있습니다.

Windows Microsoft 365 빌드 `16.0.20625.20254` 한 대에서 기본 검사를 다시 실행한 결과를 반영하면 PowerPoint 편집, Excel, Word 각각 동작 검사 104개 중 87개가 통과했습니다. 별도 8개 항목은 API 노출 여부입니다. 발표 화면은 일부 항목만 측정했습니다. 걷기 계산기 GIF는 이후 영문 예제를 실행해 녹화했습니다.

- [대화형 문서 제작 가이드](office-interactive-html/references/authoring.ko.md)
- [호환성 시험 결과와 한계](office-interactive-html/references/results.ko.md)
- [15.75비트 인코딩과 UTF-16 길이 측정](office-interactive-html/references/encoding.ko.md)

호환성 문제를 알릴 때는 운영체제, Office 빌드, 보기 모드, 예제 이름과 클릭 결과를 적어 주세요. 비공개 자료는 첨부하지 마세요.

## 라이선스

이 프로젝트에서 작성한 코드와 문서, 합성 예제에는 [MIT 라이선스](LICENSE)를 적용합니다. Microsoft 제품의 화면과 상표에 대한 권리는 해당 권리자에게 있습니다.
