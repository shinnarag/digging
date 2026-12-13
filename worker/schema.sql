-- 곡 분석 결과. 유튜브 영상 id 하나에 한 줄. 한 번 분석한 곡은 다시 분석하지 않음
CREATE TABLE IF NOT EXISTS analyses (
  id TEXT PRIMARY KEY,
  tags TEXT NOT NULL,        -- JSON 배열: 한국어 태그 4~6개
  queries TEXT NOT NULL,     -- JSON 배열: 비슷한 곡 검색어 2개
  title TEXT,
  artist TEXT,
  model TEXT,
  created_at INTEGER NOT NULL
);
-- 하루 새 분석 횟수 (제미나이 사용량 상한)
CREATE TABLE IF NOT EXISTS daily (
  day TEXT PRIMARY KEY,
  n INTEGER NOT NULL
);
