-- 곡 분석 결과. 유튜브 영상 id 하나에 한 줄. 한 번 분석한 곡은 다시 분석하지 않음
CREATE TABLE IF NOT EXISTS analyses (
  id TEXT PRIMARY KEY,
  tags TEXT NOT NULL,        -- JSON 배열: 한국어 태그 4~6개
  queries TEXT NOT NULL,     -- JSON 배열: 비슷한 곡 검색어 2개
  vocal TEXT,                -- vocal(가사 있는 노래) / instrumental(연주곡) / NULL(모름, 이 칸 생기기 전 분석)
  title TEXT,
  artist TEXT,
  model TEXT,
  created_at INTEGER NOT NULL
);
-- 하루 새 분석 횟수 (제미나이 사용량 상한). 한 사람당 한도 줄(날짜 + 종류 + IP 해시)은 7일 뒤 자동 삭제
CREATE TABLE IF NOT EXISTS daily (
  day TEXT PRIMARY KEY,
  n INTEGER NOT NULL
);

-- 사용자가 직접 넣거나(typed) 보관한 곡에서 나온(kept) 아티스트. 자동 완성 목록을 늘리는 데 씀
CREATE TABLE IF NOT EXISTS artists (
  k TEXT PRIMARY KEY,          -- 띄어쓰기·기호 뺀 소문자 이름
  name TEXT NOT NULL,          -- 보여 줄 이름
  typed INTEGER NOT NULL DEFAULT 0,
  kept INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);

-- 유튜브 검색 결과 캐시 (서버 키로 검색). 같은 검색어(소문자)는 7일 동안 모든 사용자가 함께 씀. 받아 온 지 30일이 지난 줄은 자동 삭제
CREATE TABLE IF NOT EXISTS searches (
  q TEXT PRIMARY KEY,
  items TEXT NOT NULL,         -- JSON 배열: {id, title, channel}
  t INTEGER NOT NULL
);
