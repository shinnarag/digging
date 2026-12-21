# digging 곡 분석 서버

Cloudflare Worker + D1. 곡 분석을 한곳에 저장해서 모든 사용자가 함께 씁니다.
제미나이 키는 Worker 비밀값으로만 두고, 저장소에는 넣지 않습니다.

## 배포

GitHub 자동 배포가 연결돼 있어요 (2026-12-15). `main`에 올리면 Cloudflare가 `worker` 폴더를 `npx wrangler deploy`로 배포해요. 비밀값은 그대로 남아요.

### 처음 한 번 (직접 배포할 때)

```sh
cd worker
npx wrangler login
# (D1 digging은 만들어 두었고 표도 만들어 둠. 아래 두 줄은 처음 만들 때만)
# npx wrangler d1 create digging
# npx wrangler d1 execute digging --remote --file schema.sql
npx wrangler deploy                     # https://digging-api.<계정>.workers.dev 주소가 나옴
npx wrangler secret put GEMINI_KEY      # Google AI Studio 키 입력
```

마지막에 나온 주소를 `index.html`의 `const API=''` 안에 넣으면 앱이 서버를 씁니다.

## 동작

- `GET /analysis?ids=a,b,c` 저장된 분석을 돌려줌 (한 번에 50곡까지)
- `GET /analyses.csv` 전체 분석을 표로. 구글 시트는 `sheet-refresh.gs`를 시트의 Apps Script에 붙여 넣고 `setup`을 한 번 실행하면 1시간마다 새로 분석된 곡만 받아 시간 순으로 아래에 쌓아요 (`?since=밀리초`, 응답 헤더 X-Last). IMPORTDATA는 몇 시간씩 늦을 수 있어요
- `GET /pool` 플레이리스트를 만들 때 쓰는 분석 묶음 (최근 3,000곡, 10분 캐시)
- `POST /artist`, `GET /artists` 사용자가 넣거나 보관한 곡의 아티스트를 모아 자동 완성에 씀 (직접 넣은 이름은 2명 이상일 때부터 보임)
- `POST /theme {text}` 모음집 주제 문구를 장르·분위기 영어 검색어 4개로 바꿈. 제미나이 글자 호출 1번(영상 없음), 같은 주제는 30일 캐시, 하루 100번까지 (`THEME_LIMIT`로 바꿀 수 있음)
- `POST /analyze {"id":"유튜브 영상 id"}` 저장된 게 없으면 제미나이로 분석해 저장
- 분석 요청은 `ALLOWED_ORIGINS`에 적은 사이트에서만 받고, 하루 새 분석은 `DAILY_LIMIT`곡까지
- 곡 제목과 채널은 브라우저가 보낸 값이 아니라 유튜브에서 직접 받아 씀
- 5분마다 도는 예약 작업: `CHARTS_RUN` 날짜의 유튜브 인기 음악 차트(한국·미국·일본 약 100곡)를 `CHART_BATCH`곡씩 미리 분석하고, 다 끝나면 멈춤. `CHARTS_RUN`을 비우면 꺼짐
- `CHARTS_FILL`(날짜)이 있으면 위 목록이 끝난 뒤 한 번, 같은 차트의 더 아래 순위(200위까지) 곡으로 그날 남은 분석 상한을 채우고 멈춤. 상한은 그대로 두고 `CHART_SPARE`곡은 방문자 몫으로 남김
- `CHARTS_FILL_IDS`(쉼표로 나눈 영상 id)가 있으면 `CHARTS_FILL` 때 차트 대신 그 곡들을 분석 (직접 고른 목록). 같은 날 한 번 더 채울 땐 `CHARTS_FILL` 날짜 뒤에 글자 하나를 붙임
- `WARM_RUN`, `WARM_QUERIES`: 적어 둔 검색어를 앱 검색과 똑같이 한 번 찾아 검색 결과로 저장해 둠 (하루 검색 상한 안에서, 분석은 안 함)
- `CHARTS_UNTIL`(한국 날짜)이 있으면 그날까지는 날마다 그날의 차트를 새로 받아 새 곡만 분석하고(하루 분석 상한 안에서), 지나면 저절로 멈춤. 지금 값은 2026-12-18
- 한 시간에 한 번 오래된 기록을 지움: 한 사람당 하루 한도 줄(IP 해시)은 7일 뒤, 검색 결과는 받아 온 지 30일 뒤. 앱의 개인정보처리방침에 적은 보유 기간과 같아야 함

## 무료 범위 (Workers Free, 2026년 12월 기준)

Worker 요청 하루 10만 번, D1 읽기 하루 500만 행, 쓰기 하루 10만 행, 저장 5GB.
