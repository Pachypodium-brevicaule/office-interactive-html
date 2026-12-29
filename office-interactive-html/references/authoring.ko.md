# 대화형 Office 문서 제작 가이드

[English](authoring.md)

## 1. 어떤 구조인가

이 도구는 기존 문서에 덮어쓰지 않고 새 Office Open XML 문서를 만듭니다. 페이지 전체를 JSON 문자열로 바꿔 `webextensions/webextensionN.xml`의 `contentBlockHtml` 값에 저장합니다. 표현용 개체가 관계 ID로 이 파트를 가리킵니다. 호환되는 Office가 인식한 웹 구성 요소를 사용하며 별도 VBA나 사용자 설치 프로그램은 포함하지 않습니다.

| 형식 | HTML을 연결한 위치 | 먼저 확인할 사항 |
|---|---|---|
| PPTX / PPSX | 슬라이드의 DrawingML 그래픽 프레임 | 일반 보기와 발표에서 각각 조작 |
| XLSX | 워크시트의 그리기에 올린 개체 | 개체 내부 UI와 워크시트 셀 구분 |
| DOCX | 본문 문단 안의 인라인 그리기 | 여백, 배율, 페이지 경계, 다른 빌드의 호환성 |

이 PC에서 사용한 카탈로그 참조는 `fa000000210`, `sdxcatalog`입니다. 생성 규칙은 관찰한 구조를 재현한 것입니다. Microsoft의 일반 문서 제작 API나 Word의 공식 HTML 앱 지원 보장으로 해석하지 마세요. 공식 콘텐츠 추가 기능의 범위는 [Microsoft Learn의 콘텐츠 추가 기능 안내](https://learn.microsoft.com/en-us/office/dev/add-ins/design/content-add-ins)에서 확인할 수 있습니다.

정적 PNG는 개체의 스냅숏과 `mc:Fallback` 양쪽에 연결합니다. 미리보기에서 PNG가 보이는 것은 정상일 수 있습니다. 개체를 눌러도 예제의 값이 변하지 않으면 실행 성공으로 기록하지 마세요. 실행되지 않는 환경에서 반드시 미리보기로만 대체된다는 보장도 없습니다.

## 2. 바로 실행하는 명령

Python 3.10 이상에서 별도 패키지 없이 실행합니다. 스킬 폴더를 기준으로 한 예입니다. 경로에 공백이 있으면 따옴표로 감싸세요. 출력의 부모 폴더는 미리 만들어 둡니다.

```sh
python scripts/office_html.py build assets/counter.html -o counter.pptx
python scripts/office_html.py build assets/local/index.html --bundle -o walk.xlsx
python scripts/office_html.py build assets/local/index.html --bundle --size 600 420 -o walk.docx
python scripts/office_html.py build assets/controls.html --box 160 90 960 540 -o small.pptx
python scripts/office_html.py build assets/counter.html assets/controls.html --pair -o pair.pptx
python scripts/office_html.py build assets/controls.html --kiosk -o kiosk.pptx
python scripts/office_html.py build assets/local/index.html --bundle -o direct.ppsx
python scripts/office_html.py verify walk.xlsx --source assets/local/index.html --bundle
```

`--pair` 배치는 좌우 616 × 348 두 칸입니다. `--box`는 위치와 크기를 직접 지정합니다. 전체 화면과 달리 작은 프레임에는 이동 및 크기 고정 속성을 쓰지 않습니다. Word는 새 문단을 다음 페이지에서 시작합니다. Excel에서는 두 번째 행 근처에서 개체가 시작합니다.

`--poster`로 모든 개체에 같은 PNG를 지정할 수 있습니다. 각기 다른 그림이 필요하면 `scripts/office_block.py`의 `powerpoint`, `excel`, `word`에 직접 `[(html_string, png_bytes), ...]`를 넘깁니다. 여러 개체는 창과 상태를 공유한다고 가정하지 마세요.

## 3. 작성 패턴

**초기화는 한 번만 실행하세요.** 문서 마지막 부분에서 스크립트를 실행합니다. 다음 예는 일반 브라우저와 웹 개체에서 같은 함수를 쓰기 위한 코드입니다.

```html
<div id="app" data-step="2">
  <button id="advance" type="button">다음</button>
  <output id="value" aria-live="polite">0</output>
</div>
<script>
(() => {
  function start() {
    const root = document.getElementById("app");
    if (!root || root.dataset.started) return;
    root.dataset.started = "1";
    const out = root.querySelector("#value");
    root.querySelector("#advance").onclick = () => {
      out.textContent = String(Number(out.textContent) + Number(root.dataset.step));
    };
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else start();
})();
</script>
```

**데이터는 처음부터 함께 전달하세요.** 작은 값은 `data-*`, 구조화한 값은 JS 객체나 숨긴 요소에 넣습니다. `application/json` 스크립트는 다음처럼 `div` 안에 넣었을 때 읽혔습니다. 문자열은 JSON 직렬화로 만들고, 데이터의 `<`는 `\u003c`로 이스케이프해 종료 태그가 생기지 않게 합니다.

```html
<div hidden>
  <script id="seed" type="application/json">{"values":[2,4,6]}</script>
</div>
<script>
const input = JSON.parse(document.getElementById("seed").textContent);
</script>
```

**그림과 동영상의 주소 형식을 구별하세요.** 내장 PNG, SVG, 무음 MP4, WebM은 `data:` 경로로 동작했습니다. 원래 가지고 있는 Blob은 `createImageBitmap(blob)`, `blob.text()`, `blob.arrayBuffer()` 또는 FileReader를 사용합니다. `fetch(dataUrl)`이나 `URL.createObjectURL(blob)`이 모든 매체에서 작동한다고 가정하지 마세요. 영상 탐색은 메타데이터를 읽은 뒤 `currentTime`을 설정하고 `seeked`를 기다립니다. 해당 시점으로 이동했다는 결과만으로 프레임 단위 정밀도가 증명되지는 않습니다.

**네트워크가 없는 글꼴 처리도 시험하세요.** 우선 시스템 글꼴과 대체 폰트를 지정합니다. 배포할 권리가 있는 글꼴의 경우 다음 패턴이 합성 글꼴 시험에서 동작했습니다. `assets/render.html`에 독립 실행용 시험 글꼴이 포함되어 있습니다.

```js
async function installFont(base64Text) {
  const data = Uint8Array.from(atob(base64Text), c => c.charCodeAt(0));
  const face = await new FontFace("LocalDemo", data.buffer).load();
  document.fonts.add(face);
}
```

**입력은 명시적으로 설계하세요.** 클릭, 범위 슬라이더, Pointer Events 드래그와 화면 버튼을 둡니다. 입력값은 `input` 또는 `change`로 읽습니다. 한글 입력기에서는 조합, 전각 문자와 키 이벤트 수를 구분하세요. 발표 화면에서는 마우스 휠이 다음 장으로 넘어갈 수 있습니다. `--kiosk`는 한 장짜리 화면에 특히 적합합니다. 다른 슬라이드로 이동할 링크는 자동 생성되지 않습니다.

**크기는 개체 기준으로 계산하세요.** `position:fixed; inset:0`을 쓴 루트에 반응형 너비와 줄 바꿈을 적용합니다. 픽셀을 직접 그리면 실제 요소 크기를 읽고 `devicePixelRatio`로 버퍼를 설정합니다. 편집과 발표 사이에 배율이 바뀔 수 있으므로 `resize` 또는 `ResizeObserver`에서 다시 측정합니다. 정수와의 완전 일치 대신 목적에 맞는 오차를 둡니다.

## 4. 묶기와 검사 범위

- `audit`은 원문을 실행하지 않습니다. 경고 번호와 관련 줄을 반환합니다. JS 문자열·주석 속 기능명도 경고할 수 있으며 런타임에 만든 주소를 놓칠 수 있습니다.
- `build --bundle`은 소스 폴더 안의 정적 리소스를 읽습니다. HTML 기준 경로와 CSS 파일 기준 경로를 구분합니다. JS는 동기식 일반 파일만 인라인화합니다. URL의 쿼리는 로컬 파일 탐색에 사용하지 않습니다. 형식이 단순한 CSS를 전제로 합니다.
- 번들러는 JS 빌드 도구나 HTML 정화기가 아닙니다. 보안 설정을 바꾸지 않습니다. SVG 내부 참조, 동적 URL, 모듈, 런타임 요청, 복잡한 CSS, 외부 리소스는 사용자가 승인한 파일로 따로 정리하고 검토합니다. `--bundle`을 생략하면 원문 안의 외부 링크도 그대로 남습니다.
- `verify`는 이 도구로 생성한 문서용입니다. 연결이 정상인 일반 Office 문서라도 다른 구조이거나 외부 관계가 있으면 거부할 수 있습니다. Office XML 전체 스키마 검사나 보안 감사는 수행하지 않습니다.
- 결과물에는 원문과 데이터가 있습니다. 수신자에게 보여도 되는 자료만 넣으세요. 민감한 원본을 숨기는 용도로 사용할 수 없습니다.
