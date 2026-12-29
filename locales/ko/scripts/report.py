"""Create the portable Korean results table from the three recorded runs."""
import argparse
import json
from pathlib import Path
from office_block import ROOT

REF=ROOT/"references"
LABELS={
    "T": """DOM에서 값 갱신
Grid 열 위치·너비
Flex 레이아웃
CSS 변수로 스타일 변경
CSS 애니메이션 종료
Web Animations 실행
SVG 경로 길이
data: SVG 이미지 디코딩
blob: SVG 이미지 디코딩
2D 캔버스 픽셀
PNG 내보내기
화면 밖 캔버스 변환
빨간 픽셀 읽기
빨간 픽셀 읽기
비트맵 만들기
두 프레임의 시간 증가
타이머 예약
크기 변경 감지
DOM 변경 감지
Shadow DOM 적용
폼 데이터 읽기
입력값 유효성
HTML 대화상자
팝오버 표시
한글 인코딩 왕복
지역화된 표시
합성 데이터 읽기
data: 주소 요청
blob: 주소 요청
data: 스크립트 실행
인라인 모듈 실행
data: 모듈 동적 로드
blob: 일반 워커
blob: 모듈 워커
메시지 포트
한 개체 안의 채널 간 통신
함수 실행 결과 확인
스트림 읽기
쓰기 직후 읽기
쓰기 직후 읽기
테스트 DB 열기·저장
테스트 캐시 읽기
오프라인 오디오 처리
무음 WAV 디코딩
녹화 후 blob: 영상 재생
범위 텍스트 추출
XML 파싱
객체 복제
Office 문서 컨텍스트
통합 문서 제어 API
Word 제어 API
프레젠테이션 제어 API
파일 선택 함수
클립보드 쓰기 함수
전체 화면 허용 표시
H.264 형식 인식
인라인 클릭 처리기
정적 인라인 모듈 실행
개체 내부 CSS 적용
상세 정보 펼치기
내장 무음 MP4 재생
내장 무음 WebM 재생
무음 WAV 시간 경과
미디어 쿼리 일치""",
    "D": """div 내부 JSON을 ID로 읽기
div 내부 JSON을 유형으로 읽기
template 내부 데이터
숨긴 div 안의 텍스트
textarea 안의 값
숨긴 입력 요소의 값
data-* 속성 읽기
자바스크립트 객체
실행된 script의 기존 ID
body의 load 수신
DOM 준비 이벤트 수신
window의 load 수신
data: 외부 스타일시트
인라인 스타일시트
Blob 내용을 문자열로 읽기
바이너리 버퍼
FileReader를 거쳐 data: 생성
Blob에서 직접 비트맵 생성
blob: PNG 디코딩
data: PNG 디코딩
JSON 구문 분석
바이트 배열 처리
쿼리 문자열 처리
동적 인라인 스크립트""",
    "R": """자식에 따른 조건부 서식
컨테이너 폭에 따른 서식
가상 요소 콘텐츠
생성한 스타일시트 채택
data: 글꼴을 CSS로 적용
data: 주소로 FontFace 생성
바이트로 FontFace 생성
수식 분자·분모 위치
SVG 길이 계산
도형 참조 폭 확인
SVG 내부 HTML 폭
SVG를 캔버스로 그려 픽셀 검사
srcset 단일 후보 이미지
PNG Blob으로 비트맵 생성
사용자 정의 HTML 요소
템플릿 복제
폼 입력 초기화
유휴 콜백 호출
애니메이션 종료 Promise
프레임 2회 호출
표준 gzip 문자열 왕복
Blob을 data: 이미지로 변환
MP4 재생 위치 이동
이동한 장면의 여러 색상 읽기""",
}
NOTES={
    "T09":"같은 SVG의 data: 주소는 통과했습니다. T08과 R22를 보세요.",
    "T16":"PPSX의 일부 반복 실행에서는 두 타임스탬프가 증가하지 않았습니다. R20에서 콜백 두 번은 확인했습니다.",
    "T28":"JSON을 문자열이나 div 안에 감싼 데이터 요소로 넣으세요. D01과 D07을 참고하세요.",
    "T29":"직접 가진 Blob은 .text() 또는 .arrayBuffer()로 읽어 보세요.",
    "T30":"외부 코드가 필요하면 미리 묶어 인라인 스크립트로 넣는 방법을 먼저 시험하세요.",
    "T32":"의존성을 미리 묶고 인라인 모듈로 시험하세요. T31과 T58은 통과했습니다.",
    "T33":"메인 스레드에서 일을 작은 단위로 나누는 방법을 검토하세요.",
    "T34":"이 시험은 blob: 기반 워커 경로에만 해당합니다.",
    "T36":"한 페이지 안의 두 채널은 통신했습니다. 서로 다른 두 개체 사이의 신호는 수신되지 않았습니다.",
    "T39":"파일을 닫았다 다시 열자 시험값이 사라졌습니다. 파일의 저장 기능으로 쓰지 마세요.",
    "T40":"같은 실행 중의 임시 저장입니다. 재열기 시 시험값이 없어졌습니다.",
    "T41":"해당 시험 DB 접근 중 오류가 났습니다. 임시 상태는 메모리에 두세요.",
    "T42":"해당 실행 환경에서 캐시를 열 수 없었습니다.",
    "T45":"녹화와 재생을 묶은 검사입니다. 녹화 자체의 실패로 단정할 수 없습니다. T62는 성공했습니다.",
    "T50":"HTML 내부의 표를 바꿔도 Excel 셀에 값이 쓰이지 않습니다.",
    "T53":"파일 선택 창은 열지 않았습니다.",
    "T54":"실제 클립보드를 읽거나 변경하지 않았습니다.",
    "T63":"처음에는 NotAllowedError였습니다. 재검사 버튼을 누른 뒤 재생 시간이 진행됐습니다. 실제 음량은 시험하지 않았습니다.",
    "D01":"body 바로 아래에 둔 같은 JSON은 3초가 지나도 확인되지 않았습니다.",
    "D02":"위치가 중요합니다. assets/lifecycle.html에서 구조를 나란히 비교할 수 있습니다.",
    "D09":"현재 스크립트의 기존 id가 유지된다고 가정하지 마세요.",
    "D10":"body 끝에서 직접 초기화하거나 readyState를 검사하세요.",
    "D12":"DOMContentLoaded 또는 readyState와 중복 방지 플래그를 사용하세요.",
    "D13":"style 요소로 CSS를 문서에 직접 넣어 보세요.",
    "D19":"같은 PNG의 data: 주소와 Blob에서 직접 만든 비트맵은 통과했습니다.",
    "R05":"동일한 합성 글꼴을 바이트 배열로 넘기면 통과했습니다. R07을 보세요.",
    "R06":"글꼴이 필요하면 FontFace에 ArrayBuffer를 직접 넘기고 표시 폭을 확인하세요.",
    "R07":"자체 제작한 기호 한 글자의 폭을 검사했습니다. 다른 글꼴도 같은 방식으로 별도 확인하세요.",
    "R10":"편집 화면의 측정값은 25.999998이었습니다. 오차 0.25 이내를 통과로 봤습니다.",
    "R11":"편집 화면의 측정값은 61.981이었습니다. 오차 0.25 이내를 통과로 봤습니다.",
    "R23":"합성 영상의 재생 시간을 전체 길이의 61% 지점으로 옮기고 seeked와 시간 오차를 검사했습니다.",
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
            result.append([rid,r["name"],caption,NOTES.get(rid,""),presence,*groups])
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
