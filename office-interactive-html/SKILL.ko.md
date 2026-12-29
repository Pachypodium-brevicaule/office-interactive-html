---
name: office-interactive-html
description: "HTML을 PowerPoint PPTX·PPSX, Excel XLSX, Word DOCX 안에서 조작할 수 있는 개체로 만들고 검사한다. 로컬 CSS·JS·이미지 묶기, 슬라이드의 작은 대화형 개체, 정적 미리보기 문제 해결, Office HTML 호환성 실험, 15.75비트 O1575 바이너리 및 UTF-16 길이 검사가 필요할 때 사용한다."
---

# Office Interactive HTML

신뢰할 수 있는 HTML로 새 문서를 만들고 원하는 동작을 확인한다. 사용자 언어로 답한다. 파일의 구조 검증, HTML 실행, Office 자체 문서에 대한 접근을 구분한다.

## 작업 범위

- 호환성은 [시험 보고서](references/results.ko.md)와 [기본 검사](references/observations.json), [데이터·초기화](references/patterns.json), [렌더링](references/render.json), [타이머 관찰](references/timers.json)을 참고한다. 한 대의 Windows Microsoft 365에서 얻은 관찰값이다.
- 모든 명령은 이 스킬 폴더에서 Python 3.10 이상으로 실행한다. 원본을 보존하고 새 파일명을 사용한다. 이 도구는 새 문서를 생성한다. 임의의 문서에 병합하거나 서명된 템플릿을 갱신하지 않는다.
- 위젯 안의 계산과 실제 셀·본문 편집을 구분한다. 원격 데이터, 개체 간 상태 공유, 영구 저장이나 Office 문서 조작이 필요하면 별도 연동 요건을 설명한다.
- 수신자는 HTML과 데이터 원문을 복원할 수 있다. 공유가 허용된 입력만 사용한다. 인증 정보나 비공개 데이터는 예제에 넣지 않는다. Office 보안 정책과 추가 기능 설정을 유지한다.
- 관련 없는 일반 문서에는 이 기능을 추가하지 않는다.

## 입력 검사와 제작

```sh
python scripts/office_html.py audit page.html
python scripts/office_html.py build page.html --bundle -o demo.pptx
python scripts/office_html.py verify demo.pptx --source page.html --bundle
```

1. 실행 전 원문과 의존성을 살핀다. 검사기는 주석과 문자열을 탐지할 수 있으며 동적 요청을 놓칠 수 있다.
2. `--bundle`은 HTML 폴더 아래의 UTF-8 CSS, 단순한 `url()`, 동기식 일반 JS, 이미지, 일부 미디어를 묶는다. 결과 목록을 확인한다. 외부 URL, 모듈 의존성, `defer`, `async`, `srcset`, CSS 가져오기 및 실행 중 요청은 미리 정리한다. 폰트는 별도로 확인한다.
3. 단독 HTML은 `--bundle`을 생략한다. 원문 그대로 보존해야 한다면 묶지 않는다. UTF-8 BOM은 제거되며 본문 CRLF는 유지된다. 원문 대조에는 제작 때와 동일한 옵션을 적용한다.
4. PPTX 기본은 16:9 슬라이드 전체다. `--box 80 120 640 360`은 1280 × 720 좌표계의 이동식 개체다. `--pair`는 두 입력을 한 화면에 배치한다. 그 외에는 입력마다 새 슬라이드·시트·페이지를 만든다. `--size W H`의 단위는 논리 픽셀이다. Excel 기본은 896 × 504, Word 기본은 608 × 342이며 최대 624 × 810이다. `--poster fallback.png`로 정적 미리보기를 정한다.
5. PowerPoint에서 클릭으로 다음 장 이동은 기본적으로 꺼진다. `--advance`로 켤 수 있다. 휠은 발표 프로그램이 처리할 수 있다. 한 장 발표에는 `--kiosk`를 고려한다. 여러 장을 연결하는 링크는 자동 생성되지 않는다. 관찰한 환경에서 키오스크도 휠을 HTML에 전달하지 않았다. Esc가 두 번 필요할 수 있다. PPSX는 별도로 열어 확인한다.
6. 배치 방법과 작동 원리는 [제작 가이드](references/authoring.ko.md)를 참고한다.

## 선택 기능인 바이너리 첨부와 길이 측정

요청이 있을 때만 [O1575 형식과 검증 방법](references/encoding.ko.md)을 적용한다. 일반 HTML 제작과 자산 묶기는 독립적으로 동작한다.

스킬 폴더에서 아래 명령으로 파워포인트 예제 두 개를 만든다.

```sh
python scripts/office_html.py probe racer -o racer.pptx
python scripts/office_html.py probe galaxy -o galaxy.pptx
```

1. **선셋 스프린트**는 4,096 × 832 픽셀의 RGB 파노라마를 배경으로 경쟁 차량 다섯 대와 1.8 km를 달리는 키보드 전용 게임이다. 필요하면 Office 개체 안을 클릭해 게임에 초점을 맞춘다. 슬라이드 쇼에서는 WASD를 권장한다. 초점을 잃으면 게임을 다시 선택하고 P로 재개한다. 화면의 키 표시는 안내용이다. Enter로 출발하거나 완주 후 재도전한다. ↑ 또는 W를 누르고 있으면 가속하고 떼면 관성으로 달리는지 확인한다. ↓ 또는 S를 누른 채 제동하고, 좌우 방향키 또는 A/D를 누른 채 연속으로 조향한다. 고속에서 Shift를 누르고 회전하면 드리프트한다. C로 자동 가속을 켜고 끌 수 있고 브레이크를 밟으면 자동 가속이 꺼진다. 스페이스바로 부스트를 쓰고 P로 일시 정지와 재개를 확인한다. 사용자가 요청한 Office 보기 모드에서 직접 확인한 동작만 보고한다.
2. **은하**는 8 MiB의 합성 별 데이터를 생성한다. 별을 불러온 뒤 같은 슬라이드에서 드래그 회전, 확대·축소, 초기화를 확인한다.

`assets/racer.html`, `assets/galaxy.html`, `assets/binary.html`은 `<!--OFFICE1575-STATS-->`를 통해 최종 HTML 크기도 표시한다. 인코딩별 UTF-16 단위 수, HTML의 UTF-8 크기, PPTX 압축 파일 크기를 구분한다.

```sh
python scripts/office_html.py probe binary -o bytes.pptx
python scripts/office_html.py build assets/binary.html --payload assets/test-pattern.png -o bytes.xlsx
python scripts/office_html.py verify bytes.xlsx --source assets/binary.html --payload assets/test-pattern.png
python scripts/utf16_inspector.py bytes.xlsx --original assets/test-pattern.png
```

본문에서 데이터를 사용할 스크립트보다 앞에 `<!--OFFICE1575-->`를 한 번 넣는다. `Office1575.fromPage()`가 검증 후 Uint8Array를 반환한다. PNG 예제는 동봉된 템플릿을 사용한다. 복원기 자체는 별도의 네트워크 요청이나 뷰어를 쓰지 않는다.

`scripts/codec1575.py`로 단독 인코딩·복원·검사를 수행한다. 이전 형식은 실제 바이트 수와 가능하면 신뢰하는 원본 SHA-256을 사용한다. 가능할 때 원본과 바이트 단위로 비교한다. CRC32는 우발적인 손상을 감지하며 출처 인증이나 암호화 기능은 없다. UTF-16 코드 단위 5,242,880은 과거 실험의 비교용 추정치다. 공식 Office 한계로 단정하지 않는다. 형식을 바꾸면 `scripts/codec_test.py`를 실행하고 JS 비교가 생략됐는지 알린다.

## 동작 확인

```sh
python scripts/office_html.py probe counter -o sample.pptx
python scripts/office_html.py probe local -o sample.xlsx
python scripts/office_html.py probe controls -o sample.docx
python scripts/office_html.py probe features -o baseline.pptx
```

- `verify`는 ZIP, 관계, HTML 개체, PNG 참조, 선택적으로 원문을 검사한다. `runtime: not_checked`면 실제 실행은 아직 확인하지 않은 것이다.
- 실행이 허용된 예제만 연다. `LIVE`가 보이면 **한 권 추가**로 5,000원이 7,500원으로 바뀌는지 확인한다. 발표는 따로 검사한다. 비교용 검사에는 `features`, `patterns`, `render`가 있다. 앱 빌드, 보기, 최초 표시, 클릭 결과와 재개방 상태를 기록한다. 실패하면 같은 신뢰된 HTML을 브라우저에서 대조한다. API 표시와 실제 동작을 구분한다.
- 추가 검사에는 `lifecycle`, `watch`, `controls`, `bridge`가 있다. `bridge`는 두 개체에 테스트 키 기록·정리 버튼이 있다. 합성 데이터만 사용한다. 로컬 대조 시험은 [시험 절차](references/results.ko.md)를 따르고 임시 로컬 주소를 담은 파일을 배포하지 않는다.
- 제작 도구를 바꾸면 `python scripts/selftest.py`를 실행한다. `python scripts/report.py results.html`로 기록된 JSON과 템플릿에서 표를 재생성한다. 결과표는 저장된 관찰값이며 실시간 검사는 `probes` 문서를 사용한다.
- 결과물을 전달하면서 경고, 전제, 미확인 환경, 직접 조작 여부를 알린다. Microsoft 웹 구성 요소는 Office 버전, 서비스 가용성, 정책에 따라 달라진다. 모든 환경에서 오프라인 동작을 보장하지 않는다.
